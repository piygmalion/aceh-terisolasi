# Metodologi analisis jaringan jalan

Tujuannya menjawab tiga pertanyaan: desa mana yang benar-benar terputus dari ibu kota kabupaten, lewat mana bantuan masih bisa masuk, dan ruas mana yang paling penting dibuka lebih dulu.

Ini model bantu. Status resmi tetap mengikuti BPBD dan laporan lapangan. Model tidak menambah desa ke daftar terisolasi.

## Data

- **Jalan:** OpenStreetMap lewat Overpass API (`npm run ambil:jalan`), kelas `trunk` sampai `track` di Aceh Tengah, Bener Meriah, Gayo Lues, dan Aceh Tenggara. Jalan setapak (`footway`, `path`) tidak dihitung. Disimpan di `data/jaringan/jalan-osm.json`. © kontributor OpenStreetMap, ODbL.
- **Ibu kota kabupaten:** titik `place` OSM bernama Takengon, Simpang Tiga Redelong, Blangkejeren, dan Kutacane. Bila salah satu tidak ditemukan, ringkasan menyebutnya.
- **Laporan:** desa dan ruas/jembatan putus dari `data/daerah-terisolasi.geojson`.

## Langkah

1. Jalan OSM dipecah di setiap persimpangan menjadi ruas. Setiap ruas punya id `w<way>:<urutan>`.
2. Celah topologi kecil di OSM ditambal: ujung buntu jalan `trunk`/`primary`/`secondary` yang berjarak ≤ 200 m dan berada di potongan jaringan berbeda disambung. Setiap sambungan disebut di ringkasan. Pada data 9 Des 2026 ada satu: Jalan Lintas Tengah Sumatera antara Gayo Lues dan Aceh Tenggara (146 m). Tanpa itu, Kutacane terpisah dari jaringan lain.
3. Setiap ruas/jembatan yang dilaporkan putus dicocokkan ke satu ruas OSM, dengan tingkat keyakinan:
   - **tinggi**: `potong-manual.json`. Bentuk `antara` memotong jalur terpendek OSM di antara dua tempat yang disebut sumber (misalnya Remesen–Paya Pelu), di bagian yang paling dekat ke titik laporan atau ke tempat `dekat`. Bentuk `way`/`ruas` dipakai bila ruasnya sudah dicek langsung di peta.
   - **sedang**: nama berisi "jalan nasional" → ruas `trunk`/`primary` terdekat; jembatan → ruas OSM bertanda `bridge` terdekat.
   - **rendah**: sekadar jalan terdekat ke titik laporan.
   Pencocokan otomatis hanya dipakai bila jaraknya paling jauh 1.500 m. Tempat yang tidak ada di OSM tidak ditebak; ruasnya ditandai "belum".
4. Desa ditempelkan ke ruas OSM terdekat. Titik desa laporan adalah rata-rata simpul poligon batas desa, sering jauh dari permukiman. Bila OSM punya titik permukiman senama dalam 6 km, titik itu yang dipakai. Asal titik dicatat di `titik_dari`.
5. Jarak tempuh terpendek dari ibu kota kabupaten mana pun dihitung tiga kali: kondisi normal; **skenario utama**, setelah ruas `terputus` berkeyakinan tinggi/sedang dihapus; dan skenario luas, yang juga menghapus ruas `terbatas` dan pencocokan berkeyakinan rendah.
6. Untuk setiap ruas putus, model menghitung desa laporan yang kembali terjangkau bila hanya ruas itu dibuka. Tabel prioritas diurutkan dari dampak terbesar.

7. **Ruas kritis.** Rute setiap desa yang masih terjangkau di skenario utama dicatat sebagai daftar ruas (rute memutar bila ada, selain itu rute normal). Untuk setiap ruas yang dilalui rute ke dua desa atau lebih (dan belum dilaporkan putus), model menghapus ruas itu dan memeriksa apakah desa-desa tersebut masih bisa dicapai dari ibu kota kabupaten mana pun. Hanya desa yang rutenya melewati ruas itu yang bisa terputus, jadi pemeriksaan berhenti begitu semuanya ditemukan; karena itu semua calon diuji, tanpa batas jumlah. Ruas dengan hasil ≥ 1 desa masuk daftar `ruas_kritis`, urut dari dampak terbesar. Ini daftar pantau: tempat yang paling mungkin menjadi penyebab isolasi bila belum ada titik putus yang tercatat, atau yang perlu dijaga agar tidak putus. Bukan laporan kerusakan.

