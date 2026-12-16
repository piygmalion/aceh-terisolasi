# Peta operasi: cara membaca dan bentuk data

`index.html` adalah halaman pertama situs: satu peta yang memandu operasi di daerah terisolasi Aceh Tengah, Bener Meriah, Gayo Lues, dan Aceh Tenggara setelah hujan deras 7 Desember 2026.

Halaman ini **bukan situs resmi pemerintah**. Tingkat peringatan adalah turunan internal (lihat [metodologi-peringatan.md](metodologi-peringatan.md)). Untuk evakuasi, ikuti BMKG dan BPBD setempat.

Warna, istilah, dan aturan tampilan (angka jiwa, gelembung kelompok, label) dijelaskan di [sistem-desain.md](sistem-desain.md).

## Isi layar

- **Peta.** Bentuk tanda menjawab *apa ini*, warna menjawab *seberapa parah*:
  - pin berisi rumah = desa terisolasi;
  - belah ketupat seperti rambu jalan = ruas jalan atau jembatan rusak (ikon jembatan untuk jembatan);
  - kotak biru seperti papan petunjuk = sekolah, masjid/meunasah, puskesmas/posyandu, kantor desa (muncul dari zoom 11);
  - gelembung ungu = laporan warga (garis putus-putus = belum diverifikasi).

  Warna bawaan = keadaan jalan (merah terputus, kuning terbatas, abu belum ada kabar, hijau sudah pulih); tombol di bawah arti warna pada legenda menggantinya ke peringatan hujan. Dari zoom 11 setiap tanda diberi lambang kecil (✕ ! ? ✓) agar terbaca juga oleh yang sulit membedakan warna, dan nama tempat tampil di bawah tanda (nama yang bertumpuk disembunyikan, yang prioritasnya lebih tinggi didahulukan). Kotak *Arti tanda di peta* menjelaskan semuanya; terbuka di layar lebar, bisa dibuka dengan satu ketukan di ponsel. Simbol dibuat di `operasi/tanda.mjs`.
- **Angka ringkas.** Jumlah titik terputus dan terbatas, daerah berperingatan awas/siaga, daerah dengan kebutuhan mendesak, dan jumlah jiwa. Jiwa hanya dijumlah dari daerah yang punya data penduduk; bila belum ada, tertulis "belum ada data", bukan nol.
- **Pop-up pembuka.** Muncul sekali pada kunjungan pertama.
- **Peringatan dini.** Satu kartu per kabupaten fokus: tingkat hujan, cuaca dan suhu saat ini dari BMKG. Mengetuk kartu membuka rincian kabupaten (alasan peringatan, kebutuhan tingkat kabupaten, risiko InaRISK).
- **Tampilan peta.** Tema Terang/Gelap dan peta dasar (Jalan, Gelap, Satelit, Hemat data).
- **Unggah video dan Pemantauan Medsos.** Unggah video membuka formulir laporan warga di thedryingmemories.id/lapor. Pemantauan Medsos membuka halaman *Kata warganet* (`warganet/`): hasil analisis dipisah jadi tab Keluhan warga dan Percakapan; tiap pokok bisa diketuk untuk membuka ringkasan analisis, tempat yang disebut, dan tautan unggahannya. Semuanya ditandai belum dicek.
- **Pantauan prioritas, tab Prioritas.** Daftar semua daerah urut prioritas, dengan saringan kabupaten, keadaan jalan, dan pencarian.
- **Tab Jalan.** Analisis jaringan jalan: temuan utama, tabel per kabupaten, ruas kritis yang perlu dipantau, dan ruas/jembatan putus beserta tingkat keyakinan pencocokannya. Mengklik baris memperbesar peta ke ruas itu. Di peta: garis biru = rute dari ibu kota ke desa laporan (makin tebal makin banyak desa yang lewat), ungu = ruas kritis, merah/oranye/abu = ruas putus menurut keyakinan tinggi/sedang/rendah, ★ = ibu kota kabupaten. Memilih desa menyorot rutenya (kuning) dan rute memutar bila ada (oranye putus-putus).
- **Lapisan** (di legenda, terlipat). Nyalakan atau matikan lapisan dan lihat sumber serta tanggal setiap data.
- **Tab Detail.** Semua yang diketahui tentang satu daerah: status akses, alasan peringatan, warga, bangunan publik, kebutuhan, hasil model jalan, laporan warga, dan sumber.

