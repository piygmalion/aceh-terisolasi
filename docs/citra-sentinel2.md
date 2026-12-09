# Citra Sentinel-2 di titik rawan

Lapisan ini menaruh citra satelit Sentinel-2 L2A **sebelum** dan **sesudah** hujan deras 7 Desember 2026 di setiap ruas jalan dan jembatan putus yang tercatat di `data/daerah-terisolasi.geojson`, lalu menandai perubahan tutupan lahan yang *mungkin* berkaitan dengan longsor atau luapan sungai.

> **Hasilnya dugaan dari citra, bukan konfirmasi kerusakan.** Awan, kabut tipis, bayangan, panen/tebang, dan sungai keruh bisa memberi tanda palsu. Kerusakan selebar badan jalan, longsor di bawah tajuk pohon, atau jembatan sempit (lebar < 10 m) bisa tidak terlihat sama sekali. Tidak adanya tanda perubahan **bukan** bukti jalan atau jembatan utuh. Pastikan selalu dengan laporan lapangan atau BPBD.

Kredit wajib: **Contains modified Copernicus Sentinel data 2026.** Data Sentinel bebas dan terbuka menurut *Legal Notice on the use of Copernicus Sentinel Data and Service Information*.

## Di peta

- **Tab Detail** ruas/jembatan: dua potongan citra (sebelum, sesudah), tombol untuk menampilkan citra atau tanda perubahan di peta, ringkasan perubahan, ruas OSM yang koridornya ikut berubah, dan tautan ke Copernicus Browser (Sentinel-2 optik dan Sentinel-1 radar yang tembus awan).
- **Tab Lapisan**: *Citra Sentinel-2 sesudah hujan* dan *Tanda perubahan dari citra (dugaan)*. Bawaan mati. Yang selalu digambar hanya bingkai kotak; gambar citra baru diunduh dari zoom 12 dan hanya untuk kotak yang terlihat di layar.
- Warna tanda: merah = tanah terbuka baru, biru = air/permukaan basah baru. Pekat = 200 m atau lebih dari awan/bayangan; pucat = dekat awan, lebih mungkin salah. Putih tipis = tidak bisa dinilai.

Setiap potongan 2,5 × 2,5 km, 10 m/piksel, JPEG ±10 KB; tanda perubahan PNG ±2 KB. Seluruh `data/citra/` ±770 KB, tetapi ponsel hanya mengunduh yang dibuka.

## Sumber dan cara pilih citra

- Sentinel-2 L2A dari salinan COG publik di AWS Open Data (`s3://sentinel-cogs`, Element 84), isi yang sama dengan Copernicus Data Space. Dipakai karena katalog Copernicus Data Space tidak terjangkau dari lingkungan pemrosesan; Copernicus Browser tetap dipakai untuk pemeriksaan manual.
- Petak MGRS 47NKF (25 titik), 47NKE (1) dan 47NLE (2 titik di Gayo Lues); skrip juga memeriksa 47NLF.
- **Sebelum** = adegan dengan piksel cerah terbanyak di kotak ±1,5 km antara 10 Nov dan 6 Des yang cerahnya ≥ 80%; bila tidak ada, mundur ke adegan terbaik sejak 1 Okt (cerah ≥ 30%). Tanggal citra pembanding selalu tertulis di peta, jadi perubahan musiman sejak Oktober harus diingat saat membaca; **sesudah** = yang terbaik 7–9 Des. Daftar semua adegan per titik dan persentase cerahnya (menurut SCL) ada di `data/citra/saringan-adegan.json`.

## Metode

Skrip: `scripts/citra/saring_sentinel2.py` lalu `scripts/citra/analisis_sentinel2.py` (Python; paket di `scripts/citra/requirements.txt`). Mengikuti panduan skill *geopandas*, *networkx*, dan *scientific-critical-thinking* (Agent Scientifik):

1. **CRS eksplisit.** Semua jarak, kotak, dan koridor dihitung di UTM 47N (EPSG:32647), bukan derajat. Potongan untuk peta diproyeksi ulang ke lat/lon agar pas di Leaflet.
2. **Masker awan berlapis.** SCL kelas 4–7 di kedua adegan, ditambah uji sendiri karena SCL sering melewatkan awan kumulus kecil di Aceh (awan: B02 > 0,10, B04 < 1,15 × B02, B08 > 0,15; bayangan: B08 < 0,12 di darat), lalu disisihkan 80 m di sekitarnya. Pantulan = DN × 10⁻⁴ (offset BOA sudah diterapkan pada salinan ini).
3. **Tanah terbuka baru**: NDVI sebelum > 0,45, sesudah < 0,30, turun > 0,25, dan MNDWI sesudah < 0. **Air baru**: MNDWI (B03, B11) sebelum < −0,05 dan sesudah > 0,10. Gugus < 5 piksel (500 m²) dibuang.
4. **Kabut tipis**: beda median pantulan biru antar-adegan > 0,02 membuat penilaian titik itu *terbatas*.
5. **Kaitan ke model jalan.** Koridor ±20 m tiap ruas OSM (`data/jaringan/jalan-osm.json`) di dalam kotak; dicatat persen piksel berubah. Graf jalan dibangun dengan networkx; ruas yang merupakan *jembatan graf* (`networkx.bridges`, tanpa sisi paralel) ditandai "tanpa jalur pengganti". Ruas yang sama dengan ruas putus di `hasil-analisis.json` ditandai juga.
6. **Kualitas** per titik: `baik` (≥ 60% area 500 m cerah di kedua citra, tanpa kabut), `terbatas`, atau `tidak_ada_citra_cerah`.

