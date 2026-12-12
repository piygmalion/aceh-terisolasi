# Sumber dan metode: daerah terisolasi

Data per 10 Desember 2026, 01.00 WIB. Mencakup hujan deras 4–8 Desember 2026 di Aceh Tengah, Bener Meriah, dan Gayo Lues.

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

- **Aceh Tengah:** 14 desa terputus (12 desa menurut BPBD, ditambah Serempah dan Bintang Pepara dari sumber lain), 8 ruas jalan (2 terputus, 5 terbatas, 1 pulih), 5 jembatan. Lintas Takengon–Blangkejeren tercatat terputus di Jamur Mesin dan longsor di KM 21 Kute Robel (BPBD). Data BPBD 9 Des 16.30: 12 kampung terisolir, 1.581 KK / 5.034 jiwa; jumlah KK/jiwa per desa ada di keterangan tiap desa. Status tanggap darurat 8–21 Desember 2026 lewat Keputusan Bupati 360/766/BPBD/2026; lampirannya memuat 14 desa, dan 7 desa terisolasi di peta belum tercantum di sana. Dua ruas dan satu jembatan baru berasal dari laporan lapangan grup WhatsApp Humansight yang sudah diverifikasi lewat stempel GPS: lihat [SUMBER-humansight-2026-12-09.md](SUMBER-humansight-2026-12-09.md). Laporan malam 9 Des dari pelapor yang sama menambah longsor Pucuk Deku (Bies) dan lintas Takengon–Blangkejeren di Jamur Mesin (Linge).
- **Bener Meriah:** 20 desa terputus (data BPBD per 7 Des 22.00 WIB), 6 ruas/jembatan dari Pusdalops. BPBD mencatat 22 ruas jalan terputus dan 9 titik jembatan rusak; hanya yang disebut namanya yang dipetakan. Tanggap darurat 6–19 Desember 2026.
- **Gayo Lues:** jalan nasional Blangkejeren–Kutacane di Dusun Jabo, Gumpang Lempuh terputus (amblas sekitar 5 m per 7 Des), longsor di Gumpang Pekan, dan jalan Kuning–Remukut sebagian hanyut. Belum ada daftar resmi desa terisolasi.
- **Aceh Tenggara:** belum ada laporan desa terisolasi akibat hujan 4–8 Desember yang bisa diverifikasi. Akses ke Gayo Lues lewat jalan nasional di Putri Betung terputus (tercatat di Gayo Lues). Jembatan Mbarung (Babussalam) rusak sejak bencana 2025 dan tidak dimasukkan karena bukan dampak hujan ini.

## Penyesuaian nama

- "Pateduk" (ANTARA, IDN Times) dipetakan ke Pantan Reduk, Ketol, sesuai Acehnow. Tidak ada desa bernama Pateduk di Ketol.
- "Terang Ngon"/"Terangon" = Terang Engon (Silih Nara). "Kerlah" = Kerlang (Syiah Utama). "Benjadi" = Perumpaken Benjadi (Mesidah). "Surule"/"Serule" = Serule (Bintang).
- Arul Gading ditulis di Ketol oleh IDN Times, tetapi desa itu ada di Celala (sesuai masakini).

## Pembaruan 9 Des 2026 malam: jembatan kunci dan penyebab per desa

