# Metodologi analisis jaringan jalan

Tujuannya menjawab tiga pertanyaan: desa mana yang benar-benar terputus dari ibu kota kabupaten, lewat mana bantuan masih bisa masuk, dan ruas mana yang paling penting dibuka lebih dulu.

Ini model bantu. Status resmi tetap mengikuti BPBD dan laporan lapangan. Model tidak menambah desa ke daftar terisolasi.

## Data

- **Jalan:** OpenStreetMap lewat Overpass API (`npm run ambil:jalan`), kelas `trunk` sampai `track` di Aceh Tengah, Bener Meriah, Gayo Lues, dan Aceh Tenggara. Jalan setapak (`footway`, `path`) tidak dihitung. Disimpan di `data/jaringan/jalan-osm.json`. © kontributor OpenStreetMap, ODbL.
- **Ibu kota kabupaten:** titik `place` OSM bernama Takengon, Simpang Tiga Redelong, Blangkejeren, dan Kutacane. Bila salah satu tidak ditemukan, ringkasan menyebutnya.
- **Laporan:** desa dan ruas/jembatan putus dari `data/daerah-terisolasi.geojson`.

## Langkah

1. Jalan OSM dipecah di setiap persimpangan menjadi ruas. Setiap ruas punya id `w<way>:<urutan>`.
2. Setiap ruas/jembatan yang dilaporkan putus dicocokkan ke satu ruas OSM:
   - nama berisi "jalan nasional": ruas `trunk`/`primary` terdekat;
   - jembatan: ruas OSM bertanda `bridge` terdekat;
   - selain itu, atau bila langkah di atas tidak menemukan apa pun: ruas terdekat.
   Pencocokan hanya dipakai bila jaraknya paling jauh 1.500 m. Lebih dari itu, ruas **tidak dipotong** dan ditandai agar dipetakan manual.
3. Desa ditempelkan ke ruas OSM terdekat. Jarak tempel dicatat.
4. Jarak tempuh terpendek dari ibu kota kabupaten mana pun dihitung dua kali: kondisi normal dan setelah ruas berstatus `terputus` dihapus. Skenario ketiga juga menghapus ruas berstatus `terbatas`.
5. Untuk setiap ruas putus, model menghitung desa laporan yang kembali terjangkau bila hanya ruas itu dibuka. Tabel prioritas diurutkan dari dampak terbesar.

## Arti penilaian per desa

| Penilaian | Arti |
| --- | --- |
| `terputus_menurut_model` | Tidak ada jalan OSM dari ibu kota mana pun setelah ruas putus dihapus. Konsisten dengan laporan. |
| `rute_memutar` | Masih terjangkau, tetapi jaraknya minimal 1,5 kali jarak normal. Rute alternatif mungkin ada, tetapi kondisinya belum diketahui. |
| `masih_terhubung_menurut_model` | Model masih menemukan jalan. Biasanya berarti titik putus yang menyebabkan desa ini terisolasi belum ada di data. Ini daftar ruas yang perlu dicari, bukan bantahan terhadap laporan. |
| `tidak_terhubung_di_osm` | Bahkan di kondisi normal tidak tersambung. Celah data OSM. |
| `jauh_dari_jalan` | Titik desa lebih dari 3 km dari jalan OSM. |

## Batasan

- Titik ruas/jembatan di `daerah-terisolasi.geojson` sebagian besar diletakkan di pusat desa yang disebut sumber (`presisi_lokasi: perkiraan`), jadi pencocokan otomatis bisa memilih jalan yang salah. Periksa kolom "Dicocokkan ke" di `RINGKASAN.md`, lalu perbaiki lewat `data/jaringan/potong-manual.json`.
- Kelengkapan jalan OSM di pegunungan Gayo bervariasi. Jalan kebun dan jalan desa yang tidak dipetakan tidak terhitung.
- Model tidak tahu kondisi jalan alternatif (longsor kecil, banjir, kapasitas kendaraan).
- Hanya jalan di empat kabupaten yang diambil. Rute yang keluar lewat kabupaten lain (misalnya Bireuen atau Nagan Raya) tidak dihitung.
- "Desa lain yang perlu dicek" adalah desa OSM yang ikut terputus menurut model tetapi belum ada di laporan. Jangan dikutip sebagai desa terisolasi sebelum dikonfirmasi BPBD atau sumber lapangan.

## Memperbaiki pencocokan

Isi `data/jaringan/potong-manual.json`:

```json
{
  "potongan": {
    "ruas/bener-meriah/jembatan-suka-jadi": {
      "way": [123456789],
      "catatan": "Jembatan di atas Krueng ..., dicek di peta OSM",
      "sumber": "https://..."
    }
  }
}
```

`way` adalah id way OSM (terlihat di openstreetmap.org saat jalan diklik). Bisa juga `ruas` berisi id dari `jalan-osm.json`. Setelah di-merge ke `main`, workflow "Jaringan jalan" menghitung ulang otomatis.
