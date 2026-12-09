// Pemakaian: node scripts/gerbang-jadwal.mjs <berkas.json> <jalur.waktu> [selang_jam]
// Menulis "jalan=true|false" ke $GITHUB_OUTPUT. Pemicu selain "schedule"
// (tombol manual, repository_dispatch dari The Drying Memories) selalu jalan.
import { appendFile, readFile } from "node:fs/promises";
import { ambilJalur, perluJalan, SELANG_JAM } from "../lib/jadwal.mjs";

const [berkas, jalur, selang] = process.argv.slice(2);
if (!berkas || !jalur) {
  console.error("Pemakaian: node scripts/gerbang-jadwal.mjs <berkas.json> <jalur.waktu> [selang_jam]");
  process.exit(2);
}
const peristiwa = process.env.GITHUB_EVENT_NAME ?? "manual";
let hasil;
if (peristiwa !== "schedule") {
  hasil = { jalan: true, alasan: `dipicu ${peristiwa}` };
} else {
  let terakhir = null;
  try {
    terakhir = ambilJalur(JSON.parse(await readFile(berkas, "utf8")), jalur) ?? null;
  } catch {
    // Berkas belum ada atau rusak: ambil sekarang.
  }
  hasil = perluJalan(terakhir, new Date(), { selangJam: Number(selang) || SELANG_JAM });
}
console.log(`${hasil.jalan ? "Jalan" : "Lewati"}: ${hasil.alasan}`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `jalan=${hasil.jalan}\n`);
