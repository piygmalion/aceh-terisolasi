import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { uraiPrakiraan, ringkasPrakiraan, tingkatDariAkumulasi, tingkatDariCuaca, adalahAdm4 } from "../lib/bmkg.mjs";

const fixture = JSON.parse(await readFile(new URL("./fixtures/bmkg-prakiraan-cuaca.json", import.meta.url), "utf8"));
const AWAL = Date.parse("2026-12-01T00:00:00Z");

test("urai prakiraan BMKG menghasilkan slot terurut", () => {
  const u = uraiPrakiraan(fixture);
  assert.equal(u.adm4, "11.01.01.2001");
  assert.equal(u.slot.length, 24);
  assert.equal(u.slot[0].waktu_utc, "2026-12-01T00:00:00.000Z");
  assert.equal(u.slot[3].kode, 63);
  assert.equal(typeof u.slot[0].suhu_c, "number"); // suhu untuk kartu Peringatan dini
});

test("format berubah dilempar sebagai galat, bukan dianggap tanpa hujan", () => {
  assert.throws(() => uraiPrakiraan({}), /Format BMKG berubah/);
  assert.throws(() => uraiPrakiraan({ data: [{ cuaca: [] }] }), /kosong/);
  const rusak = structuredClone(fixture);
  rusak.data[0].cuaca[0][0].tp = "0";
  assert.throws(() => uraiPrakiraan(rusak), /tp/);
});

test("hujan sedang dalam prakiraan memberi tingkat waspada", () => {
  const r = ringkasPrakiraan(uraiPrakiraan(fixture).slot, AWAL);
  assert.equal(r.tingkat, "waspada");
  assert.equal(r.curah_24j_maks_mm, 9.2);
  assert.match(r.alasan[0], /Hujan Sedang/);
});

test("akumulasi 24 jam di atas 50 mm menaikkan ke siaga, di atas 100 ke awas", () => {
  const slot = Array.from({ length: 8 }, (_, i) => ({
    waktu_utc: new Date(AWAL + i * 3 * 3600_000).toISOString(),
    waktu_lokal: null,
    tp_mm: 8,
    kode: 61,
    deskripsi: "Hujan Ringan",
  }));
  assert.equal(ringkasPrakiraan(slot, AWAL).tingkat, "siaga");
  slot.forEach((s) => (s.tp_mm = 14));
  assert.equal(ringkasPrakiraan(slot, AWAL).tingkat, "awas");
});

test("prakiraan yang sudah lewat menghasilkan null", () => {
  assert.equal(ringkasPrakiraan(uraiPrakiraan(fixture).slot, AWAL + 10 * 86400_000), null);
});

test("tingkat dari cuaca dan akumulasi", () => {
  assert.equal(tingkatDariCuaca(95, "Hujan Petir"), "siaga");
  assert.equal(tingkatDariCuaca(65, "Hujan Lebat"), "siaga");
  assert.equal(tingkatDariCuaca(61, "Hujan Ringan"), "normal");
  assert.equal(tingkatDariAkumulasi(19.9), "normal");
  assert.equal(tingkatDariAkumulasi(20), "waspada");
  assert.ok(adalahAdm4("11.04.01.2003"));
  assert.ok(!adalahAdm4("1104"));
  assert.ok(adalahAdm4("1104082021"));
});

// Respons asli BMKG 18 Des 2026 (Karang Rejo): kolom curah hujan `tp` tidak lagi diterbitkan.
const tanpaTp = JSON.parse(await readFile(new URL("./fixtures/bmkg-tanpa-tp-2026-12-18.json", import.meta.url), "utf8"));

test("respons BMKG tanpa tp tetap terurai; curah hujan null, bukan nol", () => {
  const u = uraiPrakiraan(tanpaTp);
  assert.equal(u.adm4, "11.17.05.2041");
  assert.equal(u.slot.length, 19);
  assert.ok(u.slot.every((s) => s.tp_mm === null));
  const r = ringkasPrakiraan(u.slot, Date.parse("2026-12-18T06:00:00Z"));
  assert.equal(r.curah_24j_maks_mm, null);
  assert.equal(r.tingkat, "normal"); // hanya Hujan Ringan
  assert.ok(r.alasan.some((a) => /curah hujan \(mm\)/.test(a)));
});
