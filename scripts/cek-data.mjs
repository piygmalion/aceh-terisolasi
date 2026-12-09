#!/usr/bin/env node
import { bacaJson } from "../lib/berkas.mjs";
import { validasiKebutuhan } from "../lib/kebutuhan.mjs";

export async function cekData() {
  const [doc, kab, areas] = await Promise.all([
    bacaJson("data/kebutuhan-bantuan.json"),
    bacaJson("data/rujukan/kabupaten.json"),
    bacaJson("data/daerah-terisolasi.geojson", { features: [] }),
  ]);
  return validasiKebutuhan(doc, {
    idArea: new Set((areas.features ?? []).map((f) => f.properties?.id)),
    slugKab: new Set(kab.kabupaten_kota.map((k) => k.slug)),
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { galat, peringatan } = await cekData();
  peringatan.forEach((p) => console.warn("peringatan:", p));
  galat.forEach((g) => console.error("galat:", g));
  console.log(`${galat.length} galat, ${peringatan.length} peringatan`);
  if (galat.length) process.exit(1);
}
