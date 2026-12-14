# Analisis jaringan jalan: daerah terisolasi

Dibuat 2026-12-14T17:59:49.567Z dari data jalan OpenStreetMap (diambil 2026-12-14T17:59:27.586Z) dan `data/daerah-terisolasi.geojson`.
Ini model bantu, bukan laporan lapangan. Status resmi tetap mengikuti BPBD. Metode ada di `docs/metodologi-jaringan.md`.

## Ringkasan

- Desa dalam laporan: 35
- Masih terhubung menurut model (penyebab putus belum terpetakan): 17
- Masih terjangkau lewat rute memutar: 1
- Lebih dari 3 km dari jalan OSM terdekat: 7
- Tidak terhubung bahkan di kondisi normal (celah data OSM): 2
- Terputus menurut model: 8
- Ruas/jembatan putus yang berhasil dicocokkan ke jalan OSM: 12
- Ruas/jembatan yang belum bisa dicocokkan: 3
- Pencocokan berkeyakinan rendah (tidak dipakai di skenario utama): 6
- Desa OSM lain yang ikut terputus menurut model (perlu verifikasi): 4
- Celah data OSM di jalan utama yang disambung otomatis (≤ 200 m): Jalan Lintas Tengah Sumatera (146 m)

## Prioritas pembukaan ruas

| Ruas/jembatan | Status laporan | Dicocokkan ke | Keyakinan | Desa pulih bila dibuka |
| --- | --- | --- | --- | --- |
| Jembatan Rusip (Syiah Utama) | terputus | w669015014:1, w669014206:0 (manual) | tinggi | 6 |
| Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu | terputus | w669211065:0 (manual (lokasi dugaan)) | sedang | 2 |
| Jalan Mendale–Bintang (Gegarang) | terbatas | w43700649:7 (antara Mendale–Gegarang dekat Gegarang, 15 m) | tinggi | 0 |
| Jalan Remesen–Paya Pelu | pulih | w228976150:21 (antara Remesen–Payapelu, 635 m) | tinggi | 0 |
| Jalan Burlah–Kekuyang | terbatas | w228560112:0 (antara Burlah–Kekuyang, 1595 m) | tinggi | 0 |
| Jembatan darurat Pilar Jaya (Rusip Antara) | terbatas | belum: Jalan OSM terdekat 2288 m, melebihi ambang 1500 m; isi potong-manual.json | rendah | 0 |
| Jalan nasional Bireuen–Takengon (Lampahan Timur) | terbatas | w228604223:46 (jalan nasional terdekat, 711 m) | sedang | 0 |
| Jembatan Kampung Baru 76 | terputus | w228619051:1 (antara Kampungbaru–Lampahan Barat, 98 m) | tinggi | 0 |
| Jembatan Suka Jadi | terputus | w228531000:0 (jembatan OSM terdekat, 620 m) | sedang | 0 |
| Jalan Karang Rejo | terputus | w667726253:0 (jalan terdekat, 6 m) | rendah | 0 |
| Jembatan Umah Besi | terbatas | w228604228:0 (jembatan OSM terdekat, 1035 m) | sedang | 0 |
| Jalan Pantan Sinaku–Pantan Keriko | terputus | belum: Tempat tidak ada di OSM: Pantan Keriko | rendah | 0 |
| Jalan nasional Blangkejeren–Kutacane (Dusun Jabo, Gumpang Lempuh) | terputus | w566522244:5 (antara Blangkejeren–Kutacane dekat Gumpanglempuh, 226 m) | tinggi | 0 |
| Jalan nasional Blangkejeren–Kutacane (Panglima Belas, Km 15, Palok) | terputus | w1554435043:1 (antara Blangkejeren–Kutacane dekat Palok (lokasi dugaan), 1018 m) | sedang | 0 |
| Jalan Kuning–Remukut | terbatas | w679722118:0 (antara Kuning–Remukut, 1058 m) | tinggi | 0 |
| Jalan Nagan Raya–Aceh Tengah (Leter S, arah Celala) | terputus | w43703564:3 (jalan terdekat, 3 m) | rendah | 0 |
| Jembatan menuju Terang Engon (Jl. Angkup, Mulie Jadi) | terputus | w228569320:0 (jembatan OSM terdekat, 2 m) | sedang | 0 |
| Jalan di tepi Krueng Pameu (Merandeh Paya) | terbatas | w667521923:0 (jalan terdekat, 0 m) | rendah | 0 |
| Jembatan Bailey Dusun Ayun (Bergang) | terputus | w667278086:0 (manual (lokasi dugaan)) | sedang | 0 |
| Jembatan Bah (tanggul dan badan jalan jebol) | terputus | w458232180:3, w559623626:0 (manual (lokasi dugaan)) | sedang | 0 |
| Jembatan Arul Pertik | terputus | belum: Jembatan/jalan ini belum ada di OpenStreetMap; penyebab dicatat dari sumber | rendah | 0 |
| Jalan Rembune–Pantan Pediangan | pulih | w268826417:6 (jalan terdekat, 26 m) | rendah | 0 |
| Jalan Pantan Pediangan–Batu Lepes | pulih | w268826417:6 (jalan terdekat, 461 m) | rendah | 0 |
| Jembatan Pilar Jaya–Delung Tue | terputus | w669207086:0 (antara Delungtue–Pilarjaya dekat Pilarjaya (lokasi dugaan), 3 m) | sedang | 0 |
| Jalan Mesidah–Syiah Utama (amblas di Sosial) | terputus | w1460820037:0 (manual (lokasi dugaan)) | sedang | 0 |
| Longsor jalan Syiah Utama–Pondok Baru di Tembolon | terbatas | w1306101717:0 (manual (lokasi dugaan)) | sedang | 0 |
| Genangan banjir badan jalan Burni Telong | terbatas | Jalan Takengon-Bireuen (jalan terdekat, 12 m) | rendah | 0 |
| Jalan kawasan Pucuk Deku (Bies) | terbatas | w233744605:3 (manual) | tinggi | 0 |
| Lintas Takengon–Blangkejeren (Jamur Mesin, Linge) | terputus | w679624900:0 (manual) | tinggi | 0 |
| Jalan nasional Takengon–Ise Ise (KM 21, Kute Robel) | terbatas | w678311647:8 (manual (lokasi dugaan)) | sedang | 0 |

