# Aceh Terisolasi

Pemetaan daerah di Aceh bagian tengah dan tenggara (Aceh Tengah, Bener Meriah, Gayo Lues, Aceh Tenggara) yang kembali terisolasi akibat hujan deras awal Desember 2026, beserta peringatan dini dan kebutuhan penanganan bencana.

Repositori ini terpisah dari `aceh-tangguh` (SIK Aceh).

## Isi

- `data/daerah-terisolasi.geojson`: titik daerah terisolasi dan ruas akses yang terputus, dengan status akses, sumber, dan tanggal.
- `peta/`: peta statis daerah terisolasi.
- `peringatan/`: peringatan dini dan kebutuhan bantuan.
- `data/bangunan-publik.geojson`: bangunan publik (sekolah, puskesmas, masjid/meunasah, kantor) di desa terisolasi, per bangunan bersumber.
- `data/penduduk-terisolasi.json`: estimasi warga per desa terisolasi (jiwa, KK, kelompok rentan, rentang antarsumber). Ini penduduk terdaftar, bukan hitungan warga yang terjebak.

## Membuka peta daerah terisolasi

Peta memuat data dengan `fetch`, jadi perlu server lokal:

```bash
python -m http.server 8000
# buka http://localhost:8000/peta/
```

Sumber, metode koordinat, dan celah data ada di `data/SUMBER-daerah-terisolasi.md`. Untuk bangunan publik dan estimasi warga: `data/SUMBER-bangunan-penduduk.md`.