Contoh hasil 9 Des 2026: ke-14 desa laporan di Kec. Syiah Utama (Bener Meriah) bergantung pada satu jalur jalan. Satu ruas putus di jalur itu cukup untuk mengisolasi semuanya. Ini sejalan dengan laporan bahwa desa-desa itu terisolasi, tetapi titik putusnya belum tercatat di data.

## Keluaran

- `hasil-analisis.json`: penilaian per desa (dengan `rute_normal` dan `rute_setelah_putus` sebagai daftar id ruas), dampak per ruas putus, `ruas_kritis`, `per_kabupaten`, dan desa OSM dugaan.
- `lapisan-peta.geojson`: geometri yang disederhanakan (toleransi 25 m) untuk peta operasi. Fitur `lapis: "ruas"` membawa `dilalui_desa`, `rute_memutar`, `putus`/`keyakinan`/`dipakai`, `kritis`, atau `sambungan`. Fitur `lapis: "pusat"` adalah ibu kota kabupaten, dan `lapis: "tempel"` adalah garis dari titik desa ke jalan OSM terdekat.
- `RINGKASAN.md`: versi Markdown untuk dibaca.

## Arti penilaian per desa

| Penilaian | Arti |
| --- | --- |
| `terputus_menurut_model` | Tidak ada jalan OSM dari ibu kota mana pun setelah ruas putus dihapus. Konsisten dengan laporan. |
| `rute_memutar` | Masih terjangkau, tetapi jaraknya minimal 1,5 kali jarak normal. Rute alternatif mungkin ada, tetapi kondisinya belum diketahui. |
| `masih_terhubung_menurut_model` | Model masih menemukan jalan. Biasanya berarti titik putus yang menyebabkan desa ini terisolasi belum ada di data. Ini daftar ruas yang perlu dicari, bukan bantahan terhadap laporan. |
| `tidak_terhubung_di_osm` | Bahkan di kondisi normal tidak tersambung. Celah data OSM. |
| `jauh_dari_jalan` | Titik desa lebih dari 3 km dari jalan OSM. |

## Penyebab per desa

Setiap desa laporan mendapat `penjelasan` di `hasil-analisis.json`: jenis, kalimat singkat, dan daftar `penyebab` (ruas/jembatan putus) dengan `dasar`:

- `model`: terbukti di graf jalan OSM. Untuk desa yang terputus, penyebabnya adalah potongan yang, bila dibuka sendiri, membuat desa terjangkau lagi; bila tidak ada, potongan di rute normalnya.
- `sumber`: fitur ruas/jembatan menyebut desa ini di `desa_terdampak` (dari berita atau BPBD), tetapi model belum bisa mengujinya.
- `model dan sumber`: keduanya cocok. Ini yang paling kuat.

| Jenis | Arti |
| --- | --- |
| `terputus_dijelaskan` | Model memutus desa ini dan menunjuk ruas/jembatan penyebabnya. |
| `memutar_lewat_jalan_lain` | Jalan utama putus, jalan lain ada tetapi jauh: ≥ 1,5× jarak normal, atau ≥ 5 km lebih jauh, atau ruas barunya sebagian besar jalan tanah. Selisih kecil (mis. +0,5 km) tidak dihitung sebagai penyebab. |
| `dijelaskan_sumber` | Penyebab hanya dari sumber, karena jembatan belum ada di OSM (`tanpa_osm`) atau jalan desanya belum terpetakan. |
| `sumber_tidak_cocok_model` | Sumber menyebut penyebab, tetapi model masih menemukan jalan lain. Cek apakah jalan lain itu benar bisa dilalui atau ada titik putus lain. |
| `belum_terjelaskan` | Ruas/jembatan penyebabnya belum ada di data. Ini daftar yang perlu dicari. |
| `sudah_pulih` | Status desa sudah `pulih` menurut sumber. |