Alamat halaman menyimpan daerah yang dipilih (`/#aceh-tengah/ketol/bergang`), jadi tautan bisa dibagikan ke petugas lain.

## Dua tampilan: Lapangan dan Analisis

Tombol di atas peta memilih tampilan. Pilihan disimpan di perangkat dan bisa dibagikan lewat alamat `?mode=analisis`.

- **Lapangan**: tanda tiap tempat. Pin rumah = desa, rambu belah ketupat = jalan/jembatan rusak, kotak biru = sekolah, masjid, puskesmas (muncul dari zoom 11).
- **Analisis**: peta dasar dipudarkan; tanda desa dan fasilitas disembunyikan. Yang tampil:
  - garis biru = rute dari ibu kota kabupaten ke desa (tebal = banyak desa bergantung), garis ungu = ruas kritis, garis merah = ruas/jembatan putus yang dicocokkan;
  - batas desa diwarnai menurut kategori analisis (`lib/kawasan.mjs`): bergantung pada satu jalur, jauh dari jalan (> 3 km), jalan belum tersambung di OSM, rute memutar, terputus menurut model, atau dilaporkan terputus tetapi titik putusnya belum terpetakan;
  - kawasan terisolasi per kecamatan = selubung garis putus-putus di sekitar desa-desanya, dengan label jumlah desa dan warga terdaftar (≥ bila sebagian desa belum punya angka).

Tab **Jalan** otomatis pindah ke tampilan Analisis dan memuat daftar kawasan. Batas desa dari `data/rujukan/batas-desa-terisolasi.geojson` (batas indikatif); desa tanpa batas tetap tampil sebagai titik.

## Urutan prioritas

Bukan skor. Daerah dibandingkan berurutan, dan setiap baris menulis alasannya:

1. Tingkat peringatan dini: awas, siaga, waspada, normal, lalu "prakiraan belum tersedia".
2. Status akses: terputus, terbatas, belum diketahui, pulih.
3. Ada kebutuhan berstatus `mendesak` untuk daerah itu yang diperbarui dalam 48 jam terakhir.
4. Jumlah jiwa menurut data penduduk (yang belum punya data diletakkan di belakang).
5. Jumlah bangunan publik tercatat.

Kode: `bandingkanPrioritas` di `lib/operasi.mjs`, diuji di `test/operasi.test.mjs`.

## Untuk ponsel murah dan sinyal lemah

