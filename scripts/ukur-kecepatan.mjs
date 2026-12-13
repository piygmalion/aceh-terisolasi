#!/usr/bin/env node
// Ukur seberapa cepat peta operasi terbuka dan seberapa mulus digeser, dengan jaringan dan CPU
// ponsel murah yang disimulasikan. Bukan pengganti uji di ponsel sungguhan; dipakai untuk
// membandingkan sebelum dan sesudah perubahan dengan patokan yang sama (lihat docs/peta-operasi.md).
//
// Perlu Playwright + Chromium di mesin ini (tidak dijadikan dependensi repo):
//   npx playwright install chromium   lalu   npm run ukur
// Ubin peta diganti gambar kosong lokal agar hasil tidak bergantung pada server ubin luar.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
import { AKAR } from "../lib/berkas.mjs";

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error("Playwright tidak ditemukan. Pasang dulu: npm i -g playwright && npx playwright install chromium");
  process.exit(1);
}

const JARINGAN = {
  "3g": { latency: 300, downloadThroughput: (750 * 1024) / 8, uploadThroughput: (250 * 1024) / 8 },
  "4g": { latency: 80, downloadThroughput: (6 * 1024 * 1024) / 8, uploadThroughput: (2 * 1024 * 1024) / 8 },
};
const TIPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".geojson": "application/geo+json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
const UBIN = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

// Server statis dengan gzip dan max-age 10 menit, meniru GitHub Pages. tundaData meniru sinyal
// lemah untuk permintaan data dari service worker, yang tidak ikut diperlambat oleh emulasi jaringan.
let tundaData = 0;
const server = createServer(async (req, res) => {
  if (tundaData && req.url.includes("/data/")) await new Promise((ok) => setTimeout(ok, tundaData));
  const rel = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  if (rel.startsWith("..")) return res.writeHead(400).end();
  let p = join(AKAR, rel);
  try {
    if ((await stat(p)).isDirectory()) p = join(p, "index.html");
    const isi = await readFile(p);
    const tipe = TIPE[extname(p)] ?? "application/octet-stream";
    const teks = /text|json|javascript|xml/.test(tipe);
    res.writeHead(200, { "content-type": tipe, "cache-control": "max-age=600", ...(teks ? { "content-encoding": "gzip" } : {}) });
    res.end(teks ? gzipSync(isi) : isi);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const URL_SITUS = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();

async function halaman({ sw = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1, serviceWorkers: sw ? "allow" : "block" });
  await ctx.addInitScript(() => localStorage.setItem("operasi.pengantar", "1"));
  await ctx.route(/tile\.openstreetmap\.org|arcgisonline\.com|basemaps\.cartocdn\.com/, (r) => r.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: UBIN }));
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Network.enable");
  return { ctx, p, cdp };
}
const atur = (cdp, jaringan, cpu) => Promise.all([
  cdp.send("Network.emulateNetworkConditions", { offline: false, ...JARINGAN[jaringan] }),
  cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu }),
]);
const tandaMuncul = (p) => p.waitForFunction(() => document.querySelectorAll(".leaflet-marker-icon.tanda").length > 0, null, { timeout: 120000 });

/** Kunjungan pertama: berapa lama sampai tanda desa muncul, dan berapa byte yang diunduh. */
async function kunjunganPertama(jaringan) {
  const { ctx, p, cdp } = await halaman();
  await atur(cdp, jaringan, 4);
  let kb = 0;
  cdp.on("Network.loadingFinished", (e) => { kb += e.encodedDataLength / 1024; });
  const t0 = Date.now();
  await p.goto(URL_SITUS, { waitUntil: "commit" });
  await tandaMuncul(p);
  const tanda = Date.now() - t0;
  await p.waitForLoadState("networkidle").catch(() => {});
  const lengkap = Date.now() - t0;
  await ctx.close();
  return { tanda_ms: tanda, semua_data_ms: lengkap, unduhan_kb: Math.round(kb) };
}

/** Kunjungan kedua lewat service worker; setiap berkas data butuh 15 detik (sinyal sangat lemah). */
async function kunjunganKedua() {
  const { ctx, p, cdp } = await halaman({ sw: true });
  await p.goto(URL_SITUS);
  await tandaMuncul(p);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); // halaman kini dikendalikan service worker dan data tersimpan
  await tandaMuncul(p);
  await p.waitForLoadState("networkidle").catch(() => {});
  await atur(cdp, "3g", 4);
  tundaData = 15000;
  const t0 = Date.now();
  await p.reload({ waitUntil: "commit" });
  await tandaMuncul(p);
  const tanda = Date.now() - t0;
  tundaData = 0;
  await ctx.close();
  return { tanda_ms: tanda };
}

/** Gerak peta: geser dan zoom, catat jarak antarbingkai. */
async function gerak(mode) {
  const { ctx, p, cdp } = await halaman();
  await p.goto(`${URL_SITUS}?mode=${mode}`);
  await tandaMuncul(p);
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(4000); // berkas Analisis menyusul paling lambat 3 detik sesudah peta tampil
  await atur(cdp, "4g", 6);
  await p.evaluate(() => {
    window.__bingkai = [];
    let akhir = performance.now();
    const ulang = (t) => { window.__bingkai.push(t - akhir); akhir = t; requestAnimationFrame(ulang); };
    requestAnimationFrame(ulang);
  });
  for (let i = 0; i < 4; i++) {
    await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.move(60, 180, { steps: 20 }); await p.mouse.up();
    await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.move(340, 440, { steps: 20 }); await p.mouse.up();
  }
  for (let i = 0; i < 2; i++) {
    await p.mouse.move(200, 350); await p.mouse.wheel(0, -300); await p.waitForTimeout(700);
    await p.mouse.wheel(0, 300); await p.waitForTimeout(700);
  }
  const f = (await p.evaluate(() => window.__bingkai.slice(2))).sort((a, b) => a - b);
  await ctx.close();
  return { bingkai: f.length, lebih_50ms: f.filter((x) => x > 50).length, terlama_ms: Math.round(f.at(-1)) };
}

const ulangi = Number(process.env.ULANG ?? 3);
const median = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
async function beberapaKali(fn, ...arg) {
  const hasil = [];
  for (let i = 0; i < ulangi; i++) hasil.push(await fn(...arg));
  return Object.fromEntries(Object.keys(hasil[0]).map((k) => [k, median(hasil.map((h) => h[k]))]));
}

const hasil = {
  pertama_3g: await beberapaKali(kunjunganPertama, "3g"),
  pertama_4g: await beberapaKali(kunjunganPertama, "4g"),
  kedua_sinyal_lemah: await beberapaKali(kunjunganKedua),
  gerak_lapangan: await beberapaKali(gerak, "lapangan"),
  gerak_analisis: await beberapaKali(gerak, "analisis"),
};
console.log(`Median dari ${ulangi} kali. Layar 390 px; CPU 4x saat muat, 6x saat gerak; ubin peta diganti gambar kosong.`);
console.table(hasil);
await browser.close();
server.close();
