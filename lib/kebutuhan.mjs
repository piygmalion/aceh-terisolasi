// Skema dan validasi daftar kebutuhan bantuan per daerah terisolasi.
// Setiap butir wajib bersumber. Angka hanya diisi bila sumber menyebutnya.

export const KATEGORI = {
  pangan: "Pangan",
  air_bersih: "Air bersih",
  obat_kesehatan: "Obat dan layanan kesehatan",
  hunian: "Hunian dan pengungsian",
  akses: "Akses dan alat berat",
  lainnya: "Lainnya",
};

export const STATUS = {
  mendesak: "Mendesak",
  dilaporkan: "Dilaporkan dibutuhkan",
  sebagian_terpenuhi: "Sebagian terpenuhi",
  terpenuhi: "Terpenuhi",
  belum_diketahui: "Belum diketahui",
};

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

function cekSumber(sumber, jalur, galat) {
  if (!Array.isArray(sumber) || sumber.length === 0) {
    galat.push(`${jalur}: sumber wajib diisi minimal satu`);
    return;
  }
  sumber.forEach((s, i) => {
    if (!s?.nama) galat.push(`${jalur}.sumber[${i}]: nama kosong`);
    if (typeof s?.url !== "string" || !/^https:\/\//.test(s.url)) galat.push(`${jalur}.sumber[${i}]: url harus https`);
    if (!TANGGAL.test(s?.tanggal_terbit ?? "")) galat.push(`${jalur}.sumber[${i}]: tanggal_terbit harus YYYY-MM-DD`);
  });
}

/**
 * Kembalikan { galat, peringatan }. galat = data tidak sah; peringatan = target area
 * belum ada di daerah-terisolasi.geojson (data area mungkin belum masuk).
 */
export function validasiKebutuhan(doc, { idArea = new Set(), slugKab = new Set() } = {}) {
  const galat = [];
  const peringatan = [];
  if (!doc || !Array.isArray(doc.kebutuhan)) {
    return { galat: ["kolom kebutuhan harus berupa array"], peringatan };
  }
  const idTerpakai = new Set();
  doc.kebutuhan.forEach((k, i) => {
    const jalur = `kebutuhan[${i}]${k?.id ? ` (${k.id})` : ""}`;
    if (!k?.id) galat.push(`${jalur}: id kosong`);
    else if (idTerpakai.has(k.id)) galat.push(`${jalur}: id ganda`);
    else idTerpakai.add(k.id);

    const t = k?.target;
    if (!t || !["area", "kabupaten"].includes(t.tingkat) || !t.id) {
      galat.push(`${jalur}: target harus {tingkat: area|kabupaten, id}`);
    } else if (t.tingkat === "kabupaten" && !slugKab.has(t.id)) {
      galat.push(`${jalur}: kabupaten ${t.id} tidak ada di data/rujukan/kabupaten.json`);
    } else if (t.tingkat === "area" && !idArea.has(t.id)) {
      peringatan.push(`${jalur}: area ${t.id} belum ada di data/daerah-terisolasi.geojson`);
    }
    if (t?.tingkat === "area" && t.kabupaten && !slugKab.has(t.kabupaten)) {
      galat.push(`${jalur}: target.kabupaten ${t.kabupaten} tidak dikenal`);
    }

    if (!(k?.kategori in KATEGORI)) galat.push(`${jalur}: kategori tidak dikenal (${k?.kategori})`);
    if (!(k?.status in STATUS)) galat.push(`${jalur}: status tidak dikenal (${k?.status})`);
    if (typeof k?.uraian !== "string" || k.uraian.trim().length < 5) galat.push(`${jalur}: uraian terlalu pendek`);
    if (k?.jumlah != null) {
      if (typeof k.jumlah.nilai !== "number" || !k.jumlah.satuan) galat.push(`${jalur}: jumlah harus {nilai: angka, satuan}`);
    }
    if (Number.isNaN(Date.parse(k?.diperbarui ?? ""))) galat.push(`${jalur}: diperbarui harus tanggal ISO`);
    cekSumber(k?.sumber, jalur, galat);
  });
  return { galat, peringatan };
}

const URUT_STATUS = ["mendesak", "dilaporkan", "sebagian_terpenuhi", "belum_diketahui", "terpenuhi"];

/** Kelompokkan per "tingkat:id", urut status paling mendesak dulu. */
export function kelompokkan(doc) {
  const hasil = {};
  for (const k of doc.kebutuhan) {
    const kunci = `${k.target.tingkat}:${k.target.id}`;
    (hasil[kunci] ??= []).push(k);
  }
  for (const daftar of Object.values(hasil)) {
    daftar.sort((a, b) => URUT_STATUS.indexOf(a.status) - URUT_STATUS.indexOf(b.status));
  }
  return hasil;
}
