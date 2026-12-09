# Analisis jaringan jalan: daerah terisolasi

Dibuat 2026-12-09T10:41:08.313Z dari data jalan OpenStreetMap (diambil 2026-12-09T10:41:02.966Z) dan `data/daerah-terisolasi.geojson`.
Ini model bantu, bukan laporan lapangan. Status resmi tetap mengikuti BPBD. Metode ada di `docs/metodologi-jaringan.md`.

## Ringkasan

- Desa dalam laporan: 35
- Masih terhubung menurut model (penyebab putus belum terpetakan): 23
- Lebih dari 3 km dari jalan OSM terdekat: 10
- Tidak terhubung bahkan di kondisi normal (celah data OSM): 2
- Ruas/jembatan putus yang berhasil dicocokkan ke jalan OSM: 6
- Ruas/jembatan yang belum bisa dicocokkan: 2
- Desa OSM lain yang ikut terputus menurut model (perlu verifikasi): 0

## Prioritas pembukaan ruas

| Ruas/jembatan | Status laporan | Dicocokkan ke | Desa pulih bila dibuka |
| --- | --- | --- | --- |
| Jalan Mendale–Bintang (Gegarang) | terputus | w667578196:0 (jalan terdekat, 1405 m) | 0 |
| Jalan Remesen–Paya Pelu | terputus | w667527498:0 (jalan terdekat, 221 m) | 0 |
| Jalan Burlah–Kekuyang | terbatas | w228594918:0 (jalan terdekat, 449 m) | 0 |
| Jembatan darurat Pilar Jaya (Rusip Antara) | terbatas | belum: Jalan OSM terdekat 2288 m, melebihi ambang 1500 m; isi potong-manual.json | 0 |
| Jalan nasional Bireuen–Takengon (Lampahan Timur) | terbatas | w228604223:46 (jalan nasional terdekat, 711 m) | 0 |
| Jembatan Kampung Baru 76 | terputus | w673694742:0 (jembatan OSM terdekat, 1307 m) | 0 |
| Jembatan Suka Jadi | terputus | w228531000:0 (jembatan OSM terdekat, 620 m) | 0 |
| Jalan Karang Rejo | terputus | w679266316:0 (jalan terdekat, 107 m) | 0 |
| Jembatan Umah Besi | terbatas | w228604228:0 (jembatan OSM terdekat, 1035 m) | 0 |
| Jalan Pantan Sinaku–Pantan Keriko | terputus | w667061357:0 (jalan terdekat, 153 m) | 0 |
| Jalan nasional Blangkejeren–Kutacane (Dusun Jabo, Gumpang Lempuh) | terputus | belum: Jalan OSM terdekat 2181 m, melebihi ambang 1500 m; isi potong-manual.json | 0 |
| Jalan Kuning–Remukut | terbatas | w679722118:0 (jalan terdekat, 1058 m) | 0 |

## Per desa

| Desa | Kecamatan | Laporan | Model | Jarak normal (km) | Setelah putus (km) |
| --- | --- | --- | --- | --- | --- |
| Jamur Konyel | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.7 | 37.7 |
| Atu Payung | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 45.5 | 45.5 |
| Serule | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 63.7 | 63.7 |
| Gewat | Linge | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 59.8 | 59.8 |
| Mekar Maju | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 32.5 | 32.5 |
| Arul Pertik | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 51.8 | 51.8 |
| Bergang | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 40.5 | 40.5 |
| Karang Ampar | Ketol | terputus | Lebih dari 3 km dari jalan OSM terdekat | 48.8 | 48.8 |
| Pantan Reduk | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bintang Pepara | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 44.3 | 44.3 |
| Serempah | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bah | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 30.2 | 30.2 |
| Terang Engon | Silih Nara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 25.2 | 25.2 |
| Arul Gading | Celala | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 31.7 | 31.7 |
| Pilar Jaya | Bukit | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 2.5 | 2.5 |
| Tembolon | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 26 | 26 |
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
| Rusip | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 43.2 | 43.2 |
| Pantan Pediangan | Timang Gajah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 18.4 | 18.4 |
| Rembune | Timang Gajah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 17 | 17 |
| Perumpaken Benjadi | Mesidah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.5 | 37.5 |
| Simpur | Mesidah | terputus | Lebih dari 3 km dari jalan OSM terdekat | 47.7 | 47.7 |
| Hakim Peteri Pintu | Mesidah | terputus | Lebih dari 3 km dari jalan OSM terdekat | 48.5 | 48.5 |
| Gumpang Pekan | Putri Betung | belum_diketahui | Masih terhubung menurut model (penyebab putus belum terpetakan) | 43.9 | 43.9 |

Data jalan © kontributor OpenStreetMap, lisensi ODbL.
