// Gerbang jadwal: GitHub Actions hanya mengenal cron, dan cron tidak bisa
// "tiap 7 jam" secara merata (0 */7 * * * melompat 21.00 -> 00.00). Selain itu
// GitHub kadang menunda atau melewatkan pemicu terjadwal. Karena itu workflow
// dipicu tiap jam, lalu gerbang ini memutuskan apakah sudah waktunya jalan,
// berdasarkan kapan data terakhir benar-benar diambil.

/** Selang default antar pengambilan, dalam jam. */
export const SELANG_JAM = 7;
/** Toleransi agar pemicu tiap jam yang sedikit lebih awal tidak menunggu sejam lagi. */
export const TOLERANSI_MENIT = 20;

/**
 * @param {string|null|undefined} terakhirIso waktu pengambilan terakhir (ISO 8601)
 * @param {Date} [sekarang]
 * @param {{selangJam?: number, toleransiMenit?: number}} [opsi]
 * @returns {{jalan: boolean, alasan: string, selisihMenit: number|null}}
 */
export function perluJalan(terakhirIso, sekarang = new Date(), opsi = {}) {
  const selangJam = opsi.selangJam ?? SELANG_JAM;
  const toleransiMenit = opsi.toleransiMenit ?? TOLERANSI_MENIT;
  const t = terakhirIso ? Date.parse(terakhirIso) : NaN;
  if (Number.isNaN(t)) return { jalan: true, alasan: "belum ada waktu pengambilan terakhir", selisihMenit: null };
  const selisihMenit = Math.floor((sekarang.getTime() - t) / 60000);
  if (selisihMenit < 0) return { jalan: true, alasan: "waktu terakhir ada di masa depan", selisihMenit };
  const ambang = selangJam * 60 - toleransiMenit;
  return selisihMenit >= ambang
    ? { jalan: true, alasan: `terakhir ${selisihMenit} menit lalu (>= ${ambang})`, selisihMenit }
    : { jalan: false, alasan: `terakhir ${selisihMenit} menit lalu (< ${ambang}); tunggu`, selisihMenit };
}

/** Ambil nilai bersarang dari objek lewat jalur bertitik, mis. "metadata.diambil_pada". */
export function ambilJalur(obj, jalur) {
  return jalur.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
