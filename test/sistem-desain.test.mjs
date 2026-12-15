// Penjaga agar sistem desain tetap terbarui: aturan di docs/sistem-desain.md diperiksa di sini,
// sehingga kode yang menyimpang dari sistem gagal di CI sebelum sampai ke petugas lapangan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { WARNA, TEMBUS, namaCss } from "../operasi/token.mjs";
import { ISTILAH } from "../operasi/istilah.mjs";

const akar = new URL("../", import.meta.url);
const baca = (p) => readFile(new URL(p, akar), "utf8");

const BERKAS_TAMPILAN = ["index.html", "operasi/app.js", "operasi/tanda.mjs", "operasi/istilah.mjs", "operasi/gaya.css",
  "lib/tampilan.mjs", "lib/kawasan.mjs", "lib/operasi.mjs", "lib/kebutuhan.mjs", "lib/peringatan.mjs"];
const isi = Object.fromEntries(await Promise.all(BERKAS_TAMPILAN.map(async (p) => [p, await baca(p)])));
const sw = await baca("sw.js");
const doc = await baca("docs/sistem-desain.md");

/** Bagian berkas di luar blok :root (gaya.css) atau seluruh berkas (lainnya). */
function luarRoot(p) {
  const s = isi[p];
  if (p !== "operasi/gaya.css") return s;
  return s.slice(s.indexOf("}", s.indexOf(":root")) + 1);
}

