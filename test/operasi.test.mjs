import { test } from "node:test";
import assert from "node:assert/strict";
import { gabungkanArea, bandingkanPrioritas, alasanPrioritas, ringkas, validasiLaporanWarga, saringLaporanWarga, rapatkanAngka, bolehTimpaLaporan } from "../lib/operasi.mjs";
import { bacaJson } from "../lib/berkas.mjs";

const titik = (id, props = {}, c = [96.9, 4.6]) => ({
  type: "Feature", geometry: { type: "Point", coordinates: c },
  properties: { id, nama: id, jenis: "desa", kabupaten: "Aceh Tengah", status_akses: "terputus", sumber: [], ...props },
});
const fc = (features) => ({ type: "FeatureCollection", features });

test("gabungkanArea: data yang belum ada tetap null, bukan nol", () => {
  const [r] = gabungkanArea({ areas: fc([titik("a")]) });
  assert.equal(r.penduduk, null);
  assert.deepEqual(r.bangunan_publik, []);
  assert.equal(r.peringatan.tingkat, "tidak_tersedia");
  assert.equal(ringkas([r]).jiwa, null);
});

test("gabungkanArea: menempelkan peringatan, kebutuhan, penduduk, bangunan, jaringan, laporan", () => {
  const [r] = gabungkanArea({
    areas: fc([titik("x/y/a")]),
    peringatanPerArea: [{ id: "x/y/a", tingkat: "siaga", alasan: ["hujan lebat"], status_cuaca: "ok", prakiraan_dari: "area" }],
    kebutuhan: { kebutuhan: [
      { id: "k1", target: { tingkat: "area", id: "x/y/a" }, status: "mendesak" },
      { id: "k2", target: { tingkat: "kabupaten", id: "aceh-tengah" }, status: "mendesak" },
    ] },
    penduduk: { area: [{ area_id: "x/y/a", jiwa: 500, metode: "laporan BPBD" }] },
    bangunan: fc([{ type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] }, properties: { id: "b", area_id: "x/y/a", jenis: "sekolah" } }]),
    jaringan: { desa: [{ id: "x/y/a", penilaian: "terputus_menurut_model" }], potongan: [{ id: "ruas/1", nama: "Jembatan Z", desa_pulih_bila_dibuka: ["x/y/a"] }] },
    laporan: fc([{ type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] }, properties: { id: "l", area_id: "x/y/a" } }]),
  });
  assert.equal(r.peringatan.tingkat, "siaga");
  assert.equal(r.kebutuhan.length, 1, "kebutuhan kabupaten tidak masuk ke area");
  assert.equal(r.jumlah_mendesak, 1);
  assert.equal(r.penduduk.jiwa, 500);
  assert.equal(r.bangunan_publik.length, 1);
  assert.deepEqual(r.ruas_pembuka.map((x) => x.id), ["ruas/1"]);
  assert.equal(r.laporan_warga.length, 1);
  assert.equal(r.kabupaten_slug, "aceh-tengah");
  assert.ok(alasanPrioritas(r).includes("hujan siaga"));
});

test("urutan prioritas: peringatan, lalu akses, lalu kebutuhan mendesak, lalu jiwa", () => {
  const b = (id, tingkat, akses, mendesak = 0, jiwa) => ({
    id, nama: id, status_akses: akses, peringatan: { tingkat }, jumlah_mendesak: mendesak,
    penduduk: jiwa == null ? null : { jiwa }, bangunan_publik: [],
  });
  const urut = [
    b("normal-terputus", "normal", "terputus"),
    b("siaga-terbatas", "siaga", "terbatas"),
    b("normal-terputus-mendesak", "normal", "terputus", 1),
    b("normal-terputus-jiwa", "normal", "terputus", 0, 900),
    b("belum", "tidak_tersedia", "terputus", 3, 5000),
    b("normal-terbatas", "normal", "terbatas"),
  ].sort(bandingkanPrioritas).map((x) => x.id);
  assert.deepEqual(urut, ["siaga-terbatas", "normal-terputus-mendesak", "normal-terputus-jiwa", "normal-terputus", "normal-terbatas", "belum"]);
});

const lapor = (ubah = {}) => ({
  type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] },
  properties: {
    id: "tdm-1", kategori: "akses", status_verifikasi: "belum_diverifikasi", uraian: "Jalan tertutup longsor",
    waktu_kejadian: "2026-12-09T08:00:00+07:00", waktu_lapor: "2026-12-09T09:00:00+07:00",
    sumber: { nama: "The Drying Memories" }, ...ubah,
  },
});

test("laporan warga: contoh sah lolos", () => {
  assert.deepEqual(validasiLaporanWarga(fc([lapor()])), []);
});

