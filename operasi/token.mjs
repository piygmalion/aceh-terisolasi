// Token sistem desain peta operasi: satu tempat untuk warna, ukuran, dan lapisan tumpukan.
// tanda.mjs, app.js, dan istilah.mjs mengambil nilai dari sini. gaya.css menulis nilai yang sama
// sebagai variabel CSS di :root (agar halaman berwarna sebelum JavaScript berjalan);
// test/token.test.mjs memastikan keduanya tidak pernah berbeda dan kontras teksnya cukup.
// Lihat docs/sistem-desain.md.

/** Warna. Kunci camelCase = variabel CSS kebab-case (aksesTerputus → --akses-terputus). */
export const WARNA = {
  // netral
  tinta: "#0f172a",
  tintaTanda: "#1a2230",
  teksBaris: "#334155",
  abu: "#475569",
  tepiAbu: "#94a3b8",
  tepi: "#cbd5e1",
  garis: "#e2e8f0",
  sorot: "#f1f5f9",
  latar: "#f8fafc",
  kertas: "#ffffff",
  hitam: "#000000",
  latarPeta: "#dfe7ef",
  latarTanpaDasar: "#e8eef3",
  tautan: "#1d4ed8",
  fokus: "#f59e0b",
  fokusGelap: "#facc15",
  luring: "#92400e",
  // keadaan jalan (status akses)
  aksesTerputus: "#c8102e",
  aksesTerbatas: "#f2a900",
  aksesBelum: "#6b7280",
  aksesPulih: "#0f7a55",
  // tingkat hujan (turunan prakiraan BMKG)
  hujanAwas: "#7f1d1d",
  hujanSiaga: "#c2410c",
  hujanWaspada: "#f2a900",
  hujanNormal: "#0f7a55",
  hujanBelum: "#9ca3af",
  // jenis tanda
  fasilitas: "#1d4e9e",
  laporan: "#6d28d9",
  laporanMuda: "#ddd6fe",
  layarVideo: "#1f1235",
  kritis: "#7c3aed",
  yakinSedang: "#ea580c",
  // nada angka ringkas (nol selalu netral)
  nadaBahaya: "#c8102e",
  nadaSiaga: "#9a3412",
  nadaInfo: "#1d4e9e",
  nadaNetral: "#475569",
  // latar lembut kotak penjelasan
  tintMerah: "#fef2f2",
  tintOranye: "#fff7ed",
  tintKuning: "#fefce8",
  tintHijau: "#f0fdf4",
  tintUngu: "#f5f3ff",
  tepiMerah: "#b91c1c",
  tepiOranye: "#c2410c",
  tepiKuning: "#a16207",
  tepiHijau: "#15803d",
};

/** Ukuran dalam piksel. */
export const UKURAN = {
  sentuh: 44, // target sentuh minimum (WCAG 2.5.5 / pedoman Apple & Android)
  tandaDesaLebar: 30,
  tandaDesaTinggi: 40,
  tandaRuas: 32,
  tandaKelompok: 34,
  radiusKelompok: 30, // sedikit di bawah lebar tanda: hanya tanda yang benar-benar bertumpuk yang digabung
  radiusKelompokPonsel: 40, // ponsel: jari lebih besar dari kursor, gelembung tidak boleh bersinggungan
  zoomRinci: 11, // dari zoom ini nama tempat dan fasilitas umum tampil, dan penanda tidak digabung
  lebarLayarLebar: 800, // batas ponsel / layar lebar
};

/** Teks di atas warna isi tanda/lencana: putih atau tinta, mana yang kontrasnya cukup. */
export const ISI = {
  aksesTerputus: WARNA.kertas,
  aksesTerbatas: WARNA.tintaTanda,
  aksesBelum: WARNA.kertas,
  aksesPulih: WARNA.kertas,
  hujanAwas: WARNA.kertas,
  hujanSiaga: WARNA.kertas,
  hujanWaspada: WARNA.tintaTanda,
  hujanNormal: WARNA.kertas,
  hujanBelum: WARNA.tintaTanda,
};

export const namaCss = (kunci) => `--${kunci.replace(/[A-Z]/g, (h) => `-${h.toLowerCase()}`)}`;