## Dugaan titik putus per klaster

Untuk desa yang dilaporkan terisolasi tetapi penyebabnya belum terpetakan (`belum_terjelaskan` atau `sumber_tidak_cocok_model`), model mencari sendiri titik putus yang paling masuk akal:

1. Cari semua ruas pemutus (bridge pada graf) di rute desa itu, yaitu ruas yang bila hilang memecah jaringan jalan.
2. Uji tiap calon: desa laporan mana yang ikut terputus, dan permukiman OSM mana yang ikut terputus padahal tidak dilaporkan terisolasi.
3. Pilih ruas yang memutus paling banyak desa laporan sekaligus (klaster tetangga yang memakai jalan yang sama) dengan permukiman lain sesedikit mungkin, lalu utamakan jembatan.
4. Laporan ruas/jembatan dalam radius 3 km dicantumkan sebagai pembanding.

Hasilnya ada di `dugaan_titik_putus` (hasil-analisis.json), bagian "Dugaan titik putus per klaster" di `RINGKASAN.md`, dan garis cokelat putus-putus di peta mode analisis. Ini dugaan untuk dicek di lapangan, bukan laporan kerusakan, dan tidak mengubah skenario utama.

## Batasan

- Titik ruas/jembatan di `daerah-terisolasi.geojson` sebagian besar diletakkan di pusat desa yang disebut sumber (`presisi_lokasi: perkiraan`). Karena itu pencocokan berkeyakinan rendah tidak dipakai di skenario utama. Periksa kolom "Dicocokkan ke" dan "Keyakinan" di `RINGKASAN.md`, lalu perbaiki lewat `data/jaringan/potong-manual.json`.
- Kelengkapan jalan OSM di pegunungan Gayo bervariasi. Jalan kebun dan jalan desa yang tidak dipetakan tidak terhitung.
- Model tidak tahu kondisi jalan alternatif (longsor kecil, banjir, kapasitas kendaraan).
- Hanya jalan di empat kabupaten yang diambil. Rute yang keluar lewat kabupaten lain (misalnya Bireuen atau Nagan Raya) tidak dihitung.
- "Desa lain yang perlu dicek" adalah desa OSM yang ikut terputus menurut model tetapi belum ada di laporan. Jangan dikutip sebagai desa terisolasi sebelum dikonfirmasi BPBD atau sumber lapangan.

## Memperbaiki pencocokan

Isi `data/jaringan/potong-manual.json`:

```json
{
  "potongan": {
    "ruas/aceh-tengah/jalan-remesen-paya-pelu": {
      "antara": ["Remesen", "Paya Pelu"],
      "catatan": "masakini.co 9 Des 2026: jalan penghubung Remesen–Paya Pelu tertutup longsor."
    },
    "ruas/bener-meriah/jembatan-suka-jadi": {
      "way": [123456789],
      "catatan": "Jembatan di atas Krueng ..., dicek di peta OSM",
      "sumber": "https://..."
    }
  }
}
```

Kolom tambahan yang boleh diisi: `"keyakinan": "sedang"` bila lokasi jembatan masih dugaan (tetap dipakai di skenario utama, ditandai "lokasi dugaan"), dan `"tanpa_osm": true` bila jembatan/jalannya belum ada di OSM sama sekali (tidak dipotong; penyebab dicatat dari sumber lewat `desa_terdampak`).

Nama tempat dicocokkan tanpa spasi dan huruf besar ("Paya Pelu" = "Payapelu" di OSM). Bila ada beberapa tempat senama, dipilih yang terdekat ke titik laporan. `way` adalah id way OSM (terlihat di openstreetmap.org saat jalan diklik). Bisa juga `ruas` berisi id dari `jalan-osm.json`. Setelah di-merge ke `main`, workflow "Jaringan jalan" menghitung ulang otomatis.
