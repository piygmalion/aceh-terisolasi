#!/usr/bin/env node
import { bacaJson } from "../lib/berkas.mjs";
import { validasiKebutuhan } from "../lib/kebutuhan.mjs";
import { validasiBangunan, validasiPenduduk } from "../lib/bangunan.mjs";
import { validasiLaporanWarga } from "../lib/operasi.mjs";

export async function cekData() {
  const [doc, kab, areas, laporan, bangunan, penduduk] = await Promise.all([
    bacaJson("data/kebutuhan-bantuan.json"),
    bacaJson("data/rujukan/kabupaten.json"),
    bacaJson("data/daerah-terisolasi.geojson", { features: [] }),
    bacaJson("data/laporan-warga.geojson", null),
    bacaJson("data/bangunan-publik.geojson", null),
    bacaJson("data/penduduk-terisolasi.json", null),
  ]);
  const idArea = new Set((areas.features ?? []).map((f) => f.properties?.id));
  const hasil = validasiKebutuhan(doc, { idArea, slugKab: new Set(kab.kabupaten_kota.map((k) => k.slug)) });
  if (laporan) hasil.galat.push(...validasiLaporanWarga(laporan, { idArea }).map((g) => `laporan-warga: ${g}`));
  if (bangunan) hasil.galat.push(...validasiBangunan(bangunan, idArea).map((g) => `bangunan-publik: ${g}`));
  if (penduduk) hasil.galat.push(...validasiPenduduk(penduduk, idArea).map((g) => `penduduk-terisolasi: ${g}`));
  return hasil;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { galat, peringatan } = await cekData();
  peringatan.forEach((p) => console.warn("peringatan:", p));
  galat.forEach((g) => console.error("galat:", g));
  console.log(`${galat.length} galat, ${peringatan.length} peringatan`);
  if (galat.length) process.exit(1);
}