test("tidak ada kode warna di luar token (hex, rgb, hsl)", () => {
  const pola = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|\b(?:rgba?|hsla?)\(/g;
  for (const p of BERKAS_TAMPILAN) {
    let s = luarRoot(p);
    if (p === "index.html") s = s.replace(`<meta name="theme-color" content="${WARNA.adventure}">`, "");
    // Rujukan pola SVG (url(#…)) dan jangkar tautan bukan warna.
    s = s.replace(/url\(#[\w-]+\)/g, "").replace(/href="#[\w-]*"/g, "");
    assert.deepEqual(s.match(pola) ?? [], [], `${p} menulis warna langsung; pakai WARNA/TEMBUS di operasi/token.mjs atau var(--…)`);
  }
});

test("warna tema di index.html dan manifest sama dengan token", async () => {
  assert.ok(isi["index.html"].includes(`<meta name="theme-color" content="${WARNA.adventure}">`), "theme-color index.html ≠ WARNA.adventure");
  const m = JSON.parse(await baca("manifest.webmanifest"));
  assert.equal(m.theme_color.toLowerCase(), WARNA.adventure);
  assert.equal(m.background_color.toLowerCase(), WARNA.latar);
});

test("gaya.css :root memuat setiap nilai TEMBUS dengan nilai yang sama", () => {
  const g = isi["operasi/gaya.css"];
  const root = g.slice(g.indexOf(":root"), g.indexOf("}", g.indexOf(":root")));
  for (const [k, v] of Object.entries(TEMBUS)) {
    const m = root.match(new RegExp(`${namaCss(k)}:\\s*([^;]+);`));
    assert.ok(m, `${namaCss(k)} tidak ada di :root`);
    assert.equal(m[1].trim(), v, `${namaCss(k)} berbeda dengan token`);
  }
});

test("setiap token dipakai (token mati dihapus, bukan dibiarkan)", () => {
  const semua = Object.values(isi).join("\n");
  const g = luarRoot("operasi/gaya.css") + isi["index.html"];
  for (const k of [...Object.keys(WARNA), ...Object.keys(TEMBUS)]) {
    const dipakai = new RegExp(`\\b(?:WARNA|ISI|TEMBUS)\\.${k}\\b`).test(semua) || g.includes(`var(${namaCss(k)})`) || g.includes(`var(${namaCss(k)},`);
    assert.ok(dipakai, `token ${k} tidak dipakai di mana pun`);
  }
});

test("setiap istilah di ISTILAH dipakai lewat kode atau tertulis sama persis di index.html", () => {
  const js = isi["operasi/app.js"] + isi["operasi/istilah.mjs"] + isi["lib/tampilan.mjs"];
  const html = isi["index.html"].replace(/\s+/g, " ");
  for (const [k, v] of Object.entries(ISTILAH)) {
    const lewatKode = new RegExp(`ISTILAH\\.${k}\\b`).test(js);
    const diHtml = typeof v === "string" && html.includes(v);
    assert.ok(lewatKode || diHtml, `ISTILAH.${k} tidak dipakai, atau teksnya di index.html sudah berbeda dari "${v}"`);
  }
});

/** Modul yang dimuat halaman: app.js dan semua impor statisnya, berantai. */
async function modulHalaman() {
  const hasil = new Set(), antre = ["operasi/app.js"];
  while (antre.length) {
    const p = antre.pop();
    if (hasil.has(p)) continue;
    hasil.add(p);
    const s = await baca(p);
    for (const m of s.matchAll(/^import\s[^;]*?from\s+"(\.{1,2}\/[^"]+)"/gm)) {
      antre.push(new URL(m[1], new URL(p, akar)).pathname.slice(akar.pathname.length));
    }
  }
  return hasil;
}

test("sw.js menyimpan semua berkas kerangka yang dimuat halaman, dan hanya berkas yang ada", async () => {
  const daftar = [...sw.slice(sw.indexOf("DAFTAR_KERANGKA")).split("];")[0].matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
  const html = isi["index.html"];
  // Berkas yang dimuat (skrip, gaya, manifest), bukan tautan ke halaman lain.
  const dariHtml = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="\.\/([^"]+)"/g)].map((m) => m[1]).filter((p) => !p.startsWith("data/"));
  for (const p of [...(await modulHalaman()), ...dariHtml]) assert.ok(daftar.includes(p), `${p} dimuat halaman tetapi tidak ada di DAFTAR_KERANGKA (sw.js)`);
  for (const p of daftar) await access(new URL(p, akar));
});

test("index.html memuat lebih dulu semua modul halaman dan berkas data yang ditunggu peta", async () => {
  const html = isi["index.html"];
  const muatDulu = (rel) => [...html.matchAll(new RegExp(`<link rel="${rel}"[^>]*href="\\./([^"]+)"`, "g"))].map((m) => m[1]).sort();
  assert.deepEqual(muatDulu("modulepreload"), [...(await modulHalaman())].filter((p) => p !== "operasi/app.js").sort());
  const app = isi["operasi/app.js"];
  const berkas = app.slice(app.indexOf("const BERKAS = {"), app.indexOf("};", app.indexOf("const BERKAS = {")));
  const ditunggu = [...berkas.matchAll(/url: "\.\/([^"]+)"(?!, analisis)/g)].map((m) => m[1]).sort();
  assert.deepEqual(muatDulu("preload"), ditunggu);
});

test("docs/sistem-desain.md menyebut setiap aturan tampilan dan setiap token baru", async () => {
  const tampilan = isi["lib/tampilan.mjs"];
  for (const m of tampilan.matchAll(/^export (?:function|const) (\w+)/gm)) {
    if (m[1] === m[1].toUpperCase()) continue; // konstanta teks
    assert.ok(doc.includes(`\`${m[1]}\``), `fungsi ${m[1]} (lib/tampilan.mjs) belum dijelaskan di docs/sistem-desain.md`);
  }
  for (const k of ["WARNA", "ISI", "TEMBUS", "UKURAN"]) assert.ok(doc.includes(`\`${k}\``), `${k} belum dijelaskan di dokumen`);
});


test("aksesibilitas index.html: tautan lompat sebelum peta, panel tab berlabel dan bisa difokus", () => {
  const html = isi["index.html"];
  const lompat = html.indexOf('<a class="lompat" href="#panel">');
  assert.ok(lompat > html.indexOf("</dialog>") && lompat < html.indexOf('<div id="peta"'), "tautan lompat harus tepat sesudah pop-up pembuka dan sebelum peta (WCAG 2.4.1)");
  assert.match(html, /<aside id="panel"[^>]*tabindex="-1"/, "#panel perlu tabindex=-1 agar tautan lompat memindahkan fokus");
  for (const t of ["prioritas", "jalan", "detail"]) {
    assert.match(html, new RegExp(`role="tab"[^>]*id="tab-tombol-${t}"`), `tab ${t} tanpa id`);
    assert.match(html, new RegExp(`id="tab-${t}" role="tabpanel" aria-labelledby="tab-tombol-${t}" tabindex="-1"`), `panel ${t} tanpa label/tabindex`);
  }
});
