import { test } from "node:test";
import assert from "node:assert/strict";
import { ambilJalur, perluJalan } from "../lib/jadwal.mjs";

const jam = (h) => new Date(Date.parse("2026-12-09T10:25:00Z") + h * 3600000);

test("belum 7 jam: lewati", () => {
  assert.equal(perluJalan("2026-12-09T10:25:00Z", jam(6)).jalan, false);
  assert.equal(perluJalan("2026-12-09T10:25:00Z", jam(6.6)).jalan, false);
});

test("pemicu tiap jam yang sedikit lebih awal dari 7 jam tetap jalan", () => {
  assert.equal(perluJalan("2026-12-09T10:25:00Z", jam(6.75)).jalan, true);
  assert.equal(perluJalan("2026-12-09T10:25:00Z", jam(7)).jalan, true);
});

test("pemicu GitHub yang terlewat: jam berikutnya menyusul", () => {
  assert.equal(perluJalan("2026-12-09T10:25:00Z", jam(9.5)).jalan, true);
});

test("tanpa waktu terakhir atau waktu rusak: jalan", () => {
  assert.equal(perluJalan(null).jalan, true);
  assert.equal(perluJalan("bukan-tanggal").jalan, true);
});

test("waktu di masa depan: jalan agar tidak macet selamanya", () => {
  assert.equal(perluJalan("2026-12-10T00:00:00Z", jam(0)).jalan, true);
});

test("ambilJalur", () => {
  assert.equal(ambilJalur({ metadata: { diambil_pada: "x" } }, "metadata.diambil_pada"), "x");
  assert.equal(ambilJalur({}, "metadata.diambil_pada"), undefined);
});