- Peta memakai Leaflet yang disimpan di `vendor/leaflet/` (tanpa CDN, tanpa WebGL) dan menggambar titik di canvas.
- Unduhan pertama tanpa ubin peta sekitar 80 KB (gzip).
- *Tanpa peta dasar (hemat data)* mematikan ubin. Pilihan ini otomatis bila ponsel dalam mode hemat data atau koneksi 2G, dan diingat di perangkat.
- **Peta dasar darurat.** Di bawah ubin selalu ada jalan OSM milik situs sendiri (`data/jaringan/peta-darurat.geojson`, ± 90 KB gzip, dimuat sesudah peta tampil): jalan nasional sampai jalan setapak, tanpa jalan permukiman. Ubin menutupinya bila ada; saat sinyal putus, ubin belum tersimpan, atau *Hemat data*, jalan tetap terlihat. Dibuat ulang oleh workflow "Jaringan jalan" (`petaDarurat` di `lib/jaringan.mjs`).
- **Umur data.** Keadaan jalan yang lebih tua dari 72 jam dan kebutuhan mendesak yang lebih tua dari 48 jam ditandai **Perlu cek ulang**; baris status menyebut jumlah tempatnya. Kebutuhan mendesak yang lama tidak menaikkan urutan prioritas.
- `sw.js` menyimpan halaman, data terakhir, dan sampai 400 ubin peta (yang paling lama tidak dilihat dibuang dulu). Pada kunjungan berikutnya peta langsung tampil dari data tersimpan, lalu data disegarkan di belakang. Bila isinya berubah, baris status menawarkan **"Data baru tersedia, ketuk untuk memuat"**; bila sinyal putus, halaman menulis **"Luring: menampilkan data tersimpan"**.
- **Citra satelit untuk luring.** Di panel *Tampilan peta*, tombol **"Simpan citra untuk dipakai tanpa internet"** mengunduh sekitar 1.200 ubin citra (± 20–30 MB): seluruh area kerja sampai zoom 12 dan radius 5 km tiap desa/ruas di zoom 13–14 (`lib/luring.mjs`). Sumbernya EOxCloudless (mosaik Sentinel-2 2024 tanpa awan, 10 m, CC BY-NC-SA 4.0, boleh disimpan dan disebarkan untuk pemetaan kemanusiaan asal atribusi tampil). Citra Esri tidak diunduh massal karena layanannya tidak dimaksudkan untuk ekspor luring. Saat peta dasar *Satelit* dipilih, citra tersimpan tampil di bawah citra Esri; bila sinyal putus dan ubin Esri belum pernah dilihat, latar tetap bergambar (lebih dekat dari zoom 14 ubin diperbesar, jadi agak buram). Simpanan ubin dan citra luring tidak dihapus saat situs terbit ulang.
- Urutan muat: modul dan berkas data diminta sejak `index.html` (`modulepreload`/`preload`). Garis jalan (`data/jaringan/lapisan-peta.geojson`) dan batas desa menyusul sesudah peta tampil, segera bila mode Analisis.
- Kecepatan diukur dengan `npm run ukur` (perlu Playwright; jaringan 3G/4G dan CPU ponsel murah disimulasikan). Patokan dan hasilnya ada di ADR-001.

## Berkas yang dibaca

| Berkas | Wajib | Isi | Dibuat oleh |
| --- | --- | --- | --- |
| `data/daerah-terisolasi.geojson` | ya | titik desa dan ruas/jembatan putus | manual dari laporan BPBD lewat media |
| `data/kebutuhan-bantuan.json` | ya | kebutuhan per daerah atau kabupaten | manual, wajib bersumber |
| `data/rujukan/kabupaten.json`, `data/rujukan/risiko-inarisk.json` | ya | rujukan kabupaten dan risiko InaRISK | tetap |
| `data/peringatan/prakiraan-bmkg.json` | tidak | prakiraan BMKG | workflow "Prakiraan BMKG" setiap 7 jam |
| `data/jaringan/hasil-analisis.json` | tidak | model jalan: desa terputus, ruas yang perlu dibuka, ruas kritis, ringkasan per kabupaten, id ruas rute tiap desa | workflow "Jaringan jalan" |
| `data/jaringan/lapisan-peta.geojson` | tidak | geometri ringan (±40 KB gzip) untuk ruas yang dipakai rute, ruas putus, ruas kritis, ibu kota, dan garis tempel desa→jalan | workflow "Jaringan jalan" |
| `data/bangunan-publik.geojson` | tidak | titik bangunan publik di daerah terisolasi | lihat bentuk di bawah |
| `data/penduduk-terisolasi.json` | tidak | jumlah warga per daerah | lihat bentuk di bawah |
| `data/laporan-warga.geojson` | tidak | laporan kondisi dari warga | fase berikutnya, lihat [skema-laporan-warga.md](skema-laporan-warga.md) |
| `data/percakapan-warganet.json` | tidak | kabar media sosial: `lokasi[]` (nama, kabupaten, kecamatan, `id_peta` atau null, `di_peta`, `kabar_warganet`, `tanggal_terakhir`, `sumber[]` tautan unggahan publik, `tema[]` id tema), `tema[]` (`id`, `jenis` keluhan/percakapan, `judul`, `ringkasan`), `angka_beredar[]`; tanpa nama akun pribadi, nomor telepon, atau alamat. Lokasi dengan `lat`/`lng` dan `id_medsos` tampil di peta sebagai lapisan "Kabar media sosial" (belum dicek, tidak dihitung di angka BPBD); semuanya tampil di halaman `warganet/` | riset media sosial manual (thread laporan warganet) |
| `data/jaringan/peta-darurat.geojson` | tidak | jalan OSM disederhanakan per kelas, latar saat ubin tidak ada | workflow "Jaringan jalan" |
| `data/citra/sentinel2-titik-rawan.json` | tidak | citra Sentinel-2 sebelum/sesudah dan tanda perubahan (dugaan) per ruas/jembatan putus | `scripts/citra/`, lihat [citra-sentinel2.md](citra-sentinel2.md) |

