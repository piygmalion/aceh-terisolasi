#!/usr/bin/env bash
# Scraping info banjir & desa terisolasi Aceh (Tengah-Tenggara) sejak 1 Des 2026.
# Butuh: npm i -g firecrawl-cli  dan env FIRECRAWL_API_KEY.
set -euo pipefail
OUT="data/firecrawl/$(date +%Y-%m-%d)"; mkdir -p "$OUT"
SCHEMA='{"type":"object","properties":{"laporan":{"type":"array","items":{"type":"object","properties":{
 "kabupaten":{"type":"string"},"kecamatan":{"type":"string"},"desa":{"type":"string"},
 "status_akses":{"type":"string","enum":["terisolasi","terbatas","pulih","tidak diketahui"]},
 "penyebab":{"type":"string"},"tanggal_kejadian":{"type":"string"},
 "kk_terdampak":{"type":["integer","null"]},"jiwa_terdampak":{"type":["integer","null"]},
 "pengungsi":{"type":["string","null"]},"korban":{"type":["string","null"]},
 "kebutuhan_mendesak":{"type":"array","items":{"type":"string"}},
 "sumber_resmi":{"type":"string"},"url":{"type":"string"},"tanggal_publikasi":{"type":"string"}},
 "required":["kabupaten","desa","status_akses","url","tanggal_publikasi"]}}}}'
PROMPT="Kumpulkan laporan banjir, banjir bandang dan longsor di Provinsi Aceh sejak 1 Desember 2026, fokus Aceh Tengah, Bener Meriah, Gayo Lues, Aceh Tenggara. Satu baris per desa. Ambil hanya artikel terbitan Desember 2026; abaikan 2025 dan Oktober-November 2026. Jangan mengarang angka: isi null bila tidak disebut. Prioritaskan BNPB, BPBA, BPBD kabupaten, Antara, Serambinews."
firecrawl agent "$PROMPT" --schema "$SCHEMA" --max-credits "${MAX_CREDITS:-500}" --wait --json -o "$OUT/agent.json"
for q in "desa terisolasi Aceh Tengah Desember 2026" "desa terisolir Bener Meriah Desember 2026" \
         "banjir Aceh Tenggara Desember 2026" "longsor Gayo Lues Desember 2026" "BPBA banjir Aceh Desember 2026"; do
  f="$OUT/search_$(echo "$q" | tr ' ' '_').json"
  firecrawl search "$q" --limit 10 --tbs "cdr:1,cd_min:12/1/2026" --scrape --json -o "$f" || true
done
echo "Selesai: $OUT"
