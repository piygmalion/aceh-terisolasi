# Data banjir & desa terisolasi Aceh (Desember 2026)

- `desa_terisolasi.csv`: satu baris per desa terisolasi, dengan sumber dan tanggal.
- `ringkasan_kabupaten.json`: angka per kabupaten (terdampak, rumah rusak, status darurat, kebutuhan) beserta sumber dan celah data.
- `../scripts/firecrawl_scrape.sh`: scraping lanjutan dengan Firecrawl (butuh `FIRECRAWL_API_KEY`).

Aturan: angka tidak boleh dikarang; setiap baris wajib punya URL sumber dan tanggal. Angka antarsumber bisa berbeda dan dicatat apa adanya.

Pengambilan pertama: 9 Des 2026, lewat pencarian web dan pembacaan artikel.
