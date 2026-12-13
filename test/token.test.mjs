import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { WARNA, ISI, namaCss } from "../operasi/token.mjs";

const gaya = await readFile(new URL("../operasi/gaya.css", import.meta.url), "utf8");

/** Rasio kontras WCAG 2.x antara dua warna hex. */
function kontras(a, b) {
  const lum = (hex) => {
    const n = hex.replace("#", "");
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("gaya.css :root memuat setiap warna token dengan nilai yang sama", () => {
  const root = gaya.slice(gaya.indexOf(":root"), gaya.indexOf("}", gaya.indexOf(":root")));
  for (const [k, v] of Object.entries(WARNA)) {
    const m = root.match(new RegExp(`${namaCss(k)}:\\s*(#[0-9a-fA-F]{6})`));
    assert.ok(m, `${namaCss(k)} tidak ada di :root`);
    assert.equal(m[1].toLowerCase(), v.toLowerCase(), `${namaCss(k)} berbeda dengan token`);
  }
});

test("gaya.css tidak menulis kode warna di luar :root", () => {
  const luar = gaya.slice(gaya.indexOf("}", gaya.indexOf(":root")) + 1);
  assert.deepEqual(luar.match(/#[0-9a-fA-F]{3,6}\b/g) ?? [], []);
});

test("variabel CSS yang dipakai semuanya didefinisikan", () => {
  const ada = new Set([...gaya.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]));
  const dipakai = new Set([...gaya.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]));
  const lokal = new Set(["--w", "--tinggi-panel", "--tinggi-lembar", "--bawah-kepala"]); // diisi dari app.js (atribut style / ResizeObserver)
  for (const v of dipakai) assert.ok(ada.has(v) || lokal.has(v), `${v} dipakai tetapi tidak didefinisikan`);
});

test("kontras teks memenuhi 4,5:1 (WCAG AA)", () => {
  const pasang = [
    ["tinta", "kertas"], ["abu", "kertas"], ["abu", "latar"], ["teksBaris", "sorot"], ["tautan", "kertas"],
    ["nadaBahaya", "latar"], ["nadaSiaga", "latar"], ["nadaInfo", "latar"], ["nadaNetral", "latar"],
    ["luring", "kertas"], ["laporan", "kertas"],
    // tema Gelap (body.tema-gelap): teks dan angka di atas permukaan malam
    ["malamTeks", "malamPermukaan"], ["malamTeksLemah", "malamPermukaan"], ["malamTeksLemah", "malamLatar"], ["malamTautan", "malamPermukaan"],
    ["malamBahaya", "malamLatar"], ["malamSiaga", "malamLatar"], ["malamTautan", "malamLatar"], ["malamLuring", "malamPermukaan"],
    ["malamTeks", "malamSorot"], ["tinta", "kertas"],
    // merek: teks di atas tombol/pilihan jingga, teks dan status di kepala navy, teks putih di pilihan navy
    ["noir", "sunset"], ["noir", "sunsetTua"], ["kertas", "adventure"], ["malamTeks", "adventure"], ["adventure", "kertas"],
    // pop-up pembuka di atas selubung navy
    ["kertas", "malamLatar"], ["sunset", "malamLatar"], ["malamTeks", "malamLatar"],
    ["malamTeksLemah", "adventure"], ["malamBahaya", "adventure"], ["malamLuring", "adventure"], ["tepi", "adventure"],
  ];
  for (const [t, b] of pasang) assert.ok(kontras(WARNA[t], WARNA[b]) >= 4.5, `${t} di atas ${b}: ${kontras(WARNA[t], WARNA[b]).toFixed(2)}`);
  // Teks di lencana status (warna isi di atas warna status)
  for (const [k, isi] of Object.entries(ISI)) assert.ok(kontras(isi, WARNA[k]) >= 4.5, `lencana ${k}: ${kontras(isi, WARNA[k]).toFixed(2)}`);
});
