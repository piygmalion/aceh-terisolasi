import { TINGKAT, normalAdm4, ringkasPrakiraan } from "./bmkg.mjs";
import { slugKabupaten } from "./wilayah.mjs";

export const KABUPATEN_FOKUS = ["aceh-tengah", "bener-meriah", "gayo-lues", "aceh-tenggara"];
const AKSES_RAWAN = new Set(["terputus", "terbatas"]);
const JENIS_RISIKO = ["banjir", "banjir_bandang", "tanah_longsor"];

/** Peringkat (1 = paling luas) tiap kabupaten untuk tiap jenis risiko InaRISK. */
export function peringkatRisiko(risiko) {
  const hasil = new Map();
  for (const jenis of JENIS_RISIKO) {
    const urut = risiko.kabupaten_kota
      .filter((k) => k[jenis])
      .sort((a, b) => b[jenis].luas_risiko_ha - a[jenis].luas_risiko_ha);
    urut.forEach((k, i) => {
      if (!hasil.has(k.slug)) hasil.set(k.slug, {});
      hasil.get(k.slug)[jenis] = {
        luas_risiko_ha: k[jenis].luas_risiko_ha,
        jiwa_terpapar: k[jenis].jiwa_terpapar,
        peringkat: i + 1,
        dari: urut.length,
      };
    });
  }
  return hasil;
}

/** adm4 yang dipakai untuk prakiraan: kode area sendiri, atau desa perwakilan kabupaten. */
export function pilihAdm4(props, kab) {
  const sendiri = normalAdm4(props?.kode_wilayah);
  if (sendiri) return { adm4: sendiri, dari: "area" };
  if (kab?.adm4_perwakilan) return { adm4: kab.adm4_perwakilan, dari: "kabupaten" };
  return { adm4: null, dari: null };
}

/**
 * Gabungkan prakiraan, status akses, dan risiko InaRISK menjadi satu tingkat per target.
 * hasilPrakiraan: { [adm4]: { status: "ok", slot } | { status: "gagal", galat } }
 */
export function nilaiTarget({ adm4, statusAkses, hasilPrakiraan, nowMs }) {
  const alasan = [];
  const hasil = adm4 ? hasilPrakiraan?.[adm4] : undefined;
  if (!hasil) {
    return { tingkat: "tidak_tersedia", status_cuaca: "belum_diambil", alasan: ["Prakiraan BMKG belum diambil untuk wilayah ini"], cuaca: null };
  }
  if (hasil.status !== "ok") {
    return { tingkat: "tidak_tersedia", status_cuaca: "gagal", alasan: [`Prakiraan BMKG gagal diambil: ${hasil.galat ?? "tanpa keterangan"}`], cuaca: null };
  }
  const cuaca = ringkasPrakiraan(hasil.slot, nowMs);
  if (!cuaca) {
    return { tingkat: "tidak_tersedia", status_cuaca: "basi", alasan: ["Prakiraan BMKG tersimpan sudah lewat; ambil ulang"], cuaca: null };
  }
  let tingkat = cuaca.tingkat;
  alasan.push(...cuaca.alasan);
  if (AKSES_RAWAN.has(statusAkses) && (tingkat === "waspada" || tingkat === "siaga")) {
    tingkat = TINGKAT[TINGKAT.indexOf(tingkat) + 1];
    alasan.push(`Akses ${statusAkses}: hujan lanjutan dapat memicu longsor susulan dan menunda pembukaan akses`);
  }
  return { tingkat, status_cuaca: "ok", alasan, cuaca };
}

export function bangunPeringatan({ areas, kabupaten, risiko, hasilPrakiraan, nowMs = Date.now() }) {
  const kabIdx = new Map(kabupaten.kabupaten_kota.map((k) => [k.slug, k]));
  const rank = peringkatRisiko(risiko);

  const perArea = [];
  for (const f of areas.features ?? []) {
    const p = f.properties ?? {};
    const slug = slugKabupaten(p.kabupaten);
    const kab = kabIdx.get(slug);
    const { adm4, dari } = pilihAdm4(p, kab);
    const nilai = nilaiTarget({ adm4, statusAkses: p.status_akses, hasilPrakiraan, nowMs });
    perArea.push({
      id: p.id,
      nama: p.nama ?? p.id,
      kabupaten: slug,
      status_akses: p.status_akses ?? "belum_diketahui",
      adm4_prakiraan: adm4,
      prakiraan_dari: dari,
      ...nilai,
      risiko_kabupaten: rank.get(slug) ?? null,
    });
  }

  const kabSlugs = new Set([...KABUPATEN_FOKUS, ...perArea.map((a) => a.kabupaten).filter(Boolean)]);
  const perKabupaten = [];
  for (const slug of kabSlugs) {
    const kab = kabIdx.get(slug);
    if (!kab) continue;
    const nilai = nilaiTarget({ adm4: kab.adm4_perwakilan, statusAkses: null, hasilPrakiraan, nowMs });
    const area = perArea.filter((a) => a.kabupaten === slug);
    perKabupaten.push({
      id: slug,
      nama: kab.nama,
      lat: kab.lat,
      lng: kab.lng,
      adm4_prakiraan: kab.adm4_perwakilan,
      prakiraan_dari: "kabupaten",
      ...nilai,
      jumlah_area: area.length,
      jumlah_area_terputus: area.filter((a) => a.status_akses === "terputus").length,
      risiko_kabupaten: rank.get(slug) ?? null,
    });
  }
  const urutan = (x) => -["tidak_tersedia", ...TINGKAT].indexOf(x.tingkat);
  perArea.sort((a, b) => urutan(a) - urutan(b) || String(a.id).localeCompare(String(b.id)));
  perKabupaten.sort((a, b) => urutan(a) - urutan(b) || a.id.localeCompare(b.id));
  return { perArea, perKabupaten };
}
