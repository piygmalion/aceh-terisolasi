#!/usr/bin/env node
import { bacaJson } from "../lib/berkas.mjs";
import { validasiKebutuhan } from "../lib/kebutuhan.mjs";
import { validasiBangunan, validasiPenduduk } from "../lib/bangunan.mjs";

export async function cekData() {
  const [doc, kab, areas, bangunan, penduduk] = await Promise.all([
    bacaJson("data/kebutuhan-bantuan.json"),
    bacaJson("data/rujukan/kabupaten.json"),
    bacaJson("data/daerah-terisolasi.geojson", { features: [] }),
    bacaJson("data/bangunan-publik.geojson", null),
    bacaJson("data/penduduk-terisolasi.json", null),
  ]);
  const idArea = new Set((areas.features ?? []).map((f) => f.properties?.id));
  const hasil = validasiKebutuhan(doc, {
    idArea,
    slugKab: new Set(kab.kabupaten_kota.map((k) => k.slug)),
  });
  if (bangunan) hasil.galat.push(...validasiBangunan(bangunan, idArea));
  if (penduduk) hasil.galat.push(...validasiPenduduk(penduduk, idArea));
  return hasil;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { galat, peringatan } = await cekData();
  peringatan.forEach((p) => console.warn("peringatan:", p));
  galat.forEach((g) => console.error("galat:", g));
  console.log(`${galat.length} galat, ${peringatan.length} peringatan`);
  if (galat.length) process.exit(1);
}
