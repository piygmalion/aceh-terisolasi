import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Jalankan sw.js dengan caches, fetch, dan clients palsu.
async function muatSw({ simpanan = {}, jaringan }) {
  const isi = new Map(Object.entries(simpanan).map(([u, t]) => [u, new Response(t)]));
  const pesan = [], tunggu = [];
  const handler = {};
  const cache = {
    match: async (req) => isi.get(new URL(req.url).pathname)?.clone(),
    put: async (req, res) => { isi.set(new URL(req.url).pathname, res); },
  };
  const konteks = {
    self: { addEventListener: (j, f) => (handler[j] = f), clients: { matchAll: async () => [{ postMessage: (m) => pesan.push({ ...m }) }] } },
    caches: { open: async () => cache },
    fetch: async () => jaringan(),
    location: { origin: "https://situs.test" },
    URL, Request, Response, Headers, Promise, setTimeout,
  };
  vm.runInNewContext(await readFile(new URL("../sw.js", import.meta.url), "utf8"), konteks);
  const minta = async (path) => {
    let jawab;
    handler.fetch({ request: new Request(`https://situs.test${path}`), respondWith: (p) => (jawab = p), waitUntil: (p) => tunggu.push(p) });
    const res = await jawab;
    const teks = await res.text();
    await Promise.all(tunggu);
    return teks;
  };
  return { minta, pesan, isi };
}

test("data tersimpan langsung dipakai; isi baru disimpan dan halaman dikabari", async () => {
  const sw = await muatSw({ simpanan: { "/data/a.json": "lama" }, jaringan: async () => new Response("baru") });
  assert.equal(await sw.minta("/data/a.json"), "lama");
  assert.deepEqual(sw.pesan, [{ jenis: "data-baru", url: "https://situs.test/data/a.json" }]);
  assert.equal(await sw.isi.get("/data/a.json").text(), "baru");
});

test("isi sama: tidak ada kabar", async () => {
  const sw = await muatSw({ simpanan: { "/data/a.json": "sama" }, jaringan: async () => new Response("sama") });
  assert.equal(await sw.minta("/data/a.json"), "sama");
  assert.deepEqual(sw.pesan, []);
});

test("jaringan gagal: data tersimpan tetap tampil dan halaman dikabari luring", async () => {
  const sw = await muatSw({ simpanan: { "/data/a.json": "lama" }, jaringan: async () => { throw new TypeError("putus"); } });
  assert.equal(await sw.minta("/data/a.json"), "lama");
  assert.deepEqual(sw.pesan, [{ jenis: "luring", url: "https://situs.test/data/a.json" }]);
});

test("belum ada simpanan: ambil dari jaringan dan simpan", async () => {
  const sw = await muatSw({ jaringan: async () => new Response("baru") });
  assert.equal(await sw.minta("/data/a.json"), "baru");
  assert.equal(await sw.isi.get("/data/a.json").text(), "baru");
});
