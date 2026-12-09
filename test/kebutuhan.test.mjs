import { test } from "node:test";
import assert from "node:assert/strict";
import { validasiKebutuhan, kelompokkan } from "../lib/kebutuhan.mjs";
import { cekData } from "../scripts/cek-data.mjs";

const sumber = [{ nama: "ANTARA", url: "https://www.antaranews.com/x", tanggal_terbit: "2026-12-08" }];
const butir = (ubah = {}) => ({
  id: "a",
  target: { tingkat: "kabupaten", id: "bener-meriah" },
  kategori: "pangan",
  status: "dilaporkan",
  uraian: "Kebutuhan dasar warga",
  sumber,
  diperbarui: "2026-12-09T10:00:00+07:00",
  ...ubah,
});
const ctx = { idArea: new Set(["aceh-tengah/ketol/bergang"]), slugKab: new Set(["bener-meriah", "aceh-tengah"]) };

test("butir sah lolos", () => {
  assert.deepEqual(validasiKebutuhan({ kebutuhan: [butir()] }, ctx), { galat: [], peringatan: [] });
});

test("tanpa sumber, kategori asing, atau jumlah tanpa satuan ditolak", () => {
  const { galat } = validasiKebutuhan(
    { kebutuhan: [butir({ sumber: [] }), butir({ id: "b", kategori: "senjata" }), butir({ id: "c", jumlah: { nilai: 5 } })] },
    ctx,
  );
  assert.ok(galat.some((g) => g.includes("sumber wajib")));
  assert.ok(galat.some((g) => g.includes("kategori tidak dikenal")));
  assert.ok(galat.some((g) => g.includes("jumlah harus")));
});

test("id ganda dan url non-https ditolak", () => {
  const { galat } = validasiKebutuhan(
    { kebutuhan: [butir(), butir({ sumber: [{ ...sumber[0], url: "http://x" }] })] },
    ctx,
  );
  assert.ok(galat.some((g) => g.includes("id ganda")));
  assert.ok(galat.some((g) => g.includes("https")));
});

test("area yang belum ada di geojson hanya peringatan", () => {
  const r = validasiKebutuhan({ kebutuhan: [butir({ target: { tingkat: "area", id: "gayo-lues/a/b" } })] }, ctx);
  assert.equal(r.galat.length, 0);
  assert.equal(r.peringatan.length, 1);
});

test("kelompokkan mengurutkan mendesak lebih dulu", () => {
  const g = kelompokkan({ kebutuhan: [butir({ id: "1", status: "terpenuhi" }), butir({ id: "2", status: "mendesak" })] });
  assert.deepEqual(g["kabupaten:bener-meriah"].map((k) => k.id), ["2", "1"]);
});

test("data/kebutuhan-bantuan.json di repo sah", async () => {
  const { galat } = await cekData();
  assert.deepEqual(galat, []);
});
