# Sistem desain peta operasi

Peta operasi dipakai petugas lapangan di ponsel murah dengan sinyal lemah, dalam keadaan tergesa. Sistem desain ini menjaga agar satu konsep selalu tampil dengan satu warna, satu kata, dan satu angka di semua layar. Tanpa framework dan tanpa tahap build.

Asal-usul: kritik desain 9 Des 2026 (12 temuan) dan rancangan sistem desain 10 Des 2026.

## Lima lapisan

| Lapisan | Berkas | Isi | Diuji |
| --- | --- | --- | --- |
| 1. Token | `operasi/token.mjs` | `WARNA` (termasuk garis rute/koridor/citra dan kategori mode Analisis), `ISI` (warna teks di atas warna status), `TEMBUS` (bayangan dan lapisan tembus pandang), `UKURAN` (target sentuh 44 px, zoom rinci 11, radius kelompok) | `test/token.test.mjs`: `gaya.css :root` sama persis dengan token, kontras teks ≥ 4,5:1. `test/sistem-desain.test.mjs`: tidak ada kode warna (hex, rgb, hsl) di luar token di HTML, CSS, `operasi/`, dan `lib/`; setiap token dipakai |
| 2. Kosakata | `operasi/istilah.mjs` | `ISTILAH`: satu kata per konsep ("Hujan", "Jalan …"), judul lembar bawah, teks kosong | `test/sistem-desain.test.mjs`: setiap istilah dipakai lewat kode, atau tertulis sama persis di `index.html` |
| 3. Aturan tampilan | `lib/tampilan.mjs` | `pilihJiwa`, `jiwaBaris` (angka jiwa satu baris daftar), `teksJiwa`, `kartuAngka`, `nadaAngka`, `perluLencanaHujan`, `kelompokkanTanda`, `aksesTerparah`, `pilihLabel` | `test/tampilan.test.mjs`; setiap fungsi yang diekspor wajib disebut di dokumen ini |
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

1. Warna baru: tambahkan ke `WARNA` di `token.mjs` **dan** ke `:root` di `gaya.css` (uji akan gagal bila lupa). Teks di atasnya: tambahkan pasangan ke uji kontras. Di JavaScript tulis `WARNA.nama`, di CSS dan HTML `var(--nama)`; kode warna langsung akan menggagalkan uji. Bayangan atau warna tembus pandang: `TEMBUS`.
2. Istilah baru yang tampil di lebih dari satu tempat: tambahkan ke `ISTILAH`. Bila teks itu juga tertulis di `index.html`, tulis sama persis.
3. Keputusan "tampil atau tidak / angka mana / warna apa": tulis sebagai fungsi murni di `lib/tampilan.mjs` dengan uji.
4. Setiap perubahan pada berkas kerangka (`index.html`, `operasi/`, `lib/` yang dimuat halaman): naikkan `VERSI` di `sw.js`, daftarkan berkas baru di `DAFTAR_KERANGKA`, dan tulis entri di **Catatan perubahan** di bawah. CI menolak PR yang lupa.

## Menjaga sistem tetap terbarui

Sistem desain ini hanya berguna selama kode benar-benar mengikutinya. Karena itu aturannya diperiksa mesin, bukan diingat orang:

| Penjaga | Di mana | Yang ditolak |
| --- | --- | --- |
| Token sinkron | `test/token.test.mjs` | `gaya.css :root` berbeda dengan `token.mjs`; kontras teks di bawah 4,5:1 |
| Tidak ada warna liar | `test/sistem-desain.test.mjs` | hex, `rgb()`, `hsl()` di luar token, termasuk di `app.js`, `tanda.mjs`, `lib/kawasan.mjs`, `index.html`; warna tema manifest ≠ token |
| Tidak ada token/istilah mati | `test/sistem-desain.test.mjs` | token atau istilah yang tidak dipakai di mana pun; teks `index.html` yang menyimpang dari `ISTILAH` |
| Simpanan luring lengkap | `test/sistem-desain.test.mjs` | berkas yang dimuat halaman (impor berantai dari `app.js`, skrip/gaya di HTML) tetapi tidak ada di `DAFTAR_KERANGKA` |
| Dokumen ikut | `test/sistem-desain.test.mjs` | fungsi baru di `lib/tampilan.mjs` yang belum disebut di sini; entri teratas Catatan perubahan ≠ `VERSI` |
| Versi naik | `scripts/cek-versi-kerangka.mjs` (CI, setiap PR) | berkas kerangka berubah tetapi `VERSI` di `sw.js` tetap, sehingga ponsel petugas tetap memakai tampilan lama |

Kebiasaan tim:

- **Sistem dulu, baru layar.** Warna, istilah, atau aturan tampil yang baru ditambahkan ke lapisan 1–3 lebih dulu, lalu dipakai di layar. Bukan sebaliknya.
- **Daftar periksa PR** (`.github/pull_request_template.md`) mengingatkan tangkapan layar 390 px dan 1440 px untuk perubahan tampilan.
- **Tinjauan berkala** setiap kali ada fase operasi baru (mis. laporan warga dengan foto, mode gelap): bandingkan tangkapan layar terbaru dengan aturan di atas, catat temuan di Catatan perubahan.

## Yang ditinjau ulang saat sistem tumbuh

- Lebih dari sekitar 1.000 tanda (mis. laporan warga dengan foto): ganti kelompok rakus dan cek label berpasangan dengan pustaka kluster dan indeks ruang.
- BPBD menerbitkan angka per desa secara terstruktur: isi `terisolasi` otomatis lewat alur kerja.
- The Drying Memories memakai komponen yang sama: pindahkan `token.mjs` dan `istilah.mjs` ke paket bersama.
- Mode gelap untuk kerja malam belum dirancang.

## Catatan perubahan

Entri teratas selalu sama dengan `VERSI` di `sw.js` (diuji).

### operasi-v17

13 Des 2026. Sistem desain dijaga mesin (PR #32). Sistem desain dijaga mesin.

- Semua kode warna yang tersisa di `app.js` (19), `tanda.mjs`, `lib/kawasan.mjs`, `index.html`, dan bayangan `rgba()` di `gaya.css` dipindah ke token. Token baru: `tandaNetral`, `ruteDesa`, `ruteMemutar`, `koridor`, `dugaan`, `citra`, tujuh warna kategori Analisis, dan kelompok `TEMBUS`. Tampilan tidak berubah: nilainya sama.
- `ISTILAH.hujan` dan `ISTILAH.jalan` kini benar-benar dipakai oleh lencana.
- Uji `test/sistem-desain.test.mjs` dan gerbang CI `scripts/cek-versi-kerangka.mjs` ditambahkan (lihat Menjaga sistem tetap terbarui).

### operasi-v16

13 Des 2026. PR #34: dua celah laporan warga di `lib/operasi.mjs` diperbaiki (tanpa perubahan token atau komponen).

### operasi-v14

10 Des 2026. Sistem desain pertama (PR #29, #30): satu angka jiwa, token dan kosakata, layar pertama ponsel, gelembung kelompok, target sentuh 44 px, mode Analisis dengan label yang tidak bertabrakan. Service worker memasang versi baru dengan `cache: "reload"`.