Berkas yang tidak wajib boleh belum ada. Lapisannya ditampilkan "belum tersedia" dan halaman tetap jalan. Semua berkas digabung lewat `id` daerah dari `daerah-terisolasi.geojson` (format `kabupaten/kecamatan/desa`).

### `data/bangunan-publik.geojson`

FeatureCollection titik. `properties`:

| Kolom | Isi |
| --- | --- |
| `id` | unik |
| `nama` | nama bangunan |
| `jenis` | `sekolah`, `puskesmas`, `posyandu`, `masjid`, `meunasah`, `kantor_desa`, `lainnya` |
| `area_id` | id daerah terisolasi tempat bangunan berada, atau `null` |
| `kabupaten` | nama kabupaten |
| `presisi_lokasi` | opsional: `titik_osm` atau `desa` (titik perkiraan) |
| `sumber` | `[{ nama, url, tanggal_terbit }]` |
| `diperbarui` | tanggal ISO |

### `data/penduduk-terisolasi.json`

```json
{
  "metadata": { "diperbarui": "2026-12-09T12:00:00+07:00" },
  "area": [
    {
      "area_id": "aceh-tengah/ketol/bergang",
      "jiwa": 0,
      "kk": null,
      "tahun_data": 2024,
      "metode": "estimasi dari profil desa",
      "keterangan": "opsional",
      "sumber": [{ "nama": "...", "url": "https://...", "tanggal_terbit": "2026-12-09" }],
      "terisolasi": {
        "jiwa": 522,
        "kk": 165,
        "waktu": "2026-12-09T16:30:00+07:00",
        "sumber": [{ "nama": "BPBD ...", "url": "https://...", "tanggal_terbit": "2026-12-09" }]
      }
    }
  ]
}
```

`jiwa` hanya diisi dari sumber yang menyebut angka atau dari estimasi yang metodenya tertulis di `metode`. Daerah tanpa data cukup tidak dicantumkan.

`terisolasi` (opsional) adalah jumlah warga terisolasi untuk kejadian ini menurut BPBD atau pemerintah. Bila ada, peta memakainya sebagai **satu angka utama** di daftar, ringkasan, urutan prioritas, dan rincian; `jiwa` tampil sebagai pembanding. Tanpa `terisolasi`, peta memakai `jiwa` dan menandainya "±…*" bila `metode` diawali "estimasi". Aturannya ada di `lib/tampilan.mjs` (`pilihJiwa`). Skrip `bangun-bangunan-penduduk.mjs` mempertahankan `terisolasi` saat data dibangun ulang.

## Menjalankan di komputer

```bash
npm run serve   # buka http://localhost:8080/
```

## Menerbitkan

`.github/workflows/pages.yml` menerbitkan situs ke GitHub Pages setiap ada push ke `main` dan setiap workflow pembaru data selesai. Sekali saja, pemilik repo perlu memilih **Settings → Pages → Source: GitHub Actions**.
