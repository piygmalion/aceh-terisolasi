// Kabar media sosial (data/percakapan-warganet.json) untuk peta operasi.
// Kabar ini belum diverifikasi, jadi selalu dipisah dari data BPBD: tidak masuk daftar prioritas,
// tidak dihitung di angka desa terisolasi, dan diberi tanda sendiri di peta.

const DALAM_ACEH = (lat, lng) => lat > 1.5 && lat < 6.5 && lng > 94.5 && lng < 98.8;
const httpsSaja = (daftar) => (Array.isArray(daftar) ? daftar.filter((u) => typeof u === "string" && /^https:\/\//.test(u)) : []);

/**
 * Lokasi yang dibicarakan warganet, belum ada di data BPBD, dan punya koordinat.
 * @returns {{id:string, nama:string, kabupaten:?string, kecamatan:?string, lat:number, lng:number, kabar:string, tanggal:?string, sumber:string[], catatan:?string, desa_rujukan:?string}[]}
 */
export function titikMedsos(data) {
  const hasil = [];
  for (const l of data?.lokasi ?? []) {
    if (l.di_peta || typeof l.id_medsos !== "string") continue;
    const lat = Number(l.lat), lng = Number(l.lng);
    if (l.lat == null || l.lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) || !DALAM_ACEH(lat, lng)) continue;
    hasil.push({
      id: l.id_medsos, nama: l.nama, kabupaten: l.kabupaten ?? null, kecamatan: l.kecamatan ?? null,
      lat, lng, kabar: l.kabar_warganet ?? "", tanggal: l.tanggal_terakhir ?? null,
      sumber: httpsSaja(l.sumber), catatan: l.catatan_lokasi ?? null, desa_rujukan: l.desa_rujukan ?? null,
    });
  }
  return hasil;
}

/** Kabar warganet tentang tempat yang sudah ada di data BPBD, dikelompokkan menurut id daerah. */
export function kabarMedsosPerArea(data) {
  const per = new Map();
  for (const l of data?.lokasi ?? []) {
    if (!l.di_peta || typeof l.id_peta !== "string") continue;
    if (!per.has(l.id_peta)) per.set(l.id_peta, []);
    per.get(l.id_peta).push({ nama: l.nama, kabar: l.kabar_warganet ?? "", tanggal: l.tanggal_terakhir ?? null, sumber: httpsSaja(l.sumber) });
  }
  return per;
}

const PLATFORM = [["tiktok.com", "TikTok"], ["x.com", "X"], ["twitter.com", "X"], ["facebook.com", "Facebook"], ["instagram.com", "Instagram"], ["youtube.com", "YouTube"], ["youtu.be", "YouTube"]];
/** Nama platform dari tautan unggahan; nama akun tidak pernah ditampilkan. */
export function namaPlatform(url) {
  try {
    const host = new URL(url).hostname;
    return PLATFORM.find(([h]) => host === h || host.endsWith(`.${h}`))?.[1] ?? host.replace(/^www\./, "");
  } catch {
    return "Tautan";
  }
}

/**
 * Halaman Kata warganet: tema dipisah jadi keluhan warga dan percakapan, tiap tema membawa tempat yang menyebutnya.
 * Tema tanpa `jenis` dianggap percakapan; tempat tanpa tema yang dikenal masuk `tanpaTema` agar tidak hilang dari halaman.
 */
export function kelompokPercakapan(data) {
  const tema = (data?.tema ?? []).filter((t) => typeof t?.id === "string");
  const dikenal = new Set(tema.map((t) => t.id));
  const lokasi = data?.lokasi ?? [];
  const isi = (t) => ({ ...t, lokasi: lokasi.filter((l) => Array.isArray(l.tema) && l.tema.includes(t.id)) });
  return {
    keluhan: tema.filter((t) => t.jenis === "keluhan").map(isi),
    percakapan: tema.filter((t) => t.jenis !== "keluhan").map(isi),
    tanpaTema: lokasi.filter((l) => !(Array.isArray(l.tema) && l.tema.some((id) => dikenal.has(id)))),
  };
}