test("laporan warga: data pribadi, koordinat luar Aceh, dan kategori asing ditolak", () => {
  const g = validasiLaporanWarga(fc([
    lapor({ id: "a", nama_pelapor: "Budi" }),
    lapor({ id: "b", uraian: "Hubungi saya di 081234567890" }),
    lapor({ id: "c", kategori: "politik" }),
    { ...lapor({ id: "d" }), geometry: { type: "Point", coordinates: [106.8, -6.2] } },
    lapor({ id: "e", area_id: "tidak/ada" }),
  ]), { idArea: new Set(["aceh-tengah/ketol/bergang"]) });
  for (const pola of ["nama_pelapor", "nomor telepon", "kategori tidak dikenal", "di luar Aceh", "area_id tidak/ada"]) {
    assert.ok(g.some((x) => x.includes(pola)), `galat "${pola}" tidak muncul: ${g.join("; ")}`);
  }
});

test("berkas laporan-warga.geojson di repo sah", async () => {
  const [lap, areas] = await Promise.all([bacaJson("data/laporan-warga.geojson"), bacaJson("data/daerah-terisolasi.geojson")]);
  assert.deepEqual(validasiLaporanWarga(lap, { idArea: new Set(areas.features.map((f) => f.properties.id)) }), []);
});

test("laporan warga: uraian panjang, NIK, email, koordinat terlalu presisi, dan video bukan https ditolak", () => {
  const g = validasiLaporanWarga(fc([
    lapor({ id: "a", uraian: "x".repeat(1001) }),
    lapor({ id: "b", uraian: "NIK saya 1104012345678901" }),
    lapor({ id: "c", uraian: "kirim ke warga@contoh.id" }),
    { ...lapor({ id: "d" }), geometry: { type: "Point", coordinates: [96.91234, 4.6] } },
    lapor({ id: "e", video: ["http://contoh.id/v"] }),
  ]));
  for (const pola of ["lebih dari 1000", "16 digit", "email", "3 desimal", "video harus"]) {
    assert.ok(g.some((x) => x.includes(pola)), `galat "${pola}" tidak muncul: ${g.join("; ")}`);
  }
  assert.deepEqual(validasiLaporanWarga(fc([lapor({ video: ["https://thedryingmemories.id/api/kiriman/x/video"] })])), []);
});

test("saringLaporanWarga: yang sah disimpan, yang melanggar dan id ganda dibuang", () => {
  const { sah, dibuang } = saringLaporanWarga(fc([
    lapor({ id: "a" }),
    lapor({ id: "b", uraian: "telp 081234567890" }),
    lapor({ id: "a" }),
    lapor({ id: "c", area_id: "aceh-tengah/ketol/bergang" }),
  ]), { idArea: new Set(["aceh-tengah/ketol/bergang"]) });
  assert.deepEqual(sah.map((f) => f.properties.id), ["a", "c"]);
  assert.deepEqual(dibuang.map((d) => d.id), ["b", "a"]);
  assert.equal(saringLaporanWarga({}).sah.length, 0);
});

test("saringLaporanWarga: kolom di luar skema tidak ikut terbit", () => {
  const f = lapor({ id: "a", kontak: "Pak Amir", sumber: { nama: "The Drying Memories", url: "https://thedryingmemories.id", pengirim: "Amir" } });
  const { sah: [hasil] } = saringLaporanWarga(fc([{ ...f, id: 7, pelapor: "Amir" }]));
  assert.deepEqual(Object.keys(hasil).sort(), ["geometry", "properties", "type"]);
  assert.equal(hasil.properties.kontak, undefined);
  assert.deepEqual(hasil.properties.sumber, { nama: "The Drying Memories", url: "https://thedryingmemories.id" });
  assert.equal(hasil.properties.uraian, f.properties.uraian);
});

test("validasiLaporanWarga: video_durasi harus sepanjang daftar video", () => {
  const dasar = {
    id: "tdm-video-1", kategori: "akses", uraian: "Jembatan hanyut lagi.", waktu_kejadian: "2026-12-08T00:00:00Z",
    waktu_lapor: "2026-12-09T00:00:00Z", status_verifikasi: "belum_diverifikasi", sumber: { nama: "The Drying Memories" },
    video: ["https://thedryingmemories.id/api/kiriman/x/video"],
  };
  const fc = (p) => ({ type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [96.683, 4.641] }, properties: p }] });
  assert.deepEqual(validasiLaporanWarga(fc({ ...dasar, video_durasi: [42] })), []);
  assert.deepEqual(validasiLaporanWarga(fc({ ...dasar, video_durasi: [null] })), []);
  assert.equal(validasiLaporanWarga(fc({ ...dasar, video_durasi: [42, 10] })).length, 1);
  assert.equal(validasiLaporanWarga(fc({ ...dasar, video_durasi: [-3] })).length, 1);
});

