---
paths:
  - "data/**"
  - "scripts/**"
  - "lib/wilayah.mjs"
  - "lib/kebutuhan.mjs"
  - "lib/bangunan.mjs"
---

# Data

- Status terisolasi resmi mengikuti BPBD. Model dan citra satelit tidak menambah atau menghapus desa; hasilnya diberi label "dugaan" atau "menurut model".
- Setiap fitur membawa `sumber: [{ nama, url, tanggal_terbit }]`. Angka tanpa sumber tidak masuk; tulis `null`.
- Kunci gabung hanya `id` dari `data/daerah-terisolasi.geojson` (`kabupaten/kecamatan/desa`, `ruas/kabupaten/nama`). Jangan buat kunci kedua dari nama desa: ada nama kembar antar kecamatan.
- Lapisan baru mengikuti bentuk di `docs/peta-operasi.md` dan tercatat di `docs/proses-dan-model-analisis.md`. Bila sebuah model berubah, perbarui tabel di dokumen itu dalam PR yang sama.
- Commit `[otomatis]` dari workflow terjadwal jangan ditimpa tangan; ubah skrip pengambilnya.
- Setelah mengubah berkas di `data/`, jalankan `npm run cek-data`.
