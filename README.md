# Aceh Terisolasi

Pemetaan daerah di Aceh bagian tengah dan tenggara (Aceh Tengah, Bener Meriah, Gayo Lues, Aceh Tenggara) yang kembali terisolasi akibat hujan deras awal Desember 2026, beserta peringatan dini dan kebutuhan penanganan bencana.

Repositori ini terpisah dari `aceh-tangguh` (SIK Aceh).

## Peta operasi (halaman pertama)

`index.html` adalah satu peta yang memandu operasi: daerah terisolasi, ruas dan jembatan putus, peringatan dini, kebutuhan bantuan, warga, bangunan publik, dan (nanti) laporan warga, dengan daftar prioritas serta sumber dan tanggal setiap data. Dibuat ringan untuk ponsel murah dan tetap terbuka saat sinyal putus.

```bash
npm run serve   # buka http://localhost:8080/
```

Cara membaca, urutan prioritas, dan bentuk berkas data: [`docs/peta-operasi.md`](docs/peta-operasi.md). Skema laporan warga untuk fase The Drying Memories: [`docs/skema-laporan-warga.md`](docs/skema-laporan-warga.md).

## Proses dan model analisis

Alur data dari sumber sampai peta, semua model (jaringan jalan, kategori analisis, peringatan dini, estimasi warga, bangunan publik, citra satelit, prioritas), cara membaca hasilnya, dan batasannya: [`docs/proses-dan-model-analisis.md`](docs/proses-dan-model-analisis.md).

## Isi

- `index.html`, `operasi/`, `sw.js`: peta operasi.
- `data/daerah-terisolasi.geojson`: titik daerah terisolasi dan ruas akses yang terputus, dengan status akses, sumber, dan tanggal.
- `peta/`: alamat lama, dialihkan ke peta operasi.
- `lib/kawasan.mjs`: mode Analisis peta operasi (kategori desa dan kawasan terisolasi per kecamatan).
- `peringatan/`: alamat lama, dialihkan ke peta operasi (kartu Peringatan dini).
- `data/bangunan-publik.geojson`: bangunan publik (sekolah, puskesmas, masjid/meunasah, kantor) di desa terisolasi, per bangunan bersumber.
- `data/penduduk-terisolasi.json`: estimasi warga per desa terisolasi (jiwa, KK, kelompok rentan, rentang antarsumber). Ini penduduk terdaftar, bukan hitungan warga yang terjebak.
- `data/jaringan/`: analisis jaringan jalan OSM. Desa yang terputus menurut model, rute memutar, dan ruas yang paling penting dibuka. Baca `data/jaringan/RINGKASAN.md`; metode di `docs/metodologi-jaringan.md`.

## Analisis jaringan jalan

```bash
npm run ambil:jalan      # ambil jalan OSM lewat Overpass (butuh internet; server cloud tertentu diblokir)
npm run analisis:jalan   # hitung ulang dari data/daerah-terisolasi.geojson
```

Workflow GitHub "Jaringan jalan" menjalankan keduanya: manual, tiap Senin, dan setiap kali data daerah terisolasi atau `potong-manual.json` berubah di `main`.

## Membuka peta daerah terisolasi

Peta memuat data dengan `fetch`, jadi perlu server lokal:

```bash
python -m http.server 8000
# buka http://localhost:8000/ (tombol Lapangan / Analisis di atas peta)
```

Sumber, metode koordinat, dan celah data ada di `data/SUMBER-daerah-terisolasi.md`. Untuk bangunan publik dan estimasi warga: `data/SUMBER-bangunan-penduduk.md`.
