// Mode analisis peta operasi: kelompokkan desa terisolasi menjadi kawasan dan beri tiap desa
// satu "kategori analisis" yang mudah dibaca orang awam. Fungsi murni, tanpa Leaflet, agar bisa diuji.

import { WARNA } from "../operasi/token.mjs";

/**
 * Kategori analisis desa, diurutkan dari yang paling menentukan.
 * warna dipakai untuk isian batas desa di peta dan di legenda.
 */
export const KATEGORI_ANALISIS = {
  putus: { label: "Terputus menurut model jalan", arti: "tidak ada jalan tersisa dari ibu kota kabupaten", warna: WARNA.analisisPutus },
  satu_jalur: { label: "Bergantung pada satu jalur", arti: "bila satu ruas ungu putus, desa ini terputus", warna: WARNA.analisisSatuJalur },
  jauh: { label: "Jauh dari jalan", arti: "lebih dari 3 km dari jalan yang terpetakan", warna: WARNA.analisisJauh },
  celah: { label: "Jalan belum tersambung di peta", arti: "jalan desa tidak tersambung ke jaringan OSM", warna: WARNA.analisisCelah },
  memutar: { label: "Masih bisa lewat rute memutar", arti: "jalan utama putus, ada jalan lain", warna: WARNA.analisisMemutar },
  // Arsir: kategori ini berasal dari LAPORAN (model justru masih menemukan jalan), jadi dibedakan
  // dengan pola, bukan hanya warna yang mirip dengan "Terputus menurut model".
  belum_terpetakan: { label: "Dilaporkan terputus, titik putus belum terpetakan", arti: "model masih menemukan jalan; penyebabnya belum ada di data", warna: WARNA.analisisDilaporkan, pola: "arsir" },
  tanpa_model: { label: "Belum masuk analisis jalan", arti: "", warna: WARNA.analisisTanpaModel },
};
export const URUT_KATEGORI = Object.keys(KATEGORI_ANALISIS);

/**
 * @param {object|undefined} j hasil analisis jaringan untuk desa (hasil-analisis.json → desa[])
 * @param {Set<string>} desaKritis id desa yang muncul di ruas_kritis[].desa_terputus_bila_putus
 */
export function kategoriDesa(id, j, desaKritis) {
  if (!j) return "tanpa_model";
  switch (j.penilaian) {
    case "terputus_menurut_model": return "putus";
    case "jauh_dari_jalan":
    case "tidak_ada_jalan_osm": return "jauh";
    case "tidak_terhubung_di_osm": return "celah";
    case "rute_memutar": return desaKritis.has(id) ? "satu_jalur" : "memutar";
    default: return desaKritis.has(id) ? "satu_jalur" : "belum_terpetakan";
  }
}

/** Selubung cembung (monotone chain). titik: [[x,y],...] → poligon searah jarum jam tanpa titik ulang. */
export function selubung(titik) {
  const p = [...new Map(titik.map((t) => [`${t[0]},${t[1]}`, t])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const silang = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const bawah = [], atas = [];
  for (const t of p) {
    while (bawah.length >= 2 && silang(bawah.at(-2), bawah.at(-1), t) <= 0) bawah.pop();
    bawah.push(t);
  }
  for (const t of [...p].reverse()) {
    while (atas.length >= 2 && silang(atas.at(-2), atas.at(-1), t) <= 0) atas.pop();
    atas.push(t);
  }
  return [...bawah.slice(0, -1), ...atas.slice(0, -1)];
}

/** Semua titik sudut poligon/multipoligon GeoJSON. */
function sudut(geom) {
  if (!geom) return [];
  if (geom.type === "Polygon") return geom.coordinates.flat();
  if (geom.type === "MultiPolygon") return geom.coordinates.flat(2);
  if (geom.type === "Point") return [geom.coordinates];
  return [];
}

/**
 * Kelompokkan desa menjadi kawasan per kecamatan.
 * @param {Array<{id,nama,kecamatan,kabupaten,koordinat:[lng,lat],kategori,jiwa?:number|null}>} desa
 * @param {Map<string, object>} batas id → geometri batas desa (boleh kosong; dipakai titik desa)
 * @returns {Array<{kunci,kecamatan,kabupaten,desa:string[],jiwa:number|null,jiwa_lengkap:boolean,jiwa_perkiraan:boolean,kategori:Record<string,number>,terparah:string,selubung:[number,number][],pusat:[number,number]}>}
 */
export function kelompokKawasan(desa, batas = new Map()) {
  const per = new Map();
  for (const d of desa) {
    const kunci = `${d.kabupaten}|${d.kecamatan}`;
    if (!per.has(kunci)) per.set(kunci, { kunci, kecamatan: d.kecamatan, kabupaten: d.kabupaten, anggota: [] });
    per.get(kunci).anggota.push(d);
  }
  const hasil = [];
  for (const k of per.values()) {
    const titik = k.anggota.flatMap((d) => {
      const s = sudut(batas.get(d.id));
      return s.length ? s : [d.koordinat];
    });
    const sel = selubung(titik);
    const kategori = {};
    for (const d of k.anggota) kategori[d.kategori] = (kategori[d.kategori] ?? 0) + 1;
    const terparah = URUT_KATEGORI.find((c) => kategori[c]) ?? "tanpa_model";
    const adaJiwa = k.anggota.filter((d) => typeof d.jiwa === "number");
    const pusat = sel.length
      ? [sel.reduce((s, t) => s + t[0], 0) / sel.length, sel.reduce((s, t) => s + t[1], 0) / sel.length]
      : k.anggota[0].koordinat;
    hasil.push({
      kunci: k.kunci,
      kecamatan: k.kecamatan,
      kabupaten: k.kabupaten,
      desa: k.anggota.map((d) => d.id),
      jiwa: adaJiwa.length ? adaJiwa.reduce((s, d) => s + d.jiwa, 0) : null,
      jiwa_lengkap: adaJiwa.length === k.anggota.length,
      // ada angka yang masih perkiraan penduduk terdaftar (bukan hitungan BPBD)
      jiwa_perkiraan: adaJiwa.some((d) => d.perkiraan === true),
      kategori,
      terparah,
      selubung: sel,
      pusat,
    });
  }
  return hasil.sort((a, b) => b.desa.length - a.desa.length || a.kecamatan.localeCompare(b.kecamatan, "id"));
}
