@AGENTS.md

# Khusus Claude Code

Aturan bersama untuk semua agen ada di `AGENTS.md` (dimuat di atas). Berkas ini hanya menambah hal yang khusus Claude Code. Jaga di bawah 100 baris; aturan per bagian repo masuk `.claude/rules/` dengan `paths:` agar hanya dimuat saat berkasnya disentuh.

## Perintah

- `npm test`: semua uji (`node --test`, Node 22, tanpa dependensi).
- `npm run cek-data`: validasi berkas data. CI menjalankan keduanya di setiap PR.
- `npm run serve`: situs lokal di http://localhost:8080/ (ubah dengan `PORT`).
- Satu berkas uji: `node --test test/<nama>.test.mjs`.

## Peta repo

- `index.html`, `operasi/`, `sw.js`, `vendor/`: peta operasi (halaman utama situs).
- `peringatan/`, `warganet/`: halaman pendamping.
- `lib/`: logika bersama yang diuji; `scripts/`: pengambil data dan alat; `test/`: uji + `fixtures/`.
- `data/`: GeoJSON/JSON/CSV yang dimuat peta. `docs/proses-dan-model-analisis.md` adalah pintu masuk semua model.

## Cara kerja

- Perubahan lebih dari satu berkas atau yang menyentuh data publik: susun rencana singkat dulu (berkas yang berubah, uji yang ditambah), baru kerjakan.
- Selesai berarti terbukti: uji lulus, `cek-data` lulus, dan untuk perubahan tampilan ada tangkapan layar 390 px dan 1440 px. Jangan menulis "sudah beres" tanpa bukti itu.
- Satu PR satu tujuan, kecil, mengikuti `.github/pull_request_template.md`. Sebelum PR jalankan `/siap-pr`.
- Untuk membagi pekerjaan ke agen lain atau menyiapkan keputusan pemilik, jalankan `/orkestrator`. Keputusan pemilik dicatat di `docs/keputusan.md`.
- Perbaikan yang setengah jadi lebih buruk dari tidak ada: bila pola lama diganti, ganti semua pemakainya dalam PR yang sama.
- Saat Claude salah dua kali di hal yang sama, tambahkan satu baris aturan di berkas `.claude/rules/` yang cocok (bukan di sini) lewat PR.
- Perilaku yang bisa ditegakkan mesin (izin, perintah terlarang) masuk `.claude/settings.json`, bukan kalimat di berkas ini.
