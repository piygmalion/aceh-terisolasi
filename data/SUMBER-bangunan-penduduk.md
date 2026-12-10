# Sumber dan metode: bangunan publik dan estimasi warga di desa terisolasi

Data per 9 Desember 2026, 17.45 WIB. Mencakup 35 desa berjenis `desa` di `daerah-terisolasi.geojson` (Aceh Tengah 14, Bener Meriah 20, Gayo Lues 1). Ruas jalan dan jembatan tidak punya penduduk atau bangunan sendiri.

## Ringkasan

- **Warga (estimasi):** sekitar 15.004 jiwa / 3.517 KK menurut profil desa, atau 11.034 jiwa menurut P3KE. Aceh Tengah 7.913, Bener Meriah 5.915, Gayo Lues (Gumpang Pekan) 1.176.
- **Kelompok rentan (profil desa):** 53 bayi, 841 balita, 2.062 anak 5–12 tahun, 798 lansia, 38 penyandang disabilitas.
- **Bangunan publik tercatat:** 50 di 23 desa (38 sekolah/madrasah/PAUD, 2 puskesmas, 4 masjid, 2 meunasah, 1 kantor desa, 3 lainnya). 12 desa belum punya satu pun bangunan tercatat. **Itu bukan berarti desa itu tidak punya bangunan publik.**

## Berkas

| Berkas | Isi |
| --- | --- |
| `bangunan-publik.geojson` | Titik bangunan publik. `area_id` = id desa di `daerah-terisolasi.geojson`. |
| `penduduk-terisolasi.json` | Estimasi warga per desa, dengan rentang, kelompok rentan, metode, dan sumber. |
| `rujukan/batas-desa-terisolasi.geojson` | Batas indikatif 35 desa (Geoportal Aceh), dipakai untuk mencocokkan bangunan ke desa. |

Dibangun ulang dengan `node scripts/bangun-bangunan-penduduk.mjs <folder-unduhan-mentah>`. Folder mentah tidak dikomit karena inventaris memuat nomor telepon dan foto. Salinannya ada di komputer pemilik: `Documents\Proyek\Aceh-Terisolasi\unduhan-mentah`.

## Estimasi warga

**Semua angka adalah penduduk terdaftar, bukan jumlah orang yang saat ini terjebak.** Sebagian warga mungkin sudah mengungsi atau sedang di luar desa. Untuk 12 desa di Aceh Tengah, BPBD Aceh Tengah (Data Kerusakan & Daerah Terdampak, 9 Des 2026 16.30 WIB, salinan di `data/rujukan/bpbd-aceh-tengah-data-2026-12-09-1630.pdf`) menyebut jumlah KK/jiwa terisolasi. Angka itu diisi di kolom `terisolasi` dan dipakai peta sebagai angka utama; `jiwa` tetap estimasi penduduk terdaftar sebagai pembanding. Untuk desa lain, begitu BPBD merilis angkanya, isi `terisolasi` (jiwa, kk, waktu, sumber).

