# Sistem desain peta operasi

Peta operasi dipakai petugas lapangan di ponsel murah dengan sinyal lemah, dalam keadaan tergesa. Sistem desain ini menjaga agar satu konsep selalu tampil dengan satu warna, satu kata, dan satu angka di semua layar. Tanpa framework dan tanpa tahap build.

Asal-usul: kritik desain 9 Des 2026 (12 temuan) dan rancangan sistem desain 10 Des 2026.

## Lima lapisan

| Lapisan | Berkas | Isi | Diuji |
| --- | --- | --- | --- |
| 1. Token | `operasi/token.mjs` | `WARNA` (termasuk garis rute/koridor/citra dan kategori mode Analisis), `ISI` (warna teks di atas warna status), `TEMBUS` (bayangan dan lapisan tembus pandang), `UKURAN` (target sentuh 44 px, zoom rinci 11, radius kelompok) | `test/token.test.mjs`: `gaya.css :root` sama persis dengan token, kontras teks ≥ 4,5:1. `test/sistem-desain.test.mjs`: tidak ada kode warna (hex, rgb, hsl) di luar token di HTML, CSS, `operasi/`, dan `lib/`; setiap token dipakai |
| 2. Kosakata | `operasi/istilah.mjs` | `ISTILAH`: satu kata per konsep ("Hujan", "Jalan …"), judul lembar bawah, teks kosong | `test/sistem-desain.test.mjs`: setiap istilah dipakai lewat kode, atau tertulis sama persis di `index.html` |
| 3. Aturan tampilan | `lib/tampilan.mjs` | `pilihJiwa`, `jiwaBaris` (angka jiwa satu baris daftar), `teksJiwa`, `kartuAngka`, `nadaAngka`, `perluLencanaHujan`, `kelompokkanTanda`, `aksesTerparah`, `pilihLabel`, `dataBasi` (BMKG atau laporan warga lebih dari 12 jam: baris status menulis "lewat 12 jam"), `perluCekUlang` dan `UMUR_CEK_ULANG` (keadaan jalan > 72 jam, kebutuhan > 48 jam: lencana "Perlu cek ulang"), `lokasiTempat` (teks koordinat, tautan Google Maps, tanda perkiraan untuk Bilah aksi tempat) | `test/tampilan.test.mjs`; setiap fungsi yang diekspor wajib disebut di dokumen ini |
| 4. Tanda dan komponen | `operasi/tanda.mjs`, `operasi/app.js` | penanda SVG (desa, jalan, fasilitas, laporan, kabar media sosial, gelembung kelompok), kartu, lencana, legenda | tangkapan layar |
| 5. Tata letak | `index.html`, `operasi/gaya.css` | lihat **Tata letak** di bawah | tangkapan layar 390 px dan 1440 px |

Data tidak pernah dibaca komponen secara langsung untuk keputusan tampilan: angka jiwa, nada warna angka, lencana yang muncul, dan label yang tampil diputuskan di lapisan 3.

## Tata letak

Mengikuti sketsa pemilik 13 Des 2026.

| Tempat | Layar lebar (≥ 800 px) | Ponsel |
| --- | --- | --- |
| Pop-up pembuka | `<dialog id="pengantar">`, hanya kunjungan pertama (`operasi.pengantar`) | sama |
| Kiri atas | judul + waktu data, lalu kartu angka dan **Pantauan prioritas** (tab Prioritas/Jalan/Detail di bawah daftar) | lembar bawah: angka + 3 tempat teratas; ditarik = daftar lengkap |
| Kiri tengah | **Peringatan dini**: satu kartu per kabupaten fokus (tingkat hujan, cuaca, suhu); ketuk = rincian kabupaten | kartu digeser ke samping, menempel di atas lembar bawah |
| Kiri bawah | **Tampilan peta**: tema Terang/Gelap dan peta dasar | tombol "Tampilan peta" di kiri atas membuka panel yang sama |
| Kanan atas | tombol **Unggah video** (utama, jingga Sunset → thedryingmemories.id/lapor) dan **Pemantauan Medsos** (kedua → `warganet/`) | bertumpuk di bawah tombol zoom |
| Kanan bawah | legenda (**Cara membaca analisis** / Arti tanda di peta); **Lapisan** dan sumber data terlipat di bawah "Kawasan terisolasi" | legenda terlipat di kiri atas |
| Tengah bawah | Lapangan/Analisis, di tengah antara kolom kiri dan legenda | di atas kartu Peringatan dini |

