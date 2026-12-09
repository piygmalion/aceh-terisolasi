import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const jalur = (...p) => resolve(AKAR, ...p);

export async function bacaJson(rel, cadangan) {
  try {
    return JSON.parse(await readFile(jalur(rel), "utf8"));
  } catch (e) {
    if (e.code === "ENOENT" && cadangan !== undefined) return cadangan;
    throw new Error(`Gagal membaca ${rel}: ${e.message}`);
  }
}

export async function tulisJson(rel, data) {
  const p = jalur(rel);
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(data, null, 2) + "\n");
}
