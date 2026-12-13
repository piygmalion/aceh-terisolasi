import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { titikMedsos, kabarMedsosPerArea, namaPlatform } from "../lib/medsos.mjs";

const contoh = {
  lokasi: [
    { nama: "A", kabupaten: "Gayo Lues", di_peta: false, id_medsos: "medsos/a", lat: 4.1, lng: 97.0, kabar_warganet: "jembatan putus", sumber: ["https://x.com/a/status/1", "javascript:alert(1)"] },
    { nama: "B tanpa titik", di_peta: false, id_medsos: "medsos/b", lat: null, lng: null },
    { nama: "C di luar Aceh", di_peta: false, id_medsos: "medsos/c", lat: -6.2, lng: 106.8 },
    { nama: "D sudah di peta", di_peta: true, id_peta: "aceh-tengah/ketol/bergang", id_medsos: "medsos/d", lat: 4.5, lng: 96.7, kabar_warganet: "sling", sumber: ["https://www.tiktok.com/@x/video/1"] },
    { nama: "E tanpa id", di_peta: false, lat: 4.2, lng: 97.1 },
  ],
};

test("titikMedsos hanya mengambil lokasi di luar data BPBD yang punya koordinat sah di Aceh", () => {
  const t = titikMedsos(contoh);
  assert.deepEqual(t.map((x) => x.id), ["medsos/a"]);
  assert.deepEqual(t[0].sumber, ["https://x.com/a/status/1"], "tautan selain https dibuang");
});

test("kabarMedsosPerArea mengelompokkan kabar menurut id daerah BPBD", () => {
  const m = kabarMedsosPerArea(contoh);
  assert.deepEqual([...m.keys()], ["aceh-tengah/ketol/bergang"]);
  assert.equal(m.get("aceh-tengah/ketol/bergang")[0].kabar, "sling");
});

test("namaPlatform menyebut platform, bukan akun", () => {
  assert.equal(namaPlatform("https://www.tiktok.com/@akun/video/1"), "TikTok");
  assert.equal(namaPlatform("https://x.com/akun/status/1"), "X");
  assert.equal(namaPlatform("https://www.facebook.com/groups/1/posts/2/"), "Facebook");
  assert.equal(namaPlatform("bukan url"), "Tautan");
});

test("data/percakapan-warganet.json: setiap titik medsos punya id unik dan berada di Aceh", async () => {
  const d = JSON.parse(await readFile(new URL("../data/percakapan-warganet.json", import.meta.url), "utf8"));
  const t = titikMedsos(d);
  assert.ok(t.length >= 1);
  assert.equal(new Set(t.map((x) => x.id)).size, t.length);
  for (const l of d.lokasi) if (l.lat != null) assert.ok(t.some((x) => x.id === l.id_medsos), `${l.nama} punya koordinat tetapi tidak lolos titikMedsos`);
});