## Dugaan titik putus per klaster

Desa yang dilaporkan terisolasi tetapi penyebabnya belum terpetakan, dikelompokkan menurut ruas jalan yang mereka pakai bersama. Ruas di bawah memutus kelompok itu tanpa (atau dengan sesedikit mungkin) memutus permukiman lain yang tidak dilaporkan. Dugaan untuk dicek di lapangan, bukan laporan kerusakan.

| Ruas OSM | Jenis jalan | Desa laporan yang terputus | Permukiman lain ikut terputus | Laporan terdekat (≤ 3 km) |
| --- | --- | --- | --- | --- |
| w676361911:0 | jalan penghubung desa, 2979 m | Atu Payung, Serule | - | - |
| w1306101717:0 | jalan penghubung desa, 5113 m | Tembolon, Rusip | - | Longsor jalan Syiah Utama–Pondok Baru di Tembolon (1.9 km, terbatas) |
| w228560118:0 (jembatan) | jalan permukiman, 22 m | Bergang, Karang Ampar, Bintang Pepara | - | - |
| w235083297:0 (jembatan) | jalan nasional, 29 m | Arul Gading | - | Jalan Nagan Raya–Aceh Tengah (Leter S, arah Celala) (2.5 km, terputus) |
| w1460816901:19 | jalan penghubung desa, 58 m | Pilar Jaya | - | Jembatan Pilar Jaya–Delung Tue (2 km, terputus) |
| w669211058:0 | jalan penghubung desa, 6555 m | Perumpaken Benjadi | - | Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu (2.6 km, terputus) |

## Ruas kritis yang perlu dipantau

Ruas yang belum dilaporkan putus, tetapi bila putus akan memutus desa laporan yang menurut model masih terjangkau. Ini daftar pantau, bukan laporan kerusakan.

