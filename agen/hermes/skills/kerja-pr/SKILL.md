---
name: kerja-pr
description: Kerjakan satu perubahan kode atau data di repo proyek dari klon sampai PR terbuka, mengikuti AGENTS.md repo itu
version: 0.1.0
required_environment_variables:
  - name: GH_TOKEN
    prompt: Token GitHub fine-grained untuk repo proyek
metadata:
  hermes:
    tags: [github, pr]
    category: devops
    requires_toolsets: [terminal]
---

# Kerja lewat PR

## Kapan dipakai
Pemilik meminta perbaikan, fitur, atau pembaruan data di `aceh-terisolasi` atau `thedryingmemories`.

## Langkah
1. Klon atau segarkan repo di `/workspace/<repo>`:
   `git clone https://x-access-token:$GH_TOKEN@github.com/piygmalion/<repo>.git` bila belum ada, lalu `git fetch origin` dan mulai dari cabang bawaan terbaru (`main` untuk aceh-terisolasi, `claude/project-thread-4bplml` untuk thedryingmemories).
2. Baca `AGENTS.md` repo itu. Daftar semua tempat yang ikut berubah (pemanggil, uji, fixture, `sw.js` `DAFTAR_KERANGKA` bila halaman memuat berkas baru).
3. Buat cabang `hermes/<topik-singkat>`.
4. Ubah sesedikit mungkin tapi lengkap. Logika baru yang tidak sepele mendapat satu uji kecil.
5. Jalankan `npm ci` bila perlu, lalu `npm test` dan `npm run cek-data` (aceh-terisolasi) atau `npm run typecheck`, `npm test`, dan `npm run build` (thedryingmemories). Kalau gagal, perbaiki dan ulangi hanya bagian yang gagal.
6. Commit dengan pesan Bahasa Indonesia, push cabang itu saja.
7. Buka PR dengan `gh pr create` ke cabang bawaan: judul dan deskripsi Bahasa Indonesia, sebut apa yang diubah, hasil uji, dan apa yang tidak diperiksa. Tetapkan `piygmalion` sebagai assignee.
8. Kirim tautan PR ke pemilik dan berhenti. Merge adalah keputusan pemilik.

## Jebakan
- Jangan menyentuh `VERSI` di `sw.js`.
- Jangan menambah dependensi atau CDN untuk hal yang bisa beberapa baris.
- Data yang hilang ditulis `null`, bukan 0.
- Commit otomatis workflow (`[otomatis]`) sering masuk ke `main`: rebase cabangmu sebelum push bila tertinggal.
- Kalau `gh` belum ada di kontainer, pasang sekali dari repo apt resmi GitHub CLI (kontainer persisten, jadi cukup sekali). `gh` membaca `GH_TOKEN` sendiri.
