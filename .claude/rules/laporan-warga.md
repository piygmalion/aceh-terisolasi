---
paths:
  - "data/laporan-warga.geojson"
  - "lib/operasi.mjs"
  - "scripts/ambil-laporan-warga.mjs"
  - "test/operasi.test.mjs"
  - "test/ambil.test.mjs"
---

# Laporan warga (data publik)

- `data/laporan-warga.geojson` terbit ke publik. Saringan data pribadi di `lib/operasi.mjs` hanya boleh diperketat, tidak pernah dilonggarkan.
- Nomor telepon, NIK, email, dan kolom `nama_pelapor` tidak pernah masuk berkas publik, log, judul PR, atau pesan commit. Nama kredit video hanya yang sudah disetujui pemilik.
- Setiap perubahan saringan disertai uji yang membuktikan data pribadi tetap tersaring. Bentuk data di `docs/skema-laporan-warga.md`.
