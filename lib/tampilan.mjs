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

/** Hujan hanya ditampilkan sebagai lencana bila tidak normal; lencana yang selalu sama tidak memberi kabar. */
export const TINGKAT_HUJAN_PENTING = ["waspada", "siaga", "awas"];
export const perluLencanaHujan = (tingkat) => TINGKAT_HUJAN_PENTING.includes(tingkat);

/**
 * Nada warna untuk angka ringkas. Nol dan "belum ada data" selalu netral, supaya angka nol
 * tidak tampak seperti bahaya.
 * @param {number|null} n
 * @param {"bahaya"|"waspada"|"siaga"|"info"} nada nada bila angkanya lebih dari nol
 */
export const nadaAngka = (n, nada) => (typeof n === "number" && n > 0 ? nada : "netral");

/**
 * Kartu angka di kepala panel. Desa dan jalan/jembatan dihitung terpisah agar satuannya jelas.
 * @param {ReturnType<import("./operasi.mjs").ringkas>} r
 * @returns {{kunci:string, nilai:string, label:string, nada:string, tambahan?:string}[]}
 */
export function kartuAngka(r) {
  const siaga = r.peringatan_tersedia ? r.awas_siaga : null;
  return [
    { kunci: "desa", nilai: fmt.format(r.desa_terputus), label: "desa terputus", nada: nadaAngka(r.desa_terputus, "bahaya") },
    { kunci: "ruas", nilai: fmt.format(r.ruas_putus), label: "jalan atau jembatan putus", nada: nadaAngka(r.ruas_putus, "bahaya"), tambahan: r.ruas_terbatas ? `+${fmt.format(r.ruas_terbatas)} terbatas` : undefined },
    siaga == null
      ? { kunci: "hujan", nilai: "—", label: "prakiraan hujan belum ada", nada: "netral" }
      : { kunci: "hujan", nilai: fmt.format(siaga), label: "daerah hujan siaga/awas", nada: nadaAngka(siaga, "siaga") },
    { kunci: "mendesak", nilai: fmt.format(r.mendesak), label: "butuh bantuan segera", nada: nadaAngka(r.mendesak, "bahaya"), tambahan: r.mendesak_lama ? `${fmt.format(r.mendesak_lama)} perlu cek ulang` : undefined },
    r.jiwa == null
      ? { kunci: "warga", nilai: "—", label: "warga: belum ada data", nada: "netral" }
      : { kunci: "warga", nilai: `${r.jiwa_perkiraan ? "±" : ""}${fmt.format(r.jiwa)}`, label: `warga di ${r.jiwa_dari_area} desa`, nada: "info" },
  ];
}

/**
 * Kelompokkan tanda yang berdekatan di layar menjadi satu gelembung berangka.
 * Rakus dan stabil: titik diproses menurut urutan masukan (berikan urutan prioritas), dan
 * setiap titik masuk ke kelompok pertama yang pemimpinnya cukup dekat. Pemimpin = titik
 * pertama kelompok, sehingga desa paling penting menentukan letak gelembung.
 *
 * @param {{id:string, x:number, y:number}[]} titik koordinat piksel pada zoom yang sama
 * @param {{radius?:number}} [opsi] jarak piksel maksimum ke pemimpin kelompok
 * @returns {{x:number, y:number, anggota:string[]}[]}
 */
export function kelompokkanTanda(titik, { radius = 36 } = {}) {
  const kelompok = [];
  const r2 = radius * radius;
  const dekat = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r2;
  for (const t of titik) {
    const k = kelompok.find((g) => dekat(g, t));
    if (k) k.anggota.push(t.id);
    else kelompok.push({ x: t.x, y: t.y, anggota: [t.id] });
  }
  // Pemimpin dua kelompok bisa tetap berdekatan (masing-masing dibentuk sebelum yang lain ada);
  // gabungkan sampai tidak ada lagi gelembung yang saling menumpuk. Kelompok yang lebih dulu menang.
  for (let ubah = true; ubah; ) {
    ubah = false;
    for (let i = 0; i < kelompok.length && !ubah; i++) {
      for (let j = i + 1; j < kelompok.length; j++) {
        if (!dekat(kelompok[i], kelompok[j])) continue;
        kelompok[i].anggota.push(...kelompok[j].anggota);
        kelompok.splice(j, 1);
        ubah = true;
        break;
      }
    }
  }
  return kelompok;
}

/** Status akses terparah di antara beberapa tanda (untuk warna cincin gelembung kelompok). */
const URUT_AKSES = ["pulih", "belum_diketahui", "terbatas", "terputus"];
export function aksesTerparah(daftar) {
  let i = -1;
  for (const a of daftar) i = Math.max(i, URUT_AKSES.indexOf(a));
  return i < 0 ? "belum_diketahui" : URUT_AKSES[i];
}

