# Data banjir & desa terisolasi Aceh (Desember 2026)

- `desa_terisolasi.csv`: satu baris per desa terisolasi, dengan sumber dan tanggal.
- `ringkasan_kabupaten.json`: angka per kabupaten (terdampak, rumah rusak, status darurat, kebutuhan) beserta sumber dan celah data.
- `../scripts/firecrawl_scrape.sh`: scraping lanjutan dengan Firecrawl (butuh `FIRECRAWL_API_KEY`).

Aturan: angka tidak boleh dikarang; setiap baris wajib punya URL sumber dan tanggal. Angka antarsumber bisa berbeda dan dicatat apa adanya.

Pengambilan pertama: 9 Des 2026, lewat pencarian web dan pembacaan artikel.
Pembaruan 9 Des 2026: 20 desa terisolasi Bener Meriah dilengkapi dari daftar BPBD yang dikutip CNN Indonesia (8 Des 2026). Nama desa disamakan dengan `daerah-terisolasi.csv` (peta); ejaan sumber yang berbeda dicatat di kolom `penyebab`.
Pembaruan 9 Des 2026 sore (lewat Firecrawl): Aceh Tengah dicocokkan dengan Tribun Gayo (Wabup, 9 Des) dan Kompas (BPBD, 8 Des). Untuk Gayo Lues dan Aceh Tenggara belum ada laporan Desember 2026 yang menyebut nama desa terisolasi.
