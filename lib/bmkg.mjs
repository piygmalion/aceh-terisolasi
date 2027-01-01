// Pengurai dan peringkas prakiraan cuaca BMKG (www.bmkg.go.id/publik/cuaca/<adm4>).
// Format berubah atau respons bukan JSON BMKG harus dilempar sebagai galat,
// bukan dianggap "tidak ada hujan".

// Sejak Des 2026 alamat lama api.bmkg.go.id/publik/prakiraan-cuaca?adm4= dialihkan (301) ke sini.
export const URL_PRAKIRAAN = "https://www.bmkg.go.id/publik/cuaca";

export const TINGKAT = ["normal", "waspada", "siaga", "awas"];

export function tingkatMaks(a, b) {
  return TINGKAT.indexOf(a) >= TINGKAT.indexOf(b) ? a : b;
}

const POLA_ADM4 = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/;
/** Kode desa Kemendagri bertitik ("11.04.08.2021") atau rapat ("1104082021") ke bentuk bertitik. */
export function normalAdm4(kode) {
  if (typeof kode !== "string") return null;
  const k = kode.trim();
  if (POLA_ADM4.test(k)) return k;
  const m = /^(\d{2})(\d{2})(\d{2})(\d{4})$/.exec(k);
  return m ? `${m[1]}.${m[2]}.${m[3]}.${m[4]}` : null;
}
export function adalahAdm4(kode) {
  return normalAdm4(kode) != null;
}

/** Ubah "2026-12-01 03:00:00" (UTC dari BMKG) menjadi epoch ms. */
function utcKeMs(teks) {
  if (typeof teks !== "string") return null;
  const t = Date.parse(teks.replace(" ", "T") + "Z");
  return Number.isFinite(t) ? t : null;
}

export function uraiPrakiraan(json) {
  if (!json || typeof json !== "object" || !Array.isArray(json.data)) {
    throw new Error("Format BMKG berubah: kolom data tidak ada");
  }
  const blok = json.data[0];
  const hari = blok?.cuaca;
  if (!Array.isArray(hari) || hari.length === 0) {
    throw new Error("Format BMKG berubah: data[0].cuaca kosong");
  }
  const slot = [];
  for (const h of hari) {
    if (!Array.isArray(h)) continue;
    for (const s of h) {
      const waktu = utcKeMs(s?.utc_datetime) ?? (s?.datetime ? Date.parse(s.datetime) : null);
      if (waktu == null || !Number.isFinite(waktu)) continue;
      // Sejak 18 Des 2026 BMKG tidak lagi menerbitkan `tp`: tiadanya kolom berarti curah hujan
      // tidak diketahui (null), tetapi nilai yang ada dan bukan angka tetap tanda format berubah.
      if (s.tp !== undefined && (typeof s.tp !== "number" || !Number.isFinite(s.tp))) {
        throw new Error("Format BMKG berubah: curah hujan (tp) bukan angka");
      }
      slot.push({
        waktu_utc: new Date(waktu).toISOString(),
        waktu_lokal: s.local_datetime ?? null,
        tp_mm: s.tp ?? null,
        kode: typeof s.weather === "number" ? s.weather : null,
        deskripsi: typeof s.weather_desc === "string" ? s.weather_desc : "",
        suhu_c: typeof s.t === "number" && Number.isFinite(s.t) ? s.t : null,
      });
    }
  }
  if (slot.length === 0) throw new Error("Format BMKG berubah: tidak ada slot prakiraan");
  slot.sort((a, b) => a.waktu_utc.localeCompare(b.waktu_utc));
  const lok = json.lokasi ?? {};
  return {
    adm4: lok.adm4 ?? blok?.lokasi?.adm4 ?? null,
    lokasi: {
      desa: lok.desa ?? null,
      kecamatan: lok.kecamatan ?? null,
      kotkab: lok.kotkab ?? null,
    },
    slot,
  };
}

/** Tingkat dari jenis cuaca satu slot (kode BMKG dan teksnya). */
export function tingkatDariCuaca(kode, deskripsi = "") {
  const d = deskripsi.toLowerCase();
  if (kode === 95 || kode === 97 || d.includes("petir")) return "siaga";
  if (kode === 65 || d.includes("lebat") || d.includes("ekstrem")) return "siaga";
  if (kode === 63 || d.includes("sedang")) return "waspada";
  return "normal";
}

/** Tingkat dari akumulasi hujan 24 jam (kategori harian BMKG). */
export function tingkatDariAkumulasi(mm) {
  if (mm > 100) return "awas"; // sangat lebat
  if (mm >= 50) return "siaga"; // lebat
  if (mm >= 20) return "waspada"; // sedang
  return "normal";
}

/**
 * Ringkas prakiraan untuk jendela [now - 3 jam, now + jamKeDepan].
 * Mengembalikan null bila tidak ada slot dalam jendela (prakiraan basi).
 */
export function ringkasPrakiraan(slot, nowMs = Date.now(), jamKeDepan = 72) {
  const awal = nowMs - 3 * 3600_000;
  const akhir = nowMs + jamKeDepan * 3600_000;
  const jendela = slot.filter((s) => {
    const t = Date.parse(s.waktu_utc);
    return t >= awal && t <= akhir;
  });
  if (jendela.length === 0) return null;

  let tingkat = "normal";
  let terberat = null;
  const alasan = [];
  for (const s of jendela) {
    const t = tingkatDariCuaca(s.kode, s.deskripsi);
    if (!terberat || TINGKAT.indexOf(t) > TINGKAT.indexOf(terberat.tingkat)) {
      terberat = { ...s, tingkat: t };
    }
  }
  tingkat = tingkatMaks(tingkat, terberat.tingkat);
  if (terberat.tingkat !== "normal") {
    alasan.push(`Prakiraan BMKG: ${terberat.deskripsi} (${terberat.waktu_lokal ?? terberat.waktu_utc} WIB)`);
  }

  // Akumulasi bergulir 24 jam (slot 3 jam); hanya bila BMKG menerbitkan curah hujan.
  let maks24 = null;
  if (jendela.every((s) => s.tp_mm != null)) {
    maks24 = 0;
    for (let i = 0; i < jendela.length; i++) {
      const t0 = Date.parse(jendela[i].waktu_utc);
      let jumlah = 0;
      for (let j = i; j < jendela.length; j++) {
        if (Date.parse(jendela[j].waktu_utc) - t0 >= 24 * 3600_000) break;
        jumlah += jendela[j].tp_mm;
      }
      maks24 = Math.max(maks24, jumlah);
    }
    maks24 = Math.round(maks24 * 10) / 10;
    const tAkum = tingkatDariAkumulasi(maks24);
    if (tAkum !== "normal") {
      alasan.push(`Akumulasi hujan prakiraan hingga ${maks24} mm dalam 24 jam`);
    }
    tingkat = tingkatMaks(tingkat, tAkum);
  } else {
    alasan.push("BMKG tidak menerbitkan curah hujan (mm); tingkat dihitung dari jenis cuaca saja");
  }

  return {
    tingkat,
    alasan,
    curah_24j_maks_mm: maks24,
    cuaca_terberat: { deskripsi: terberat.deskripsi, waktu_lokal: terberat.waktu_lokal },
    jendela_awal: jendela[0].waktu_utc,
    jendela_akhir: jendela[jendela.length - 1].waktu_utc,
    jumlah_slot: jendela.length,
  };
}