/**
 * Pilih label yang boleh tampil: label yang lebih dulu di daftar (prioritas lebih tinggi) menang,
 * label yang bertabrakan dengan label terpilih, menabrak rintangan (panel, legenda, tombol),
 * atau keluar dari layar disembunyikan.
 *
 * @param {{id:string, left:number, top:number, right:number, bottom:number}[]} kotak urut prioritas
 * @param {{rintangan?:{left:number,top:number,right:number,bottom:number}[], layar?:{width:number,height:number}, jarak?:number}} [opsi]
 * @returns {Set<string>} id label yang tampil
 */
export function pilihLabel(kotak, { rintangan = [], layar = null, jarak = 2 } = {}) {
  const tampil = new Set();
  const terpakai = [];
  const tabrak = (a, b) => a.left < b.right + jarak && a.right > b.left - jarak && a.top < b.bottom + jarak && a.bottom > b.top - jarak;
  for (const k of kotak) {
    if (!(k.right > k.left && k.bottom > k.top)) continue;
    if (layar && (k.left < 0 || k.top < 0 || k.right > layar.width || k.bottom > layar.height)) continue;
    if (rintangan.some((r) => tabrak(k, r)) || terpakai.some((t) => tabrak(k, t))) continue;
    terpakai.push(k);
    tampil.add(k.id);
  }
  return tampil;
}

/**
 * Cuaca saat ini per kabupaten untuk kartu Peringatan dini: dari semua desa berprakiraan di
 * kabupaten itu, slot BMKG yang paling dekat dengan sekarang (paling jauh 3 jam). Teks cuaca =
 * yang paling banyak disebut; suhu = rata-rata dibulatkan, null bila data belum memuat suhu.
 * @param {object} hasilPrakiraan `hasil` di data/peringatan/prakiraan-bmkg.json
 * @returns {null | {deskripsi:string, suhu:number|null, waktu_lokal:string|null, jumlah_desa:number}}
 */
/** Data yang diambil otomatis (BMKG, laporan warga; jadwal 3 kali sehari) basi bila lebih tua dari `jam`. Tanpa waktu: bukan basi, "belum diambil" ditulis terpisah. */
export const dataBasi = (iso, nowMs = Date.now(), jam = 12) => Boolean(iso) && nowMs - Date.parse(iso) > jam * 3600e3;

/** Ambang "perlu cek ulang" (jam) untuk data yang diisi tangan dari laporan BPBD/media. */
export const UMUR_CEK_ULANG = { jalan: 72, kebutuhan: 48 };
/** Keadaan jalan atau kebutuhan yang lebih tua dari ambangnya perlu dicek ulang. nowMs null = tanpa penuaan. */
export const perluCekUlang = (iso, jenis, nowMs = Date.now()) => nowMs != null && dataBasi(iso, nowMs, UMUR_CEK_ULANG[jenis]);

export function cuacaKini(hasilPrakiraan, namaKabupaten, nowMs = Date.now()) {
  const slot = [];
  for (const h of Object.values(hasilPrakiraan ?? {})) {
    if (h?.status !== "ok" || h.lokasi?.kotkab !== namaKabupaten || !Array.isArray(h.slot)) continue;
    let dekat = null;
    for (const s of h.slot) {
      const jarak = Math.abs(Date.parse(s.waktu_utc) - nowMs);
      if (jarak <= 3 * 3600_000 && (!dekat || jarak < dekat.jarak)) dekat = { s, jarak };
    }
    if (dekat) slot.push(dekat.s);
  }
  if (!slot.length) return null;
  const hitung = new Map();
  for (const s of slot) if (s.deskripsi) hitung.set(s.deskripsi, (hitung.get(s.deskripsi) ?? 0) + 1);
  const deskripsi = [...hitung].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "";
  const suhu = slot.map((s) => s.suhu_c).filter((t) => typeof t === "number");
  return {
    deskripsi,
    suhu: suhu.length ? Math.round(suhu.reduce((a, b) => a + b, 0) / suhu.length) : null,
    waktu_lokal: slot[0].waktu_lokal ?? null,
    jumlah_desa: slot.length,
  };
}

/**
 * Lokasi satu tempat untuk relawan: teks koordinat (lintang, bujur; 5 desimal ≈ 1 m) dan tautan
 * Google Maps. `perkiraan` bila titiknya bukan lokasi pasti (sama dengan teks di kartu ringkas),
 * supaya tidak dipakai sebagai tujuan navigasi tanpa peringatan. Koordinat tidak sah: null.
 */
export function lokasiTempat(koordinat, presisi, jenis) {
  if (!Array.isArray(koordinat) || koordinat.length < 2) return null;
  const [lng, lat] = koordinat;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const teks = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  return {
    teks,
    peta: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)},${lng.toFixed(5)}`,
    perkiraan: presisi === "perkiraan" || (presisi === "desa" && jenis !== "desa"),
  };
}
