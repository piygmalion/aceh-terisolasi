// Tanda (simbol) peta operasi, dibuat sebagai SVG kecil tanpa berkas gambar.
// Prinsip: BENTUK menjawab "apa ini", WARNA menjawab "seberapa parah".
//   - Desa            : pin tetes berisi rumah
//   - Jalan / jembatan: belah ketupat seperti rambu peringatan jalan
//   - Fasilitas umum  : kotak biru seperti papan petunjuk fasilitas (sekolah, masjid, puskesmas)
//   - Laporan warga   : gelembung percakapan ungu
//   - Kabar medsos    : kotak putih bergaris putus-putus sian dengan tanda # (belum diverifikasi)
// Status akses juga punya lambang kecil (✕ ! ? ✓) agar tetap terbaca oleh yang sulit membedakan warna.

import { WARNA, ISI } from "./token.mjs";

export const AKSES = {
  terputus: { label: "Terputus", arti: "tidak bisa dijangkau lewat darat", warna: WARNA.aksesTerputus, isi: ISI.aksesTerputus, lambang: "x" },
  terbatas: { label: "Terbatas", arti: "masih bisa dilalui sebagian", warna: WARNA.aksesTerbatas, isi: ISI.aksesTerbatas, lambang: "!" },
  belum_diketahui: { label: "Belum ada kabar", arti: "status jalan belum dilaporkan", warna: WARNA.aksesBelum, isi: ISI.aksesBelum, lambang: "?" },
  pulih: { label: "Sudah pulih", arti: "jalan sudah bisa dilalui lagi", warna: WARNA.aksesPulih, isi: ISI.aksesPulih, lambang: "v" },
};

export const TINGKAT = {
  awas: { label: "Awas", arti: "hujan sangat lebat, bersiap mengungsi", warna: WARNA.hujanAwas, isi: ISI.hujanAwas },
  siaga: { label: "Siaga", arti: "hujan lebat, waspadai longsor dan banjir", warna: WARNA.hujanSiaga, isi: ISI.hujanSiaga },
  waspada: { label: "Waspada", arti: "hujan sedang, pantau terus", warna: WARNA.hujanWaspada, isi: ISI.hujanWaspada },
  normal: { label: "Normal", arti: "tidak ada tanda hujan lebat", warna: WARNA.hujanNormal, isi: ISI.hujanNormal },
  tidak_tersedia: { label: "Prakiraan belum ada", arti: "data BMKG belum masuk", warna: WARNA.hujanBelum, isi: ISI.hujanBelum },
};

export const BIRU_FASILITAS = WARNA.fasilitas;
export const UNGU_LAPORAN = WARNA.laporan;
export const SIAN_MEDSOS = WARNA.medsos;
/** Warna layar video: ungu tua yang gelap, agar tombol putar putih terlihat jelas. */
export const LAYAR_VIDEO = WARNA.layarVideo;

const LAMBANG = {
  x: '<path d="M-2.6-2.6 2.6 2.6M2.6-2.6-2.6 2.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  "!": '<path d="M0-3.4V.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cy="3.1" r="1.1" fill="currentColor"/>',
  "?": '<path d="M-1.9-1.8a1.9 1.9 0 1 1 2.6 1.8c-.6.3-.7.7-.7 1.3" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cy="3.2" r="1" fill="currentColor"/>',
  v: '<path d="M-2.8.2-.8 2.2 2.9-2" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
};

/** Lencana status kecil di pojok tanda. akses = null: tanpa lencana (contoh bentuk di legenda). */
function lencana(x, y, akses) {
  const a = AKSES[akses] ?? AKSES.belum_diketahui;
  if (akses === null) return "";
  return `<g class="lencana-status" transform="translate(${x} ${y})" style="color:${WARNA.tintaTanda}"><circle r="5.6" fill="${WARNA.kertas}" stroke="${WARNA.tintaTanda}" stroke-width="1.2"/>${LAMBANG[a.lambang]}</g>`;
}

