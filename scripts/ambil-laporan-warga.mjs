// Ambil laporan warga yang sudah disaring dari The Drying Memories dan tulis data/laporan-warga.geojson.
// Dijalankan workflow "Laporan warga" (tiap 7 jam, dan langsung saat tim menekan "Tampilkan").
// Rancangan: docs/rancangan-unggah-laporan-warga.md
import { bacaJson, tulisJson } from "../lib/berkas.mjs";
import { bolehTimpaLaporan, saringLaporanWarga } from "../lib/operasi.mjs";

const URL_EKSPOR = process.env.LAPORAN_URL || "https://thedryingmemories.id/api/laporan/publik";
const BERKAS = "data/laporan-warga.geojson";

async function ambil() {
  let galat;
  for (let coba = 1; coba <= 3; coba++) {
    try {
      const res = await fetch(URL_EKSPOR, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      galat = e;
      console.warn(`Percobaan ${coba} gagal: ${e.message}`);
      await new Promise((r) => setTimeout(r, coba * 5000));
    }
  }
  throw galat;
}

let ekspor;
try {
  ekspor = await ambil();
} catch (e) {
  // Situs TDM belum terjangkau: pertahankan berkas lama, jangan gagalkan workflow terjadwal.
  console.log(`::warning::Laporan warga tidak terambil dari ${URL_EKSPOR}: ${e.message}. Berkas lama dipertahankan.`);
  process.exit(0);
}
const [areas, lama] = await Promise.all([bacaJson("data/daerah-terisolasi.geojson"), bacaJson(BERKAS, null)]);
const idArea = new Set(areas.features.map((f) => f.properties.id));
const { sah, dibuang } = saringLaporanWarga(ekspor, { idArea });
for (const d of dibuang) console.warn(`Dibuang ${d.id ?? "(tanpa id)"}: ${d.galat.join("; ")}`);

const izin = bolehTimpaLaporan(lama?.features?.length ?? 0, sah.length, { izinkanKosong: process.env.IZINKAN_KOSONG === "true" });
if (!izin.boleh) {
  console.log(`::warning::${izin.alasan}`);
  process.exit(0);
}

// Urutkan agar berkas tidak berubah bila isi sama.
sah.sort((a, b) => String(b.properties.waktu_kejadian).localeCompare(String(a.properties.waktu_kejadian)) || String(a.properties.id).localeCompare(String(b.properties.id)));

const samaIsi = lama && JSON.stringify(lama.features) === JSON.stringify(sah);
await tulisJson(BERKAS, {
  type: "FeatureCollection",
  metadata: {
    judul: "Laporan kondisi dari warga",
    catatan: "Dari warga untuk warga lewat The Drying Memories (thedryingmemories.id/lapor). Tampil setelah disaring tim; garis putus-putus berarti belum diverifikasi. Skema: docs/skema-laporan-warga.md",
    sumber: URL_EKSPOR,
    diperbarui: samaIsi ? lama.metadata?.diperbarui ?? null : new Date().toISOString(),
    // Waktu tarikan terakhir yang berhasil, berubah tiap tarikan. Dipakai gerbang jadwal 7 jam.
    diperiksa_pada: new Date().toISOString(),
    dibuang_validasi: dibuang.length,
  },
  features: sah,
});
console.log(`${sah.length} laporan sah, ${dibuang.length} dibuang${samaIsi ? ", isi tidak berubah" : ""}.`);
