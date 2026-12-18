---
name: siap-pr
description: Jalankan sebelum membuka atau memperbarui PR di repo ini, atau saat diminta memastikan perubahan benar-benar selesai.
---

# Siap PR

Tujuan: saat pemilik kembali, PR sudah terbukti jalan dan mudah ditinjau.

1. Baca `git diff origin/main...HEAD --stat`. Bila diff mencampur lebih dari satu tujuan, pecah dulu.
2. Jalankan `npm test` dan `npm run cek-data`. Bila gagal, perbaiki dan ulangi hanya yang gagal.
3. Bila diff menyentuh tampilan (`index.html`, `operasi/`, `peringatan/`, `warganet/`, `lib/tampilan.mjs`): jalankan `npm run serve`, ambil tangkapan layar 390 px dan 1440 px, dan lihat sendiri hasilnya.
4. Tinjau diff sendiri dengan mata peninjau: data pribadi yang terbuka, angka tanpa sumber, berkas baru yang belum masuk `DAFTAR_KERANGKA`, pemanggil yang ikut rusak.
5. Tulis PR dalam Bahasa Indonesia mengikuti `.github/pull_request_template.md`. Tutup dengan satu atau dua baris: apa yang tidak diperiksa dan risikonya.

## Jebakan

- `VERSI` di `sw.js` diisi saat terbit; diff yang mengubahnya tangan harus dikembalikan.
- Commit `[otomatis]` dari workflow sering masuk ke `main`; ambil `main` terbaru sebelum membandingkan.
