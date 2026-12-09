# Halaman peringatan dini dan kebutuhan bantuan

Halaman statis tanpa build. Data dibaca dari `../data/` dan dihitung di peramban dengan `../lib/peringatan.mjs`, jadi selalu sesuai berkas data terbaru.

```bash
npm run peringatan   # ambil prakiraan BMKG ke data/peringatan/prakiraan-bmkg.json
npm run serve        # buka http://localhost:8080/peringatan/
```

BMKG sering menolak IP server cloud. Bila workflow terjadwal gagal, jalankan `npm run peringatan` dari komputer di Indonesia lalu commit `data/peringatan/prakiraan-bmkg.json`.

Metodologi: [`../docs/metodologi-peringatan.md`](../docs/metodologi-peringatan.md).