const RUMAH = (c) => `<path d="M9 15.2 15 10l6 5.2V21h-4v-3.4h-4V21H9z" fill="${c}"/>`;
const JALAN = (c) => `<g fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"><path d="M12.2 22.5 13.6 17M17.8 22.5 16.4 17M14.4 13.4 15.2 8.6M15.6 13.4 14.8 8.6"/><path d="M11.6 15.2h2.4l1-1 1 1h2.4" stroke-width="1.4"/></g>`;
const JEMBATAN = (c) => `<g fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"><path d="M8.5 13.5h13M9.5 18.5c1.8-3.6 9.2-3.6 11 0M11.5 13.5v3.4M18.5 13.5v3.4"/><path d="M15 20v2.4" stroke-dasharray="1.2 1.4"/></g>`;

/**
 * SVG tanda untuk satu daerah (desa / ruas jalan / jembatan).
 * @param {{jenis:string, akses:string, warna:string, isi:string, ukuran?:number}} o
 */
export function svgDaerah({ jenis, akses, warna, isi, ukuran = 1 }) {
  if (jenis === "desa") {
    const w = 30 * ukuran, h = 40 * ukuran;
    return `<svg class="tanda-svg" width="${w}" height="${h}" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 38.5S3.5 24.6 3.5 15a11.5 11.5 0 0 1 23 0c0 9.6-11.5 23.5-11.5 23.5z" fill="none" stroke="${WARNA.tintaTanda}" stroke-opacity=".35" stroke-width="4" stroke-linejoin="round"/>
      <path d="M15 38.5S3.5 24.6 3.5 15a11.5 11.5 0 0 1 23 0c0 9.6-11.5 23.5-11.5 23.5z" fill="${warna}" stroke="${WARNA.kertas}" stroke-width="2.4" stroke-linejoin="round"/>
      ${RUMAH(isi)}${lencana(25, 5.8, akses)}</svg>`;
  }
  const w = 32 * ukuran;
  return `<svg class="tanda-svg" width="${w}" height="${w}" viewBox="0 0 32 32" aria-hidden="true">
    <rect x="6.1" y="6.1" width="19.8" height="19.8" rx="2.6" transform="rotate(45 16 16)" fill="${WARNA.kertas}"/>
    <rect x="7.9" y="7.9" width="16.2" height="16.2" rx="1.8" transform="rotate(45 16 16)" fill="${warna}" stroke="${WARNA.tintaTanda}" stroke-width="1.3"/>
    <g transform="translate(1 0.6)">${jenis === "jembatan" ? JEMBATAN(isi) : JALAN(isi)}</g>
    ${lencana(26.4, 5.6, akses)}</svg>`;
}

const PIKTO_FASILITAS = {
  sekolah: `<path d="M4 6.2 10 7.8l6-1.6v7.6L10 15.4 4 13.8z" fill="${WARNA.kertas}"/><path d="M10 7.8v7.6" stroke="${WARNA.fasilitas}" stroke-width="1"/>`,
  masjid: `<path d="M4.5 15.5v-4.2c0-3 2.5-4.8 5.5-6 3 1.2 5.5 3 5.5 6v4.2z" fill="${WARNA.kertas}"/><path d="M10 5.3V2.6" stroke="${WARNA.kertas}" stroke-width="1.3" stroke-linecap="round"/>`,
  kesehatan: `<path d="M8.2 4h3.6v4.2H16v3.6h-4.2V16H8.2v-4.2H4V8.2h4.2z" fill="${WARNA.kertas}"/>`,
  kantor_desa: `<path d="M4.5 16V9.2L10 6l5.5 3.2V16zM8.4 16v-3.4h3.2V16" fill="${WARNA.kertas}"/><path d="M8.4 16v-3.4h3.2V16" fill="${WARNA.fasilitas}"/>`,
  lainnya: `<circle cx="10" cy="10" r="3.6" fill="${WARNA.kertas}"/>`,
};
const PETA_JENIS_FASILITAS = { sekolah: "sekolah", masjid: "masjid", meunasah: "masjid", puskesmas: "kesehatan", posyandu: "kesehatan", kantor_desa: "kantor_desa" };

/** SVG tanda fasilitas umum: kotak biru seperti papan petunjuk fasilitas. */
export function svgFasilitas(jenis, ukuran = 1) {
  const p = PIKTO_FASILITAS[PETA_JENIS_FASILITAS[jenis] ?? "lainnya"];
  const s = 22 * ukuran;
  return `<svg class="tanda-svg" width="${s}" height="${s}" viewBox="-1 -1 22 22" aria-hidden="true">
    <rect x="0" y="0" width="20" height="20" rx="4" fill="${BIRU_FASILITAS}" stroke="${WARNA.kertas}" stroke-width="1.8"/>${p}</svg>`;
}

