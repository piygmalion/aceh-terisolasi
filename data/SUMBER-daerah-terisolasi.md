# Sumber dan metode: daerah terisolasi

Data per 9 Desember 2026, 19.30 WIB. Mencakup hujan deras 4–8 Desember 2026 di Aceh Tengah, Bener Meriah, dan Gayo Lues.

## Isi berkas

- `daerah-terisolasi.geojson`: FeatureCollection titik. Satu fitur per desa terisolasi atau per ruas jalan/jembatan yang terputus.
- `daerah-terisolasi.csv`: isi yang sama untuk spreadsheet.

Properti tiap fitur:

| Properti | Isi |
| --- | --- |
| `id` | Slug tetap. Desa: `kabupaten/kecamatan/desa`. Ruas atau jembatan: `ruas/kabupaten/nama`. Thread peringatan dini dan kebutuhan bantuan memakai id ini. |
| `jenis` | `desa`, `ruas_jalan`, atau `jembatan` |
| `nama`, `kabupaten`, `kecamatan` | Nama tampil. `desa_rujukan` adalah desa tempat titik diletakkan. |
| `kode_wilayah` | Kode desa Kemendagri (10 digit) dari desa rujukan. |
| `status_akses` | `terputus`, `terbatas`, `belum_diketahui`, atau `pulih` |
| `presisi_lokasi` | `desa` (pusat perkiraan desa), `perkiraan` (ruas/jembatan diletakkan di desa yang disebut sumber), atau `titik_sumber` (koordinat dari stempel GPS foto/video lapangan) |
| `tanggal_kejadian` | Tanggal kejadian menurut sumber |
| `sumber` | Daftar `{nama, url, tanggal_terbit}` |

## Koordinat

Titik adalah rata-rata simpul poligon batas desa (kode Kemendagri) dari fixture batas desa SIK Aceh, bukan lokasi lapangan. Untuk ruas jalan dan jembatan, titik diletakkan di desa yang disebut sumber. Jangan dipakai untuk navigasi.

## Ringkasan per kabupaten

- **Aceh Tengah:** 14 desa terputus (12 desa data sementara BPBD, ditambah Bintang Pepara dari Waspada dan Arul Gading dari masakini), 5 ruas jalan, 2 jembatan. Status tanggap darurat 8–21 Desember 2026 lewat Keputusan Bupati 360/766/BPBD/2026; lampirannya memuat 14 desa, dan 7 desa terisolasi di peta belum tercantum di sana. Dua ruas dan satu jembatan baru berasal dari laporan lapangan grup WhatsApp Humansight yang sudah diverifikasi lewat stempel GPS: lihat [SUMBER-humansight-2026-12-09.md](SUMBER-humansight-2026-12-09.md).
- **Bener Meriah:** 20 desa terputus (data BPBD per 7 Des 22.00 WIB), 6 ruas/jembatan dari Pusdalops. BPBD mencatat 22 ruas jalan terputus dan 9 titik jembatan rusak; hanya yang disebut namanya yang dipetakan. Tanggap darurat 6–19 Desember 2026.
- **Gayo Lues:** jalan nasional Blangkejeren–Kutacane di Dusun Jabo, Gumpang Lempuh terputus (amblas sekitar 5 m per 7 Des), longsor di Gumpang Pekan, dan jalan Kuning–Remukut sebagian hanyut. Belum ada daftar resmi desa terisolasi.
- **Aceh Tenggara:** belum ada laporan desa terisolasi akibat hujan 4–8 Desember yang bisa diverifikasi. Akses ke Gayo Lues lewat jalan nasional di Putri Betung terputus (tercatat di Gayo Lues). Jembatan Mbarung (Babussalam) rusak sejak bencana 2025 dan tidak dimasukkan karena bukan dampak hujan ini.

## Penyesuaian nama

- "Pateduk" (ANTARA, IDN Times) dipetakan ke Pantan Reduk, Ketol, sesuai Acehnow. Tidak ada desa bernama Pateduk di Ketol.
- "Terang Ngon"/"Terangon" = Terang Engon (Silih Nara). "Kerlah" = Kerlang (Syiah Utama). "Benjadi" = Perumpaken Benjadi (Mesidah). "Surule"/"Serule" = Serule (Bintang).
- Arul Gading ditulis di Ketol oleh IDN Times, tetapi desa itu ada di Celala (sesuai masakini).

## Celah yang perlu dicek ulang

- Daftar BPBD bersifat sementara. ANTARA menyebut 12 desa di tujuh kecamatan, tetapi hanya lima kecamatan yang namanya disebut.
- Status "terbatas" pada ruas jalan berarti sumber menyebut kerusakan tanpa memastikan jalan tertutup penuh.
- Belum ada data BNPB per desa. Pembaruan berikutnya sebaiknya memakai rilis Pusdalops BPBA atau BPBD.

## Daftar sumber

- Keputusan Bupati Aceh Tengah No. 360/766/BPBD/2026, 8 Des 2026: [rujukan/sk-bupati-aceh-tengah-360-766-bpbd-2026.pdf](rujukan/sk-bupati-aceh-tengah-360-766-bpbd-2026.pdf)
- WhatsApp grup Humansight (Mahlizar Re-upload), 9 Des 2026: [SUMBER-humansight-2026-12-09.md](SUMBER-humansight-2026-12-09.md)

- ANTARA, 9 Des 2026: https://www.antaranews.com/berita/5909331/bpbd-pastikan-bantuan-masuk-ke-12-kampung-terisolir-di-aceh-tengah
- IDN Times, 9 Des 2026: https://sumut.idntimes.com/news/sumatra-utara/jembatan-putus-dan-longsor-12-desa-di-aceh-tengah-terisolasi-00-qynp2-kzxkfx
- masakini.co, 9 Des 2026: https://masakini.co/2026/12/09/tujuh-kampung-di-aceh-tengah-terisolasi-akibat-banjir-dan-longsor/
- masakini.co, 9 Des 2026: https://masakini.co/2026/12/09/usai-diguyur-hujan-lebat-semalaman-ini-10-titik-bencana-susulan-di-aceh-tengah/
- Acehnow, 9 Des 2026: https://www.acehnow.com/banjir-bandang-putuskan-jembatan-bailey-dusun-ayun-tiga-desa-di-ketol-terisolasi-dan-terancam-kekurangan-sembako/
- Waspada, 9 Des 2026: https://www.waspada.id/berita/jembatan-bailey-bergang-hanyut-tiga-kampung-di-aceh-tengah-terisolasi
- CNN Indonesia, 8 Des 2026: https://www.cnnindonesia.com/nasional/20261208151430-20-1436352/20-desa-terisolasi-akibat-banjir-bandang-longsor-bener-meriah-aceh
- JournalArta, 7 Des 2026: https://journalarta.com/news/2026/12/07/bener-meriah-tanggap-darurat-banjir-longsor/
- portalsatu, 5 Des 2026: https://portalsatu.com/dusun-jabo-gumpang-lempuh-tertimbun-longsor-20-rumah-rusak-dan-jalan-nasional-putus/
- Metro TV, 7 Des 2026: https://www.metrotvnews.com/read/kELCyYMg-banjir-dan-longsor-di-gayo-lues-putus-akses-jalan-belasan-kk-mengungsi
- Agara News, 6 Des 2026: https://agaranews.com/2026/12/06/darurat-bencana-di-desa-kuning-gayo-lues-badan-jalan-hanyut-rumah-warga-dan-masjid-terancam/
