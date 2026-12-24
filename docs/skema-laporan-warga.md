# Skema laporan warga (fase berikutnya)

Warga mengunggah kondisi daerahnya lewat **The Drying Memories** (`thedryingmemories.id/lapor`), tim menyaring di panel admin situs itu, lalu laporan muncul di peta operasi sebagai lapisan sendiri. Video warga yang sudah disetujui juga bisa tampil bila tim memberinya titik dan kategori. Rancangan: [rancangan-unggah-laporan-warga.md](rancangan-unggah-laporan-warga.md). Bagian di repo ini:

- `data/laporan-warga.geojson`, ditulis workflow "Laporan warga" (`scripts/ambil-laporan-warga.mjs`) dari `thedryingmemories.id/api/laporan/publik`, dibaca oleh peta operasi.
- `validasiLaporanWarga()` di `lib/operasi.mjs`, dijalankan oleh `npm run cek-data` dan CI.
- Lapisan "Laporan warga" di peta: ungu, garis putus-putus bila belum diverifikasi, tidak ditampilkan bila `ditolak`.

## Bentuk satu laporan

FeatureCollection; setiap laporan satu titik `[lng, lat]` di wilayah Aceh, dibulatkan ke 3 desimal (±110 m).

| Kolom | Wajib | Isi |
| --- | --- | --- |
| `id` | ya | unik, mis. `tdm-2026-12-10-0001` |
| `kategori` | ya | `akses`, `banjir_longsor`, `kebutuhan`, `bangunan`, `kesehatan`, `lainnya` |
| `uraian` | ya | kondisi dengan kata-kata warga, 5–1.000 huruf, **tanpa nomor telepon, NIK, atau email** |
| `waktu_kejadian` | ya | tanggal ISO, kapan kondisi terlihat |
| `waktu_lapor` | ya | tanggal ISO, kapan diunggah |
| `status_verifikasi` | ya | `belum_diverifikasi`, `terverifikasi`, `ditolak` |
| `sumber` | ya | `{ "nama": "The Drying Memories", "url": "https://..." }` (url opsional) |
| `area_id` | tidak | id daerah dari `daerah-terisolasi.geojson` bila laporan tentang daerah itu |
| `foto` | tidak | daftar URL `https://` foto yang sudah dibersihkan metadatanya |
| `video` | tidak | daftar URL `https://` video warga (tautan tetap ke The Drying Memories); di peta tampil sebagai tombol "Putar video" yang memutar di tempat; video baru dimuat saat diketuk |
| `video_durasi` | tidak | daftar durasi dalam detik (atau `null`), urutannya sama dengan `video`; ditampilkan di tombol putar |
| `diverifikasi_oleh` | tidak | nama lembaga (bukan perorangan), mis. "BPBD Aceh Tengah" |

## Privasi

Berkas ini publik. Kolom `nama_pelapor`, `telepon`, `email`, dan `nik` ditolak oleh validasi; uraian yang memuat nomor telepon juga ditolak, begitu pula `sumber.nama` dan `diverifikasi_oleh` yang memuat nomor telepon, NIK, atau email. Identitas pelapor, bila perlu untuk verifikasi, disimpan di sistem The Drying Memories, bukan di repo ini. Pertimbangkan membulatkan koordinat rumah pribadi ke tingkat dusun.

## Alur (Fase 1, sudah dibangun)

1. Warga mengirim lewat `thedryingmemories.id/lapor`. Tanpa sinyal, laporan disimpan di ponsel dan terkirim sendiri nanti.
2. Laporan masuk ke Supabase The Drying Memories berstatus `menunggu` (privat).
3. Tim menyaring di `/admin/laporan` (dan memberi titik pada video di `/admin/kiriman`), lalu menekan **Tampilkan**.
4. Workflow "Laporan warga" di repo ini menarik ekspor publik tiap 7 jam, atau langsung bila dibangunkan, membuang laporan yang melanggar `validasiLaporanWarga()`, menulis berkas, lalu memicu "Terbitkan situs" bila ada perubahan.
5. Laporan yang kemudian ditolak hilang dari peta pada tarikan berikutnya.

Laporan warga **tidak** mengubah status akses atau urutan prioritas. Petugas yang memindahkan isinya ke `daerah-terisolasi.geojson` atau `kebutuhan-bantuan.json` setelah diverifikasi, dengan sumber yang jelas.