Komponen dasar: **tombol** (pil 44 px; `.tombol-utama` jingga Sunset dengan teks navy, `.tombol-kedua` permukaan bergaris), **segmen** (satu pilihan dari beberapa: tema, peta dasar; yang terpilih = `--pilih-latar`), **kartu** (radius 12 px untuk panel, 8 px untuk kartu di dalam panel).

## Palet Sunset–Adventure

Dua warna dominan, dipilih pemilik 13 Des 2026: **navy Adventure** `#233D4D` untuk bingkai dan **jingga Sunset** `#FE7F2D` untuk satu aksi utama. Semua warna lain netral atau warna status. Konsep dan mockup: [tinjauan konsep dua warna](https://claude.ai/artifact/D6895swLyLwYSkzPd7k23R).

### Hierarki visual

1. **Data status di peta** paling menonjol: merah terputus, amber terbatas/waspada, hijau pulih, jingga tua siaga, merah tua awas. Hanya warna ini yang ada di peta.
2. **Satu aksi utama** per layar: jingga Sunset (tombol Unggah video, atau "Lihat peta" di pop-up).
3. **Bingkai merek**: navy di kepala dan bilah Lapangan/Analisis.
4. **Isi panel**: putih dan abu kebiruan, teks tinta.

Di luar peta, perbandingannya kira-kira 60 netral : 30 navy : 10 jingga.

| Bagian layar | Tema Terang | Tema Gelap |
| --- | --- | --- |
| Kepala | navy `adventure`, judul putih | sama |
| Tanda merek `.merek` | setengah lingkaran `sunset` | sama |
| Tombol utama | `sunset`, teks `noir` `#262626` (6,0:1; putih hanya 2,5:1); disentuh `sunsetTua` `#E6771E` | sama |
| Bilah Lapangan/Analisis | navy; terpilih putih, teks tinta | sama |
| Tab aktif | garis atas warna teks | sama |
| Segmen terpilih (`--pilih-*`) | navy, teks putih | putih, teks navy |
| Cincin fokus | navy | jingga (`--fokus` ditukar) |
| Netral | abu kebiruan turunan Adventure (`#14242E` → `#F4F7F8`) | `malam*` (`#0E1B23`, `#172A35`, `#345262`) |
| Tautan dan angka info (`tautan`, `nadaInfo`) | navy `#233D4D`, bergaris bawah | `#DBE5EC` |
| Judul bagian (`--judul`) | navy | `malamTeks` |
| Tombol kedua (Pemantauan Medsos) | navy, teks putih | navy, garis malam |

Warna dari papan kiriman pemilik yang bukan warna dominan: Signal Orange `#FF7F11` digabung ke Sunset (bedanya tak terlihat); Noir Slate `#262626` jadi teks di atas jingga; `#E6771E` jadi warna saat disentuh; amber `#FABA00` jadi warna status **Waspada** dan **Terbatas** (menggantikan `#F2A900`), karena amber sudah berarti peringatan. Krem `#FEDF9F` dan cokelat `#593C2A` tidak dipakai di peta agar tidak ada warna ketiga yang mencolok.

Aturan jingga, agar tidak tertukar dengan **Hujan siaga** (`#C2410C`) atau Waspada/Terbatas:

- Jingga Sunset **hanya untuk aksi yang memindahkan pengguna** (unggah, buka peta), satu per layar, selalu dengan teks Noir. Keadaan terpilih (tab, segmen, mode) memakai navy atau putih.
- Jingga Sunset **tidak pernah dipakai di peta**, sebagai garis tepi kiri kartu, titik, lencana, atau warna teks, kecuali judul besar pop-up pembuka (di atas selubung gelap, tanpa peta di belakangnya).
- Warna status lain tidak diubah: urutan kuning–jingga–merah mengikuti kebiasaan BMKG/BPBD, dan bentuk + lambang ✕ ! ? ✓ tetap membedakannya. Merah hanya berarti "terputus" atau galat.

## Tema Gelap

Token `malam*` di `WARNA`. `body.tema-gelap` hanya menukar **peran permukaan** (`--permukaan`, `--permukaan-2`, `--teks`, `--teks-2`, `--teks-lemah`, `--garis-ui`, `--tepi-ui`, `--sorot-ui`, `--tautan-ui`, `--pilih-*`) dan nada angka; warna keadaan jalan, hujan, dan tanda di peta tidak berubah. Komponen baru memakai peran permukaan, bukan `--kertas`/`--tinta` langsung, kecuali teks di atas warna status (tetap `--kertas`). Memilih tema Gelap mengganti peta dasar Jalan ke ubin gelap CARTO. Kontras pasangan malam diuji di `test/token.test.mjs`.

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
4. Berkas baru yang dimuat halaman: daftarkan di `DAFTAR_KERANGKA` di `sw.js` dan tulis entri di **Catatan perubahan** di bawah. `VERSI` tidak perlu disentuh: `pages.yml` mengisinya dengan sidik isi kerangka saat terbit, jadi ponsel petugas otomatis mendapat versi baru.

## Menjaga sistem tetap terbarui

Sistem desain ini hanya berguna selama kode benar-benar mengikutinya. Karena itu aturannya diperiksa mesin, bukan diingat orang:

| Penjaga | Di mana | Yang ditolak |
| --- | --- | --- |
| Token sinkron | `test/token.test.mjs` | `gaya.css :root` berbeda dengan `token.mjs`; kontras teks di bawah 4,5:1 |
| Tidak ada warna liar | `test/sistem-desain.test.mjs` | hex, `rgb()`, `hsl()` di luar token, termasuk di `app.js`, `tanda.mjs`, `lib/kawasan.mjs`, `index.html`; warna tema manifest ≠ token |
| Tidak ada token/istilah mati | `test/sistem-desain.test.mjs` | token atau istilah yang tidak dipakai di mana pun; teks `index.html` yang menyimpang dari `ISTILAH` |
| Simpanan luring lengkap | `test/sistem-desain.test.mjs` | berkas yang dimuat halaman (impor berantai dari `app.js`, skrip/gaya di HTML) tetapi tidak ada di `DAFTAR_KERANGKA` |
| Dokumen ikut | `test/sistem-desain.test.mjs` | fungsi baru di `lib/tampilan.mjs` yang belum disebut di sini |
| Versi naik | `.github/workflows/pages.yml` (saat terbit) | tidak ada yang ditolak: `VERSI` diisi sidik isi kerangka, terbit gagal bila penggantian tidak terjadi |

Kebiasaan tim:

- **Sistem dulu, baru layar.** Warna, istilah, atau aturan tampil yang baru ditambahkan ke lapisan 1–3 lebih dulu, lalu dipakai di layar. Bukan sebaliknya.
- **Daftar periksa PR** (`.github/pull_request_template.md`) mengingatkan tangkapan layar 390 px dan 1440 px untuk perubahan tampilan.
- **Tinjauan berkala** setiap kali ada fase operasi baru (mis. laporan warga dengan foto, mode gelap): bandingkan tangkapan layar terbaru dengan aturan di atas, catat temuan di Catatan perubahan.

## Yang ditinjau ulang saat sistem tumbuh

- Lebih dari sekitar 1.000 tanda (mis. laporan warga dengan foto): ganti kelompok rakus dan cek label berpasangan dengan pustaka kluster dan indeks ruang.
- BPBD menerbitkan angka per desa secara terstruktur: isi `terisolasi` otomatis lewat alur kerja.
- The Drying Memories memakai komponen yang sama: pindahkan `token.mjs` dan `istilah.mjs` ke paket bersama.

## Catatan perubahan

### 18 Des 2026, Bilah aksi tempat (alur relawan)

- Kartu ringkas tempat mendapat **Bilah aksi tempat** di bawah waktu data: Bagikan, Google Maps, Salin koordinat, Kirim kabar (ke `thedryingmemories.id/lapor`). Semua tombol kedua bergaris (`.aksi`, pengganti `.bagikan`); aksi utama jingga di layar tetap satu.
- Koordinat ditulis terlihat (lintang, bujur, 5 desimal) supaya bisa dicatat tanpa sinyal. Titik yang bukan lokasi pasti ditulis "(perkiraan, bukan titik pasti)", aturan sama dengan teks lokasi di kartu (`lokasiTempat` di `lib/tampilan.mjs`).
- Tautan ke aplikasi lain membawa teks tersembunyi "(membuka aplikasi lain)" untuk pembaca layar (`.tersembunyi`).
- Asal: rancangan sistem desain 18 Des (PR 1 dari 7) dan peta perjalanan relawan 13 Des.

Mulai 13 Des 2026 malam `VERSI` diisi otomatis saat terbit; entri baru ditulis dengan judul tanggal dan nomor PR. Entri `operasi-vNN` di bawah adalah nomor versi lama yang dinaikkan tangan.

### 15 Des 2026, umur data dan peta dasar darurat

Lencana baru `.lencana.cek-ulang` dan istilah `cekUlang`, `tempatCekUlang`. Catatan kecil di bawah pilihan peta dasar: citra Satelit diambil sebelum bencana. Lapisan baru **peta dasar darurat** (`data/jaringan/peta-darurat.geojson`, pane `darurat` di bawah ubin, garis `--abu`/`--tepi-abu`, jalan setapak putus-putus) yang terlihat saat ubin tidak ada; disembunyikan di Analisis selama ubin tampil. Halaman `peringatan/` dialihkan ke peta operasi (keputusan pemilik): `#k-<id>` lama membuka daerah atau kabupaten yang sama; alamat `#<slug kabupaten>` kini membuka rincian kabupaten.

### 15 Des 2026, citra satelit luring (PR #47)

Tombol "Simpan citra untuk dipakai tanpa internet" di panel Tampilan peta (gaya tombol netral seperti `.tombol-citra`, lebar penuh, 44 px). Berkas baru `lib/luring.mjs`. Peta dasar Satelit kini dua lapis: citra EOxCloudless dari simpanan di bawah citra Esri.
### 15 Des 2026, audit teks antarmuka (UX writing)

- Pesan galat memuat data kini menyebut apa yang gagal, kemungkinan sebabnya, dan tombol "Muat ulang halaman"; kode teknis tinggal kecil di belakang.
- "Luring" diganti "Tanpa internet"; "lewat 12 jam" jadi "lebih dari 12 jam lalu"; tombol data baru berlabel kata kerja "Muat data baru".
- Daftar kosong karena saringan punya tombol "Tampilkan semua tempat" (menghapus kabupaten, kata cari, dan saringan keadaan jalan); "daerah" diseragamkan jadi "tempat".
- Rincian desa tanpa kebutuhan menautkan langsung ke kebutuhan kabupatennya, bukan sekadar "Lihat juga".
- Catatan kaki: "turunan internal" jadi "kami hitung sendiri dari prakiraan BMKG"; titik desa "bukan lokasi pasti".
- Tombol "Sosial media" jadi "Pemantauan Medsos" (pilihan pemilik).
- Kotak cari: "ruas" jadi "jalan", label pembaca layar lengkap; tautan "Cara membaca urutan ini"; lapisan citra tidak lagi menyebut "zoom 12".

### 15 Des 2026, audit aksesibilitas WCAG 2.2 AA

- Tautan "Lompat ke daftar tempat" (muncul saat ditekan Tab) melewati puluhan tanda peta; pop-up pembuka dipindah ke awal DOM agar Tab sesudah menutupnya jatuh ke tautan itu.
- Fokus papan ketik tidak lagi hilang ke `<body>` saat memilih tempat dari daftar, menekan "Kembali ke daftar", atau kartu peringatan di ponsel (`jagaFokus`).
- Panel tab berlabel (`aria-labelledby`); pilihan Lapangan/Analisis kini wilayah berlabel; tombol zoom berbahasa Indonesia; tombol ganti warna di legenda setinggi 24 px.
- Layar pendek (tinggi ≤ 600 px, termasuk zoom 200% di laptop): lembar bawah tertutup hanya menampilkan satu tempat teratas dan tombol mode tanpa keterangan, agar tombol mengambang tidak saling menutupi.

### 15 Des 2026, tanda data basi (ADR-002 poin 4)

- Data yang diisi tangan menua: tempat yang keadaan jalannya lebih tua dari 72 jam diberi lencana **Perlu cek ulang** (garis putus-putus warna `--luring`) di daftar dan di kartu ringkas, dan baris status menyebut jumlahnya ("N tempat datanya lebih dari 3 hari"). Kebutuhan `mendesak` yang lebih tua dari 48 jam tetap tampil tetapi tidak lagi menaikkan urutan prioritas; kartu angka menulis "+N perlu cek ulang" (`perluCekUlang`, `UMUR_CEK_ULANG`).
- Baris status menulis "lewat 12 jam" di samping jam BMKG bila prakiraan lebih tua dari 12 jam (`dataBasi`). Laporan warga hanya disebut di baris status bila pemeriksaan terakhirnya lebih dari 12 jam lalu.

### 14 Des 2026, desain warga v3 (PR 45)

Bagian desain warga v3 (`.stitch/designs/pemetaan-v3-awam.html`) dibawa ke peta operasi, tanpa mengubah tata letak, warna, atau kecepatan muat.

- Tab Prioritas: pilihan "Semua keadaan jalan" diganti **batang sebanding** dan **empat kartu keadaan jalan** untuk semua tempat di daftar, desa dan jalan/jembatan (jumlah, tanda, label, arti dari `AKSES`). Kartu adalah saringan daftar; ketuk lagi untuk kembali ke semua. Hitungan 0 tetap ditulis karena itu hitungan nyata.
- Rincian: **kartu ringkas** di atas: pita keadaan jalan (warna `AKSES`, "sejak" tanggal kejadian bila terputus), nama, dua kotak angka (warga dari `pilihJiwa`; pengungsi per desa belum ada di data, jadi ditulis "pengungsi belum didata"), **Yang paling dibutuhkan** dari kebutuhan yang belum terpenuhi, lalu waktu data, sumber pertama, dan tombol **Bagikan** (lembar bagikan ponsel, atau salin tautan `#id`). Rincian lama tetap di bawahnya.
- Tidak dibawa: peta SVG buatan sendiri (peta tetap Leaflet), huruf Lexend (perlu CDN atau berkas baru), baris Helikopter/Perahu dan "Perkiraan jalan dibuka" (belum ada datanya; tidak ditampilkan tanpa sumber), tombol English.

### 13 Des 2026, `VERSI` otomatis (ADR-002)

- `VERSI` di `sw.js` kini `operasi-<sidik>` dari isi `index.html`, `sw.js`, `manifest.webmanifest`, `operasi/`, `lib/`, `vendor/`, `warganet/`, diisi `pages.yml` saat terbit. Gerbang CI `cek-versi-kerangka.mjs` dihapus.
- `warganet/` ikut disalin ke situs. Sebelumnya tidak, padahal `DAFTAR_KERANGKA` memuat `./warganet/`; `cache.addAll` gagal bila satu berkas 404, sehingga service worker tidak terpasang di situs.

### operasi-v27

13 Des 2026. Halaman Kata warganet disusun ulang jadi keluhan dan percakapan.

- Dua tab memakai komponen `segmen` yang sudah ada (menempel di atas saat digulir): **Keluhan warga** dan **Percakapan**. Alamat `#keluhan`, `#percakapan`, atau `#<id tema>` langsung membuka tab dan pokoknya, jadi peta atau pesan WhatsApp bisa menautkan satu pokok.
- Tiap pokok adalah `details`/`summary` bawaan peramban (tanpa pustaka, bisa dipakai papan ketik dan pembaca layar): di luar judul dan hitungan tempat, unggahan, kabupaten; di dalam ringkasan analisis dan kartu tempat yang menyebutnya. Angka yang beredar jadi satu pokok di tab Percakapan.
- Data: `tema[].jenis` (`keluhan`/`percakapan`) dan `lokasi[].tema` (id tema). Pengelompokan di `kelompokPercakapan` (`lib/medsos.mjs`); tempat tanpa tema masuk pokok "Kabar tempat lainnya" agar tidak hilang. Nama platform memakai `namaPlatform` yang sama dengan peta.

### operasi-v26

13 Des 2026. Pop-up pembuka baru, kepala, Tampilan peta, Peringatan dini; warna lebih dekat ke konsep dua warna.

- Pop-up pembuka: latar mosaik citra Sentinel-2 9 Des (`operasi/citra-pembuka.webp`, 39 KB) di bawah selubung navy (`TEMBUS.selubungPembuka`), satu baris huruf Instrument Serif (`vendor/instrument-serif`, OFL, 21 KB) lalu dua baris tebal jingga, subjudul, tombol "Merawat Ingatan" dengan bulatan panah, kredit Copernicus. Citra dan huruf hanya diunduh saat pop-up terbuka. Teks jingga dikecualikan hanya di judul pop-up ini.
- Kepala: judul 16 px, tanda merek lebih kecil dan sejajar tengah, baris waktu sejajar huruf pertama judul, jamnya ditebalkan.
- Tampilan peta: peta dasar jadi empat contoh gambar kecil dengan cincin pilihan; panel lebih pendek.
- Peringatan dini: kartu tanpa garis kiri; Normal = titik + kata, Waspada ke atas = garis kartu warna tingkat + lencana; suhu besar di kanan.
- Warna: `tautan` dan `nadaInfo` jadi navy (tidak ada lagi biru ketiga), `malamTautan` `#DBE5EC`, judul bagian navy (`--judul`), tombol Sosial media navy.

### operasi-v25

13 Des 2026. Perbaikan dari review tata letak baru (v18).

- Ponsel: legenda, Tampilan peta, dan tombol aksi mulai tepat di bawah kepala (`--bawah-kepala` dari tinggi kepala sebenarnya), jadi tidak lagi menyelip di bawahnya saat status data dua baris; panel Tampilan peta yang terbuka berada di atas tombol Sosial media.
- Tampilan peta bisa ditutup dengan Esc, dan fokus kembali ke tombolnya.
- Tab Prioritas/Jalan/Detail ditulis sebelum isinya (urutan pembaca layar dan tombol Tab) dengan `aria-controls`; tampilannya tetap di bawah daftar lewat `order`.
- Halaman Kata warganet: satu tautan sumber rusak dilewati, bukan menggagalkan seluruh halaman.

### operasi-v24

13 Des 2026. Peta lebih cepat terbuka dan lebih mulus digeser (ADR-001, Tahap 1). Data diambil dari simpanan dulu lalu disegarkan di belakang; bila ada data baru, baris status menawarkan "Data baru tersedia, ketuk untuk memuat". Garis jalan dan batas desa (berkas terberat) menyusul sesudah peta tampil. Modul dan data diunduh sejak awal lewat `modulepreload`/`preload`. Tanda tanpa `filter: drop-shadow` (tepi gelap kini di SVG pin desa; token `bayangTanda` dihapus) dan mode Analisis memudarkan peta dasar dengan opacity saja. Peta dasar Jalan memakai ubin CARTO Voyager (data OSM) lewat CDN. Pengatur label membaca semua kotak sekaligus (tidak lagi selang-seling tulis-baca) dan nama tempat tidak lagi diatur dua kali tiap zoom. Ukur ulang dengan `npm run ukur`.

### operasi-v23

13 Des 2026. Kabar media sosial masuk peta sebagai lapisan sendiri (`operasi-v20`–`v22` dipakai PR 38–40).

- Token baru `medsos` (sian `#0E7490`) dan tanda `svgMedsos`: kotak putih, garis putus-putus, tanda #. Selalu putus-putus karena kabar warganet belum dicek; tidak memakai warna keadaan jalan.
- Lapisan "Kabar media sosial" (mode Lapangan saja) dari titik di `data/percakapan-warganet.json` (`lib/medsos.mjs`). Tidak masuk daftar prioritas, angka ringkas, atau analisis jaringan. Jendelanya selalu memuat `ISTILAH.medsosBelumDicek` dan menyebut platform, bukan nama akun.
- Rincian daerah BPBD menampilkan bagian "Kabar media sosial" bila warganet membicarakan tempat itu.
- Halaman Kata warganet: garis kartu memakai `medsos` (sebelumnya ungu laporan warga); lokasi bertitik mendapat tautan "Di peta sebagai kabar medsos" (`#medsos/…`).

### operasi-v19

13 Des 2026. Palet Sunset–Adventure dengan dua warna dominan (lihat Palet Sunset–Adventure).

- Token baru `sunset`, `sunsetTua`, `adventure`, `noir`; netral terang dan `malam*` digeser ke abu kebiruan turunan Adventure; `tautan`, `fokus`, `fokusGelap` diganti.
- `aksesTerbatas` dan `hujanWaspada` dari `#F2A900` ke amber `#FABA00` (papan warna pemilik); warna status lain tetap.
- Kepala dan bilah mode jadi navy di kedua tema; tombol Unggah video dan "Lihat peta" jingga dengan teks Noir (sebelumnya ungu), satu-satunya bidang jingga; garis tab aktif mengikuti warna teks (sebelumnya merah); segmen terpilih navy (terang) / putih (gelap).
- `theme-color` dan manifest memakai `adventure`; uji kontras menambah sembilan pasangan merek.

### operasi-v18

13 Des 2026. Tata letak baru dari sketsa pemilik (lihat Tata letak).

- Pop-up pembuka pada kunjungan pertama; kartu Peringatan dini per kabupaten (`cuacaKini`; parser BMKG kini menyimpan `suhu_c`); panel Tampilan peta dengan tema Terang/Gelap dan peta dasar Gelap (CARTO); tombol Unggah video dan Sosial media; halaman baru `warganet/` dari `data/percakapan-warganet.json`.
- Tab Lapisan dihapus: daftar lapisan dan sumber data pindah ke legenda; pilihan warna tanda menjadi tombol di bawah arti warna.
- Kartu kabupaten di daftar Prioritas dihapus (diganti kartu Peringatan dini).
- Peran permukaan (`--permukaan` dst.) menggantikan `--kertas`/`--tinta`/`--abu` di panel, agar tema Gelap cukup menukar sembilan variabel.
- VERSI langsung ke v18: v16 dipakai PR #34 (sudah di main) dan v17 disiapkan untuk PR #32, agar CI lulus mana pun yang di-merge lebih dulu.

### operasi-v15

12 Des 2026. Sistem desain dijaga mesin.

- Semua kode warna yang tersisa di `app.js` (19), `tanda.mjs`, `lib/kawasan.mjs`, `index.html`, dan bayangan `rgba()` di `gaya.css` dipindah ke token. Token baru: `tandaNetral`, `ruteDesa`, `ruteMemutar`, `koridor`, `dugaan`, `citra`, tujuh warna kategori Analisis, dan kelompok `TEMBUS`. Tampilan tidak berubah: nilainya sama.
- `ISTILAH.hujan` dan `ISTILAH.jalan` kini benar-benar dipakai oleh lencana.
- Uji `test/sistem-desain.test.mjs` dan gerbang CI `scripts/cek-versi-kerangka.mjs` ditambahkan (lihat Menjaga sistem tetap terbarui).

### operasi-v14

10 Des 2026. Sistem desain pertama (PR #29, #30): satu angka jiwa, token dan kosakata, layar pertama ponsel, gelembung kelompok, target sentuh 44 px, mode Analisis dengan label yang tidak bertabrakan. Service worker memasang versi baru dengan `cache: "reload"`.
