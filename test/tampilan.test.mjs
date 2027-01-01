import { test } from "node:test";
import assert from "node:assert/strict";
import { pilihJiwa, jiwaBaris, teksJiwa, cuacaKini, dataBasi } from "../lib/tampilan.mjs";
import { gabungkanArea, alasanPrioritas, ringkas, bandingkanPrioritas } from "../lib/operasi.mjs";
import { bacaJson } from "../lib/berkas.mjs";

const SRC = [{ nama: "BPBD", url: "https://contoh.id", tanggal_terbit: "2026-12-09" }];
const estimasi = { area_id: "a/b/c", jiwa: 715, kk: 176, metode: "estimasi dari profil desa", rentang_jiwa: { min: 504, max: 715 }, sumber: SRC };

test("pilihJiwa: angka BPBD menang atas estimasi, estimasi ditandai perkiraan", () => {
  const w = pilihJiwa({ ...estimasi, terisolasi: { jiwa: 550, kk: 181, waktu: "2026-12-09T16:30:00+07:00", sumber: SRC } });
  assert.equal(w.jiwa, 550);
  assert.equal(w.kk, 181);
  assert.equal(w.asal, "terisolasi");
  assert.equal(w.perkiraan, false);
  const e = pilihJiwa(estimasi);
  assert.equal(e.jiwa, 715);
  assert.equal(e.perkiraan, true);
  assert.deepEqual(e.rentang, { min: 504, max: 715 });
});

test("pilihJiwa: metode laporan/data resmi bukan perkiraan; tanpa angka = null", () => {
  assert.equal(pilihJiwa({ jiwa: 10, metode: "laporan BPBD" }).perkiraan, false);
  assert.equal(pilihJiwa({ jiwa: 10, metode: "data resmi Dukcapil" }).asal, "resmi");
  assert.equal(pilihJiwa({ jiwa: null, metode: "estimasi" }), null);
  assert.equal(pilihJiwa(null), null);
  assert.equal(pilihJiwa({ jiwa: 5, metode: "estimasi", terisolasi: { jiwa: "banyak" } }).jiwa, 5, "terisolasi rusak diabaikan");
});

test("teksJiwa: perkiraan diberi ± dan bintang, BPBD diberi sumber dan tanggal", () => {
  assert.equal(teksJiwa(pilihJiwa(estimasi)), "±715 jiwa*");
  assert.equal(teksJiwa(pilihJiwa({ ...estimasi, terisolasi: { jiwa: 550, waktu: "2026-12-09T16:30:00+07:00", sumber: SRC } })), "550 jiwa terisolasi (BPBD 9 Des)");
  assert.equal(teksJiwa(null), null);
});

test("ringkas, urutan, dan alasan memakai satu angka jiwa yang sama", () => {
  const titik = (id) => ({ type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] }, properties: { id, nama: id, jenis: "desa", status_akses: "terputus", sumber: [] } });
  const baris = gabungkanArea({
    areas: { features: [titik("x/y/bpbd"), titik("x/y/est")] },
    penduduk: { area: [
      { ...estimasi, area_id: "x/y/bpbd", jiwa: 900, terisolasi: { jiwa: 100, waktu: "2026-12-09T16:30:00+07:00", sumber: SRC } },
      { ...estimasi, area_id: "x/y/est", jiwa: 300 },
    ] },
  }).sort(bandingkanPrioritas);
  assert.deepEqual(baris.map((r) => r.id), ["x/y/est", "x/y/bpbd"], "300 (estimasi) di atas 100 (BPBD), bukan 900");
  const r = ringkas(baris);
  assert.equal(r.jiwa, 400);
  assert.equal(r.jiwa_perkiraan, 1);
  assert.ok(alasanPrioritas(baris[1]).includes("100 jiwa terisolasi (BPBD 9 Des)"));
  assert.equal(jiwaBaris({ penduduk: { jiwa: 7, metode: "estimasi" } }), 7, "tanpa r.warga tetap dihitung dari penduduk");
});

