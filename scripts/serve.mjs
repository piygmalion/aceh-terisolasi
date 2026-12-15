#!/usr/bin/env node
// Server statis kecil untuk membuka peta operasi (/) secara lokal; peringatan/ dan peta/ hanya pengalihan.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { AKAR } from "../lib/berkas.mjs";

const TIPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".geojson": "application/geo+json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".md": "text/markdown; charset=utf-8" };
const port = Number(process.env.PORT ?? 8080);

createServer(async (req, res) => {
  let rel = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  if (rel.startsWith("..")) return res.writeHead(400).end();
  let p = join(AKAR, rel);
  try {
    if ((await stat(p)).isDirectory()) p = join(p, "index.html");
    res.writeHead(200, { "content-type": TIPE[extname(p)] ?? "application/octet-stream" });
    res.end(await readFile(p));
  } catch {
    res.writeHead(404).end("tidak ditemukan");
  }
}).listen(port, () => console.log(`http://localhost:${port}/  (peta operasi)`));
