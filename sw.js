// Service worker peta operasi: agar halaman tetap terbuka saat sinyal lemah atau putus.
// - Kerangka halaman (HTML, CSS, JS, Leaflet): simpan dulu, segarkan di belakang.
// - Data (./data/): simpanan dulu agar peta langsung tampil walau sinyal lemah, lalu segarkan di
//   belakang. Halaman dikabari lewat pesan: "data-baru" bila isinya berubah (halaman menawarkan muat
//   ulang), "luring" bila jaringan gagal (halaman menulis "Luring"). Tanpa simpanan: jaringan.
// - Ubin peta: simpanan dulu, dibatasi 400 ubin (yang paling lama tidak dilihat dibuang dulu). Ubin diminta dengan CORS (crossOrigin di app.js)
//   agar tidak "opaque": respons opaque dihitung jauh lebih besar untuk kuota dan cepat memenuhi
//   simpanan ponsel murah. Bila simpanan penuh, ubin tetap ditampilkan, hanya tidak disimpan.
// - Citra luring (tiles.maps.eox.at): halaman mengunduhnya ke simpanan "luring-citra" saat petugas
//   menekan "Simpan citra area kerja". Lapisan di bawah peta Satelit meminta ubin itu dengan
//   akhiran "?luring" dan hanya dijawab dari simpanan, agar tidak menambah unduhan saat daring.
// Simpanan ubin dan citra luring tidak ikut VERSI: situs terbit ulang berkali-kali sehari, dan
// ubin yang sudah diunduh tidak boleh hilang setiap kali.
const VERSI = "operasi-lokal"; // diganti sidik isi kerangka oleh .github/workflows/pages.yml saat terbit
const KERANGKA = `${VERSI}-kerangka`;
const DATA = `${VERSI}-data`;
const UBIN = "ubin";
const LURING = "luring-citra"; // sama dengan SIMPANAN_LURING di lib/luring.mjs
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
  "./lib/luring.mjs",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./manifest.webmanifest",
  "./warganet/",
  "./warganet/index.html",
  "./warganet/warganet.js",
  "./warganet/gaya.css",
  "./peringatan/",
  "./peringatan/index.html",
  "./peringatan/app.js",
  "./peringatan/gaya.css",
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
      .then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSI) && k !== UBIN && k !== LURING).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function kabari(jenis, url) {
  for (const c of await self.clients.matchAll({ type: "window" })) c.postMessage({ jenis, url });
}

async function segarkanData(req, cache, lama) {
  try {
    const res = await fetch(req);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const baru = await res.clone().text();
    if (baru === (await lama.text())) return;
    await cache.put(req, res);
    await kabari("data-baru", req.url);
  } catch {
    await kabari("luring", req.url);
  }
}

async function dataSimpananDulu(e) {
  const req = e.request;
  const cache = await caches.open(DATA);
  const lama = await cache.match(req, { ignoreSearch: true });
  if (lama) {
    e.waitUntil(segarkanData(req, cache, lama.clone()));
    return lama;
  }
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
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
  if (ada) {
    // Simpan ulang agar pindah ke ujung daftar: yang dibuang saat penuh = yang paling lama tidak dilihat.
    cache.put(req, ada.clone()).catch(() => {});
    return ada;
  }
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
    if (url.pathname.includes("/data/")) e.respondWith(dataSimpananDulu(e));
    else e.respondWith(simpananDulu(req, KERANGKA));
    return;
  }
  if (url.hostname === "tiles.maps.eox.at" && url.search === "?luring") {
    e.respondWith(caches.open(LURING).then((c) => c.match(req, { ignoreSearch: true })).then((r) => r ?? new Response("", { status: 404 })));
    return;
  }
  if (url.hostname === "tile.openstreetmap.org" || url.hostname === "server.arcgisonline.com" || url.hostname.endsWith(".basemaps.cartocdn.com")) {
    e.respondWith(ubin(req));
  }
});
