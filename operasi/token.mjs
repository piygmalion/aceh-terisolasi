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
  tandaNetral: "#3f4a5c", // contoh bentuk di legenda, tanpa keadaan
  // garis di peta (rute, koridor, citra)
  ruteDesa: "#facc15",
  ruteMemutar: "#f97316",
  koridor: "#2563eb",
  dugaan: "#b45309",
  citra: "#0f766e",
  // kategori mode Analisis (isian batas desa); lib/kawasan.mjs
  analisisPutus: "#c8102e",
  analisisSatuJalur: "#7c3aed",
  analisisJauh: "#9a3412",
  analisisCelah: "#64748b",
  analisisMemutar: "#ea580c",
  analisisDilaporkan: "#e11d48",
  analisisTanpaModel: "#94a3b8",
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
  // tema Gelap (kerja malam): permukaan panel dan teks di atasnya; dipetakan di gaya.css body.tema-gelap
  malamLatar: "#0b1324",
  malamPermukaan: "#17223a",
  malamSorot: "#243352",
  malamGaris: "#33435f",
  malamTeks: "#eef2f8",
  malamTeksLemah: "#b8c4d6",
  malamTautan: "#9cc2ff",
  malamBahaya: "#ff9a9a",
  malamSiaga: "#ffb877",
  malamLuring: "#f8d06a",
};

/**
 * Warna tembus pandang (bayangan, lapisan gelap/terang). Hanya dipakai gaya.css; kunci camelCase =
 * variabel CSS kebab-case seperti WARNA. Diuji sama persis dengan :root.
 */
export const TEMBUS = {
  bayang: "0 4px 18px rgba(15, 23, 42, .18)",
  bayangTanda: "drop-shadow(0 1px 1.5px rgba(26, 34, 48, .45))",
  bayangLabel: "0 1px 4px rgba(26, 34, 48, .3)",
  bayangLabelKawasan: "0 1px 4px rgba(15, 23, 42, .3)",
  cahayaVideo: "rgba(167, 139, 250, .35)",
  lingkarVideo: "0 0 0 5px rgba(255, 255, 255, .18)",
  lingkarVideoSorot: "0 0 0 7px rgba(255, 255, 255, .24)",
  latarDurasi: "rgba(0, 0, 0, .55)",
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