- Jembatan Bailey Dusun Ayun (Bergang, Ketol): hanyut 8 Des; memutus Bergang, Karang Ampar, Pantan Reduk, Bintang Pepara (Acehnow, Waspada). Titik dari OSM (jembatan 59 m di jalan bersama), keyakinan sedang.
- Jembatan ke Bah (Ketol): tanggul dan badan jalan jebol oleh luapan Krueng Peusangan; memutus Bah dan Serempah (Waspada 8 Des, video Humansight). Keyakinan sedang.
- Jembatan Arul Pertik (Rusip Antara): putus; memutus Arul Pertik dan Mekar Maju (Waspada, masakini, Humansight). Jembatannya belum ada di OSM, jadi titiknya perkiraan di Mekar Maju dan penyebab hanya dari sumber.
- Jembatan Rusip, Syiah Utama (Bener Meriah): putus 6 Des, akses Syiah Utama–Pondok Baru lumpuh (Kompas 8 Des, Tribun Gayo 6 Des, Pemkab Bener Meriah). Model menunjukkan jembatan ini memutus 12 desa Syiah Utama.
- Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu (Mesidah): ambruk 5 Des (beritamerdeka 7 Des, AJNN).
- Pulih: Pantan Pediangan dan Rembune (Kanal Aceh 9 Des, BPBD Bener Meriah: tinggal 18 desa terisolasi); Gumpang Pekan (RRI Takengon 9 Des, BPBD Gayo Lues).
- Kode Karang Rejo diperbaiki ke 1117052041 (Kepmendagri), titiknya dipindah ke Karangrejo di OSM.
- Bener Meriah melaporkan 22 ruas jalan putus, tetapi daftar lengkapnya belum dirilis. Yang sudah tercatat dari berita: 10 ruas/jembatan (6 terputus, 2 terbatas, 2 sudah pulih). Belum masuk: jembatan Samarena (Bandar/Bukit, hanya keterangan foto Kompas) dan jembatan Kanis–Suku (Bener Kelipah, tergenang). Daftar lengkap perlu diminta ke Pusdalops BPBD Bener Meriah.
- Pilar Jaya: AJNN 8 Des menyebut aksesnya sudah terbuka, tetapi angka 18 desa dari Kanal Aceh 9 Des belum merinci nama desa. Status dibiarkan terputus sampai ada konfirmasi.

## Pembaruan 9 Des 2026 21.30 WIB: Bener Meriah dari berita dan klaster jalan

- Jembatan Pilar Jaya–Delung Tue (Bukit) ambruk 6 Des (Kompas, Tribun Gayo). Kalak BPBD (Tribun Gayo dan AJNN, 8 Des) menyebut akses Pilar Jaya sudah diperbaiki 7 Des malam, tetapi rilis BPBD 9 Des (Kanal Aceh: tinggal 18 desa di tiga kecamatan) masih menghitungnya. Status dibiarkan terputus sampai ada konfirmasi. Jembatan tidak ada di OSM; model memotong jalan Delung Tue–Pilar Jaya, tetapi masih menemukan jalan lain. Dugaan klaster menunjuk ruas penghubung sekitar 2 km dari titik itu.
- Jalan Mesidah–Syiah Utama amblas di Desa Sosial, 7 Des (Kodim 0119/Bener Meriah).
- Longsor menimbun jalan di Kampung Tembolon, 6 Des, lalu lintas sempat terhenti (cuplikan unggahan Tribun Gayo); 9 Des delapan warga terjebak di seberang sungai di Tembolon (Tribun Gayo). Status terbatas. Analisis klaster menunjuk ruas yang masuk ke Tembolon (1,9 km dari titik laporan) sebagai titik putus bersama Tembolon dan Rusip.
- Genangan banjir di badan jalan Burni Telong (Wih Pesam), 6 Des (detik, Metro TV). Status terbatas.
- Kini tercatat 14 ruas/jembatan Bener Meriah dari berita: 8 terputus, 4 terbatas, 2 pulih. Sisanya dari 22 ruas belum disebut di berita mana pun yang bisa diakses.
- Jembatan Kanis–Suku (Bener Kelipah) hanya disebut "air meluap"; tempat Kanis tidak ada di OSM, jadi belum dipetakan.

## Celah yang perlu dicek ulang

- Daftar BPBD bersifat sementara. ANTARA menyebut 12 desa di tujuh kecamatan, tetapi hanya lima kecamatan yang namanya disebut.
- Status "terbatas" pada ruas jalan berarti sumber menyebut kerusakan tanpa memastikan jalan tertutup penuh.
- Belum ada data BNPB per desa. Pembaruan berikutnya sebaiknya memakai rilis Pusdalops BPBA atau BPBD.

## Daftar sumber