test("ringkas: desa yang sudah pulih tidak dihitung sebagai warga terisolasi", () => {
  const titik = (id, status_akses) => ({ type: "Feature", geometry: { type: "Point", coordinates: [96.9, 4.6] }, properties: { id, nama: id, jenis: "desa", status_akses, sumber: [] } });
  const baris = gabungkanArea({
    areas: { features: [titik("x/y/putus", "terputus"), titik("x/y/pulih", "pulih")] },
    penduduk: { area: [{ ...estimasi, area_id: "x/y/putus", jiwa: 300 }, { ...estimasi, area_id: "x/y/pulih", jiwa: 200 }] },
  });
  const r = ringkas(baris);
  assert.equal(r.jiwa, 300);
  assert.equal(r.jiwa_dari_area, 1);
});

test("data: Karang Ampar memakai angka BPBD 550 jiwa, bukan estimasi 715", async () => {
  const pd = await bacaJson("data/penduduk-terisolasi.json");
  const ka = pd.area.find((a) => a.area_id === "aceh-tengah/ketol/karang-ampar");
  assert.equal(pilihJiwa(ka).jiwa, 550);
  assert.equal(pd.metadata.jumlah_desa_angka_bpbd, pd.area.filter((a) => a.terisolasi).length);
  assert.equal(pd.metadata.total_jiwa_terisolasi_bpbd, pd.area.reduce((s, a) => s + (a.terisolasi?.jiwa ?? 0), 0));
});

import { perluLencanaHujan, nadaAngka, kartuAngka } from "../lib/tampilan.mjs";

test("lencana hujan hanya untuk waspada, siaga, awas", () => {
  assert.deepEqual(["normal", "tidak_tersedia", "waspada", "siaga", "awas"].map(perluLencanaHujan), [false, false, true, true, true]);
});

test("kartu angka: desa dan jalan dipisah, nol selalu netral", () => {
  const r = { desa_terputus: 35, ruas_putus: 0, terbatas: 14, ruas_terbatas: 11, peringatan_tersedia: 60, awas_siaga: 0, mendesak: 3, jiwa: 15004, jiwa_dari_area: 35, jiwa_perkiraan: 23 };
  const k = Object.fromEntries(kartuAngka(r).map((x) => [x.kunci, x]));
  assert.equal(k.desa.label, "desa terputus");
  assert.equal(k.desa.nada, "bahaya");
  assert.equal(k.ruas.nada, "netral", "0 jalan putus tidak merah");
  assert.equal(k.ruas.tambahan, "+11 terbatas");
  assert.equal(k.hujan.nada, "netral");
  assert.equal(k.warga.nilai, "±15.004");
  assert.equal(nadaAngka(null, "bahaya"), "netral");
  const tanpa = Object.fromEntries(kartuAngka({ ...r, peringatan_tersedia: 0, jiwa: null }).map((x) => [x.kunci, x]));
  assert.equal(tanpa.hujan.nilai, "—");
  assert.equal(tanpa.warga.label, "warga: belum ada data");
});

import { kelompokkanTanda, aksesTerparah } from "../lib/tampilan.mjs";

test("kelompokkanTanda: titik berdekatan digabung, pemimpin = titik pertama (prioritas)", () => {
  const k = kelompokkanTanda([
    { id: "utama", x: 100, y: 100 }, { id: "jauh", x: 300, y: 100 }, { id: "dekat", x: 110, y: 105 },
  ], { radius: 30 });
  assert.deepEqual(k.map((g) => g.anggota), [["utama", "dekat"], ["jauh"]]);
  assert.deepEqual([k[0].x, k[0].y], [100, 100]);
});

