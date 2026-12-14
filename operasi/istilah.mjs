// Kosakata peta operasi: satu daftar istilah dan kalimat tetap, dipakai daftar, peta, legenda,
// dan rincian. Bahasa awam; satu konsep = satu kata (mis. selalu "Hujan", bukan "Cuaca" atau
// "peringatan hujan"). Lihat docs/sistem-desain.md.
// Teks yang juga tertulis di index.html (agar tampil sebelum JavaScript berjalan) harus sama persis
// dengan nilainya di sini; test/sistem-desain.test.mjs memeriksanya.

export const ISTILAH = {
  /** Satu kata untuk tingkat hujan turunan prakiraan BMKG. */
  hujan: "Hujan",
  jalan: "Jalan",
  lencanaHujan: (label) => `${ISTILAH.hujan} ${label.toLowerCase()}`,
  lencanaJalan: (label) => `${ISTILAH.jalan} ${label.toLowerCase()}`,
  /** Label nama kabupaten di peta; tingkat hujan hanya disebut bila tidak normal. */
  labelKabupaten: (nama, labelTingkat, penting) => (penting ? { nama, tambahan: `hujan ${labelTingkat.toLowerCase()}` } : { nama, tambahan: "" }),
  warnaMenurutAkses: "Warna = keadaan jalan",
  warnaMenurutHujan: "Warna = tingkat hujan",
  gantiKeHujan: "Ganti ke tingkat hujan",
  gantiKeJalan: "Ganti ke keadaan jalan",
  /** Judul lembar bawah ponsel: menyebut isinya, bukan hanya "desa". */
  bukaDaftar: (nDesa, nRuas) => `Daftar lengkap: ${nDesa} desa${nRuas ? `, ${nRuas} jalan/jembatan` : ""}`,
  tutupDaftar: "Tutup daftar",
  detailKosong: "Pilih desa, jalan, atau jembatan di peta atau di tab Prioritas untuk melihat rinciannya di sini.",
  teratas: "Paling perlu didatangi",
  /** Kabar dari unggahan media sosial: selalu disebut belum dicek, terpisah dari data BPBD. */
  kabarMedsos: "Kabar media sosial",
  medsosBelumDicek: "Sumber: media sosial. Belum dicek di lapangan dan tidak dihitung di angka BPBD.",
  /** Kartu ringkas di atas rincian (desain warga v3): status, warga, kebutuhan, bagikan. */
  statusPetunjuk: (n) => `Keadaan jalan di ${n} tempat (desa, jalan, jembatan). Ketuk untuk menyaring daftar.`,
  sejak: (tanggal) => `sejak ${tanggal}`,
  wargaBelum: "warga belum didata",
  pengungsiBelum: "pengungsi belum didata",
  palingDibutuhkan: "Yang paling dibutuhkan",
  bagikan: "Bagikan",
  disalin: "Tautan sudah disalin",
  gagalSalin: "Tautan belum bisa disalin. Salin alamat halaman ini.",
  urutan: "Urutan: tingkat hujan, lalu keadaan jalan, kebutuhan mendesak, jumlah jiwa, bangunan publik.",
};
