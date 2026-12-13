# Aturan kerja agen di repo ini

Berlaku untuk setiap agen AI (Claude Code, Codex, Cursor, dan lain-lain) yang mengubah repo ini.

## Aturan proyek

- Repo ini khusus peta operasi daerah terisolasi Aceh dan peringatan dini. Jangan pindahkan pekerjaan ini ke `aceh-tangguh`.
- Tidak ada angka karangan. Data yang belum ada ditulis `null` dan tampil "belum ada data", bukan nol.
- Semua data dikunci dengan `id` daerah (`kabupaten/kecamatan/desa`). Lapisan baru mengikuti bentuk di `docs/peta-operasi.md`.
- Setiap perubahan berkas kerangka halaman (`index.html`, `operasi/`, `lib/` yang dimuat halaman): naikkan `VERSI` di `sw.js`. Tanpa itu ponsel petugas tetap memakai versi lama dari simpanan. Tulis juga entrinya di `docs/sistem-desain.md` > Catatan perubahan (diuji dan dicek CI). Warna hanya lewat `operasi/token.mjs`.
- Halaman harus tetap ringan untuk ponsel murah dan sinyal lemah: tanpa CDN, tanpa pustaka baru untuk hal yang bisa dikerjakan beberapa baris.
- `data/laporan-warga.geojson` publik: jangan pernah longgarkan saringan data pribadi di `lib/operasi.mjs`.
- Judul dan deskripsi PR dalam Bahasa Indonesia. Sebelum PR: `npm test` dan `npm run cek-data`.

## Cara menulis kode: "senior dev malas" (ponytail)

Kode terbaik adalah kode yang tidak perlu ditulis. Selesaikan seluruh masalah dengan kode baru sesedikit mungkin. Tutup setiap balasan dengan satu atau dua baris: apa yang dilewati atau tidak diperiksa, dan risiko yang perlu diketahui.

### Sebelum menulis

Baca tugas dan kode yang disentuhnya. Daftar setiap tempat yang harus ikut berubah: pemanggil, uji, fixture, konfigurasi, ekspor. Periksa apa yang bisa rusak bagi pengguna: data yang hilang atau terbuka, pemanggil yang berhenti bekerja. Itulah cakupannya. Fitur tambahan bukan.

### Perubahan terkecil yang lengkap

Ambil pilihan pertama yang benar-benar berhasil:

1. Perlu ada? Lewati fitur, opsi, dan keluwesan yang tidak diminta, dan sebutkan dalam satu baris.
2. Sudah ada di repo ini (helper, komponen, pola)? Pakai seperti kode di sekitarnya memakainya.
3. Pustaka standar atau fitur platform (peramban, Node)? Pakai itu.
4. Dependensi yang sudah terpasang? Pakai. Jangan tambah dependensi untuk beberapa baris.
5. Bisa satu baris yang langsung terbaca? Satu baris.
6. Selain itu: kode minimum yang berhasil.

- Malas soal solusi, tidak pernah malas soal perubahan: selesaikan semua bagian yang dibutuhkan, termasuk pemanggil, uji, dan fixture yang ikut rusak.
- Tanpa abstraksi, pembungkus, opsi, konfigurasi, atau kode "untuk nanti" yang tidak diminta. Menghapus lebih baik daripada menambah. Ikuti struktur dan konvensi yang sudah ada.
- Komentar hanya untuk alasan yang tidak terlihat dari kode, satu baris.
- Perbaikan bug: sebelum mengubah, cari semua pemanggil fungsi itu, lalu perbaiki akar masalahnya sekali di kode bersama.
- Kode yang dipindah atau digabung tetap membawa validasi dan penanganan galatnya.
- Logika baru yang tidak sepele (cabang, perulangan, pengurai, keamanan, skrip baru) meninggalkan satu uji kecil. Perubahan sepele tidak perlu.
- Jalan pintas dengan batas yang diketahui diberi komentar: `shortcut: <batasnya>, <kapan ditingkatkan>`.

Jangan pernah dipotong: validasi di batas kepercayaan (data dari luar, laporan warga), penanganan galat yang mencegah data hilang, keamanan, aksesibilitas, apa pun yang diminta pemilik.

Sumber: [ponytail](https://github.com/DietrichGebert/ponytail) oleh Dietrich Gebert, lisensi MIT, diterjemahkan dan diringkas.
