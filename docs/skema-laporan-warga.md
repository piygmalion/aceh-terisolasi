# Skema laporan warga (fase berikutnya)

Rencana: warga mengunggah kondisi daerahnya lewat proyek **The Drying Memories**, lalu laporan muncul di peta operasi sebagai lapisan sendiri. Pengunggahan **belum dibangun**. Yang sudah ada:

- `data/laporan-warga.geojson`, masih kosong, dibaca oleh peta operasi.
- `validasiLaporanWarga()` di `lib/operasi.mjs`, dijalankan oleh `npm run cek-data` dan CI.
- Lapisan "Laporan warga" di peta: ungu, garis putus-putus bila belum diverifikasi, tidak ditampilkan bila `ditolak`.

## Bentuk satu laporan

FeatureCollection; setiap laporan satu titik `[lng, lat]` di wilayah Aceh.

| Kolom | Wajib | Isi |
| --- | --- | --- |
| `id` | ya | unik, mis. `tdm-2026-12-10-0001` |
| `kategori` | ya | `akses`, `banjir_longsor`, `kebutuhan`, `bangunan`, `kesehatan`, `lainnya` |
| `uraian` | ya | kondisi dengan kata-kata warga, minimal 5 huruf, **tanpa nomor telepon** |
| `waktu_kejadian` | ya | tanggal ISO, kapan kondisi terlihat |
| `waktu_lapor` | ya | tanggal ISO, kapan diunggah |
| `status_verifikasi` | ya | `belum_diverifikasi`, `terverifikasi`, `ditolak` |
| `sumber` | ya | `{ "nama": "The Drying Memories", "url": "https://..." }` (url opsional) |
| `area_id` | tidak | id daerah dari `daerah-terisolasi.geojson` bila laporan tentang daerah itu |
| `foto` | tidak | daftar URL `https://` foto yang sudah dibersihkan metadatanya |
| `diverifikasi_oleh` | tidak | nama lembaga (bukan perorangan), mis. "BPBD Aceh Tengah" |

## Privasi

Berkas ini publik. Kolom `nama_pelapor`, `telepon`, `email`, dan `nik` ditolak oleh validasi; uraian yang memuat nomor telepon juga ditolak. Identitas pelapor, bila perlu untuk verifikasi, disimpan di sistem The Drying Memories, bukan di repo ini. Pertimbangkan membulatkan koordinat rumah pribadi ke tingkat dusun.

## Alur yang disarankan untuk fase berikutnya

Rancangan lengkap (backend, moderasi, privasi, luring, foto): [rancangan-unggah-laporan-warga.md](rancangan-unggah-laporan-warga.md).

1. Warga mengunggah lewat The Drying Memories.
2. Sistem itu menulis laporan ke `data/laporan-warga.geojson` (mis. lewat pull request otomatis atau GitHub API) dengan `status_verifikasi: belum_diverifikasi`.
3. CI menjalankan `npm run cek-data`; laporan yang melanggar skema atau privasi tidak bisa masuk.
4. Petugas mengubah status menjadi `terverifikasi` atau `ditolak`.
5. Workflow "Terbitkan situs" menerbitkan ulang peta.

Laporan warga **tidak** mengubah status akses atau urutan prioritas. Petugas yang memindahkan isinya ke `daerah-terisolasi.geojson` atau `kebutuhan-bantuan.json` setelah diverifikasi, dengan sumber yang jelas.
