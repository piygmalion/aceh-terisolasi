# Sistem desain peta operasi

Peta operasi dipakai petugas lapangan di ponsel murah dengan sinyal lemah, dalam keadaan tergesa. Sistem desain ini menjaga agar satu konsep selalu tampil dengan satu warna, satu kata, dan satu angka di semua layar. Tanpa framework dan tanpa tahap build.

Asal-usul: kritik desain 9 Des 2026 (12 temuan) dan rancangan sistem desain 10 Des 2026.

## Lima lapisan

| Lapisan | Berkas | Isi | Diuji |
| --- | --- | --- | --- |
| 1. Token | `operasi/token.mjs` | `WARNA`, `ISI` (warna teks di atas warna status), `UKURAN` (target sentuh 44 px, zoom rinci 11, radius kelompok) | `test/token.test.mjs`: `gaya.css :root` sama persis dengan token, tidak ada kode warna di luar `:root`, kontras teks ≥ 4,5:1 |
| 2. Kosakata | `operasi/istilah.mjs` | `ISTILAH`: satu kata per konsep ("Hujan", "Jalan …"), judul lembar bawah, teks kosong | dibaca saat tinjauan |
| 3. Aturan tampilan | `lib/tampilan.mjs` | `pilihJiwa`, `teksJiwa`, `kartuAngka`, `nadaAngka`, `perluLencanaHujan`, `kelompokkanTanda`, `aksesTerparah`, `pilihLabel` | `test/tampilan.test.mjs` |
| 4. Tanda dan komponen | `operasi/tanda.mjs`, `operasi/app.js` | penanda SVG (desa, jalan, fasilitas, laporan, gelembung kelompok), kartu, lencana, legenda | tangkapan layar |
| 5. Tata letak | `index.html`, `operasi/gaya.css` | ponsel: lembar bawah + 3 tempat teratas; layar lebar: kolom kiri dengan tombol mode | tangkapan layar 390 px dan 1440 px |

Data tidak pernah dibaca komponen secara langsung untuk keputusan tampilan: angka jiwa, nada warna angka, lencana yang muncul, dan label yang tampil diputuskan di lapisan 3.

## Aturan yang paling sering dipakai

- **Bentuk = jenis tempat, warna = keadaan jalan.** Lambang ✕ ! ? ✓ tetap ada untuk yang sulit membedakan warna.
- **Satu angka jiwa.** Urutan sumber: `terisolasi` (BPBD, kejadian ini) → `jiwa` dengan metode laporan/data resmi → `jiwa` estimasi. Estimasi ditulis `±715 jiwa*`; arti bintang dijelaskan sekali di atas daftar.
- **Hujan** adalah satu-satunya kata untuk tingkat turunan prakiraan BMKG. Lencana hujan di daftar hanya muncul untuk Waspada, Siaga, Awas; di rincian selalu muncul.
- **Nol itu netral.** Angka ringkas berwarna hanya bila lebih dari nol.
- **Desa dan jalan/jembatan dihitung terpisah** di angka ringkas.
- **Target sentuh 44×44 px** untuk semua tanda (lewat `::after`, gambar tidak membesar).
- **Gelembung kelompok** di bawah zoom 11: tanda yang bertumpuk (30 px di layar lebar, 40 px di ponsel) digabung; cincin = keadaan terparah; tempat terpilih tidak pernah digabung.
- **Label tidak boleh terpotong atau tertutup.** Label yang menabrak label lain, panel, legenda, tombol mode, tombol zoom, atau tepi layar disembunyikan sampai peta diperbesar.
- **Pola, bukan hanya warna,** untuk membedakan kategori yang mirip: kawasan "Dilaporkan terputus, titik putus belum terpetakan" diarsir (`KATEGORI_ANALISIS[…].pola = "arsir"`, pola di `index.html`).
- **Legenda** terbuka pada kunjungan pertama di layar lebar, sesudahnya terlipat; pilihan pengguna diingat.

## Menambah sesuatu

1. Warna baru: tambahkan ke `WARNA` di `token.mjs` **dan** ke `:root` di `gaya.css` (uji akan gagal bila lupa). Teks di atasnya: tambahkan pasangan ke uji kontras.
2. Istilah baru yang tampil di lebih dari satu tempat: tambahkan ke `ISTILAH`.
3. Keputusan "tampil atau tidak / angka mana / warna apa": tulis sebagai fungsi murni di `lib/tampilan.mjs` dengan uji.
4. Setiap perubahan di `operasi/` atau `lib/`: naikkan `VERSI` di `sw.js` dan daftarkan berkas baru di `DAFTAR_KERANGKA`.

## Yang ditinjau ulang saat sistem tumbuh

- Lebih dari sekitar 1.000 tanda (mis. laporan warga dengan foto): ganti kelompok rakus dan cek label berpasangan dengan pustaka kluster dan indeks ruang.
- BPBD menerbitkan angka per desa secara terstruktur: isi `terisolasi` otomatis lewat alur kerja.
- The Drying Memories memakai komponen yang sama: pindahkan `token.mjs` dan `istilah.mjs` ke paket bersama.
- Mode gelap untuk kerja malam belum dirancang.
