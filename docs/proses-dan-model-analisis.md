# Proses dan model analisis

Dokumen ini menjelaskan bagaimana data masuk, diolah, dan sampai ke peta operasi, serta model apa saja yang dipakai untuk menilai daerah terisolasi di Aceh Tengah, Bener Meriah, Gayo Lues, dan Aceh Tenggara setelah hujan deras 7 Desember 2026.

Bacalah dokumen ini lebih dulu. Rincian tiap model ada di dokumen terpisah yang ditautkan di setiap bagian.

| Pembaca | Bagian yang paling berguna |
| --- | --- |
| Petugas lapangan, posko | [Prinsip](#prinsip), [Cara membaca hasil](#cara-membaca-hasil-model), [Batasan](#batasan-bersama) |
| Analis data | [Alur](#alur-data), [Model](#model-satu-per-satu), [Menjalankan ulang](#menjalankan-ulang) |
| Pengembang | [Mengubah model](#mengubah-model), [Jadwal otomatis](#jadwal-otomatis-dan-penerbitan) |

## Prinsip

1. **Status resmi mengikuti BPBD.** Semua model di sini adalah alat bantu. Model tidak menambah desa ke daftar terisolasi dan tidak menghapusnya. Tingkat peringatan adalah turunan internal, bukan status BMKG atau BPBD.
2. **Tidak ada angka yang dikarang.** Data yang belum ada diberi `null` dan tampil sebagai "belum ada data", bukan nol. Jumlah warga, kebutuhan, dan bangunan hanya diisi bila ada sumbernya.
3. **Setiap angka bersumber dan bertanggal.** Setiap fitur membawa `sumber: [{ nama, url, tanggal_terbit }]`. Peta menampilkan sumber dan tanggal itu.
4. **Satu kunci untuk semua.** Semua berkas digabung lewat `id` daerah dari `data/daerah-terisolasi.geojson`: `kabupaten/kecamatan/desa` untuk desa, `ruas/kabupaten/nama` untuk ruas dan jembatan.
5. **Urutan, bukan skor.** Prioritas dibandingkan langkah demi langkah agar setiap posisi bisa dijelaskan ke petugas.
6. **Dugaan diberi label dugaan.** Hasil model dan citra satelit selalu ditandai "menurut model", "dugaan", atau dengan tingkat keyakinan, dan dibedakan dari laporan.

## Alur data

```mermaid
flowchart LR
  subgraph Sumber
    BPBD[BPBD, Pusdalops, berita, pelapor lapangan]
    OSM[OpenStreetMap / Overpass]
    BMKG[API prakiraan BMKG]
    PEND[Profil desa, P3KE, Dapodik, inventaris 2025]
    S2[Sentinel-2 / Sentinel-1]
    TDM[Laporan warga The Drying Memories]
  end

  BPBD -->|kurasi manual| AREA[data/daerah-terisolasi.geojson]
  BPBD -->|kurasi manual| KEB[data/kebutuhan-bantuan.json]
  BPBD -->|kurasi manual| POT[data/jaringan/potong-manual.json]
  OSM --> JALAN[data/jaringan/jalan-osm.json]
  BMKG --> PRAK[data/peringatan/prakiraan-bmkg.json]
  PEND -->|bangun-bangunan-penduduk| BP[bangunan-publik.geojson + penduduk-terisolasi.json]
  S2 -->|scripts/citra| CITRA[data/citra/sentinel2-titik-rawan.json]
  TDM -->|disaring tim, lalu ambil-laporan-warga| LAP[data/laporan-warga.geojson]

  AREA --> MJ[Model jaringan jalan]
  POT --> MJ
  JALAN --> MJ
  MJ --> HASIL[data/jaringan/hasil-analisis.json + lapisan-peta.geojson]

  AREA --> MP[Model peringatan dini]
  PRAK --> MP

  AREA & KEB & HASIL & MP & BP & LAP & CITRA --> GAB[Penggabung: lib/operasi.mjs]
  HASIL --> KAT[Kategori analisis + kawasan: lib/kawasan.mjs]
  GAB --> PETA[Peta operasi index.html]
  KAT --> PETA
```

Ringkasnya ada tiga lapis:

1. **Masukan.** Sebagian dikurasi manual dari sumber resmi dan berita (daerah terisolasi, kebutuhan, potongan jalan), sebagian diambil otomatis (jalan OSM, prakiraan BMKG, laporan warga), sebagian dibangun sekali dari unduhan mentah (penduduk, bangunan, citra).
2. **Model.** Empat model menghasilkan berkas turunan: jaringan jalan, peringatan dini, perubahan citra, dan estimasi warga. Semua berupa skrip atau fungsi murni yang bisa diuji.
3. **Penggabungan dan tampilan.** Peramban membaca semua berkas, menggabungkannya per `id` daerah (`gabungkanArea`), mengurutkan prioritas (`bandingkanPrioritas`), dan memberi kategori analisis per desa (`kategoriDesa`, `kelompokKawasan`). Tidak ada server; situs statis di GitHub Pages.

## Langkah proses

### 1. Mencatat daerah terisolasi (manual)

Sumber: data BPBD (PDF, Pusdalops), surat keputusan tanggap darurat, berita, dan laporan lapangan yang lolos verifikasi stempel GPS.

- Satu fitur titik per desa terisolasi atau per ruas/jembatan putus di `data/daerah-terisolasi.geojson` (salinan `.csv`).
- Wajib: `id`, `jenis`, `status_akses` (`terputus`, `terbatas`, `belum_diketahui`, `pulih`), `presisi_lokasi`, `kode_wilayah`, `sumber`.
- Titik desa adalah rata-rata simpul poligon batas desa, bukan lokasi permukiman. Titik ruas/jembatan sering diletakkan di desa yang disebut sumber (`presisi_lokasi: perkiraan`).
- Nama yang berbeda antarsumber diselaraskan dan dicatat.

Rincian dan daftar penyesuaian: [`data/SUMBER-daerah-terisolasi.md`](../data/SUMBER-daerah-terisolasi.md).

### 2. Mencatat kebutuhan bantuan (manual)

Satu butir per kebutuhan di `data/kebutuhan-bantuan.json`, terkait ke daerah atau kabupaten, dengan kategori dan status. `mendesak` hanya bila sumber menggambarkan akses atau pasokan yang benar-benar terputus. Angka (`jumlah`) hanya bila sumber menyebut angka. Skema: [metodologi-peringatan.md § Kebutuhan bantuan](metodologi-peringatan.md#kebutuhan-bantuan).

### 3. Validasi

`npm run cek-data` (`scripts/cek-data.mjs`) memeriksa kebutuhan, bangunan publik, penduduk, dan laporan warga: id ganda, `area_id` yang tidak ada di daerah terisolasi, sumber tanpa URL https atau tanggal, metode penduduk yang tidak diawali `data resmi`/`estimasi`/`laporan`, dan data pribadi di laporan warga. CI menjalankan `npm test` dan `npm run cek-data` di setiap PR; situs tidak terbit bila salah satunya gagal.

### 4. Model berjalan

Lihat [Model satu per satu](#model-satu-per-satu).

### 5. Penggabungan dan prioritas (di peramban)

`gabungkanArea` di `lib/operasi.mjs` membuat satu baris per daerah berisi status akses, peringatan, kebutuhan, hasil model jalan, ruas yang membuka desa itu bila dibuka, warga, bangunan publik, dan laporan warga. Berkas yang belum ada tidak menggagalkan halaman; lapisannya tampil "belum tersedia".

### 6. Penerbitan

Workflow "Terbitkan situs" menyusun dan menerbitkan ke https://piygmalion.github.io/aceh-terisolasi/. Lihat [Jadwal otomatis](#jadwal-otomatis-dan-penerbitan).

## Model satu per satu

| Model | Pertanyaan yang dijawab | Masukan | Keluaran | Kode | Rincian |
| --- | --- | --- | --- | --- | --- |
| Jaringan jalan | Desa mana yang terputus dari ibu kota kabupaten, lewat mana bantuan masih bisa masuk, ruas mana yang paling penting dibuka | jalan OSM, daerah terisolasi, potong-manual | `data/jaringan/hasil-analisis.json`, `lapisan-peta.geojson`, `RINGKASAN.md` | `lib/jaringan.mjs`, `scripts/analisis-jaringan.mjs` | [metodologi-jaringan.md](metodologi-jaringan.md) |
| Kategori analisis dan kawasan | Satu kategori yang mudah dibaca per desa, dan kawasan terisolasi per kecamatan | hasil model jalan, batas desa, warga | dihitung di peramban (mode Analisis) | `lib/kawasan.mjs` | bagian berikut |
| Peringatan dini | Seberapa berat hujan 72 jam ke depan di daerah ini, dengan memperhitungkan akses yang putus | prakiraan BMKG per desa, status akses | tingkat `normal`/`waspada`/`siaga`/`awas`/`tidak_tersedia` + alasan | `lib/bmkg.mjs`, `lib/peringatan.mjs` | [metodologi-peringatan.md](metodologi-peringatan.md) |
| Estimasi warga | Berapa orang di daerah ini | angka BPBD terisolasi, profil desa, P3KE | `data/penduduk-terisolasi.json` | `scripts/bangun-bangunan-penduduk.mjs`, `pilihJiwa` di `lib/tampilan.mjs` | [SUMBER-bangunan-penduduk.md](../data/SUMBER-bangunan-penduduk.md) |
| Bangunan publik | Sekolah, puskesmas, masjid, kantor apa yang ada di desa terisolasi | Dapodik, inventaris 2025, OSM, batas desa | `data/bangunan-publik.geojson` | `scripts/bangun-bangunan-penduduk.mjs`, `lib/bangunan.mjs` | [SUMBER-bangunan-penduduk.md](../data/SUMBER-bangunan-penduduk.md) |
| Perubahan citra | Apakah ada tanah terbuka atau air baru di titik putus sejak sebelum hujan | Sentinel-2 L2A, Sentinel-1 | `data/citra/` | `scripts/citra/*.py` | [citra-sentinel2.md](citra-sentinel2.md) |
| Prioritas operasi | Daerah mana didahulukan | semua di atas | urutan daftar di tab Prioritas | `bandingkanPrioritas` di `lib/operasi.mjs` | [peta-operasi.md § Urutan prioritas](peta-operasi.md#urutan-prioritas) |

### Model jaringan jalan (ringkas)

Graf dibangun dari jalan OSM kelas `trunk` sampai `track` di empat kabupaten. Ruas putus dari laporan dicocokkan ke ruas OSM dengan tingkat keyakinan (tinggi dari `potong-manual.json`, sedang dari aturan nama/jembatan, rendah dari jarak terdekat). Jarak terpendek dari ibu kota kabupaten mana pun dihitung tiga kali: normal, **skenario utama** (ruas putus berkeyakinan tinggi/sedang dihapus), dan skenario luas (termasuk ruas `terbatas` dan keyakinan rendah).

Ambang di `AMBANG` (`lib/jaringan.mjs`):

| Ambang | Nilai | Dipakai untuk |
| --- | --- | --- |
| `potong_m` | 1.500 m | titik ruas putus yang lebih jauh dari jalan OSM tidak dipotong |
| `desa_m` | 3.000 m | desa lebih jauh dari jalan ditandai `jauh_dari_jalan` |
| `titik_permukiman_m` | 6.000 m | titik permukiman OSM senama menggantikan pusat poligon desa |
| `cocok_nama_desa_m` | 2.000 m | desa OSM dianggap sama dengan desa laporan |
| `memutar_rasio` | 1,5 × | rute dianggap memutar |
| `memutar_tambah_km` | 5 km | atau bila sejauh ini lebih panjang (penjelasan per desa) |
| `sambung_m` | 200 m | celah topologi jalan utama OSM yang ditambal |

Keluaran utama per desa: `penilaian`, `rute_normal`, `rute_setelah_putus`, dan `penjelasan` (jenis, kalimat, penyebab dengan `dasar`: `model`, `sumber`, atau `model dan sumber`). Per ruas putus: desa yang pulih bila ruas itu dibuka. Ditambah `ruas_kritis` (ruas yang bila putus mengisolasi ≥ 1 desa yang kini masih terjangkau) dan `dugaan_titik_putus` per klaster.

### Kategori analisis desa (mode Analisis)

`kategoriDesa` di `lib/kawasan.mjs` menerjemahkan hasil model jalan menjadi satu kategori per desa. Urutan di bawah juga urutan "terparah" untuk kawasan.

| Kategori | Syarat dari model jalan | Arti di peta |
| --- | --- | --- |
| `putus` | `penilaian = terputus_menurut_model` | tidak ada jalan tersisa dari ibu kota kabupaten |
| `satu_jalur` | desa muncul di `ruas_kritis[].desa_terputus_bila_putus` dan penilaiannya `rute_memutar` atau masih terhubung | bila satu ruas ungu putus, desa ini terputus |
| `jauh` | `jauh_dari_jalan` atau `tidak_ada_jalan_osm` | lebih dari 3 km dari jalan terpetakan |
| `celah` | `tidak_terhubung_di_osm` | jalan desa tidak tersambung ke jaringan OSM |
| `memutar` | `rute_memutar`, bukan desa ruas kritis | jalan utama putus, ada jalan lain |
| `belum_terpetakan` | masih terhubung menurut model, bukan desa ruas kritis | dilaporkan terputus, titik putusnya belum ada di data (diarsir, karena asalnya laporan) |
| `tanpa_model` | desa tidak ada di `hasil-analisis.json` | belum masuk analisis jalan |

**Kawasan** (`kelompokKawasan`): desa dikelompokkan per kecamatan. Batasnya selubung cembung dari semua titik sudut poligon desa (atau titik desa bila batasnya tidak ada). Setiap kawasan membawa jumlah desa per kategori, kategori terparah, dan jumlah warga. `jiwa_lengkap = false` bila sebagian desa belum punya angka (peta menulis "≥"), `jiwa_perkiraan = true` bila ada angka yang masih estimasi.

### Model peringatan dini (ringkas)

1. Dari prakiraan BMKG per desa (atau desa perwakilan kabupaten), jendela 3 jam ke belakang sampai 72 jam ke depan.
2. Tingkat dari jenis cuaca terberat: hujan petir/lebat → siaga, hujan sedang → waspada.
3. Tingkat dari akumulasi hujan bergulir 24 jam: > 100 mm awas, 50–100 siaga, 20–50 waspada.
4. Ambil yang tertinggi. Bila akses `terputus`/`terbatas` dan tingkat waspada/siaga, naikkan satu langkah.
5. Prakiraan belum diambil, gagal, atau sudah lewat → `tidak_tersedia` (abu), bukan normal.

Risiko InaRISK ditampilkan sebagai konteks dan tidak mengubah tingkat.

### Model estimasi warga (ringkas)

`pilihJiwa` memilih **satu angka utama** per daerah dengan urutan:

1. `terisolasi.jiwa`: jumlah warga terisolasi untuk kejadian ini menurut BPBD. Tampil tanpa tanda.
2. `jiwa` dengan metode `data resmi` atau `laporan`. Tampil tanpa tanda.
3. `jiwa` dengan metode `estimasi`: penduduk terdaftar dari profil desa. Tampil `±… jiwa*`, dengan `rentang_jiwa` (profil desa vs P3KE) sebagai pembanding.

Catatan penting: di 34 desa yang punya kedua angka, profil desa 1,20–1,47 kali angka P3KE (median 1,34), dan total Aceh di sumber itu 7,33 juta (BPS sekitar 5,5 juta). Untuk logistik, rencanakan dengan batas atas rentang, tetapi jangan mengutip angka estimasi sebagai jumlah orang yang terjebak.

Profil desa dicocokkan lewat kode Kemendagri hanya bila namanya sama. Bila tidak (misalnya Kec. Bukit, yang kode profilnya bergeser), dicocokkan lewat nama desa dan kecamatan, dan P3KE tidak dipakai.

### Model bangunan publik (ringkas)

Bangunan masuk bila titiknya di dalam batas indikatif desa **dan** kecamatan sumbernya sama. Bangunan tanpa koordinat diletakkan di pusat desa (`presisi_lokasi: desa`) hanya bila nama desa dan kecamatan cocok persis. Duplikat antarsumber digabung lewat nama yang dinormalkan. Desa tanpa bangunan tercatat **bukan** berarti tidak punya bangunan publik.

### Model perubahan citra (ringkas)

Citra Sentinel-2 terbaik sebelum (10 Nov–6 Des, mundur ke 1 Okt bila berawan) dan sesudah (7–9 Des) di kotak 2,5 km tiap ruas/jembatan putus. Awan dimasker dua lapis (SCL + uji sendiri). Tanah terbuka baru dari penurunan NDVI, air baru dari kenaikan MNDWI. Koridor ±20 m tiap ruas OSM diberi persen piksel berubah. Kualitas per titik `baik`, `terbatas`, atau `tidak_ada_citra_cerah`. Hasilnya dugaan; tidak adanya tanda perubahan bukan bukti jalan utuh.

### Laporan warga

Warga mengirim lewat thedryingmemories.id/lapor. Tim menyaring di The Drying Memories, lalu `scripts/ambil-laporan-warga.mjs` menarik ekspor publik dan menyaring lagi dengan `saringLaporanWarga`: laporan yang melanggar (data pribadi, koordinat lebih dari 3 desimal, kategori tidak dikenal) dibuang satu per satu tanpa menggagalkan yang lain. Bila tarikan baru kosong padahal berkas lama berisi, berkas lama dipertahankan (`bolehTimpaLaporan`). Laporan warga tampil di peta dan di Detail, tetapi **tidak** mengubah status akses, peringatan, atau prioritas. Skema: [skema-laporan-warga.md](skema-laporan-warga.md); rancangan: [rancangan-unggah-laporan-warga.md](rancangan-unggah-laporan-warga.md).

## Cara membaca hasil model

| Yang terlihat | Artinya | Yang perlu dilakukan |
| --- | --- | --- |
| Desa "Terputus menurut model" | Laporan dan graf jalan sepakat: tidak ada jalan tersisa | Baca "Kembali terjangkau bila ruas ini dibuka" di tab Detail (`ruas_pembuka`) |
| Desa "Bergantung pada satu jalur" | Masih terjangkau, tetapi lewat satu ruas yang tidak punya pengganti | Pantau ruas ungu itu; bila putus, desa terisolasi |
| Desa "Dilaporkan terputus, titik putus belum terpetakan" | Laporan menyebut terputus, model masih menemukan jalan | Cari titik putusnya; lihat `dugaan_titik_putus` dan kirim koreksi ke `potong-manual.json` |
| Penyebab dengan dasar `model dan sumber` | Bukti terkuat | |
| Penyebab dengan dasar `sumber` saja | Berita/BPBD menyebutnya, tetapi graf belum bisa menguji (jembatan tidak ada di OSM) | |
| Keyakinan pencocokan `rendah` | Ruas putus ditempel ke jalan terdekat saja | Tidak dipakai di skenario utama; perbaiki lewat `potong-manual.json` |
| Peringatan abu "belum tersedia" | Prakiraan gagal atau basi | Jangan dibaca sebagai aman |
| Angka `±… jiwa*` | Penduduk terdaftar, bukan hitungan warga saat ini | Ganti dengan angka BPBD (`terisolasi`) begitu ada |

## Batasan bersama

- **Lokasi perkiraan.** Banyak titik ruas dan jembatan diletakkan di pusat desa yang disebut sumber. Jangan dipakai untuk navigasi.
- **Kelengkapan OSM.** Jalan kebun, jalan desa, dan sebagian jembatan di pegunungan Gayo belum terpetakan. Model tidak tahu kondisi jalan alternatif (longsor kecil, banjir, kapasitas kendaraan).
- **Batas wilayah model.** Hanya jalan di empat kabupaten. Rute yang keluar lewat Bireuen atau Nagan Raya tidak dihitung.
- **Data tertinggal.** Analisis jalan dihitung ulang hanya bila `daerah-terisolasi.geojson`, `potong-manual.json`, atau kode model berubah, dan jalan OSM disegarkan tiap Senin. Prakiraan dan laporan warga tiap 7 jam. Selalu periksa tanggal di tab Lapisan (`metadata.dibuat`, `metadata.diambil_pada`, `metadata.diperiksa_pada`).
- **Sumber penduduk tidak independen.** Profil desa dan P3KE kemungkinan berasal dari basis yang sama dengan skala berbeda.
- **Citra.** Awan menutupi sebagian besar titik di Aceh Tengah dan Bener Meriah; kerusakan selebar badan jalan sering tidak terlihat di resolusi 10 m.
- **Kode wilayah.** Beberapa kode di Bener Meriah tidak cocok antara poligon, Dapodik, dan profil desa. Cek dengan daftar Kepmendagri sebelum mencocokkan lewat kode.

## Menjalankan ulang

```bash
# Node 22+, tanpa paket npm yang perlu dipasang
npm test                    # uji semua fungsi model
npm run cek-data            # validasi berkas data

npm run ambil:jalan         # jalan OSM lewat Overpass (beberapa server cloud diblokir; GitHub Actions bisa)
npm run analisis:jalan      # hitung ulang model jaringan dari data yang ada
npm run ambil:bmkg          # prakiraan BMKG
npm run ambil:laporan       # laporan warga dari The Drying Memories

node scripts/bangun-bangunan-penduduk.mjs <folder-unduhan-mentah>   # penduduk + bangunan (unduhan mentah tidak dikomit)

pip install -r scripts/citra/requirements.txt                         # citra, lihat citra-sentinel2.md
python3 -I scripts/citra/saring_sentinel2.py data/daerah-terisolasi.geojson /tmp/saring.json
python3 -I scripts/citra/analisis_sentinel2.py . data/citra /tmp/saring.json

npm run serve               # buka http://localhost:8080/
```

`analisis_sentinel2.py` menimpa `sentinel2-titik-rawan.json`; jalankan lagi `analisis_sentinel1.py` untuk titik yang punya hasil radar.

## Jadwal otomatis dan penerbitan

| Workflow | Kapan | Yang dikerjakan |
| --- | --- | --- |
| CI | setiap PR dan push | `npm test`, `npm run cek-data` |
| Jaringan jalan | Senin 02.40 UTC; push ke `main` yang mengubah `daerah-terisolasi.geojson`, `potong-manual.json`, `lib/jaringan.mjs`, atau `scripts/analisis-jaringan.mjs`; manual | ambil OSM, hitung ulang, commit `data/jaringan/` |
| Prakiraan BMKG | dipicu tiap jam, berjalan bila data terakhir ≥ 6 jam 40 menit (`gerbang-jadwal.mjs`) | ambil prakiraan, commit, terbitkan bila berubah |
| Laporan warga | sama, tiap 7 jam; langsung saat tim menekan "Tampilkan" di The Drying Memories | ambil, saring, validasi, commit, terbitkan bila berubah |
| Terbitkan situs | push ke `main`, selesai "Jaringan jalan", dipanggil dua workflow di atas | uji, susun berkas, terbitkan ke GitHub Pages |

## Mengubah model

- **Ambang jalan** ada di `AMBANG` (`lib/jaringan.mjs`). **Aturan cuaca** di `tingkatDariCuaca` dan `tingkatDariAkumulasi` (`lib/bmkg.mjs`). **Kenaikan karena akses** di `nilaiTarget` (`lib/peringatan.mjs`). **Kategori analisis** di `KATEGORI_ANALISIS` dan `kategoriDesa` (`lib/kawasan.mjs`). **Urutan prioritas** di `bandingkanPrioritas` (`lib/operasi.mjs`). **Angka warga** di `pilihJiwa` (`lib/tampilan.mjs`).
- Setiap fungsi itu murni dan punya uji di `test/`. Ubah atau tambah ujinya bersama perubahan model.
- Perbarui dokumen metodologi yang bersangkutan dan tabel di dokumen ini.
- Bila `lib/` atau `operasi/` berubah, naikkan `VERSI` di `sw.js` agar ponsel tidak tertahan di kode lama.
- Pola validasi data pribadi di `lib/operasi.mjs` (`rapatkanAngka`, pola telepon/NIK/email) juga ada di `thedryingmemories/lib/data-pribadi.ts`. Ubah keduanya bersamaan.
- Koreksi lokasi ruas putus tidak perlu mengubah kode: isi `data/jaringan/potong-manual.json` (lihat [metodologi-jaringan.md § Memperbaiki pencocokan](metodologi-jaringan.md#memperbaiki-pencocokan)).

## Dokumen terkait

- [metodologi-jaringan.md](metodologi-jaringan.md): model jaringan jalan lengkap.
- [metodologi-peringatan.md](metodologi-peringatan.md): peringatan dini dan skema kebutuhan bantuan.
- [citra-sentinel2.md](citra-sentinel2.md): citra Sentinel-2 dan radar Sentinel-1.
- [peta-operasi.md](peta-operasi.md): cara membaca peta dan bentuk berkas data.
- [sistem-desain.md](sistem-desain.md): warna, istilah, aturan tampilan.
- [`data/SUMBER-daerah-terisolasi.md`](../data/SUMBER-daerah-terisolasi.md), [`data/SUMBER-bangunan-penduduk.md`](../data/SUMBER-bangunan-penduduk.md): sumber dan celah data.
- [`data/jaringan/RINGKASAN.md`](../data/jaringan/RINGKASAN.md): hasil model jalan terakhir.