| Ruas OSM | Nama jalan | Desa terputus bila ruas ini putus | Dilalui rute ke desa |
| --- | --- | --- | --- |
| w228560116:2 | - | 3: Bergang, Karang Ampar, Bintang Pepara | 3 |
| w228560118:0 (jembatan) | - | 3: Bergang, Karang Ampar, Bintang Pepara | 3 |
| w228560115:0 | - | 3: Bergang, Karang Ampar, Bintang Pepara | 3 |
| w676361911:0 | - | 2: Atu Payung, Serule | 2 |
| w228567320:0 | - | 2: Bergang, Karang Ampar | 2 |
| w229066502:0 | - | 2: Bergang, Karang Ampar | 2 |
| w229329409:0 | - | 2: Bergang, Karang Ampar | 2 |
| w229334099:4 | - | 2: Bergang, Karang Ampar | 2 |
| w230989425:0 (jembatan) | - | 2: Bergang, Karang Ampar | 2 |
| w230989423:0 | - | 2: Bergang, Karang Ampar | 2 |
| w230989423:1 | - | 2: Bergang, Karang Ampar | 2 |
| w228950825:3 | - | 2: Bergang, Karang Ampar | 2 |
| w228950825:2 | - | 2: Bergang, Karang Ampar | 2 |
| w228950825:1 | - | 2: Bergang, Karang Ampar | 2 |
| w1306101717:0 | - | 2: Tembolon, Rusip | 2 |

## Penyebab per desa

Mengapa tiap desa terisolasi. "Model" berarti terbukti di graf jalan OSM; "sumber" berarti disebut berita/BPBD tetapi belum bisa diuji di OSM.

- Penyebab belum terpetakan: 4 desa
- Akses sudah pulih: 4 desa
- Penyebab disebut sumber, tetapi jalannya belum ada di OSM: 4 desa
- Jalan utama putus; masih ada jalan lain yang jauh lebih panjang: 3 desa
- Sumber menyebut penyebab, tetapi model masih menemukan jalan lain: 6 desa
- Terputus: penyebabnya ada di peta: 14 desa

| Desa | Kecamatan | Penjelasan | Penyebab (dasar) |
| --- | --- | --- | --- |
| Jamur Konyel | Bintang | Penyebab belum terpetakan | - |
| Atu Payung | Bintang | Penyebab belum terpetakan | - |
| Serule | Bintang | Penyebab belum terpetakan | - |
| Gewat | Linge | Akses sudah pulih | - |
| Mekar Maju | Rusip Antara | Penyebab disebut sumber, tetapi jalannya belum ada di OSM | Jembatan Arul Pertik (sumber) |
| Arul Pertik | Rusip Antara | Penyebab disebut sumber, tetapi jalannya belum ada di OSM | Jembatan Arul Pertik (sumber) |
| Bergang | Ketol | Jalan utama putus; masih ada jalan lain yang jauh lebih panjang | Jembatan Bailey Dusun Ayun (Bergang) (model dan sumber) |
| Karang Ampar | Ketol | Jalan utama putus; masih ada jalan lain yang jauh lebih panjang | Jembatan Bailey Dusun Ayun (Bergang) (model dan sumber) |
| Pantan Reduk | Ketol | Penyebab disebut sumber, tetapi jalannya belum ada di OSM | Jembatan Bailey Dusun Ayun (Bergang) (sumber) |
| Bintang Pepara | Ketol | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Jembatan Bailey Dusun Ayun (Bergang) (sumber) |
| Serempah | Ketol | Penyebab disebut sumber, tetapi jalannya belum ada di OSM | Jembatan Bah (tanggul dan badan jalan jebol) (sumber) |
| Bah | Ketol | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Jembatan Bah (tanggul dan badan jalan jebol) (sumber) |
| Terang Engon | Silih Nara | Jalan utama putus; masih ada jalan lain yang jauh lebih panjang | Jembatan menuju Terang Engon (Jl. Angkup, Mulie Jadi) (model) |
| Arul Gading | Celala | Penyebab belum terpetakan | - |
| Pilar Jaya | Bukit | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Jembatan Pilar Jaya–Delung Tue (sumber) |
| Tembolon | Syiah Utama | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Longsor jalan Syiah Utama–Pondok Baru di Tembolon (sumber) |
| Goneng | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Pasir Putih | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Gerpa | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Geruti Jaya | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Uning | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Kutelah Lane | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Tempen Baru | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Payung | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Rata Mulie | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Wihni Durin | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Blang Panu | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model); Jembatan Pilar Jaya–Delung Tue (model) |
| Kerlang | Syiah Utama | Terputus: penyebabnya ada di peta | Jembatan Rusip (Syiah Utama) (model) |
| Rusip | Syiah Utama | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Jembatan Rusip (Syiah Utama) (sumber) |
| Pantan Pediangan | Timang Gajah | Akses sudah pulih | Jalan Rembune–Pantan Pediangan (sumber); Jalan Pantan Pediangan–Batu Lepes (sumber) |
| Rembune | Timang Gajah | Akses sudah pulih | Jalan Rembune–Pantan Pediangan (sumber) |
| Perumpaken Benjadi | Mesidah | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain | Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu (sumber) |
| Simpur | Mesidah | Terputus: penyebabnya ada di peta | Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu (model dan sumber) |
| Hakim Peteri Pintu | Mesidah | Terputus: penyebabnya ada di peta | Jembatan penghubung Simpur–Perumpaken Benjadi–Hakim Peteri Pintu (model dan sumber) |
| Gumpang Pekan | Putri Betung | Akses sudah pulih | Jalan nasional Blangkejeren–Kutacane (Dusun Jabo, Gumpang Lempuh) (model); Jalan nasional Blangkejeren–Kutacane (Panglima Belas, Km 15, Palok) (model) |

