#!/usr/bin/env node
// Ambil prakiraan BMKG untuk setiap adm4 yang dibutuhkan daerah terisolasi
// dan kabupaten fokus, lalu simpan ke data/peringatan/prakiraan-bmkg.json.
// BMKG sering menolak IP server cloud; bila semua gagal, skrip keluar dengan kode 1.
import { URL_PRAKIRAAN, uraiPrakiraan } from "../lib/bmkg.mjs";
import { bacaJson, tulisJson } from "../lib/berkas.mjs";
import { KABUPATEN_FOKUS, pilihAdm4 } from "../lib/peringatan.mjs";
import { slugKabupaten } from "../lib/wilayah.mjs";

const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ambilSatu(adm4, fetchFn = fetch) {
  const res = await fetchFn(`${URL_PRAKIRAAN}?adm4=${encodeURIComponent(adm4)}`, {
    headers: { accept: "application/json", "user-agent": "aceh-terisolasi/0.1" },
    signal: AbortSignal.timeout(20_000),
  });
  const teks = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (/^\s*</.test(teks)) throw new Error("Respons HTML (kemungkinan tantangan Cloudflare), bukan JSON BMKG");
  const urai = uraiPrakiraan(JSON.parse(teks));
  return { status: "ok", ...urai };
}

export async function daftarAdm4() {
  const kab = await bacaJson("data/rujukan/kabupaten.json");
  const areas = await bacaJson("data/daerah-terisolasi.geojson", { features: [] });
  const idx = new Map(kab.kabupaten_kota.map((k) => [k.slug, k]));
  const set = new Set(KABUPATEN_FOKUS.map((s) => idx.get(s).adm4_perwakilan));
  for (const f of areas.features ?? []) {
    const k = idx.get(slugKabupaten(f.properties?.kabupaten));
    const { adm4 } = pilihAdm4(f.properties, k);
    if (adm4) set.add(adm4);
  }
  return [...set].sort();
}

async function utama() {
  const kode = await daftarAdm4();
  const hasil = {};
  let berhasil = 0;
  for (const adm4 of kode) {
    try {
      hasil[adm4] = await ambilSatu(adm4);
      berhasil++;
      console.log(`ok    ${adm4} (${hasil[adm4].slot.length} slot)`);
    } catch (e) {
      hasil[adm4] = { status: "gagal", galat: e.message };
      console.error(`gagal ${adm4}: ${e.message}`);
    }
    await jeda(1100); // BMKG membatasi ±60 permintaan/menit per IP
  }
  await tulisJson("data/peringatan/prakiraan-bmkg.json", {
    metadata: {
      sumber: "BMKG, prakiraan cuaca publik per desa (api.bmkg.go.id/publik/prakiraan-cuaca)",
      diambil_pada: new Date().toISOString(),
      berhasil,
      total: kode.length,
    },
    hasil,
  });
  console.log(`${berhasil}/${kode.length} adm4 berhasil`);
  if (berhasil === 0) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) await utama();
