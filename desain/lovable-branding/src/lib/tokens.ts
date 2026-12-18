export type Token = {
  nama: string;
  terang: string;
  gelap?: string;
  peran: string;
};

export type KelompokToken = { judul: string; catatan?: string; token: Token[] };

export const KELOMPOK_TOKEN: KelompokToken[] = [
  {
    judul: "Dominan",
    catatan: "Navy membingkai, jingga hanya untuk satu aksi utama per layar.",
    token: [
      { nama: "--at-navy", terang: "#233D4D", peran: "Bingkai: kepala situs, bilah mode" },
      { nama: "--at-navy-teks", terang: "#FFFFFF", peran: "Teks di atas navy" },
      { nama: "--at-navy-redup", terang: "#C9D6DD", peran: "Teks sekunder di atas navy" },
      { nama: "--at-jingga", terang: "#FE7F2D", peran: "Isian satu aksi utama per layar" },
      { nama: "--at-jingga-hover", terang: "#E6771E", peran: "Aksi utama saat disorot/ditekan" },
      { nama: "--at-jingga-teks", terang: "#262626", peran: "Teks di atas jingga (bukan putih)" },
    ],
  },
  {
    judul: "Netral",
    token: [
      { nama: "--at-teks", terang: "#14242E", gelap: "#EAF0F3", peran: "Teks utama" },
      { nama: "--at-abu", terang: "#4B5F6B", gelap: "#AEBCC4", peran: "Teks sekunder, tepi kendali isian" },
      { nama: "--at-tepi", terang: "#C5D0D6", gelap: "#3A4F5C", peran: "Garis tepi kartu dan pemisah" },
      { nama: "--at-latar", terang: "#F4F7F8", gelap: "#0F1A20", peran: "Latar halaman, ubin angka" },
      { nama: "--at-kertas", terang: "#FFFFFF", gelap: "#17272F", peran: "Permukaan kartu dan panel" },
      { nama: "--at-aktif", terang: "#233D4D", gelap: "#D5E3EA", peran: "Isian pilihan aktif" },
      { nama: "--at-aktif-teks", terang: "#FFFFFF", gelap: "#14242E", peran: "Teks pilihan aktif" },
      { nama: "--at-fokus", terang: "#233D4D", gelap: "#EAF0F3", peran: "Cincin fokus keyboard (3px)" },
    ],
  },
  {
    judul: "Keadaan jalan",
    catatan: "Tetap, sama di tema terang dan gelap.",
    token: [
      { nama: "--at-terputus", terang: "#C8102E", peran: "Terputus" },
      { nama: "--at-terbatas", terang: "#FABA00", peran: "Terbatas (teks #262626)" },
      { nama: "--at-belum", terang: "#6B7280", peran: "Belum diketahui" },
      { nama: "--at-pulih", terang: "#0F7A55", peran: "Pulih" },
    ],
  },
  {
    judul: "Tingkat hujan",
    catatan: "Tetap, sama di tema terang dan gelap.",
    token: [
      { nama: "--at-hujan-awas", terang: "#7F1D1D", peran: "Hujan Awas" },
      { nama: "--at-hujan-siaga", terang: "#C2410C", peran: "Hujan Siaga" },
      { nama: "--at-hujan-waspada", terang: "#FABA00", peran: "Hujan Waspada (teks #262626)" },
      { nama: "--at-hujan-normal", terang: "#0F7A55", peran: "Hujan Normal" },
    ],
  },
  {
    judul: "Lapisan",
    catatan: "Tetap, sama di tema terang dan gelap.",
    token: [
      { nama: "--at-laporan", terang: "#6D28D9", peran: "Laporan warga" },
      { nama: "--at-medsos", terang: "#0E7490", peran: "Kabar medsos" },
      { nama: "--at-fasilitas", terang: "#1D4E9E", peran: "Fasilitas umum" },
    ],
  },
];

export const SEMUA_TOKEN: Token[] = KELOMPOK_TOKEN.flatMap((k) => k.token);

function kanal(nilai: number): number {
  const s = nilai / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminans(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * kanal((n >> 16) & 255) + 0.7152 * kanal((n >> 8) & 255) + 0.0722 * kanal(n & 255);
}

/** Rasio kontras WCAG antara dua warna hex. */
export function kontras(a: string, b: string): number {
  const la = luminans(a);
  const lb = luminans(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export type Pasangan = { nama: string; teks: string; latar: string; dilarang?: true };

export const PASANGAN_KONTRAS: Pasangan[] = [
  { nama: "Teks utama di latar", teks: "#14242E", latar: "#F4F7F8" },
  { nama: "Teks abu di latar", teks: "#4B5F6B", latar: "#F4F7F8" },
  { nama: "Teks abu di kertas", teks: "#4B5F6B", latar: "#FFFFFF" },
  { nama: "Putih di navy", teks: "#FFFFFF", latar: "#233D4D" },
  { nama: "Teks redup di navy", teks: "#C9D6DD", latar: "#233D4D" },
  { nama: "Teks gelap di jingga", teks: "#262626", latar: "#FE7F2D" },
  { nama: "Teks gelap di jingga hover", teks: "#262626", latar: "#E6771E" },
  { nama: "Putih di jingga", teks: "#FFFFFF", latar: "#FE7F2D", dilarang: true },
  { nama: "Putih di Terputus", teks: "#FFFFFF", latar: "#C8102E" },
  { nama: "Teks gelap di Terbatas/Waspada", teks: "#262626", latar: "#FABA00" },
  { nama: "Putih di Belum diketahui", teks: "#FFFFFF", latar: "#6B7280" },
  { nama: "Putih di Pulih/Normal", teks: "#FFFFFF", latar: "#0F7A55" },
  { nama: "Putih di hujan Awas", teks: "#FFFFFF", latar: "#7F1D1D" },
  { nama: "Putih di hujan Siaga", teks: "#FFFFFF", latar: "#C2410C" },
  { nama: "Putih di laporan warga", teks: "#FFFFFF", latar: "#6D28D9" },
  { nama: "Putih di kabar medsos", teks: "#FFFFFF", latar: "#0E7490" },
  { nama: "Putih di fasilitas umum", teks: "#FFFFFF", latar: "#1D4E9E" },
  { nama: "Gelap: teks utama di latar", teks: "#EAF0F3", latar: "#0F1A20" },
  { nama: "Gelap: teks utama di kertas", teks: "#EAF0F3", latar: "#17272F" },
  { nama: "Gelap: teks abu di kertas", teks: "#AEBCC4", latar: "#17272F" },
  { nama: "Gelap: teks pilihan aktif", teks: "#14242E", latar: "#D5E3EA" },
];

/** Blok CSS siap salin untuk situs statis. */
export function cssToken(): string {
  const baris = (pilih: (t: Token) => string | undefined) =>
    SEMUA_TOKEN.flatMap((t) => {
      const v = pilih(t);
      return v ? [`  ${t.nama}: ${v};`] : [];
    }).join("\n");
  return [
    ":root {",
    baris((t) => t.terang),
    '  --at-serif: "Instrument Serif", Georgia, "Times New Roman", serif;',
    '  --at-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;',
    "}",
    "",
    "/* Tema gelap: pasang kelas ini pada <html> */",
    ".at-gelap {",
    baris((t) => t.gelap),
    "}",
  ].join("\n");
}