test("laporan warga: nomor telepon dan NIK berspasi, bertitik, atau berstrip tetap ditolak", () => {
  const contoh = [
    "Hubungi 0812 3456 7890",
    "Hubungi 0812-3456-7890",
    "WA +62 812 3456 7890",
    "Telp 0812.3456.7890",
    "NIK 1104 0123 4567 8901",
  ];
  for (const uraian of contoh) {
    const g = validasiLaporanWarga(fc([lapor({ uraian })]));
    assert.ok(g.some((x) => x.includes("nomor telepon") || x.includes("16 digit")), `lolos: "${uraian}"`);
  }
});

test("laporan warga: angka biasa tidak dikira nomor telepon", () => {
  for (const uraian of [
    "Jalan putus 3 km dari desa, 120 KK terjebak sejak 7 Desember 2026",
    "Sekitar 2.500 jiwa, jembatan 22 m hanyut pukul 08.30",
    "Longsor di km 08 arah Blangkejeren, 1.200 meter",
  ]) {
    assert.deepEqual(validasiLaporanWarga(fc([lapor({ uraian })])), [], uraian);
  }
  assert.equal(rapatkanAngka("0812 3456-7890"), "081234567890");
});

test("bolehTimpaLaporan: tarikan kosong tidak menghapus laporan yang ada", () => {
  assert.equal(bolehTimpaLaporan(11, 0).boleh, false);
  assert.match(bolehTimpaLaporan(11, 0).alasan, /11 laporan/);
  assert.equal(bolehTimpaLaporan(11, 0, { izinkanKosong: true }).boleh, true);
  assert.equal(bolehTimpaLaporan(0, 0).boleh, true);
  assert.equal(bolehTimpaLaporan(11, 3).boleh, true);
});

test("laporan ditolak tidak masuk panel desa", () => {
  const lap = (id, status_verifikasi) => ({ type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] }, properties: { id, area_id: "x/y/a", status_verifikasi } });
  const [r] = gabungkanArea({ areas: fc([titik("x/y/a")]), laporan: fc([lap("l1", "belum_diverifikasi"), lap("l2", "ditolak")]) });
  assert.deepEqual(r.laporan_warga.map((p) => p.id), ["l1"]);
});

test("laporan warga: nomor telepon di sumber.nama ditolak", () => {
  const g = validasiLaporanWarga(fc([lapor({ sumber: { nama: "Budi 0812 3456 7890" } })]));
  assert.ok(g.some((x) => x.includes("sumber.nama memuat")), g.join("; "));
});

test("umur data: jalan > 72 jam perlu cek ulang; mendesak > 48 jam tampil tapi tidak menaikkan urutan", () => {
  const kini = Date.parse("2026-12-15T12:00:00+07:00");
  const mendesak = (id, area, diperbarui) => ({ id, target: { tingkat: "area", id: area }, status: "mendesak", diperbarui });
  const baris = gabungkanArea({
    areas: fc([titik("lama", { diperbarui: "2026-12-09T10:00:00+07:00" }), titik("baru", { diperbarui: "2026-12-14T10:00:00+07:00" }), titik("polos")]),
    kebutuhan: { kebutuhan: [mendesak("k1", "lama", "2026-12-09T10:00:00+07:00"), mendesak("k2", "baru", "2026-12-15T08:00:00+07:00")] },
    nowMs: kini,
  });
  const r = Object.fromEntries(baris.map((x) => [x.id, x]));
  assert.equal(r.lama.cek_ulang, true);
  assert.equal(r.baru.cek_ulang, false);
  assert.equal(r.polos.cek_ulang, false, "tanpa tanggal tidak ditebak basi");
  assert.equal(r.lama.jumlah_mendesak, 1, "kebutuhan lama tetap terhitung tampil");
  assert.equal(r.lama.jumlah_mendesak_lama, 1);
  assert.ok(alasanPrioritas(r.lama).includes("1 kebutuhan mendesak perlu cek ulang"));
  assert.deepEqual([r.polos, r.lama, r.baru].sort(bandingkanPrioritas).map((x) => x.id)[0], "baru");
  const s = ringkas(baris);
  assert.equal(s.mendesak, 2);
  assert.equal(s.mendesak_lama, 1);
  assert.equal(s.cek_ulang, 1);
  // Tanpa nowMs (uji lama, skrip) tidak ada penuaan.
  assert.equal(gabungkanArea({ areas: fc([titik("lama", { diperbarui: "2020-01-01T00:00:00Z" })]) })[0].cek_ulang, false);
});
