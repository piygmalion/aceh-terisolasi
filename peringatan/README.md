# Alamat lama peringatan dini

`peringatan/` kini hanya mengalihkan ke peta operasi (`../`), tempat kartu **Peringatan dini** per kabupaten tampil. Tautan lama `peringatan/#k-<id>` membuka daerah atau kabupaten yang sama.

Mengambil prakiraan BMKG:

```bash
npm run peringatan   # ambil prakiraan BMKG ke data/peringatan/prakiraan-bmkg.json
```

BMKG sering menolak IP server cloud. Bila workflow terjadwal gagal, jalankan `npm run peringatan` dari komputer di Indonesia lalu commit `data/peringatan/prakiraan-bmkg.json`.

Metodologi: [`../docs/metodologi-peringatan.md`](../docs/metodologi-peringatan.md).
