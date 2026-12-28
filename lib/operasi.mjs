// Penggabung data untuk halaman peta operasi (index.html).
// Fungsi murni: tidak membaca berkas dan tidak menyentuh DOM, jadi bisa diuji di Node
// dan dipakai langsung di peramban.
//
// Prinsip: tidak ada angka yang dikarang. Kolom yang datanya belum ada diberi null,
// dan halaman menampilkannya sebagai "belum ada data", bukan nol.

import { TINGKAT } from "./bmkg.mjs";
import { slugKabupaten } from "./wilayah.mjs";
import { pilihJiwa, jiwaBaris, teksJiwa, perluCekUlang } from "./tampilan.mjs";

export const URUT_TINGKAT = ["tidak_tersedia", ...TINGKAT]; // indeks lebih besar = lebih berat
const URUT_AKSES = ["pulih", "belum_diketahui", "terbatas", "terputus"];

export const VERIFIKASI = {
  belum_diverifikasi: "Belum diverifikasi",
  terverifikasi: "Terverifikasi",
  ditolak: "Ditolak",
};

const indeks = (daftar, kunci) => {
  const m = new Map();
  for (const x of daftar ?? []) {
    const k = kunci(x);
    if (k == null) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
};

/**
 * Satu baris per daerah di daerah-terisolasi.geojson, berisi semua yang diketahui tentangnya.
 * Semua masukan selain `areas` boleh null (berkas belum ada).
 *
 * - peringatanPerArea: keluaran bangunPeringatan().perArea
 * - kebutuhan: isi data/kebutuhan-bantuan.json
 * - jaringan: isi data/jaringan/hasil-analisis.json
 * - bangunan: isi data/bangunan-publik.geojson
 * - penduduk: isi data/penduduk-terisolasi.json
 * - laporan: isi data/laporan-warga.geojson
 */
export function gabungkanArea({ areas, peringatanPerArea, kebutuhan, jaringan, bangunan, penduduk, laporan, nowMs = null }) {
  const pIdx = new Map((peringatanPerArea ?? []).map((a) => [a.id, a]));
  const kIdx = indeks(kebutuhan?.kebutuhan, (k) => (k.target?.tingkat === "area" ? k.target.id : null));
  const jIdx = new Map((jaringan?.desa ?? []).map((d) => [d.id, d]));
  const bIdx = indeks(bangunan?.features, (f) => f.properties?.area_id ?? null);
  const pdIdx = new Map((penduduk?.area ?? []).map((p) => [p.area_id, p]));
  // Laporan yang ditolak tim tidak tampil di mana pun (docs/skema-laporan-warga.md), termasuk panel desa.
  const lIdx = indeks(laporan?.features, (f) => (f.properties?.status_verifikasi === "ditolak" ? null : f.properties?.area_id ?? null));

  // Ruas yang membuka desa ini bila dibuka (dari analisis jaringan).
  const pembuka = new Map();
  for (const p of jaringan?.potongan ?? []) {
    for (const id of p.desa_pulih_bila_dibuka ?? []) {
      if (!pembuka.has(id)) pembuka.set(id, []);
      pembuka.get(id).push({ id: p.id, nama: p.nama, jenis: p.jenis });
    }
  }

  return (areas?.features ?? [])
    .filter((f) => f?.geometry?.type === "Point" && f.properties?.id)
    .map((f) => {
      const p = f.properties;
      const w = pIdx.get(p.id);
      const kb = kIdx.get(p.id) ?? [];
      const pd = pdIdx.get(p.id) ?? null;
      const bg = bIdx.get(p.id) ?? [];
      const lp = lIdx.get(p.id) ?? [];
      return {
        id: p.id,
        nama: p.nama ?? p.id,
        jenis: p.jenis ?? "desa",
        kabupaten: p.kabupaten ?? null,
        kabupaten_slug: slugKabupaten(p.kabupaten),
        kecamatan: p.kecamatan ?? null,
        koordinat: f.geometry.coordinates,
        presisi_lokasi: p.presisi_lokasi ?? null,
        status_akses: p.status_akses ?? "belum_diketahui",
        keterangan: p.keterangan ?? "",
        tanggal_kejadian: p.tanggal_kejadian ?? null,
        diperbarui: p.diperbarui ?? null,
        cek_ulang: perluCekUlang(p.diperbarui, "jalan", nowMs),
        sumber: Array.isArray(p.sumber) ? p.sumber : [],
        peringatan: w
          ? { tingkat: w.tingkat, alasan: w.alasan ?? [], status_cuaca: w.status_cuaca, prakiraan_dari: w.prakiraan_dari }
          : { tingkat: "tidak_tersedia", alasan: ["Peringatan belum dihitung"], status_cuaca: null, prakiraan_dari: null },
        kebutuhan: kb,
        jumlah_mendesak: kb.filter((k) => k.status === "mendesak").length,
        jumlah_mendesak_lama: kb.filter((k) => k.status === "mendesak" && perluCekUlang(k.diperbarui, "kebutuhan", nowMs)).length,
        jaringan: jIdx.get(p.id) ?? null,
        ruas_pembuka: pembuka.get(p.id) ?? [],
        penduduk: pd,
        warga: pilihJiwa(pd),
        bangunan_publik: bg.map((b) => b.properties),
        laporan_warga: lp.map((l) => l.properties),
      };
    });
}

/**
 * Urutan prioritas operasi. Bukan skor: dibandingkan berurutan, dan setiap
 * langkah bisa dijelaskan ke petugas.
 *  1. tingkat peringatan dini (awas > siaga > waspada > normal > belum tersedia)
 *  2. status akses (terputus > terbatas > belum diketahui > pulih)
 *  3. ada kebutuhan berstatus mendesak yang belum lewat ambang cek ulang (yang lama tetap tampil, tidak menaikkan urutan)
 *  4. jumlah jiwa (angka BPBD bila ada, kalau tidak estimasi; yang tidak punya data di belakang)
 *  5. jumlah bangunan publik tercatat
 *  6. nama (agar urutan stabil)
 */
const mendesakSegar = (r) => r.jumlah_mendesak - (r.jumlah_mendesak_lama ?? 0);

export function bandingkanPrioritas(a, b) {
  return (
    URUT_TINGKAT.indexOf(b.peringatan.tingkat) - URUT_TINGKAT.indexOf(a.peringatan.tingkat) ||
    URUT_AKSES.indexOf(b.status_akses) - URUT_AKSES.indexOf(a.status_akses) ||
    Number(mendesakSegar(b) > 0) - Number(mendesakSegar(a) > 0) ||
    (jiwaBaris(b) ?? -1) - (jiwaBaris(a) ?? -1) ||
    b.bangunan_publik.length - a.bangunan_publik.length ||
    String(a.nama).localeCompare(String(b.nama), "id")
  );
}

/** Kalimat pendek "mengapa di atas" untuk satu baris. */
export function alasanPrioritas(r) {
  const out = [];
  // Keadaan jalan tidak diulang di sini: sudah tampil sebagai lencana "Jalan terputus" di baris yang sama.
  if (r.peringatan.tingkat !== "tidak_tersedia" && r.peringatan.tingkat !== "normal") out.push(`hujan ${r.peringatan.tingkat}`);
  if (mendesakSegar(r)) out.push(`${mendesakSegar(r)} kebutuhan mendesak`);
  if (r.jumlah_mendesak_lama) out.push(`${r.jumlah_mendesak_lama} kebutuhan mendesak perlu cek ulang`);
  const w = r.warga !== undefined ? r.warga : pilihJiwa(r.penduduk ?? null);
  if (w) out.push(teksJiwa(w));
  if (r.bangunan_publik.length) out.push(`${r.bangunan_publik.length} bangunan publik`);
  if (r.jaringan?.penilaian === "terputus_menurut_model") out.push("terputus menurut model jalan");
  return out;
}

/**
 * Ringkasan angka untuk kepala halaman. Jiwa hanya dijumlah dari baris yang punya data,
 * dan desa yang aksesnya sudah pulih tidak ikut dihitung sebagai warga terisolasi.
 */
export function ringkas(baris) {
  const hit = (f) => baris.filter(f).length;
  const denganJiwa = baris.filter((r) => r.status_akses !== "pulih" && typeof jiwaBaris(r) === "number");
  return {
    total: baris.length,
    desa: hit((r) => r.jenis === "desa"),
    ruas: hit((r) => r.jenis !== "desa"),
    terputus: hit((r) => r.status_akses === "terputus"),
    desa_terputus: hit((r) => r.jenis === "desa" && r.status_akses === "terputus"),
    ruas_putus: hit((r) => r.jenis !== "desa" && r.status_akses === "terputus"),
    terbatas: hit((r) => r.status_akses === "terbatas"),
    ruas_terbatas: hit((r) => r.jenis !== "desa" && r.status_akses === "terbatas"),
    awas_siaga: hit((r) => r.peringatan.tingkat === "awas" || r.peringatan.tingkat === "siaga"),
    peringatan_tersedia: hit((r) => r.peringatan.tingkat !== "tidak_tersedia"),
    mendesak: hit((r) => r.jumlah_mendesak > 0),
    mendesak_lama: hit((r) => r.jumlah_mendesak > 0 && mendesakSegar(r) === 0),
    cek_ulang: hit((r) => r.cek_ulang),
    jiwa: denganJiwa.length ? denganJiwa.reduce((s, r) => s + jiwaBaris(r), 0) : null,
    jiwa_dari_area: denganJiwa.length,
    // berapa daerah yang angkanya masih perkiraan (penduduk terdaftar), agar total diberi "±"
    jiwa_perkiraan: denganJiwa.filter((r) => (r.warga !== undefined ? r.warga : pilihJiwa(r.penduduk ?? null))?.perkiraan).length,
    bangunan_publik: baris.reduce((s, r) => s + r.bangunan_publik.length, 0),
  };
}

// ---------------------------------------------------------------------------
// Laporan warga (fase berikutnya: diunggah lewat proyek The Drying Memories).
// Halaman hanya membaca data/laporan-warga.geojson; pengunggahan belum dibangun.
// Skema lengkap: docs/skema-laporan-warga.md

export const KATEGORI_LAPORAN = {
  akses: "Akses jalan atau jembatan",
  banjir_longsor: "Banjir atau longsor",
  kebutuhan: "Kebutuhan warga",
  bangunan: "Kerusakan bangunan",
  kesehatan: "Kesehatan",
  lainnya: "Lainnya",
};

const POLA_TELP = /(\+?62|\b0)8\d{7,11}\b/;
const POLA_NIK = /\b\d{16}\b/;
const POLA_EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
/**
 * Rapatkan angka yang dipisah spasi, titik, atau strip ("0812 3456-7890" -> "081234567890"),
 * agar nomor telepon dan NIK yang ditulis seperti biasa tetap tertangkap.
 * Aturan yang sama ada di thedryingmemories/lib/data-pribadi.ts; ubah keduanya bersamaan.
 */
// Tanpa lookbehind: modul ini juga dimuat peta di browser, dan Safari lama (<16.4) menolak lookbehind.
export const rapatkanAngka = (teks) => String(teks).replace(/(\d)[\s.\-]+(?=\d)/g, "$1");
const adaDataPribadi = (t) => POLA_TELP.test(rapatkanAngka(t)) || POLA_NIK.test(rapatkanAngka(t)) || POLA_EMAIL.test(t);
const MAKS_URAIAN = 1000;
// Kolom docs/skema-laporan-warga.md; kolom lain dibuang saringLaporanWarga().
const KOLOM_LAPORAN = new Set(["id", "kategori", "uraian", "waktu_kejadian", "waktu_lapor", "status_verifikasi", "sumber", "area_id", "foto", "video", "video_durasi", "diverifikasi_oleh"]);
// Koordinat laporan dibulatkan ke 3 desimal (±110 m) agar tidak menunjuk rumah.
const lebihDari3Desimal = (x) => Math.abs(x * 1000 - Math.round(x * 1000)) > 1e-6;
const daftarHttps = (v) => Array.isArray(v) && v.every((u) => typeof u === "string" && u.startsWith("https://"));
const TANGGAL_ISO = (s) => typeof s === "string" && !Number.isNaN(Date.parse(s));

/** Validasi satu FeatureCollection laporan warga. Kembalikan daftar galat (kosong = sah). */
export function validasiLaporanWarga(fc, { idArea = null } = {}) {
  const galat = [];
  if (!fc || fc.type !== "FeatureCollection" || !Array.isArray(fc.features)) {
    return ["laporan-warga.geojson harus FeatureCollection"];
  }
  const ids = new Set();
  fc.features.forEach((f, i) => {
    const p = f?.properties ?? {};
    const j = `features[${i}]${p.id ? ` (${p.id})` : ""}`;
    if (!p.id) galat.push(`${j}: id kosong`);
    else if (ids.has(p.id)) galat.push(`${j}: id ganda`);
    else ids.add(p.id);
    const c = f?.geometry?.coordinates;
    if (f?.geometry?.type !== "Point" || !Array.isArray(c) || c.length < 2 || !c.every(Number.isFinite)) {
      galat.push(`${j}: geometri harus Point [lng, lat]`);
    } else if (c[0] < 94 || c[0] > 99 || c[1] < 1.5 || c[1] > 6.5) {
      galat.push(`${j}: koordinat di luar Aceh`);
    } else if (lebihDari3Desimal(c[0]) || lebihDari3Desimal(c[1])) {
      galat.push(`${j}: koordinat harus dibulatkan ke 3 desimal (±110 m)`);
    }
    if (!(p.kategori in KATEGORI_LAPORAN)) galat.push(`${j}: kategori tidak dikenal (${p.kategori})`);
    if (!(p.status_verifikasi in VERIFIKASI)) galat.push(`${j}: status_verifikasi tidak dikenal (${p.status_verifikasi})`);
    if (typeof p.uraian !== "string" || p.uraian.trim().length < 5) galat.push(`${j}: uraian terlalu pendek`);
    else if (p.uraian.length > MAKS_URAIAN) galat.push(`${j}: uraian lebih dari ${MAKS_URAIAN} huruf`);
    else if (POLA_TELP.test(rapatkanAngka(p.uraian))) galat.push(`${j}: uraian memuat nomor telepon; hapus data pribadi`);
    else if (POLA_NIK.test(rapatkanAngka(p.uraian))) galat.push(`${j}: uraian memuat angka 16 digit (NIK?); hapus data pribadi`);
    else if (POLA_EMAIL.test(p.uraian)) galat.push(`${j}: uraian memuat alamat email; hapus data pribadi`);
    if (!TANGGAL_ISO(p.waktu_kejadian)) galat.push(`${j}: waktu_kejadian harus tanggal ISO`);
    if (!TANGGAL_ISO(p.waktu_lapor)) galat.push(`${j}: waktu_lapor harus tanggal ISO`);
    if (!p.sumber?.nama) galat.push(`${j}: sumber.nama wajib (mis. "The Drying Memories")`);
    else if (adaDataPribadi(p.sumber.nama)) galat.push(`${j}: sumber.nama memuat nomor telepon, NIK, atau email; hapus data pribadi`);
    for (const k of ["nama_pelapor", "telepon", "email", "nik"]) {
      if (p[k] != null) galat.push(`${j}: kolom ${k} tidak boleh ada di data publik`);
    }
    if (p.foto != null && !daftarHttps(p.foto)) galat.push(`${j}: foto harus daftar URL https`);
    if (p.video != null && !daftarHttps(p.video)) galat.push(`${j}: video harus daftar URL https`);
    if (p.video_durasi != null && (!Array.isArray(p.video_durasi) || !Array.isArray(p.video) || p.video_durasi.length !== p.video.length
      || p.video_durasi.some((d) => d !== null && !(Number.isFinite(d) && d > 0 && d < 36000)))) {
      galat.push(`${j}: video_durasi harus daftar detik (atau null) sepanjang daftar video`);
    }
    if (p.area_id != null && idArea && !idArea.has(p.area_id)) {
      galat.push(`${j}: area_id ${p.area_id} tidak ada di daerah-terisolasi.geojson`);
    }
  });
  return galat;
}

/**
 * Saring ekspor laporan dari The Drying Memories: laporan yang sah disimpan, yang melanggar dibuang
 * (bukan menggagalkan semuanya), agar satu laporan bermasalah tidak menahan laporan lain.
 */
export function saringLaporanWarga(fc, { idArea = null } = {}) {
  if (!fc || fc.type !== "FeatureCollection" || !Array.isArray(fc.features)) {
    return { sah: [], dibuang: [{ id: null, galat: ["ekspor bukan FeatureCollection"] }] };
  }
  const sah = [], dibuang = [], ids = new Set();
  for (const f of fc.features) {
    const id = f?.properties?.id ?? null;
    const galat = validasiLaporanWarga({ type: "FeatureCollection", features: [f] }, { idArea });
    if (id && ids.has(id)) galat.push("id ganda");
    if (galat.length) dibuang.push({ id, galat });
    else {
      ids.add(id);
      // Berkas ini publik: hanya kolom skema yang ikut, agar kolom baru dari ekspor (mis. kontak pelapor) tidak terbit diam-diam.
      const p = Object.fromEntries(Object.entries(f.properties).filter(([k]) => KOLOM_LAPORAN.has(k)));
      p.sumber = { nama: p.sumber.nama, ...(p.sumber.url != null && { url: p.sumber.url }) };
      sah.push({ type: "Feature", geometry: { type: "Point", coordinates: f.geometry.coordinates.slice(0, 2) }, properties: p });
    }
  }
  return { sah, dibuang };
}

/**
 * Boleh menimpa berkas laporan lama dengan hasil tarikan baru? Bila tarikan baru kosong padahal
 * berkas lama berisi, kemungkinan besar ekspor sedang rusak (mis. Supabase tidak tersambung),
 * bukan tim menurunkan semua laporan. Tolak, kecuali dijalankan dengan izin eksplisit.
 */
export function bolehTimpaLaporan(jumlahLama, jumlahBaru, { izinkanKosong = false } = {}) {
  if (jumlahBaru > 0 || izinkanKosong || !jumlahLama) return { boleh: true };
  return {
    boleh: false,
    alasan: `Tarikan baru kosong padahal ada ${jumlahLama} laporan di peta. Berkas lama dipertahankan. `
      + "Bila tim memang menurunkan semua laporan, jalankan workflow \"Laporan warga\" secara manual dengan izinkan_kosong dicentang.",
  };
}
