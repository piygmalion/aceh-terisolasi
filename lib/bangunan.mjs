// Bangunan publik dan penduduk per desa terisolasi: pencocokan titik ke batas desa,
// penggolongan jenis bangunan, dan validasi berkas keluaran.
// Aturan: tidak ada angka atau bangunan karangan. Setiap entri wajib bersumber.

export const JENIS_BANGUNAN = {
  sekolah: "Sekolah/madrasah",
  puskesmas: "Puskesmas/pustu/klinik",
  posyandu: "Posyandu",
  masjid: "Masjid/mushala",
  meunasah: "Meunasah",
  kantor_desa: "Kantor desa/pemerintahan",
  lainnya: "Lainnya",
};

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

/** Huruf kecil tanpa tanda baca; "Puteri" disamakan dengan "Putri". */
export function normal(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/^(kec\.?|kecamatan|kab\.?|kabupaten)\s+/, "")
    .replace(/puteri/g, "putri")
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
}

function dalamCincin(x, y, cincin) {
  let dalam = false;
  for (let i = 0, j = cincin.length - 1; i < cincin.length; j = i++) {
    const [xi, yi] = cincin[i];
    const [xj, yj] = cincin[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dalam = !dalam;
  }
  return dalam;
}

/** Titik [lng, lat] di dalam Polygon/MultiPolygon GeoJSON (lubang dihormati). */
export function titikDalam([x, y], geometri) {
  const poligon = geometri.type === "Polygon" ? [geometri.coordinates] : geometri.type === "MultiPolygon" ? geometri.coordinates : [];
  return poligon.some(([luar, ...lubang]) => dalamCincin(x, y, luar) && !lubang.some((h) => dalamCincin(x, y, h)));
}

/**
 * Cari desa terisolasi yang memuat titik. Bila sumber menyebut kecamatan, kecamatan itu
 * harus sama dengan kecamatan desa; ini menyaring koordinat sumber yang meleset ke desa tetangga.
 */
export function cocokkanDesa(lng, lat, batas, kecamatanSumber) {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  const f = batas.features.find((d) => titikDalam([lng, lat], d.geometry));
  if (!f) return null;
  if (kecamatanSumber && normal(kecamatanSumber) !== normal(f.properties.kecamatan)) return null;
  return f.properties;
}

/** Golongkan nama/jenis sumber ke JENIS_BANGUNAN. */
export function golongkan({ nama = "", jenisSumber = "" } = {}) {
  const n = String(nama).toLowerCase();
  const j = String(jenisSumber).toLowerCase();
  if (/^(meunasah|menasah)\b/.test(n)) return "meunasah";
  if (/posyandu/.test(n) || j === "posyandu") return "posyandu";
  if (/(puskesmas|pustu|polindes|poskesdes|klinik)/.test(n) || /(puskesmas|pustu|klinik|healthcare|clinic|doctors|hospital)/.test(j)) return "puskesmas";
  if (/(masjid|mesjid|mushol|musal|mushal)/.test(n) || /(masjid|mushola|mosque|place_of_worship)/.test(j)) return "masjid";
  if (/(kantor desa|kantor geuchik|kantor reje|kantor kampung)/.test(n) || /kantor_desa|townhall/.test(j)) return "kantor_desa";
  if (/^(tk|kb|ra|paud|sd|mi|smp|mts|sma|ma|smk|pkbm|tpa|spk)\b/.test(j) || /school|kindergarten/.test(j)) return "sekolah";
  return "lainnya";
}

function cekSumber(sumber, jalur, galat) {
  if (!Array.isArray(sumber) || sumber.length === 0) return galat.push(`${jalur}: sumber wajib diisi`);
  sumber.forEach((s, i) => {
    if (!s?.nama) galat.push(`${jalur}.sumber[${i}]: nama kosong`);
    if (typeof s?.url !== "string" || !/^https:\/\//.test(s.url)) galat.push(`${jalur}.sumber[${i}]: url harus https`);
    if (!TANGGAL.test(s?.tanggal_terbit ?? "")) galat.push(`${jalur}.sumber[${i}]: tanggal_terbit harus YYYY-MM-DD`);
  });
}

export function validasiBangunan(fc, idArea = new Set()) {
  const galat = [];
  if (!Array.isArray(fc?.features)) return ["features harus array"];
  const ids = new Set();
  fc.features.forEach((f, i) => {
    const p = f?.properties ?? {};
    const jalur = `bangunan[${i}]${p.id ? ` (${p.id})` : ""}`;
    if (!p.id) galat.push(`${jalur}: id kosong`);
    else if (ids.has(p.id)) galat.push(`${jalur}: id ganda`);
    else ids.add(p.id);
    if (f.geometry?.type !== "Point" || f.geometry.coordinates?.length !== 2) galat.push(`${jalur}: geometri harus Point`);
    if (!(p.jenis in JENIS_BANGUNAN)) galat.push(`${jalur}: jenis tidak dikenal (${p.jenis})`);
    if (!p.nama) galat.push(`${jalur}: nama kosong`);
    if (p.area_id != null && !idArea.has(p.area_id)) galat.push(`${jalur}: area_id ${p.area_id} tidak ada di daerah-terisolasi.geojson`);
    if (!["titik_sumber", "desa"].includes(p.presisi_lokasi)) galat.push(`${jalur}: presisi_lokasi harus titik_sumber|desa`);
    cekSumber(p.sumber, jalur, galat);
  });
  return galat;
}

export function validasiPenduduk(doc, idArea = new Set()) {
  const galat = [];
  if (!Array.isArray(doc?.area)) return ["area harus array"];
  const ids = new Set();
  doc.area.forEach((a, i) => {
    const jalur = `penduduk[${i}]${a?.area_id ? ` (${a.area_id})` : ""}`;
    if (!idArea.has(a?.area_id)) galat.push(`${jalur}: area_id tidak ada di daerah-terisolasi.geojson`);
    if (ids.has(a?.area_id)) galat.push(`${jalur}: area_id ganda`);
    ids.add(a?.area_id);
    if (a?.jiwa != null && !(Number.isInteger(a.jiwa) && a.jiwa >= 0)) galat.push(`${jalur}: jiwa harus bilangan bulat ≥ 0 atau null`);
    if (a?.kk != null && !(Number.isInteger(a.kk) && a.kk >= 0)) galat.push(`${jalur}: kk harus bilangan bulat ≥ 0 atau null`);
    if (typeof a?.metode !== "string" || !/^(data resmi|estimasi|laporan)/.test(a.metode)) galat.push(`${jalur}: metode harus diawali "data resmi", "estimasi", atau "laporan"`);
    if (a?.jiwa != null) cekSumber(a?.sumber, jalur, galat);
    // Opsional: warga terisolasi menurut BPBD/pemerintah untuk kejadian ini. Bila ada, angka ini
    // yang ditampilkan di peta (lib/tampilan.mjs pilihJiwa), dan `jiwa` jadi pembanding.
    const t = a?.terisolasi;
    if (t != null) {
      if (!(Number.isInteger(t.jiwa) && t.jiwa >= 0)) galat.push(`${jalur}: terisolasi.jiwa harus bilangan bulat ≥ 0`);
      if (t.kk != null && !(Number.isInteger(t.kk) && t.kk >= 0)) galat.push(`${jalur}: terisolasi.kk harus bilangan bulat ≥ 0 atau null`);
      if (typeof t.waktu !== "string" || Number.isNaN(Date.parse(t.waktu))) galat.push(`${jalur}: terisolasi.waktu harus tanggal-waktu ISO`);
      cekSumber(t.sumber, `${jalur} terisolasi`, galat);
    }
  });
  return galat;
}

/** Ringkas bangunan per area: { [area_id]: { jumlah, per_jenis: {jenis: n} } }. */
export function ringkasPerArea(fc) {
  const hasil = {};
  for (const f of fc.features ?? []) {
    const p = f.properties;
    if (!p.area_id) continue;
    const r = (hasil[p.area_id] ??= { jumlah: 0, per_jenis: {} });
    r.jumlah++;
    r.per_jenis[p.jenis] = (r.per_jenis[p.jenis] ?? 0) + 1;
  }
  return hasil;
}
