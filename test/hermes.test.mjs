import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const baca = (f) => readFile(new URL(`../agen/hermes/${f}`, import.meta.url), "utf8");

test("agen Hermes tetap dilarang merge, force-push, dan menyentuh produksi", async () => {
  const config = await baca("config.yaml");
  for (const pola of ["git push --force*", "git push*main*", "gh pr merge*", "vercel*--prod*", "vercel dns*", "wrangler*", "supabase db push*"]) {
    assert.ok(config.includes(`'${pola}'`), `approvals.deny kehilangan ${pola}`);
  }
  assert.match(config, /^\s+mode: manual/m);
  assert.match(config, /^\s+cron_mode: deny/m);
  assert.match(config, /^\s+backend: docker/m);
});

test("paket agen tidak membawa rahasia", async () => {
  const gitignore = await baca(".gitignore");
  for (const berkas of [".env", "auth.json", "memories/", "sessions/"]) assert.ok(gitignore.split("\n").includes(berkas), berkas);
  const jobs = JSON.parse(await baca("cron/jobs.json")).jobs;
  assert.ok(jobs.every((j) => j.id && j.timezone === "Asia/Jakarta"));
});
