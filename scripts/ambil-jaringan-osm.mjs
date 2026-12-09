#!/usr/bin/env node
// Ambil jaringan jalan OpenStreetMap untuk empat kabupaten fokus lewat Overpass,
// ringkas menjadi graf persimpangan, lalu simpan ke data/jaringan/jalan-osm.json.
// Server cloud tertentu memblokir Overpass; jalankan lewat GitHub Actions
// (workflow "Jaringan jalan") atau di komputer lokal: npm run ambil:jalan
import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { KELAS_JALAN, PUSAT_KABUPATEN, uraiOverpass } from "../lib/jaringan.mjs";
import { jalur } from "../lib/berkas.mjs";

// Server utama sering penuh (HTTP 429/502/504); coba ulang dengan jeda bertambah, lalu cermin lain.
export const URL_OVERPASS = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
    ];
const SEMENTARA = new Set([429, 502, 503, 504]);
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
export const NAMA_KABUPATEN = ["Aceh Tengah", "Bener Meriah", "Gayo Lues", "Aceh Tenggara"];

export function kueri() {
  const kab = NAMA_KABUPATEN.join("|");
  const kelas = KELAS_JALAN.join("|");
  return `[out:json][timeout:300];
area["boundary"="administrative"]["admin_level"="5"]["name"~"^(Kabupaten )?(${kab})$"]->.kab;
way(area.kab)["highway"~"^(${kelas})(_link)?$"];
out body geom qt;
node(area.kab)["place"~"^(city|town|village|hamlet)$"]["name"];
out body qt;`;
}

async function ambilDari(url, fetchFn) {
  const res = await fetchFn(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "aceh-terisolasi/0.1" },
    body: new URLSearchParams({ data: kueri() }),
    signal: AbortSignal.timeout(400_000),
  });
  const teks = await res.text();
  if (!res.ok) {
    const e = new Error(`HTTP ${res.status}: ${teks.slice(0, 120).replace(/\s+/g, " ")}`);
    e.sementara = SEMENTARA.has(res.status);
    throw e;
  }
  if (/^\s*</.test(teks)) throw Object.assign(new Error("Respons HTML, bukan JSON"), { sementara: true });
  return uraiOverpass(JSON.parse(teks));
}

export async function ambil(fetchFn = fetch, { urls = URL_OVERPASS, percobaan = 4, jedaAwalMs = 30_000 } = {}) {
  const galat = [];
  for (const url of urls) {
    for (let i = 0; i < percobaan; i++) {
      try {
        return await ambilDari(url, fetchFn);
      } catch (e) {
        galat.push(`${new URL(url).host} #${i + 1}: ${e.message}`);
        console.warn(`gagal ${new URL(url).host} percobaan ${i + 1}: ${e.message}`);
        const sementara = e.sementara || e.name === "TimeoutError" || e.name === "TypeError";
        if (!sementara) break; // galat permanen (mis. format): pindah server
        if (i < percobaan - 1) await jeda(jedaAwalMs * 2 ** i);
      }
    }
  }
  throw new Error(`Semua server Overpass gagal:\n${galat.join("\n")}`);
}

async function utama() {
  const j = await ambil();
  const hilang = Object.entries(PUSAT_KABUPATEN).filter(([s]) => !j.pusat.some((p) => p.slug === s)).map(([, n]) => n);
  const doc = {
    metadata: {
      sumber: "OpenStreetMap lewat Overpass API",
      lisensi: "© kontributor OpenStreetMap, ODbL 1.0 (https://www.openstreetmap.org/copyright)",
      diambil_pada: new Date().toISOString(),
      kabupaten: NAMA_KABUPATEN,
      kelas_jalan: KELAS_JALAN,
      jumlah_simpul: Object.keys(j.simpul).length,
      jumlah_ruas: j.ruas.length,
      jumlah_desa_osm: j.desa_osm.length,
      jumlah_tempat_osm: j.tempat.length,
      pusat_tidak_ditemukan: hilang,
    },
    ...j,
  };
  // Tanpa indentasi: berkas ini besar.
  const p = jalur("data/jaringan/jalan-osm.json");
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(doc) + "\n");
  console.log(`${doc.metadata.jumlah_ruas} ruas, ${doc.metadata.jumlah_simpul} simpul, ${j.desa_osm.length} desa OSM, pusat: ${j.pusat.map((x) => x.nama).join(", ")}`);
  if (hilang.length) console.warn(`peringatan: ibu kota tidak ditemukan di OSM: ${hilang.join(", ")}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  utama().catch((e) => { console.error(e.message); process.exit(1); });
}