## Per desa

| Desa | Kecamatan | Laporan | Model | Jarak normal (km) | Setelah putus (km) |
| --- | --- | --- | --- | --- | --- |
| Jamur Konyel | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.9 | 37.9 |
| Atu Payung | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 44.8 | 44.8 |
| Serule | Bintang | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 63.7 | 63.7 |
| Gewat | Linge | pulih | Masih terhubung menurut model (penyebab putus belum terpetakan) | 62.7 | 62.7 |
| Mekar Maju | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 32.5 | 32.5 |
| Arul Pertik | Rusip Antara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 51.8 | 51.8 |
| Bergang | Ketol | terputus | Masih terjangkau lewat rute memutar | 35.7 | 54.9 |
| Karang Ampar | Ketol | terputus | Lebih dari 3 km dari jalan OSM terdekat | 48.8 | 68 |
| Pantan Reduk | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bintang Pepara | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 38.9 | 38.9 |
| Serempah | Ketol | terputus | Tidak terhubung bahkan di kondisi normal (celah data OSM) | - | - |
| Bah | Ketol | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 26.3 | 27.8 |
| Terang Engon | Silih Nara | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 25.4 | 34.4 |
| Arul Gading | Celala | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 29.1 | 29.1 |
| Pilar Jaya | Bukit | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 5.4 | 5.4 |
| Tembolon | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 28.9 | 30.5 |
| Goneng | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 60.2 | - |
| Pasir Putih | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 64.7 | - |
| Gerpa | Syiah Utama | terputus | Terputus menurut model | 58.1 | - |
| Geruti Jaya | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 62.4 | - |
| Uning | Syiah Utama | terputus | Terputus menurut model | 56.4 | - |
| Kutelah Lane | Syiah Utama | terputus | Terputus menurut model | 59.6 | - |
| Tempen Baru | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 62.6 | - |
| Payung | Syiah Utama | terputus | Terputus menurut model | 56.1 | - |
| Rata Mulie | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 60 | - |
| Wihni Durin | Syiah Utama | terputus | Terputus menurut model | 44.4 | - |
| Blang Panu | Syiah Utama | terputus | Lebih dari 3 km dari jalan OSM terdekat | 56.8 | - |
| Kerlang | Syiah Utama | terputus | Terputus menurut model | 56.7 | - |
| Rusip | Syiah Utama | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 38.2 | 39.8 |
| Pantan Pediangan | Timang Gajah | pulih | Masih terhubung menurut model (penyebab putus belum terpetakan) | 18.8 | 18.8 |
| Rembune | Timang Gajah | pulih | Masih terhubung menurut model (penyebab putus belum terpetakan) | 15 | 15 |
| Perumpaken Benjadi | Mesidah | terputus | Masih terhubung menurut model (penyebab putus belum terpetakan) | 37.5 | 37.5 |
| Simpur | Mesidah | terputus | Terputus menurut model | 40.1 | - |
| Hakim Peteri Pintu | Mesidah | terputus | Terputus menurut model | 42.1 | - |
| Gumpang Pekan | Putri Betung | pulih | Masih terhubung menurut model (penyebab putus belum terpetakan) | 41.6 | 58.8 |

## Desa lain yang perlu dicek

Nama dari OpenStreetMap. Belum ada laporan; jangan dikutip sebagai desa terisolasi sebelum dikonfirmasi.

- Perumpakanbenjadi (4.76043, 97.08657)
- Hakimpeteripintu (4.78509, 97.07677)
- Simpur (4.77471, 97.08805)
- Blangpanu (4.66952, 97.21132)

Data jalan © kontributor OpenStreetMap, lisensi ODbL.
