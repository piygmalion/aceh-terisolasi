# Aceh Terisolasi

Pemetaan daerah di Aceh bagian tengah dan tenggara (Aceh Tengah, Bener Meriah, Gayo Lues, Aceh Tenggara) yang kembali terisolasi akibat hujan deras awal Desember 2026, beserta peringatan dini dan kebutuhan penanganan bencana.

Repositori ini terpisah dari `aceh-tangguh` (SIK Aceh).

## Peta operasi (halaman pertama)

`index.html` adalah satu peta yang memandu operasi: daerah terisolasi, ruas dan jembatan putus, peringatan dini, kebutuhan bantuan, warga, bangunan publik, dan (nanti) laporan warga, dengan daftar prioritas serta sumber dan tanggal setiap data. Dibuat ringan untuk ponsel murah dan tetap terbuka saat sinyal putus.

```bash
npm run serve   # buka http://localhost:8080/
```

Cara membaca, urutan prioritas, dan bentuk berkas data: [`docs/peta-operasi.md`](docs/peta-operasi.md). Skema laporan warga untuk fase The Drying Memories: [`docs/skema-laporan-warga.md`](docs/skema-laporan-warga.md).

## Isi

- `index.html`, `operasi/`, `sw.js`: peta operasi.
- `data/daerah-terisolasi.geojson`: titik daerah terisolasi dan ruas akses yang terputus, dengan status akses, sumber, dan tanggal.
- `peta/`: peta statis daerah terisolasi.
- `peringatan/`: peringatan dini dan kebutuhan bantuan.

## Membuka peta daerah terisolasi

Peta memuat data dengan `fetch`, jadi perlu server lokal:

```bash
python -m http.server 8000
# buka http://localhost:8000/peta/
```

Sumber, metode koordinat, dan celah data ada di `data/SUMBER-daerah-terisolasi.md`.
