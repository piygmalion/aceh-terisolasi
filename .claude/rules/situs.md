---
paths:
  - "index.html"
  - "operasi/**"
  - "peringatan/**"
  - "warganet/**"
  - "sw.js"
  - "manifest.webmanifest"
  - "lib/tampilan.mjs"
---

# Situs (peta operasi dan halaman pendamping)

- Pengguna utama: petugas lapangan dan warga awam di ponsel murah dengan sinyal lemah. Ukur dari situ: tanpa CDN baru, tanpa pustaka baru, berkas besar dimuat setelah tampilan pertama.
- Warna lewat `operasi/token.mjs` dan `:root` di `operasi/gaya.css`; teks berulang lewat `ISTILAH` di `operasi/istilah.mjs`; keputusan tampil sebagai fungsi di `lib/tampilan.mjs` dengan uji. Rincian di `docs/sistem-desain.md`.
- Berkas baru yang dimuat halaman masuk `DAFTAR_KERANGKA` di `sw.js`. `VERSI` jangan diubah tangan.
- Aksesibilitas minimal WCAG 2.2 AA: kontras, target sentuh, label tombol, bisa dipakai dengan papan ketik. Jangan dikurangi demi ringkas.
- Bahasa di layar: Bahasa Indonesia sehari-hari ("keadaan jalan", "peringatan hujan"), bukan istilah teknis.
- Periksa sendiri di peramban (`npm run serve`) pada lebar 390 px dan 1440 px sebelum menyebut perubahan tampilan selesai.
