# Metodologi peringatan dini dan kebutuhan bantuan

Kartu **Peringatan dini** di peta operasi (dulu halaman `peringatan/`, kini dialihkan ke sana) menggabungkan tiga hal untuk setiap daerah di `data/daerah-terisolasi.geojson` dan untuk empat kabupaten fokus (Aceh Tengah, Bener Meriah, Gayo Lues, Aceh Tenggara).

Tingkat di halaman ini adalah **turunan internal**, bukan status resmi BMKG atau BPBD. Untuk keputusan evakuasi, ikuti peringatan resmi BMKG dan BPBD setempat.

## 1. Prakiraan cuaca BMKG

- Sumber: API publik BMKG `www.bmkg.go.id/publik/cuaca/<kode desa>` (dulu `api.bmkg.go.id/publik/prakiraan-cuaca?adm4=`, kini dialihkan), slot 3 jam selama ±3 hari.
- Kode desa: `kode_wilayah` daerah itu sendiri (10 digit Kemendagri, dengan atau tanpa titik). Bila kosong, dipakai desa perwakilan kabupaten dari `data/rujukan/kabupaten.json`.
- Jendela: 3 jam ke belakang sampai 72 jam ke depan dari saat halaman dibuka.
- Tingkat dari jenis cuaca terberat dalam jendela:
  - Hujan petir (kode 95, 97) atau hujan lebat (65) → **siaga**
  - Hujan sedang (63) → **waspada**
  - Lainnya → **normal**
- Tingkat dari akumulasi hujan bergulir 24 jam (kategori harian BMKG):
  - lebih dari 100 mm (sangat lebat) → **awas**
  - 50–100 mm (lebat) → **siaga**
  - 20–50 mm (sedang) → **waspada**
  - Sejak 18 Des 2026 BMKG tidak lagi menerbitkan curah hujan (`tp`) di API publiknya. Selama kolom itu tidak ada, aturan akumulasi ini tidak dipakai: `curah_24j_maks_mm` bernilai `null` (bukan 0) dan tingkat dihitung dari jenis cuaca saja, dengan catatan di daftar alasan.
- Tingkat cuaca = yang tertinggi dari kedua aturan di atas.

## 2. Status akses

Bila `status_akses` daerah `terputus` atau `terbatas` dan tingkat cuaca `waspada` atau `siaga`, tingkat dinaikkan satu langkah. Alasannya: hujan lanjutan di daerah yang aksesnya sudah putus dapat memicu longsor susulan dan menunda pembukaan akses serta pengiriman bantuan. Tingkat `normal` tidak dinaikkan, dan `awas` sudah tertinggi.

## 3. Risiko banjir dan longsor (InaRISK)

`data/rujukan/risiko-inarisk.json` memuat luas wilayah berisiko kelas sedang–tinggi dan jiwa terpapar per kabupaten untuk banjir, banjir bandang, dan tanah longsor, dari BNPB InaRISK (snapshot 9 Agustus 2026). Halaman menampilkan luas dan peringkat kabupaten di antara kab/kota Aceh. Angka ini **potensi model**, bukan korban dan bukan dampak kejadian Desember 2026. Risiko ditampilkan sebagai konteks dan tidak mengubah tingkat.

## Bila sumber gagal

- Prakiraan belum diambil, gagal (mis. HTTP 403 atau tantangan Cloudflare), atau sudah basi → tingkat **belum tersedia** (abu-abu), bukan normal.
- `scripts/ambil-prakiraan-bmkg.mjs` keluar dengan kode 1 bila semua wilayah gagal, sehingga workflow terjadwal terlihat merah.

## Kebutuhan bantuan

`data/kebutuhan-bantuan.json`, satu butir per kebutuhan:

| Kolom | Isi |
| --- | --- |
| `id` | unik, mis. `bergang-akses-2026-12-09` |
| `target` | `{ "tingkat": "area", "id": "<id daerah>", "kabupaten": "<slug>" }` atau `{ "tingkat": "kabupaten", "id": "<slug>" }` bila sumber tidak menyebut desa |
| `kategori` | `pangan`, `air_bersih`, `obat_kesehatan`, `hunian`, `akses`, `lainnya` |
| `status` | `mendesak`, `dilaporkan`, `sebagian_terpenuhi`, `terpenuhi`, `belum_diketahui` |
| `uraian` | ringkasan sesuai sumber |
| `jumlah` | opsional, `{ "nilai": 54, "satuan": "KK mengungsi" }`, **hanya bila sumber menyebut angka** |
| `sumber` | minimal satu `{ nama, url (https), tanggal_terbit (YYYY-MM-DD) }` |
| `diperbarui` | tanggal ISO |

Status `mendesak` dipakai hanya bila sumber menggambarkan akses atau pasokan yang benar-benar terputus. Selebihnya `dilaporkan`. `npm run cek-data` memvalidasi berkas ini; target area yang belum ada di data daerah terisolasi hanya memberi peringatan.