- Keputusan Bupati Aceh Tengah No. 360/766/BPBD/2026, 8 Des 2026: [rujukan/sk-bupati-aceh-tengah-360-766-bpbd-2026.pdf](rujukan/sk-bupati-aceh-tengah-360-766-bpbd-2026.pdf)
- BPBD Aceh Tengah, Data Kerusakan & Daerah Terdampak, update 9 Des 2026 16.30 WIB (ditandatangani Kalaksa BPBD): [rujukan/bpbd-aceh-tengah-data-2026-12-09-1630.pdf](rujukan/bpbd-aceh-tengah-data-2026-12-09-1630.pdf)
- WhatsApp grup Humansight dan chat pribadi (Mahlizar Safdi), 9 Des 2026: [SUMBER-humansight-2026-12-09.md](SUMBER-humansight-2026-12-09.md)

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
- Kompas.com, 8 Des 2026: https://regional.kompas.com/read/2026/12/08/052638678/jalan-di-bener-meriah-putus-diterjang-banjir-bpbd-kerahkan
- Tribun Gayo, 6 Des 2026: https://gayo.tribunnews.com/bener-meriah/55431/akses-jembatan-syiah-utama-pondok-baru-lumpuh-diterjang-banjir-kendaraan-tak-bisa-melintas
- Pemkab Bener Meriah, 6 Des 2026: https://www.benermeriahkab.go.id/berita/kategori/berita-daerah/sejumlah-akses-jalan-dan-jembatan-di-bener-meriah-terputus
- beritamerdeka.net, 7 Des 2026: https://beritamerdeka.net/news/jembatan-ambruk-diterjang-banjir-tiga-kampung-di-mesidah-terancam-terisolasi/index.html
- AJNN: https://www.ajnn.net/news/20-desa-masih-terisolasi-akibat-banjir-bandang-dan-tanah-longsor-di-bener-meriah/index.html
- Kanal Aceh, 9 Des 2026: https://www.kanalaceh.com/2026/12/09/sempat-terisolasi-akses-2-kampung-di-bener-meriah-kembali-terbuka/
- Waspada, 8 Des 2026: https://www.waspada.id/berita/akses-menuju-bah-dan-serempah-terputus-diterjang-luapan-sungai-peusangan-puluhan-siswa-tak-bisa-ikut-ujian
- RRI Takengon, 9 Des 2026: https://rri.co.id/takengon/regional/2956801/bpbd-gayo-lues-perbarui-data-kerusakan-rumah-pascabencana
- detikNews, 6 Des 2026: https://news.detik.com/berita/d-8786381/banjir-dan-longsor-di-bener-meriah-sejumlah-akses-jalan-putus-total
- Metro TV / ANTARA, 6 Des 2026: https://www.metrotvnews.com/read/kpLCvoOe-akses-jalan-dan-jembatan-7-kecamatan-di-bener-meriah-putus-diterjang-banjir
- Kompas.com, 6 Des 2026: https://regional.kompas.com/read/2026/12/06/231305778/jembatan-ambruk-di-bener-meriah-warga-pilar-jaya-terisolasi
- Tribun Gayo, 8 Des 2026: https://gayo.tribunnews.com/bener-meriah/55474/dampak-banjir-bandang-dan-longsor-di-bener-meriah-28-ribu-warga-terdampak-20-kampung-terisolasi
- Tribun Gayo, 9 Des 2026: https://gayo.tribunnews.com/bener-meriah/55488/tim-sar-dikerahkan-evakuasi-delapan-warga-terjebak-banjir-bandang-di-tembolan-bener-meriah
- Kodim 0119/Bener Meriah (Instagram), 7 Des 2026: https://www.instagram.com/p/Dgor2iNkSC5/
- Kanal Aceh, 8 Des 2026: https://www.kanalaceh.com/2026/12/08/20-desa-di-bener-meriah-dilaporkan-terisolir/

## Pembaruan 12 Des 2026 malam: angka BPBD 10–11 Des dan perubahan status

