# Analisis jaringan jalan: daerah terisolasi

Dibuat 2026-12-09T12:10:08.041Z dari data jalan OpenStreetMap (diambil 2026-12-09T10:50:38.582Z) dan `data/daerah-terisolasi.geojson`.
Ini model bantu, bukan laporan lapangan. Status resmi tetap mengikuti BPBD. Metode ada di `docs/metodologi-jaringan.md`.

## Ringkasan

- Desa dalam laporan: 35
- Masih terhubung menurut model (penyebab putus belum terpetakan): 26
- Lebih dari 3 km dari jalan OSM terdekat: 7
- Tidak terhubung bahkan di kondisi normal (celah data OSM): 2
- Ruas/jembatan putus yang berhasil dicocokkan ke jalan OSM: 6
- Ruas/jembatan yang belum bisa dicocokkan: 2
- Pencocokan berkeyakinan rendah (tidak dipakai di skenario utama): 3
- Desa OSM lain yang ikut terputus menurut model (perlu verifikasi): 0
- Celah data OSM di jalan utama yang disambung otomatis (≤ 200 m): Jalan Lintas Tengah Sumatera (146 m)

## Prioritas pembukaan ruas

| Ruas/jembatan | Status laporan | Dicocokkan ke | Keyakinan | Desa pulih bila dibuka |
| --- | --- | --- | --- | --- |
| Jalan Mendale–Bintang (Gegarang) | terputus | w43700649:7 (antara Mendale–Gegarang dekat Gegarang, 15 m) | tinggi | 0 |
| Jalan Remesen–Paya Pelu | terputus | w228976150:21 (antara Remesen–Payapelu, 635 m) | tinggi | 0 |
| Jalan Burlah–Kekuyang | terbatas | w228560112:0 (antara Burlah–Kekuyang, 1595 m) | tinggi | 0 |
| Jembatan darurat Pilar Jaya (Rusip Antara) | terbatas | belum: Jalan OSM terdekat 2288 m, melebihi ambang 1500 m; isi potong-manual.json | rendah | 0 |
| Jalan nasional Bireuen–Takengon (Lampahan Timur) | terbatas | w228604223:46 (jalan nasional terdekat, 711 m) | sedang | 0 |
| Jembatan Kampung Baru 76 | terputus | w228619051:1 (antara Kampungbaru–Lampahan Barat, 98 m) | tinggi | 0 |
| Jembatan Suka Jadi | terputus | w228531000:0 (jembatan OSM terdekat, 620 m) | sedang | 0 |
| Jalan Karang Rejo | terputus | w679266316:0 (jalan terdekat, 107 m) | rendah | 0 |
| Jembatan Umah Besi | terbatas | w228604228:0 (jembatan OSM terdekat, 1035 m) | sedang | 0 |
| Jalan Pantan Sinaku–Pantan Keriko | terputus | belum: Tempat tidak ada di OSM: Pantan Keriko | rendah | 0 |
| Jalan nasional Blangkejeren–Kutacane (Dusun Jabo, Gumpang Lempuh) | terputus | w566522244:5 (antara Blangkejeren–Kutacane dekat Gumpanglempuh, 226 m) | tinggi | 0 |
| Jalan Kuning–Remukut | terbatas | w679722118:0 (antara Kuning–Remukut, 1058 m) | tinggi | 0 |
| Jalan Nagan Raya–Aceh Tengah (Leter S, arah Celala) | terputus | w43703564:3 (jalan terdekat, 3 m) | rendah | 0 |
| Jembatan menuju Terang Engon (Jl. Angkup, Mulie Jadi) | terputus | w228569320:0 (jembatan OSM terdekat, 2 m) | sedang | 0 |
| Jalan di tepi Krueng Pameu (Merandeh Paya) | terbatas | w667521923:0 (jalan terdekat, 0 m) | rendah | 0 |

## Ruas kritis yang perlu dipantau

Ruas yang belum dilaporkan putus, tetapi bila putus akan memutus desa laporan yang menurut model masih terjangkau. Ini daftar pantau, bukan laporan kerusakan.

| Ruas OSM | Nama jalan | Desa terputus bila ruas ini putus | Dilalui rute ke desa |
| --- | --- | --- | --- |
| w1306101717:0 | - | 14: Tembolon, Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang, Rusip | 14 |
| w669015014:0 | - | 13: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang, Rusip | 14 |
| w669015014:1 | - | 12: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang | 13 |
| w669014206:0 (jembatan) | - | 12: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang | 12 |
| w669011870:0 | - | 12: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang | 12 |
| w669011870:1 | - | 12: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang | 12 |
| w669011870:2 | - | 12: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Wihni Durin, Blang Panu, Kerlang | 12 |
| w669011870:3 | - | 11: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Kutelah Lane, Tempen Baru, Payung, Rata Mulie, Blang Panu, Kerlang | 11 |
| w1147923973:0 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1147923973:1 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1147923973:3 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1460812743:0 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1460812743:1 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1460812743:3 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |
| w1460812743:4 | - | 7: Goneng, Pasir Putih, Gerpa, Geruti Jaya, Uning, Tempen Baru, Kerlang | 7 |

## Per desa

| Desa | Kecamatan | Laporan | Model | Jarak normal (km) | Setelah putus (km) |
| --- | --- | --- | --- | --- | --- |
| Jamur Konyel | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.9 | 38.4 |
| Atu Payung | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 44.8 | 45.3 |
| Serule | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 63.7 | 64.2 |
| Gewat | Linge | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 62.7 | 62.7 |
| Mekar Maju | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 32.5 | 33.1 |
| Arul Pertik | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 51.8 | 52.4 |
| Bergang | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 35.7 | 35.7 |
| Karang Ampar | Ketol | terputus | Lebih dari 3 km dari jalan OSM terdekat | 48.8 | 48.8 |
| Pantan Reduk | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bintang Pepara | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 38.9 | 38.9 |
| Serempah | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bah | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 26.3 | 26.3 |
| Terang Engon | Silih Nara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 25.4 | 35 |
| Arul Gading | Celala | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 29.1 | 29.1 |
| Pilar Jaya | Bukit | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 5.4 | 5.4 |
| Tembolon | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 28.9 | 28.9 |
| Goneng | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 60.2 | 60.2 |
| Pasir Putih | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 64.7 | 64.7 |
| Gerpa | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 58.1 | 58.1 |
| Geruti Jaya | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 62.4 | 62.4 |
| Uning | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 56.4 | 56.4 |
| Kutelah Lane | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 59.6 | 59.6 |
| Tempen Baru | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 62.6 | 62.6 |
| Payung | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 56.1 | 56.1 |
| Rata Mulie | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 60 | 60 |
| Wihni Durin | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 44.4 | 44.4 |
| Blang Panu | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 56.8 | 56.8 |
| Kerlang | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 56.7 | 56.7 |
| Rusip | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 38.2 | 38.2 |
| Pantan Pediangan | Timang Gajah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 18.8 | 18.8 |
| Rembune | Timang Gajah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 15 | 15 |
| Perumpaken Benjadi | Mesidah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.5 | 37.5 |
| Simpur | Mesidah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 40.1 | 40.1 |
| Hakim Peteri Pintu | Mesidah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 42.1 | 42.1 |
| Gumpang Pekan | Putri Betung | belum_diketahui | Masih terhubung menurut model (penyebab putus belum terpetakan) | 41.6 | 58.8 |

Data jalan © kontributor OpenStreetMap, lisensi ODbL.