test("kelompokkanTanda: tidak ada dua gelembung yang pemimpinnya lebih dekat dari radius", () => {
  // b membentuk kelompok sendiri (40 px dari a), lalu c (25 px dari b) ikut b; pemimpin a–b 40 > 30.
  // d (25 px dari a, 20 dari b): ikut a. Hasil akhirnya tetap tidak boleh ada pemimpin yang berdekatan.
  const titik = Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, x: (i * 37) % 200, y: (i * 53) % 120 }));
  const k = kelompokkanTanda(titik, { radius: 30 });
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    assert.ok((k[i].x - k[j].x) ** 2 + (k[i].y - k[j].y) ** 2 > 900, `kelompok ${i} dan ${j} menumpuk`);
  }
  assert.equal(k.reduce((n, g) => n + g.anggota.length, 0), 40, "tidak ada titik yang hilang");
});

test("aksesTerparah", () => {
  assert.equal(aksesTerparah(["pulih", "terbatas"]), "terbatas");
  assert.equal(aksesTerparah(["pulih", "terputus", "belum_diketahui"]), "terputus");
  assert.equal(aksesTerparah([]), "belum_diketahui");
});

test("cuacaKini: slot terdekat per kabupaten, teks terbanyak, suhu rata-rata, null bila basi", () => {
  const t0 = Date.parse("2026-12-13T02:00:00Z");
  const desa = (kotkab, deskripsi, suhu_c, jam = 0) => ({ status: "ok", lokasi: { kotkab }, slot: [
    { waktu_utc: new Date(t0 + jam * 3600_000).toISOString(), waktu_lokal: "2026-12-13 09:00:00", deskripsi, suhu_c },
    { waktu_utc: new Date(t0 + (jam + 3) * 3600_000).toISOString(), deskripsi: "Hujan Lebat", suhu_c: 10 },
  ] });
  const hasil = { a: desa("Aceh Tengah", "Berawan", 20), b: desa("Aceh Tengah", "Berawan", 23), c: desa("Aceh Tengah", "Cerah", 25), d: desa("Gayo Lues", "Hujan Ringan", null), e: { status: "gagal", lokasi: { kotkab: "Aceh Tengah" } } };
  assert.deepEqual(cuacaKini(hasil, "Aceh Tengah", t0 + 3600_000), { deskripsi: "Berawan", suhu: 23, waktu_lokal: "2026-12-13 09:00:00", jumlah_desa: 3 });
  assert.equal(cuacaKini(hasil, "Gayo Lues", t0).suhu, null);
  assert.equal(cuacaKini(hasil, "Aceh Tenggara", t0), null);
  assert.equal(cuacaKini(hasil, "Aceh Tengah", t0 + 10 * 3600_000), null);
});

test("dataBasi: lebih dari 12 jam basi; tanpa waktu atau waktu rusak tidak", () => {
  const kini = Date.parse("2026-12-15T12:00:00+07:00");
  assert.equal(dataBasi("2026-12-15T00:30:00+07:00", kini), false);
  assert.equal(dataBasi("2026-12-14T23:59:00+07:00", kini), true);
  assert.equal(dataBasi(null, kini), false);
  assert.equal(dataBasi("bukan tanggal", kini), false);
});

test("lokasiTempat: koordinat [bujur, lintang] jadi teks lintang, bujur dan tautan Google Maps", async () => {
  const { lokasiTempat } = await import("../lib/tampilan.mjs");
  const l = lokasiTempat([96.845678, -4.612345], "titik_sumber", "jembatan");
  assert.equal(l.teks, "-4.61235, 96.84568");
  assert.equal(l.peta, "https://www.google.com/maps/search/?api=1&query=-4.61235,96.84568");
  assert.equal(l.perkiraan, false);
  assert.equal(lokasiTempat([96.8, 4.6], "perkiraan", "desa").perkiraan, true);
  assert.equal(lokasiTempat([96.8, 4.6], "desa", "jalan").perkiraan, true, "titik tengah desa untuk jalan = perkiraan");
  assert.equal(lokasiTempat([96.8, 4.6], "desa", "desa").perkiraan, false);
  assert.equal(lokasiTempat(null), null);
  assert.equal(lokasiTempat([NaN, 4]), null);
  assert.equal(lokasiTempat([96.8, 95]), null);
});
