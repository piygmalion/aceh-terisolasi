#!/usr/bin/env node
// Hitung desa yang terputus dari ibu kota kabupaten menurut graf jalan OSM
// setelah ruas/jembatan yang dilaporkan putus dihapus.
// Keluaran: data/jaringan/hasil-analisis.json dan data/jaringan/RINGKASAN.md
import { writeFile } from "node:fs/promises";
import { bacaJson, tulisJson, jalur } from "../lib/berkas.mjs";
import { analisisJaringan, ringkasanMarkdown, petaDarurat } from "../lib/jaringan.mjs";

export async function jalankan() {
  const jaringan = await bacaJson("data/jaringan/jalan-osm.json", null);
  if (!jaringan) throw new Error("data/jaringan/jalan-osm.json belum ada. Jalankan npm run ambil:jalan dulu.");
  const [areas, manual] = await Promise.all([
    bacaJson("data/daerah-terisolasi.geojson", { features: [] }),
    bacaJson("data/jaringan/potong-manual.json", { potongan: {} }),
  ]);
  const { lapisan, ...hasil } = analisisJaringan({ jaringan, fitur: areas.features ?? [], manual: manual.potongan ?? {} });
  const meta = { dibuat: new Date().toISOString(), osm_diambil: jaringan.metadata?.diambil_pada ?? null };
  await tulisJson("data/jaringan/hasil-analisis.json", {
    metadata: {
      ...meta,
      sumber_jalan: jaringan.metadata?.sumber ?? "OpenStreetMap",
      lisensi_jalan: jaringan.metadata?.lisensi ?? "ODbL",
      sumber_laporan: "data/daerah-terisolasi.geojson",
      catatan: "Model bantu. Status resmi mengikuti BPBD. Lihat docs/metodologi-jaringan.md.",
    },
    ...hasil,
  });
  await writeFile(jalur("data/jaringan/RINGKASAN.md"), ringkasanMarkdown(hasil, meta));
  // Lapisan untuk peta operasi (ringan; tanpa indentasi).
  await writeFile(
    jalur("data/jaringan/lapisan-peta.geojson"),
    JSON.stringify({ ...lapisan, metadata: { ...meta, lisensi: "Geometri jalan © kontributor OpenStreetMap, ODbL" } }) + "\n",
  );
  // Peta dasar darurat: latar jalan milik situs saat ubin peta tidak ada (luring, Hemat data).
  await writeFile(
    jalur("data/jaringan/peta-darurat.geojson"),
    JSON.stringify({ ...petaDarurat(jaringan), metadata: { osm_diambil: meta.osm_diambil, lisensi: "Geometri jalan © kontributor OpenStreetMap, ODbL" } }) + "\n",
  );
  return hasil;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  jalankan()
    .then((h) => console.log(JSON.stringify(h.ringkasan, null, 2)))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
