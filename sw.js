// Service worker peta operasi: agar halaman tetap terbuka saat sinyal lemah atau putus.
// - Kerangka halaman (HTML, CSS, JS, Leaflet): simpan dulu, segarkan di belakang.
// - Data (./data/): ambil dari jaringan dulu; bila gagal atau lebih dari 12 detik, pakai simpanan
//   dan beri tanda header x-dari-simpanan agar halaman menulis "Luring".
// - Ubin peta: simpanan dulu, dibatasi 400 ubin. Ubin diminta dengan CORS (crossOrigin di app.js)
//   agar tidak "opaque": respons opaque dihitung jauh lebih besar untuk kuota dan cepat memenuhi
//   simpanan ponsel murah. Bila simpanan penuh, ubin tetap ditampilkan, hanya tidak disimpan.
const VERSI = "operasi-v23"; // naikkan setiap kali kerangka (index.html, operasi/, lib/) berubah
const KERANGKA = `${VERSI}-kerangka`;
const DATA = `${VERSI}-data`;
const UBIN = `${VERSI}-ubin`;
const BATAS_UBIN = 400;

const DAFTAR_KERANGKA = [
  "./",
  "./index.html",
  "./operasi/app.js",
  "./operasi/gaya.css",
  "./operasi/tanda.mjs",
  "./operasi/token.mjs",
  "./operasi/istilah.mjs",
  "./lib/peringatan.mjs",
  "./lib/bmkg.mjs",
  "./lib/wilayah.mjs",
  "./lib/kebutuhan.mjs",
  "./lib/operasi.mjs",
  "./lib/kawasan.mjs",
  "./lib/tampilan.mjs",
  "./lib/medsos.mjs",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./manifest.webmanifest",
  "./warganet/",
  "./warganet/index.html",
  "./warganet/warganet.js",
  "./warganet/gaya.css",
];

self.addEventListener("install", (e) => {
  // cache: "reload" melewati simpanan HTTP peramban (GitHub Pages: max-age 10 menit), agar
  // simpanan versi baru tidak berisi berkas versi lama yang tercampur.
  e.waitUntil(caches.open(KERANGKA)
    .then((c) => c.addAll(DAFTAR_KERANGKA.map((u) => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSI)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function batasWaktu(ms) {
  return new Promise((_, tolak) => setTimeout(() => tolak(new Error("waktu habis")), ms));
}

async function dataJaringanDulu(req) {
  const cache = await caches.open(DATA);
  try {
    const res = await Promise.race([fetch(req), batasWaktu(12000)]);
    if (res.ok) cache.put(req, res.clone());
    if (res.ok || res.status === 404) return res;
    throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    const lama = await cache.match(req, { ignoreSearch: true });
    if (!lama) throw e;
    const h = new Headers(lama.headers);
    h.set("x-dari-simpanan", "1");
    return new Response(await lama.blob(), { status: 200, headers: h });
  }
}

async function simpananDulu(req, namaCache) {
  const cache = await caches.open(namaCache);
  const ada = await cache.match(req, { ignoreSearch: true });
  const segar = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return ada ?? (await segar) ?? new Response("", { status: 504 });
}

async function ubin(req) {
  const cache = await caches.open(UBIN);
  const ada = await cache.match(req);
  if (ada) return ada;
  const res = await fetch(req);
  if (res.ok) {
    try {
      await cache.put(req, res.clone());
      const kunci = await cache.keys();
      if (kunci.length > BATAS_UBIN) await Promise.all(kunci.slice(0, kunci.length - BATAS_UBIN).map((k) => cache.delete(k)));
    } catch {
      // Kuota penuh atau simpanan tidak tersedia: tetap tampilkan ubin.
    }
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.includes("/data/")) e.respondWith(dataJaringanDulu(req));
    else e.respondWith(simpananDulu(req, KERANGKA));
    return;
  }
  if (url.hostname === "tile.openstreetmap.org" || url.hostname === "server.arcgisonline.com" || url.hostname.endsWith(".basemaps.cartocdn.com")) {
    e.respondWith(ubin(req));
  }
});
