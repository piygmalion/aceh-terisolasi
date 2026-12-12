// Gerbang CI: bila sebuah PR mengubah berkas kerangka halaman (yang disimpan service worker),
// VERSI di sw.js wajib naik. Tanpa itu ponsel petugas tetap memakai tampilan lama dari simpanan.
// Pemakaian: node scripts/cek-versi-kerangka.mjs <ref-dasar>   (mis. origin/main)
import { execFileSync } from "node:child_process";

const dasar = process.argv[2];
if (!dasar) {
  console.error("Pakai: node scripts/cek-versi-kerangka.mjs <ref-dasar>");
  process.exit(2);
}
const git = (...a) => execFileSync("git", a, { encoding: "utf8" });
const versi = (sw) => sw.match(/const VERSI = "([^"]+)"/)?.[1];
const daftar = (sw) => [...sw.slice(sw.indexOf("DAFTAR_KERANGKA")).split("];")[0].matchAll(/"\.\/([^"]*)"/g)]
  .map((m) => m[1] || "index.html");

const swKini = git("show", "HEAD:sw.js");
const swDasar = git("show", `${dasar}:sw.js`);
const kerangka = new Set([...daftar(swKini), "sw.js"]);
const berubah = git("diff", "--name-only", `${dasar}...HEAD`).split("\n").filter((p) => kerangka.has(p));

if (berubah.length === 0) {
  console.log("Tidak ada berkas kerangka yang berubah.");
} else if (versi(swKini) === versi(swDasar)) {
  console.error(`Berkas kerangka berubah (${berubah.join(", ")}) tetapi VERSI sw.js masih ${versi(swKini)}.`);
  console.error("Naikkan VERSI di sw.js dan tambahkan entri di docs/sistem-desain.md > Catatan perubahan.");
  process.exit(1);
} else {
  console.log(`VERSI naik ${versi(swDasar)} → ${versi(swKini)} untuk: ${berubah.join(", ")}`);
}
