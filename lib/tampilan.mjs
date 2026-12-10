// Aturan tampilan peta operasi: fungsi murni yang memutuskan angka, lencana, kelompok tanda,
// dan label mana yang ditampilkan. Tidak menyentuh DOM, jadi diuji di Node (test/tampilan.test.mjs)
// dan dipakai langsung di peramban. Lihat docs/sistem-desain.md.

const fmt = new Intl.NumberFormat("id-ID");
const TGL_PENDEK = { timeZone: "Asia/Jakarta", day: "numeric", month: "short" };

/**
 * Satu angka warga untuk satu daerah, beserta asalnya. Petugas logistik butuh satu angka;
 * jejak sumbernya tetap disimpan.
 *
 * Urutan sumber:
 *  1. `terisolasi`: warga terisolasi menurut BPBD/pemerintah (hitungan kejadian ini).
 *  2. `jiwa` dengan metode "laporan ..." atau "data resmi ...".
 *  3. `jiwa` dengan metode "estimasi ...": penduduk terdaftar, ditandai perkiraan.
 *
 * @param {object|null} pd satu entri `area[]` di data/penduduk-terisolasi.json
 * @returns {null | {jiwa:number, kk:number|null, asal:"terisolasi"|"laporan"|"resmi"|"estimasi",
 *   perkiraan:boolean, waktu:string|null, sumber:object[], rentang:{min:number,max:number}|null}}
 */
export function pilihJiwa(pd) {
  if (!pd) return null;
  const t = pd.terisolasi;
  if (t && Number.isInteger(t.jiwa) && t.jiwa >= 0) {
    return { jiwa: t.jiwa, kk: Number.isInteger(t.kk) ? t.kk : null, asal: "terisolasi", perkiraan: false, waktu: t.waktu ?? null, sumber: Array.isArray(t.sumber) ? t.sumber : [], rentang: null };
  }
  if (!Number.isInteger(pd.jiwa) || pd.jiwa < 0) return null;
  const metode = String(pd.metode ?? "").toLowerCase();
  const asal = metode.startsWith("laporan") ? "laporan" : metode.startsWith("data resmi") ? "resmi" : "estimasi";
  const r = pd.rentang_jiwa;
  return {
    jiwa: pd.jiwa,
    kk: Number.isInteger(pd.kk) ? pd.kk : null,
    asal,
    perkiraan: asal === "estimasi",
    waktu: null,
    sumber: Array.isArray(pd.sumber) ? pd.sumber : [],
    rentang: r && Number.isFinite(r.min) && Number.isFinite(r.max) && r.min !== r.max ? { min: r.min, max: r.max } : null,
  };
}

/** Jiwa untuk urutan dan penjumlahan: dari `r.warga` bila sudah dihitung, kalau tidak dari `r.penduduk`. */
export function jiwaBaris(r) {
  const w = r?.warga !== undefined ? r.warga : pilihJiwa(r?.penduduk ?? null);
  return w?.jiwa ?? null;
}

/**
 * Teks pendek angka warga untuk baris daftar. Perkiraan diberi "±" dan "*"; artinya dijelaskan
 * sekali di atas daftar (CATATAN_PERKIRAAN), bukan diulang di tiap baris.
 */
export function teksJiwa(w) {
  if (!w) return null;
  const n = fmt.format(w.jiwa);
  if (w.perkiraan) return `±${n} jiwa*`;
  if (w.asal === "terisolasi") return `${n} jiwa terisolasi (BPBD${w.waktu ? ` ${tanggalPendek(w.waktu)}` : ""})`;
  return `${n} jiwa`;
}
export const CATATAN_PERKIRAAN = "* Perkiraan penduduk terdaftar dari profil desa, bukan hitungan warga saat ini. Angka tanpa bintang berasal dari BPBD.";

function tanggalPendek(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("id-ID", TGL_PENDEK);
}
