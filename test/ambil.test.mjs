import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ambilSatu } from "../scripts/ambil-prakiraan-bmkg.mjs";

const fixtureTeks = await readFile(new URL("./fixtures/bmkg-prakiraan-cuaca.json", import.meta.url), "utf8");
const palsu = (status, body) => async () => new Response(body, { status });

test("respons BMKG sah diurai", async () => {
  const r = await ambilSatu("11.01.01.2001", palsu(200, fixtureTeks));
  assert.equal(r.status, "ok");
  assert.equal(r.slot.length, 24);
});

test("HTTP 403 dan halaman tantangan Cloudflare dilaporkan gagal", async () => {
  await assert.rejects(ambilSatu("x", palsu(403, "forbidden")), /HTTP 403/);
  await assert.rejects(ambilSatu("x", palsu(200, "<!DOCTYPE html><title>Just a moment...</title>")), /HTML/);
});
