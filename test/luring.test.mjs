import { test } from "node:test";
import assert from "node:assert/strict";
import { ubinAreaKerja, CITRA_LURING } from "../lib/luring.mjs";

test("ubin area kerja: kotak sampai zoom 12, radius sampai zoom 14, tanpa ganda, titik rusak dilewati", () => {
  const u = ubinAreaKerja([[97.0, 4.2], [97.01, 4.21], [null, 4], "x"]);
  assert.equal(new Set(u).size, u.length);
  assert.ok(u.every((x) => x.startsWith(CITRA_LURING.split("{z}")[0])));
  const zoom = (z) => u.filter((x) => x.includes(`/g/${z}/`)).length;
  assert.equal(zoom(8), 1);
  assert.equal(zoom(15), 0);
  assert.ok(zoom(14) > zoom(13) && zoom(14) < 60, `zoom 14: ${zoom(14)}`);
  assert.ok(u.includes(CITRA_LURING.replace("{z}", "8").replace("{y}", "125").replace("{x}", "196")));
  assert.deepEqual(ubinAreaKerja([]), []);
});
