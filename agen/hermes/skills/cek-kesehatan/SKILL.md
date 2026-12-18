---
name: cek-kesehatan
description: Periksa apakah workflow, data, dan situs proyek sehat, lalu laporkan yang rusak beserta dugaan penyebab
version: 0.1.0
required_environment_variables:
  - name: GH_TOKEN
    prompt: Token GitHub fine-grained untuk repo proyek
metadata:
  hermes:
    tags: [monitoring]
    category: devops
    requires_toolsets: [terminal]
---

# Cek kesehatan proyek

## Kapan dipakai
Jadwal harian, atau pemilik bertanya "ada yang rusak?".

## Langkah
1. Run Actions 24 jam terakhir di aceh-terisolasi:
   `gh api "repos/piygmalion/aceh-terisolasi/actions/runs?per_page=30" --jq '.workflow_runs[] | [.name,.conclusion,.created_at,.html_url] | @tsv'`
   Workflow penting: `Prakiraan BMKG`, `Laporan warga`, `Terbitkan situs`, `Jaringan jalan`, `CI`.
2. Untuk tiap workflow yang gagal, baca log job yang gagal (`gh run view <id> --log-failed -R piygmalion/aceh-terisolasi`) dan tulis satu kalimat dugaan penyebab beserta baris galatnya.
3. Kesegaran data: baca `metadata.diambil_pada` di `data/peringatan/` (BMKG) dan `metadata.diperiksa_pada` di `data/laporan-warga.geojson` dari cabang `main`. Lebih dari 16 jam berarti basi.
4. Situs: `curl -sI https://piygmalion.github.io/aceh-terisolasi/` dan `curl -sI https://thedryingmemories.id/lapor` harus 200.
5. Laporkan: satu baris "semua sehat", atau daftar yang rusak dengan tautan run dan dugaan penyebab. Jangan memperbaiki apa pun dari jadwal; tawarkan untuk membuka PR perbaikan.

## Jebakan
- GitHub sering menunda cron per jam; satu jadwal yang terlewat belum tentu rusak. Lihat kesimpulan run, bukan jumlahnya.
- Jangan menjalankan ulang workflow dari tugas terjadwal; tanyakan dulu ke pemilik.
