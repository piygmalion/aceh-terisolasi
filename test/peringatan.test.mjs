import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { uraiPrakiraan } from "../lib/bmkg.mjs";
import { bangunPeringatan, nilaiTarget, peringkatRisiko, pilihAdm4 } from "../lib/peringatan.mjs";
import { slugKabupaten } from "../lib/wilayah.mjs";

const baca = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const fixture = await baca("./fixtures/bmkg-prakiraan-cuaca.json");
const kabupaten = await baca("../data/rujukan/kabupaten.json");
const risiko = await baca("../data/rujukan/risiko-inarisk.json");
const AWAL = Date.parse("2026-12-01T00:00:00Z");
const ok = { status: "ok", ...uraiPrakiraan(fixture) };

test("slug kabupaten dari nama bebas", () => {
  assert.equal(slugKabupaten("Kab. Aceh Tengah"), "aceh-tengah");
  assert.equal(slugKabupaten("Kabupaten Gayo Lues"), "gayo-lues");
  assert.equal(slugKabupaten("Kota Subulussalam"), "subulussalam");
  assert.equal(slugKabupaten(undefined), null);
});

test("adm4 area dipakai bila ada, selain itu desa perwakilan kabupaten", () => {
  const kab = { adm4_perwakilan: "11.04.01.2003" };
  assert.deepEqual(pilihAdm4({ kode_wilayah: "11.04.05.2010" }, kab), { adm4: "11.04.05.2010", dari: "area" });
  assert.deepEqual(pilihAdm4({ kode_wilayah: "1104082021" }, kab), { adm4: "11.04.08.2021", dari: "area" });
  assert.deepEqual(pilihAdm4({ kode_wilayah: null }, kab), { adm4: "11.04.01.2003", dari: "kabupaten" });
});

test("sumber gagal atau belum diambil menjadi tidak_tersedia, bukan normal", () => {
  assert.equal(nilaiTarget({ adm4: "x", hasilPrakiraan: {}, nowMs: AWAL }).tingkat, "tidak_tersedia");
  const g = nilaiTarget({ adm4: "x", hasilPrakiraan: { x: { status: "gagal", galat: "HTTP 403" } }, nowMs: AWAL });
  assert.equal(g.tingkat, "tidak_tersedia");
  assert.equal(g.status_cuaca, "gagal");
  assert.match(g.alasan[0], /HTTP 403/);
  const basi = nilaiTarget({ adm4: "x", hasilPrakiraan: { x: ok }, nowMs: AWAL + 30 * 86400_000 });
  assert.equal(basi.status_cuaca, "basi");
});

test("akses terputus menaikkan waspada menjadi siaga", () => {
  const biasa = nilaiTarget({ adm4: "x", statusAkses: "pulih", hasilPrakiraan: { x: ok }, nowMs: AWAL });
  const putus = nilaiTarget({ adm4: "x", statusAkses: "terputus", hasilPrakiraan: { x: ok }, nowMs: AWAL });
  assert.equal(biasa.tingkat, "waspada");
  assert.equal(putus.tingkat, "siaga");
  assert.ok(putus.alasan.some((a) => a.includes("terputus")));
});

test("peringkat risiko InaRISK mencakup kabupaten fokus", () => {
  const r = peringkatRisiko(risiko);
  const gl = r.get("gayo-lues").tanah_longsor;
  assert.equal(gl.dari, r.get("aceh-tengah").tanah_longsor.dari);
  assert.ok(gl.peringkat >= 1 && gl.peringkat <= gl.dari);
});

test("bangun peringatan: per area dan empat kabupaten fokus", () => {
  const adm4 = "11.04.05.2010";
  const areas = {
    features: [
      { properties: { id: "aceh-tengah/ketol/bergang", nama: "Bergang", kabupaten: "Aceh Tengah", kode_wilayah: adm4, status_akses: "terputus" } },
      { properties: { id: "bener-meriah/x/y", nama: "Y", kabupaten: "Bener Meriah", kode_wilayah: null, status_akses: "pulih" } },
    ],
  };
  const { perArea, perKabupaten } = bangunPeringatan({ areas, kabupaten, risiko, hasilPrakiraan: { [adm4]: ok }, nowMs: AWAL });
  assert.equal(perArea[0].id, "aceh-tengah/ketol/bergang");
  assert.equal(perArea[0].tingkat, "siaga");
  assert.equal(perArea[1].tingkat, "tidak_tersedia");
  assert.equal(perArea[1].prakiraan_dari, "kabupaten");
  assert.deepEqual(perKabupaten.map((k) => k.id).sort(), ["aceh-tengah", "aceh-tenggara", "bener-meriah", "gayo-lues"]);
  assert.equal(perKabupaten.find((k) => k.id === "aceh-tengah").jumlah_area_terputus, 1);
});