- `jiwa`, `kk`, `kelompok_rentan`: profil desa/kelurahan pascabencana Aceh (Google Spreadsheet, [tautan](https://docs.google.com/spreadsheets/d/13oDQIIpuoJbK39M_x_WPXFqfbhLyUe2myuZB1kdMlio/edit?gid=0)), dihimpun di repo `data-bencana-aceh`, pembaruan 23 Agustus 2026. Asal angka demografinya tidak dicantumkan di spreadsheet. Total seluruh Aceh di sumber ini 7,33 juta jiwa, lebih tinggi dari proyeksi BPS 2025 (sekitar 5,5 juta), jadi angka per desa mungkin terlalu tinggi.
- `jiwa_p3ke`, `penduduk_desil_1_2_p3ke`: layer `Titik_Desa` Geoportal Aceh (data P3KE), diunduh 25 Agustus 2026. P3KE hanya mencakup keluarga yang terdata di basis data kesejahteraan, jadi biasanya lebih rendah.
- `rentang_jiwa`: angka terendah dan tertinggi dari kedua sumber. Untuk logistik, rencanakan dengan batas atas.

## Bangunan publik

Bangunan dimasukkan hanya bila titiknya berada di dalam batas indikatif desa **dan** kecamatan yang disebut sumber sama dengan kecamatan desa itu. Aturan kedua membuang koordinat sumber yang meleset ke desa tetangga (misalnya SMP Negeri 2 dan 5 Bandar, Puskesmas Rusip di Rusip Antara yang bukan Rusip di Syiah Utama). Bila sumber sama sekali tidak memberi koordinat, bangunan diletakkan di pusat desa (`presisi_lokasi = desa`) dan hanya bila nama desa dan kecamatan sumber cocok persis.

Duplikat antarsumber digabung per desa lewat nama yang dinormalkan; sumbernya ditumpuk di kolom `sumber`.

| Sumber | Yang diambil | Tanggal |
| --- | --- | --- |
| Kemendikdasmen, Data Sekolah ([sekolah.data.kemendikdasmen.go.id](https://sekolah.data.kemendikdasmen.go.id)), API `cari-sekolah-by-location` dipanggil di 321 titik grid yang menutupi 35 desa | Sekolah, madrasah, PAUD, PKBM dengan koordinat Dapodik. Tautan per sekolah ke halaman NPSN. | diakses 9 Des 2026 |
| Inventaris pascabencana 2025 di `data-bencana-aceh`: sarana pendidikan (Disdik Aceh), fasilitas kesehatan, ibadah, pemerintahan (Google Spreadsheet) | Puskesmas, masjid, meunasah, kantor desa/camat, ditambah kondisi saat pendataan 2025 | pembaruan 23 Agt 2026 |
| OpenStreetMap lewat Overpass API (`maps.mail.ru`), basis data per 9 Des 2026 10.33 UTC | Amenity, healthcare, office, building publik | 9 Des 2026 |

## Koreksi Pilar Jaya (Kec. Bukit, Bener Meriah)

Kode Kepmendagri Pilar Jaya adalah 1117052032 (lihat `SUMBER-daerah-terisolasi.md`). Data profil desa memakai kode lain untuk desa-desa di Kec. Bukit: di sana Pilar Jaya berkode 1117052029, dan kode 1117052032 dinamai Sedie Jadi. Karena itu:

- **Batas desa** memakai poligon Geoportal Aceh berkode 1117052032. SD Negeri Pilar Jaya (Dapodik) dan koordinat Pilar Jaya di Wikidata sama-sama jatuh di dalam poligon ini.
- **Penduduk** (466 jiwa, 76 KK) diambil dari baris profil yang bernama Pilar Jaya di Kec. Bukit, dicocokkan lewat nama, bukan kode. Pembanding P3KE tidak dipakai untuk desa ini karena kodenya tidak bisa dipastikan.
- **Sekolah**: unduhan Kemendikdasmen baru menjangkau radius 5 km dari pusat poligon lama, jadi bagian timur poligon baru belum tercakup. Ambil ulang dengan titik di (4.695, 96.916) saat komputer pemilik tersambung.

Pemeriksaan silang nama dusun Dapodik dengan poligon menunjukkan kode desa lain di Bener Meriah mungkin juga bergeser (misalnya SD Negeri Tembolon, SD Negeri Simpur, SD Negeri Trans Wihni Durin jatuh di luar poligon desa bernama sama). Di Aceh Tengah hampir semua cocok. Kode Bener Meriah perlu dicek ulang dengan daftar Kepmendagri.

## Celah yang perlu ditutup

- **Masjid dan meunasah hampir pasti kurang.** Hampir setiap kampung Gayo punya masjid atau mersah, tetapi baru 6 yang tercatat. SIMAS Kemenag (simas.kemenag.go.id) belum bisa diambil otomatis; perlu ekspor per kecamatan.
- **Puskesmas pembantu, poskesdes, posyandu:** belum ada sumber terbuka per desa. Minta daftar ke Dinkes Aceh Tengah dan Bener Meriah.
- **Kantor desa:** hanya satu yang tercatat. Kantor reje/kampung biasanya ada di setiap desa.
- **OpenStreetMap** hampir kosong di desa-desa ini (2 shelter tanpa keterangan dan 1 tempat ibadah tanpa nama). Pemetaan lewat HOT Tasking Manager akan sangat membantu.
- Koordinat Dapodik diisi sekolah sendiri dan kadang meleset. Contoh: SMP Negeri 1 Syiah Utama tercatat di dusun Pasir Putih, tetapi titiknya jatuh di batas Blang Panu.
- Kondisi bangunan di kolom `keterangan` berasal dari pendataan pascabencana 2025, **bukan** kondisi setelah hujan 7–8 Desember 2026.
