// Token sistem desain peta operasi: satu tempat untuk warna, ukuran, dan lapisan tumpukan.
// tanda.mjs, app.js, dan istilah.mjs mengambil nilai dari sini. gaya.css menulis nilai yang sama
// sebagai variabel CSS di :root (agar halaman berwarna sebelum JavaScript berjalan);
// test/token.test.mjs memastikan keduanya tidak pernah berbeda dan kontras teksnya cukup.
// Lihat docs/sistem-desain.md.

/** Warna. Kunci camelCase = variabel CSS kebab-case (aksesTerputus → --akses-terputus). */
export const WARNA = {
  // merek "Sunset–Adventure", dua warna dominan: navy untuk bingkai (kepala, bilah mode, pilihan aktif), jingga hanya untuk satu aksi utama per layar.
  // Jingga tidak pernah dipakai di peta, garis tepi, atau teks agar tidak terbaca sebagai tingkat hujan Siaga.
  // Amber #faba00 dari papan warna pemilik sengaja tidak jadi warna merek: ia dipakai untuk Waspada/Terbatas.
  sunset: "#fe7f2d",
  sunsetTua: "#e6771e",
  adventure: "#233d4d",
  noir: "#262626",
  // netral (abu kebiruan, turunan Adventure)
  tinta: "#14242e",
  tintaTanda: "#1a2230",
  teksBaris: "#2f4553",
  abu: "#4b5f6b",
  tepiAbu: "#8ea0aa",
  tepi: "#c5d0d6",
  garis: "#dfe6ea",
  sorot: "#edf1f3",
  latar: "#f4f7f8",
  kertas: "#ffffff",
  hitam: "#000000",
  latarPeta: "#dde5ea",
  latarTanpaDasar: "#e6ecef",
  tautan: "#233d4d",
  fokus: "#233d4d",
  fokusGelap: "#fe7f2d",
  luring: "#92400e",
  // keadaan jalan (status akses)
  aksesTerputus: "#c8102e",
  aksesTerbatas: "#faba00",
  aksesBelum: "#6b7280",
  aksesPulih: "#0f7a55",
  // tingkat hujan (turunan prakiraan BMKG)
  hujanAwas: "#7f1d1d",
  hujanSiaga: "#c2410c",
  hujanWaspada: "#faba00",
  hujanNormal: "#0f7a55",
  hujanBelum: "#9ca3af",
  // jenis tanda
  fasilitas: "#1d4e9e",
  laporan: "#6d28d9",
  laporanMuda: "#ddd6fe",
  layarVideo: "#1f1235",
  medsos: "#0e7490", // kabar media sosial (belum diverifikasi): sian, beda dari ungu laporan warga dan warna keadaan jalan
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
  nadaInfo: "#233d4d",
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
  malamLatar: "#0e1b23",
  malamPermukaan: "#172a35",
  malamSorot: "#233d4d",
  malamGaris: "#345262",
  malamTeks: "#eef3f6",
  malamTeksLemah: "#b3c4ce",
  malamTautan: "#dbe5ec",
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
  bayangLabel: "0 1px 4px rgba(26, 34, 48, .3)",
  bayangLabelKawasan: "0 1px 4px rgba(15, 23, 42, .3)",
  cahayaVideo: "rgba(167, 139, 250, .35)",
  lingkarVideo: "0 0 0 5px rgba(255, 255, 255, .18)",
  lingkarVideoSorot: "0 0 0 7px rgba(255, 255, 255, .24)",
  latarDurasi: "rgba(0, 0, 0, .55)",
  // pop-up pembuka: selubung navy di atas citra satelit, makin pekat ke bawah agar teks terbaca
  selubungPembuka: "linear-gradient(180deg, rgba(14, 27, 35, .5) 0%, rgba(14, 27, 35, .74) 50%, rgba(14, 27, 35, .94) 100%)",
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
