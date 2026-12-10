import { test } from "node:test";
import assert from "node:assert/strict";
import { kategoriDesa, selubung, kelompokKawasan } from "../lib/kawasan.mjs";

test("kategoriDesa memetakan penilaian model ke kategori awam", () => {
  const kritis = new Set(["a"]);
  assert.equal(kategoriDesa("x", undefined, kritis), "tanpa_model");
  assert.equal(kategoriDesa("x", { penilaian: "terputus_menurut_model" }, kritis), "putus");
  assert.equal(kategoriDesa("x", { penilaian: "jauh_dari_jalan" }, kritis), "jauh");
  assert.equal(kategoriDesa("x", { penilaian: "tidak_terhubung_di_osm" }, kritis), "celah");
  assert.equal(kategoriDesa("a", { penilaian: "masih_terhubung_menurut_model" }, kritis), "satu_jalur");
  assert.equal(kategoriDesa("b", { penilaian: "masih_terhubung_menurut_model" }, kritis), "belum_terpetakan");
  assert.equal(kategoriDesa("b", { penilaian: "rute_memutar" }, kritis), "memutar");
});

test("selubung cembung membuang titik di dalam", () => {
  const s = selubung([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1], [1, 0]]);
  assert.equal(s.length, 4);
  assert.ok(!s.some(([x, y]) => x === 1 && y === 1));
});

test("kelompokKawasan menjumlah desa, warga, dan kategori terparah per kecamatan", () => {
  const batas = new Map([["a", { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }]]);
  const k = kelompokKawasan([
    { id: "a", kecamatan: "K1", kabupaten: "B", koordinat: [0.5, 0.5], kategori: "belum_terpetakan", jiwa: 100, perkiraan: true },
    { id: "b", kecamatan: "K1", kabupaten: "B", koordinat: [3, 3], kategori: "satu_jalur", jiwa: null },
    { id: "c", kecamatan: "K2", kabupaten: "B", koordinat: [9, 9], kategori: "jauh", jiwa: 50 },
  ], batas);
  assert.equal(k.length, 2);
  const k1 = k.find((x) => x.kecamatan === "K1");
  assert.deepEqual(k1.desa, ["a", "b"]);
  assert.equal(k1.jiwa, 100);
  assert.equal(k1.jiwa_lengkap, false);
  assert.equal(k1.terparah, "satu_jalur");
  assert.ok(k1.selubung.length >= 3);
  const k2 = k.find((x) => x.kecamatan === "K2");
  assert.equal(k1.jiwa_perkiraan, true);
  assert.equal(k2.jiwa_perkiraan, false);
  assert.equal(k2.selubung.length, 1);
  assert.deepEqual(k2.pusat, [9, 9]);
});