- **Bener Meriah (BPBD, data 10 Des 22.00 WIB):** 17 kampung masih terisolasi, 3 lainnya sudah ditangani. Jalan rusak 35 ruas menurut AJNN (37 titik menurut Bisnis.com), 9 tertangani; jembatan rusak 27 titik menurut AJNN (39 rusak berat menurut BNPB 11 Des), 2 tertangani; 23 sarana air bersih rusak. Sumber: [AJNN di Instagram](https://www.instagram.com/p/Dgy8FFLBMAR/), [Metro TV](https://www.metrotvnews.com/play/kqYC0oBq-17-desa-di-bener-meriah-masih-terisolasi-imbas-banjir-bandang-dan-longsor). Nama ke-17 kampung belum dirilis, jadi peta masih menandai 18 desa dari rilis 9 Des. Satu di antaranya sudah terbuka, tetapi belum diketahui yang mana.
- **Aceh Tengah (BPBD lewat Kominfo, 11 Des 16.30 WIB):** 9 desa tertutup untuk roda dua, 12 desa tertutup untuk roda empat, 1.581 KK / 5.034 jiwa terisolir, 11 ruas jalan dan 18 jembatan rusak ([Kominfo Aceh Tengah](https://www.instagram.com/p/DgztZ6TuJIe/)). Nama desa tidak dirinci. Angka KK/jiwa sama persis dengan rilis BPBD 9 Des 16.30 untuk 12 desa, jadi kemungkinan belum dihitung ulang.
- **Gewat (Linge): pulih.** Kominfo Aceh Tengah 12 Des: jalan Mungkur–Gewat sudah dapat dilalui ([reel](https://www.instagram.com/reel/Dg2c4U0s-kb/)).
- **Bergang, Karang Ampar, Pantan Reduk (Ketol): tetap terputus.** 12 Des Bupati dan Wakil Bupati menyeberang dengan sling dan rakit untuk menyalurkan 7,4 ton beras; jembatan Bailey Dusun Ayun belum diganti ([reel](https://www.instagram.com/reel/Dg2IO7sNKv0/)).
- Peta kini menandai 13 desa Aceh Tengah terputus, sementara BPBD menyebut 9 (roda dua) atau 12 (roda empat). Status desa lain diubah hanya bila ada sumber yang menyebut nama desanya.
- Ekspor chat WhatsApp Humansight terbaru (12 Des) belum terbaca karena berisi media (169 MB); laporan lapangan dari sana menyusul.

## Pembaruan 13 Des 2026 pagi: berita 10–12 Des

- **Bener Meriah (Pusdalops BPBD, data 11 Des 22.00 WIB):** 17 kampung masih terisolasi, 54.454 warga terdampak, 338 rumah rusak, 37 titik jalan rusak (10 tertangani), 39 jembatan rusak (2 tertangani), saluran air bersih dan PDAM belum berfungsi. Kendala 12 Des: BBM terbatas, kurang kendaraan pengangkut alat berat, tidak ada geotekstil ([Bisnis.com](https://sumatra.bisnis.com/read/20261212/533/2029119/penanganan-bencana-di-bener-meriah-terkendala-bbm-hingga-alat-pendukung), [ANTARA](https://www.antaranews.com/berita/5915631/bnpb-lakukan-penanganan-serius-dampak-bencana-di-bener-meriah)). Nama 17 kampung tetap belum dirilis.
- **Ketol (Aceh Tengah), 12 Des:** Bergang, Karang Ampar, Pantan Reduk tetap terisolasi. Selain Jembatan Bailey Ayun, Jembatan Cot Ricat juga putus; lokasinya belum diketahui sehingga belum dijadikan titik. TNI diminta membangun ulang bailey Ayun ([Serambi](https://aceh.tribunnews.com/nanggroe/1059088/akses-tiga-kampung-di-ketol-terputus-bupati-dan-wabup-salurkan-bantuan-untuk-warga-terisolir), [RRI](https://rri.co.id/takengon/berita-foto/61242/akses-tiga-desa-di-ketol-putus-bantuan-menjangkau-warga-terisolir)).
- **Serule (Bintang):** jembatan di Serule selesai diperbaiki BPBD 10 Des ([Diskominfo Aceh Tengah](https://www.facebook.com/diskominfo.at/posts/jembatan-yang-rusak-karena-terdampak-bencana-di-kampung-serule-telah-selesai-dil/29164896866514215/)). Status tetap terputus karena belum ada kabar soal longsor jalan Bintang–Sp. Kraft.
- **Umah Besi (Bener Meriah):** longsor susulan 10 Des di jalan nasional STA 29+700, dibuka lagi pukul 14.00 WIB ([Kompas.com](https://www.kompas.com/properti/read/2026/12/12/194010021/jalan-bireuen-bener-meriah-kembali-dibuka-waspadai-longsor-susulan)). Dicatat di keterangan Jembatan Umah Besi.
- **Baru: Palok, Km 15 (Gayo Lues):** longsor 9 Des 20.05 WIB di Panglima Belas menutup total jalan nasional Blangkejeren–Kutacane ([TribunGayo](https://gayo.tribunnews.com/gayo-lues/55503/jalan-blangkejeren-kutacane-lumpuh-total-akibat-longsor-di-panglima-belas)). Kondisi sesudah 10 Des belum diberitakan; perlu dicek.