/**
 * SVG tanda laporan warga: gelembung percakapan; garis putus-putus = belum diverifikasi.
 * `video`: lencana putar di pojok kanan bawah, agar warga tahu ada video yang bisa diputar.
 * `jumlah` > 1: angka di pojok kanan atas, untuk beberapa laporan di titik yang sama.
 */
export function svgLaporan(terverifikasi, ukuran = 1, { video = false, jumlah = 1 } = {}) {
  const s = 26 * ukuran;
  const isi = terverifikasi ? UNGU_LAPORAN : WARNA.kertas, garis = terverifikasi ? WARNA.kertas : UNGU_LAPORAN;
  const putar = video
    ? `<circle cx="22" cy="21" r="6.6" fill="${LAYAR_VIDEO}" stroke="${WARNA.kertas}" stroke-width="1.6"/><path d="M20.3 18.1v5.8l4.9-2.9z" fill="${WARNA.kertas}"/>`
    : "";
  const angka = jumlah > 1
    ? `<circle cx="23" cy="3.5" r="5.4" fill="${WARNA.kertas}" stroke="${UNGU_LAPORAN}" stroke-width="1.4"/><text x="23" y="6.4" text-anchor="middle" font-size="8" font-weight="700" font-family="system-ui,sans-serif" fill="${UNGU_LAPORAN}">${jumlah > 9 ? "9+" : jumlah}</text>`
    : "";
  return `<svg class="tanda-svg" width="${s}" height="${s}" viewBox="0 0 26 26" aria-hidden="true">
    <path d="M4 3.5h18a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-9l-5.5 5v-5H4A2.5 2.5 0 0 1 1.5 16V6A2.5 2.5 0 0 1 4 3.5z"
      fill="${isi}" stroke="${garis}" stroke-width="1.8" ${terverifikasi ? "" : 'stroke-dasharray="3 2"'}/>
    <path d="M7 9h12M7 13h8" stroke="${garis}" stroke-width="1.8" stroke-linecap="round"/>${putar}${angka}</svg>`;
}

/**
 * SVG gelembung kelompok: beberapa tanda yang berdekatan saat peta diperkecil.
 * Cincin = keadaan jalan terparah di dalamnya; angka = jumlah tempat. Ketuk untuk memperbesar.
 */
export function svgKelompok(jumlah, akses) {
  const a = AKSES[akses] ?? AKSES.belum_diketahui;
  const teks = jumlah > 99 ? "99+" : String(jumlah);
  return `<svg class="tanda-svg" width="34" height="34" viewBox="0 0 38 38" aria-hidden="true">
    <circle cx="19" cy="19" r="16" fill="${WARNA.kertas}" stroke="${a.warna}" stroke-width="5"/>
    <circle cx="19" cy="19" r="18.2" fill="none" stroke="${WARNA.kertas}" stroke-width="1.4"/>
    <text x="19" y="23.6" text-anchor="middle" font-size="${teks.length > 2 ? 11 : 13.5}" font-weight="800" font-family="system-ui,sans-serif" fill="${WARNA.tinta}">${teks}</text></svg>`;
}

/**
 * SVG tanda kabar media sosial: kotak putih dengan garis putus-putus dan tanda #.
 * Selalu putus-putus karena kabar warganet belum diverifikasi; tanpa warna keadaan jalan.
 */
export function svgMedsos(ukuran = 1) {
  const s = 24 * ukuran;
  return `<svg class="tanda-svg" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="1.6" y="1.6" width="20.8" height="20.8" rx="5" fill="${WARNA.kertas}" stroke="${SIAN_MEDSOS}" stroke-width="2" stroke-dasharray="3.2 2"/>
    <path d="M9.6 6.5 8.4 17.5M15.6 6.5l-1.2 11M6.6 10h11M6 14h11" stroke="${SIAN_MEDSOS}" stroke-width="1.9" stroke-linecap="round"/></svg>`;
}
