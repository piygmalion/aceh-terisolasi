import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cocokkanDesa, golongkan, normal, ringkasPerArea, titikDalam, validasiBangunan, validasiPenduduk } from "../lib/bangunan.mjs";

const kotak = { type: "Polygon", coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]] };
const batas = { features: [{ geometry: kotak, properties: { id: "kab/kec/desa", nama: "Desa", kecamatan: "Putri Betung" } }] };
const src = [{ nama: "Uji", url: "https://contoh.id", tanggal_terbit: "2026-12-09" }];
const baca = async (p) => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url), "utf8"));

test("titikDalam menghormati lubang poligon", () => {
  assert.equal(titikDalam([1, 1], kotak), true);
  assert.equal(titikDalam([5, 5], kotak), false);
  assert.equal(titikDalam([11, 1], kotak), false);
});

test("cocokkanDesa menolak titik bila kecamatan sumber berbeda", () => {
  assert.equal(cocokkanDesa(1, 1, batas, "Kec. Puteri Betung")?.id, "kab/kec/desa");
  assert.equal(cocokkanDesa(1, 1, batas, null)?.id, "kab/kec/desa");
  assert.equal(cocokkanDesa(1, 1, batas, "Blangkejeren"), null);
  assert.equal(cocokkanDesa(NaN, 1, batas, null), null);
});

test("normal menyamakan ejaan", () => {
  assert.equal(normal("Kec. Puteri Betung"), normal("Putri Betung"));
});

test("golongkan jenis bangunan", () => {
  assert.equal(golongkan({ nama: "Meunasah Mawaddah", jenisSumber: "masjid" }), "meunasah");
  assert.equal(golongkan({ nama: "Mesjid Al Muttaqin" }), "masjid");
  assert.equal(golongkan({ nama: "Puskesmas Samar Kilang" }), "puskesmas");
  assert.equal(golongkan({ nama: "SDN 10 Ketol", jenisSumber: "SD" }), "sekolah");
  assert.equal(golongkan({ nama: "", jenisSumber: "shelter" }), "lainnya");
});

test("validasi menolak bangunan tanpa sumber dan area tak dikenal", () => {
  const fc = { features: [{ geometry: { type: "Point", coordinates: [1, 1] }, properties: { id: "a", nama: "X", jenis: "sekolah", area_id: "tidak/ada", presisi_lokasi: "desa", sumber: [] } }] };
  const g = validasiBangunan(fc, new Set(["kab/kec/desa"]));
  assert.ok(g.some((x) => x.includes("sumber")));
  assert.ok(g.some((x) => x.includes("area_id")));
});

test("validasi penduduk mewajibkan metode dan bilangan bulat", () => {
  const ok = { area: [{ area_id: "kab/kec/desa", jiwa: 10, kk: 3, metode: "estimasi dari profil desa", sumber: src }] };
  assert.deepEqual(validasiPenduduk(ok, new Set(["kab/kec/desa"])), []);
  const salah = { area: [{ area_id: "kab/kec/desa", jiwa: 10.5, metode: "tebakan", sumber: src }] };
  assert.equal(validasiPenduduk(salah, new Set(["kab/kec/desa"])).length, 2);
  const bpbdRusak = { area: [{ area_id: "kab/kec/desa", jiwa: 10, metode: "estimasi", sumber: src, terisolasi: { jiwa: -1, waktu: "kemarin", sumber: [] } }] };
  assert.equal(validasiPenduduk(bpbdRusak, new Set(["kab/kec/desa"])).length, 3);
});

test("berkas data bangunan dan penduduk sah dan merujuk desa yang ada", async () => {
  const [areas, bangunan, penduduk] = await Promise.all([baca("data/daerah-terisolasi.geojson"), baca("data/bangunan-publik.geojson"), baca("data/penduduk-terisolasi.json")]);
  const idArea = new Set(areas.features.map((f) => f.properties.id));
  assert.deepEqual(validasiBangunan(bangunan, idArea), []);
  assert.deepEqual(validasiPenduduk(penduduk, idArea), []);
  assert.equal(penduduk.metadata.total_jiwa, penduduk.area.reduce((s, a) => s + a.jiwa, 0));
  const r = ringkasPerArea(bangunan);
  assert.ok(Object.values(r).every((x) => x.jumlah > 0));
});