## Menjalankan ulang

```bash
pip install -r scripts/citra/requirements.txt
python3 -I scripts/citra/saring_sentinel2.py data/daerah-terisolasi.geojson /tmp/saring.json
python3 -I scripts/citra/analisis_sentinel2.py . data/citra /tmp/saring.json
cp /tmp/saring.json data/citra/saringan-adegan.json
```

Bila titik rawan baru ditambahkan, jalankan ulang. Jendela tanggal ada di kedua skrip (`20261001`, `20261110`, `20261207`).

## Bentuk `data/citra/sentinel2-titik-rawan.json`

`metadata` (sumber, kredit, lisensi, jendela, metode, peringatan) dan `titik[]`, satu per ruas/jembatan, dikunci `id` yang sama dengan `daerah-terisolasi.geojson`:

| Kolom | Isi |
| --- | --- |
| `sebelum`, `sesudah` | `tanggal`, `adegan`, `cerah_persen` (SCL), `gambar` (relatif ke `data/citra/`), `batas` [[selatan, barat], [utara, timur]], `sumber`; `null` bila tidak ada adegan cerah |
| `perubahan` | `piksel_cerah_bersama_persen` (radius 500 m), `tanah_terbuka_baru_ha(_kotak/_jauh_awan)`, `air_baru_ha(_kotak/_jauh_awan)`, `kabut_tipis`, `median_dNDVI_r500`, `ruas_osm_bertanda[]`, `gambar`; `null` bila salah satu citra tidak ada |
| `kualitas` | `baik`, `terbatas`, `tidak_ada_citra_cerah` |
| `tautan` | Copernicus Browser Sentinel-2 dan Sentinel-1 di titik itu |

## Batas yang perlu diingat

- Pada 29 titik (10 Des): 9 tanpa citra cerah sama sekali, 10 hanya *terbatas*, 10 *baik*. Ruas Takengon–Blangkejeren di Jamur Mesin dan Takengon–Isaq di Kute Robel *baik*; Pucuk Deku–Bies tertutup awan. Aceh Tengah dan Bener Meriah hampir selalu berawan; adegan terbaik sesudah hujan hanya 9 Des.
- Sentinel-1 (radar) dibahas di bagian berikut.

## Radar Sentinel-1 (tembus awan)

Katalog Copernicus (9 Des 2026 malam) untuk 8 titik yang tertutup awan, ditambah Jamur Mesin, Kute Robel dan Pucuk Deku–Bies (dicek 10 Des): **10 titik di Aceh Tengah/Bener Meriah (termasuk ketiganya) belum punya lintasan radar sesudah 7 Des** (terakhir 5 Des 23.19 UTC). Lintasan berikutnya: 11 Des ±18.50 WIB (menurun) dan 17 Des ±06.19 WIB (menaik). Hanya **Gumpang Lempuh** (jalan amblas 5 Des) punya lintasan sesudah kejadian: Sentinel-1C menaik 25 Nov dan 7 Des ±06.11 WIB.

Untuk titik itu, VV dan VH gamma0 terortorektifikasi diekspor dari Copernicus Browser (Analytical, TIFF 32-bit float, akun pemilik proyek) dan diolah dengan `scripts/citra/analisis_sentinel1.py`: dirata-rata ke 10 m dan filter 5×5; piksel layover (VV > 3 dB) dan bayangan radar (VH < −26 dB) tidak dinilai; perubahan kuat = VV dan VH sama-sama berubah lebih dari 3 dB, gugus ≥ 10 piksel. Hasil disimpan sebagai `radar` pada titik itu di `sentinel2-titik-rawan.json` dan tampil di tab Detail.

Hasil Gumpang Lempuh: 85% area 500 m bisa dinilai, **tidak ada perubahan hamburan balik yang kuat**. Amblasan ±5 m terlalu kecil untuk radar 10 m, jadi ini bukan bukti jalan utuh.

```bash
python3 -I scripts/citra/analisis_sentinel1.py . <id titik> 2026-11-24 <folder sebelum> 2026-12-06 <folder sesudah> "<lintasan>" "<waktu sebelum>" "<waktu sesudah>" "<catatan>"
```
