# ADR-001: Unggahan kondisi terkini dari warga ke peta operasi

**Status:** Diterima. Fase 1 dibangun 9 Desember 2026 (lihat *Catatan pembangunan Fase 1* di bawah)
**Tanggal:** 9 Desember 2026
**Pemutus:** pemilik repo (piygmalion)
**Terkait:** [skema-laporan-warga.md](skema-laporan-warga.md), [peta-operasi.md](peta-operasi.md), repo `piygmalion/thedryingmemories`

## Ringkasan

Warga mengirim laporan kondisi lewat halaman ringan **`/lapor` di situs The Drying Memories** (Next.js di Vercel). Laporan disimpan di **Supabase milik The Drying Memories** yang sudah ada, disaring petugas di **panel `/admin` yang sudah ada**, lalu laporan yang lolos diambil oleh **workflow GitHub Actions di repo ini** setiap 15 menit (atau langsung saat petugas menekan "Tampilkan"), diperiksa dengan `validasiLaporanWarga()`, ditulis ke `data/laporan-warga.geojson`, dan peta operasi diterbitkan ulang.

Repo ini tetap situs statis. Peta operasi tidak pernah membaca database secara langsung, sehingga tetap bisa dibuka luring dan tidak ada data pribadi yang bisa bocor dari sini.

```
 Ponsel warga                The Drying Memories (Vercel + Supabase)         aceh-terisolasi (GitHub)
 ─────────────               ─────────────────────────────────────────         ────────────────────────
 /lapor (PWA ringan) ──POST──▶ /api/laporan ──▶ tabel laporan_kondisi (privat)
   antrean luring              signed URL  ──▶ bucket laporan-foto (privat)
   (IndexedDB)                                    │
                               /admin/laporan ◀───┘  petugas: saring, sunting,
                                    │                 bulatkan lokasi, pilih area_id
                                    │ "Tampilkan"
                                    ├──▶ salin foto bersih ke bucket laporan-foto-publik
                                    └──▶ repository_dispatch ─────────────────▶ workflow "Laporan warga"
                               /api/laporan/publik ◀──────── GET (tiap 15 mnt) ─┤  validasiLaporanWarga()
                               (GeoJSON, kolom publik saja)                      │  commit data/laporan-warga.geojson
                                                                                 ▼
                                                                  workflow "Terbitkan situs" ─▶ GitHub Pages
                                                                                 ▼
                                                                  peta operasi (sw.js: data jaringan dulu)
```

## Konteks

Yang sudah ada dan harus dipertahankan:

- **Repo ini** adalah situs statis di GitHub Pages. Data di `data/`, digabung lewat id daerah `kabupaten/kecamatan/desa`. Workflow "Prakiraan BMKG" (3 jam) dan "Jaringan jalan" meng-commit data lalu memicu "Terbitkan situs", yang menjalankan `npm test && npm run cek-data` sebelum terbit. Peta operasi harus ringan untuk ponsel murah dan sinyal lemah (`sw.js`, Leaflet tanpa CDN).
- **Skema laporan warga** sudah ada (`docs/skema-laporan-warga.md`): `data/laporan-warga.geojson` (masih kosong), `validasiLaporanWarga()` di `lib/operasi.mjs` yang menolak kolom `nama_pelapor`, `telepon`, `email`, `nik` dan nomor telepon di uraian, serta lapisan ungu di peta (garis putus-putus bila `belum_diverifikasi`, disembunyikan bila `ditolak`). Laporan warga tidak mengubah status akses atau urutan prioritas.
- **The Drying Memories** (`thedryingmemories`) sudah memakai Next.js 16 di Vercel (region `sin1`) dengan Supabase. Polanya cocok untuk laporan warga:
  - `/api/kiriman`: simpan kiriman berstatus `menunggu`, lalu beri *signed upload URL* agar browser mengunggah langsung ke bucket privat.
  - Panel `/admin` dengan sandi (`lib/auth.ts`, `wajibAdmin()`), dan halaman kurasi kiriman video dan tulisan warga (`menunggu → disetujui/ditolak`).
  - Semua tabel memakai RLS tanpa policy publik; akses hanya dari server dengan service role.
  - Ladang jebakan bot (`situs`) di formulir.
  - Vercel Cron hanya sekali sehari (paket Hobby membatasi cron ke harian), sehingga jadwal yang sering sebaiknya dijalankan GitHub Actions.

Kebutuhan:

| Kebutuhan | Target |
| --- | --- |
| Warga kirim kondisi terkini | kategori, uraian, lokasi, waktu kejadian, 0–3 foto |
| Muncul di peta | ≤ 5 menit setelah petugas menyetujui; ≤ 20 menit tanpa dispatch |
| Sinyal lemah | formulir terbuka luring, laporan diantrikan dan dikirim ulang otomatis |
| Privasi | tidak ada nama, kontak, NIK, metadata foto, atau koordinat rumah di data publik |
| Penyalahgunaan | spam dan laporan palsu tidak pernah sampai ke peta tanpa disaring manusia |
| Skala | ratusan sampai beberapa ribu laporan selama masa tanggap darurat |
| Biaya | paket gratis, tanpa layanan baru bila bisa |

## Keputusan

Pakai **Opsi A: The Drying Memories (Vercel + Supabase yang sudah ada) sebagai penerima dan meja moderasi, repo ini menarik laporan yang lolos lewat GitHub Actions.**

## Opsi yang dipertimbangkan

### Opsi A: Supabase + Vercel milik The Drying Memories, ditarik GitHub Actions (dipilih)

| Dimensi | Penilaian |
| --- | --- |
| Kerumitan | Sedang. Satu tabel, dua bucket, tiga route API, satu halaman admin, satu workflow + satu skrip di repo ini |
| Biaya | Rp0 pada paket gratis yang sudah dipakai |
| Skala | Jauh di atas kebutuhan (ribuan baris, foto ±200 KB) |
| Kecocokan dengan kode | Tinggi. Meniru `/api/kiriman`, `wajibAdmin()`, pola status kurasi, dan pola workflow BMKG |

**Kelebihan:** memakai akun, panel admin, dan pola unggah yang sudah jalan. Data pribadi tinggal di database privat; repo publik hanya menerima kolom yang sudah disaring dan lolos validasi CI. Peta tetap statis dan bisa luring. Satu-satunya penulis `laporan-warga.geojson` adalah workflow repo ini, jadi tidak ada tabrakan commit.
**Kekurangan:** dua repo harus dijaga selaras (bentuk ekspor = skema di sini). Proyek Supabase gratis dijeda bila tidak aktif 7 hari; aman selama situs TDM dipakai, tetapi perlu dipantau. Jadwal GitHub Actions bisa terlambat saat GitHub sibuk, karena itu ada `repository_dispatch`.

### Opsi B: Antrean berbasis GitHub (warga membuat issue/PR, atau server menulis lewat GitHub API)

| Dimensi | Penilaian |
| --- | --- |
| Kerumitan | Rendah untuk teks, tinggi untuk foto dan moderasi |
| Biaya | Rp0 |
| Skala | Cukup, tetapi batas laju API |
| Kecocokan | Sedang |

**Kelebihan:** tanpa database; riwayat tercatat di git.
**Kekurangan:** repo ini **publik**. Apa pun yang masuk ke issue, PR, atau riwayat commit sebelum disaring akan terbaca publik dan sulit dihapus, termasuk nama, nomor telepon, dan foto wajah. Warga tidak punya akun GitHub, sehingga tetap perlu server perantara yang memegang token. Foto di git membengkakkan repo. Ditolak karena alasan privasi.

### Opsi C: Cloudflare Workers + D1 + R2 + Turnstile

| Dimensi | Penilaian |
| --- | --- |
| Kerumitan | Sedang–tinggi (akun dan alat baru, panel admin dibangun dari nol) |
| Biaya | Rp0 pada paket gratis |
| Skala | Sangat baik |
| Kecocokan | Rendah: tidak memakai apa pun yang sudah ada |

**Kelebihan:** edge dekat, R2 tanpa biaya keluar, Turnstile bawaan.
**Kekurangan:** menduplikasi Supabase dan panel admin yang sudah ada di The Drying Memories; pemilik harus mengelola platform ketiga di tengah tanggap darurat.

### Opsi D: Peta membaca Supabase langsung (tanpa berkas statis)

**Kelebihan:** laporan tampil seketika.
**Kekurangan:** peta bergantung pada layanan hidup dan kunci publik; tidak ada gerbang `cek-data`; `sw.js` harus diubah untuk menyimpan respons API; peta tidak bisa dibuka bila Supabase dijeda. Ditolak, karena melanggar prinsip peta operasi yang ringan dan tahan luring.

## Analisis pertukaran

- **Kecepatan vs. keamanan.** Opsi D tercepat tetapi membuka jalur langsung dari database ke publik. Opsi A menambah jeda 2–5 menit (dispatch → Actions → Pages), dan sebagai gantinya setiap laporan lewat dua gerbang: petugas dan `validasiLaporanWarga()` di CI. Untuk peta yang dipakai mengambil keputusan lapangan, jeda menit itu sepadan.
- **Tarik vs. dorong.** Server TDM bisa saja meng-commit langsung lewat GitHub API (dorong). Kami pilih **tarik**: workflow repo ini satu-satunya penulis berkas, ekspor selalu utuh (bukan tambahan per baris), dan laporan yang kemudian ditolak otomatis hilang dari peta pada tarikan berikutnya. Dispatch hanya membangunkan workflow, tidak membawa data.
- **Layanan baru vs. yang ada.** Opsi C secara teknis bagus, tetapi menambah beban kelola. Opsi A menambah fitur pada sistem yang sudah dijalankan pemilik.

## Rancangan rinci

### 1. Formulir `/lapor` di The Drying Memories

Halaman terpisah dari situs film yang berat (tanpa GSAP, Lenis, video). Target unduhan pertama < 60 KB gzip.

- Isian: kategori (enam kategori `KATEGORI_LAPORAN`), uraian (5–1.000 huruf), waktu kejadian (bawaan: sekarang), lokasi, 0–3 foto, kontak opsional ("bila petugas perlu bertanya", tidak pernah tampil), centang persetujuan.
- Lokasi, dua cara: (a) pilih desa dari daftar daerah terisolasi yang diambil dari `https://piygmalion.github.io/aceh-terisolasi/data/daerah-terisolasi.geojson` dan disimpan di perangkat; (b) tombol "pakai lokasi saya" (GPS). Koordinat GPS **dibulatkan di perangkat ke 3 desimal (±110 m)** sebelum dikirim; petugas bisa memindahkannya ke titik desa.
- Bahasa Indonesia dulu; teks pendek, tombol besar, bisa dipakai satu tangan.

### 2. Sinyal lemah dan luring

- Service worker dengan cakupan `/lapor/` menyimpan halaman dan daftar desa, sehingga formulir terbuka tanpa sinyal.
- Saat tombol Kirim ditekan, laporan masuk **antrean IndexedDB** dengan `id_klien` (UUID buatan perangkat). Pengiriman dicoba saat itu, lalu diulang saat peristiwa `online`, saat halaman dibuka lagi, dan lewat Background Sync bila peramban mendukung (Chrome Android). iPhone tidak mendukung Background Sync, jadi halaman menampilkan "3 laporan menunggu sinyal" dan mengirim ulang saat dibuka.
- `id_klien` unik di database, sehingga laporan yang terkirim dua kali tidak tercatat ganda.
- Teks dikirim lebih dulu (beberapa ratus byte). Foto menyusul per berkas; bila foto gagal, laporan teks tetap sampai.
- Foto **diperkecil di perangkat** (sisi terpanjang 1.280 px, JPEG kualitas ±0,7, ±150–250 KB). Menggambar ulang lewat canvas sekaligus **membuang EXIF (termasuk GPS dan merek ponsel)**.

### 3. API di The Drying Memories

| Route | Fungsi |
| --- | --- |
| `POST /api/laporan` | validasi isian (pakai aturan yang sama dengan `validasiLaporanWarga`, disalin ke `lib/laporan.ts`), cek ladang jebakan, batas laju, simpan baris `menunggu`, kembalikan signed upload URL per foto |
| `POST /api/laporan/[id]/foto` | tandai foto selesai diunggah (opsional; admin juga bisa melihat dari bucket) |
| `GET /api/laporan/publik` | GeoJSON berisi laporan berstatus `tampil` saja, **hanya kolom skema publik** (daftar putih, bukan daftar hitam). `Cache-Control: s-maxage=60`. Tidak perlu rahasia karena isinya sudah publik di peta |

### 4. Basis data (`supabase/migrations/0004_laporan_kondisi.sql`)

```sql
create table public.laporan_kondisi (
  id uuid primary key default gen_random_uuid(),
  id_klien uuid not null unique,              -- cegah ganda saat kirim ulang
  id_publik text unique,                      -- tdm-2026-12-10-0001, diisi saat ditampilkan
  created_at timestamptz not null default now(),
  kategori text not null check (kategori in ('akses','banjir_longsor','kebutuhan','bangunan','kesehatan','lainnya')),
  uraian text not null,                       -- asli dari warga
  uraian_publik text,                         -- versi yang disunting petugas
  waktu_kejadian timestamptz not null,
  lng double precision not null, lat double precision not null,
  area_id text,                               -- id daerah dari aceh-terisolasi
  foto_path text[] not null default '{}',     -- bucket privat
  foto_publik text[] not null default '{}',   -- URL https bucket publik
  kontak text,                                -- privat, tidak pernah diekspor
  hash_ip text,                               -- untuk batas laju, bukan IP mentah
  persetujuan boolean not null,
  status text not null default 'menunggu' check (status in ('menunggu','tampil','ditolak')),
  status_verifikasi text not null default 'belum_diverifikasi'
    check (status_verifikasi in ('belum_diverifikasi','terverifikasi','ditolak')),
  diverifikasi_oleh text,                     -- nama lembaga, bukan orang
  catatan_petugas text
);
alter table public.laporan_kondisi enable row level security;  -- tanpa policy publik
```

Bucket: `laporan-foto` (privat, maks 2 MB, `image/jpeg`, `image/webp`) dan `laporan-foto-publik` (publik, hanya ditulis server saat laporan ditampilkan).

### 5. Moderasi dan verifikasi (`/admin/laporan`)

Dua gerbang yang berbeda:

1. **Penyaringan (`status`: `menunggu → tampil | ditolak`)** oleh tim pemilik (dari warga untuk warga). Daftar periksa: bukan spam; uraian tidak memuat nama orang, nomor, alamat rumah; foto tidak memperlihatkan wajah anak atau korban yang dapat dikenali; lokasi masuk akal. Petugas boleh menyunting `uraian_publik`, menggeser titik ke pusat dusun/desa, dan memilih `area_id`. Saat "Tampilkan", server menyalin foto yang dipilih ke bucket publik, memberi `id_publik`, lalu mengirim `repository_dispatch`.
2. **Verifikasi (`status_verifikasi`)** oleh tim yang sama setelah memastikan kondisi lewat kontak pelapor atau sumber kedua; kelak bisa juga oleh lembaga (BPBD, posko). Laporan yang tampil tetapi belum diverifikasi digambar garis putus-putus di peta, sesuai lapisan yang sudah ada.

Laporan **tidak pernah tampil otomatis**. Bila kemudian ditolak, laporan hilang dari peta pada tarikan berikutnya.

### 6. Sisi repo ini

| Berkas | Perubahan |
| --- | --- |
| `scripts/ambil-laporan-warga.mjs` | ambil `GET /api/laporan/publik`, jalankan `validasiLaporanWarga()` dengan daftar id daerah; bila ada galat, laporan yang salah dibuang dan dicatat di log (berkas tetap ditulis dari yang sah); isi `metadata.diperbarui`; tulis `data/laporan-warga.geojson` |
| `.github/workflows/laporan-warga.yml` | `schedule: "*/15 * * * *"` + `repository_dispatch: types: [laporan-warga]` + manual; commit bila berubah, pola sama dengan `prakiraan-bmkg.yml` |
| `.github/workflows/pages.yml` | tambahkan `"Laporan warga"` ke daftar `workflow_run` |
| `lib/operasi.mjs` | perketat `validasiLaporanWarga()`: uraian maks 1.000 huruf, koordinat maks 3 desimal, URL foto hanya dari host bucket publik Supabase, pola NIK (16 digit) dan email di uraian ditolak |
| `operasi/app.js` | sembunyikan laporan lebih tua dari 7 hari secara bawaan (bisa dinyalakan), tampilkan foto sebagai tautan (tidak dimuat otomatis, hemat data) |
| `test/operasi.test.mjs` | uji aturan validasi baru |

Token: workflow cukup memakai `GITHUB_TOKEN`. The Drying Memories butuh satu **fine-grained token** dengan akses `Contents: read and write` hanya ke `piygmalion/aceh-terisolasi`, disimpan sebagai `GITHUB_DISPATCH_TOKEN` di Vercel, dipakai hanya untuk `repository_dispatch`. Bila token belum ada, sistem tetap jalan lewat jadwal 15 menit.

### 7. Penyalahgunaan dan spam

- Ladang jebakan `situs` (sudah dipakai di `/api/kiriman`).
- Batas laju: maks 5 laporan per `hash_ip` per jam dan 30 per hari, dihitung dari tabel. IP disimpan sebagai hash bergaram, bukan mentah. Banyak warga berbagi IP operator seluler, jadi batasnya longgar; gerbang sebenarnya adalah penyaringan manusia.
- Batas ukuran: uraian 1.000 huruf, 3 foto, 2 MB per foto, tipe gambar saja (ditegakkan juga oleh bucket).
- Cloudflare Turnstile atau Vercel BotID **tidak** dipasang di awal karena menambah unduhan dan perjalanan jaringan di 2G. Pasang hanya bila spam nyata membanjiri antrean.
- Tombol "tolak semua dari hash IP ini" di admin.

### 8. Privasi

- Data publik dibentuk dari **daftar putih kolom**; `kontak`, `hash_ip`, `uraian` asli, `foto_path` tidak pernah keluar dari Supabase.
- EXIF dibuang di perangkat; server memeriksa ulang ukuran dan tipe, dan foto publik adalah salinan yang dipilih petugas.
- Koordinat dibulatkan (±110 m) di perangkat, dan petugas menggeser ke pusat dusun/desa bila titik mengarah ke rumah.
- Penjelasan singkat di formulir: apa yang ditampilkan, siapa yang melihat kontak, berapa lama disimpan. Ini sejalan dengan UU 27/2022 tentang Pelindungan Data Pribadi.
- Retensi: `kontak`, `hash_ip`, dan foto privat dihapus 90 hari setelah laporan dibuat (tugas terjadwal harian lewat Vercel Cron yang sudah ada).

## Konsekuensi

- **Lebih mudah:** warga punya satu tautan pendek untuk melapor; petugas menyaring dari panel yang sudah dikenal; peta menampilkan kondisi lapangan tanpa kehilangan sifat statis dan luringnya.
- **Lebih sulit:** bentuk ekspor di The Drying Memories harus selalu cocok dengan skema di repo ini. Penawarnya: aturan validasi disalin ke `lib/laporan.ts` dengan komentar sumbernya, dan CI repo ini menolak yang tidak cocok.
- **Perlu dijaga:** ada orang yang memantau antrean `/admin/laporan` selama masa tanggap darurat; tanpa itu laporan menumpuk dan tidak tampil. Proyek Supabase gratis dijeda setelah 7 hari tanpa aktivitas.
- **Ditinjau ulang:** bila laporan > 5.000 atau butuh kurang dari 1 menit sampai peta, pertimbangkan berkas per kabupaten atau Opsi D untuk lapisan laporan saja.

## Tahapan

**Fase 1, inti (±3 hari kerja)**
1. [ ] Migrasi `0004_laporan_kondisi.sql` (tabel tanpa foto dulu).
2. [ ] `POST /api/laporan`, `GET /api/laporan/publik`, `lib/laporan.ts`.
3. [ ] Halaman `/lapor` ringan dengan antrean luring (teks + lokasi).
4. [ ] `/admin/laporan`: daftar, sunting, tampilkan, tolak, verifikasi.
5. [ ] Repo ini: skrip ambil, workflow `laporan-warga.yml`, tambahan di `pages.yml`, validasi dan uji.
6. [ ] Uji ujung ke ujung dengan laporan contoh, lalu hapus.

**Fase 2, foto dan percepatan**
7. [ ] Bucket foto, kompres di perangkat, salin ke bucket publik saat ditampilkan.
8. [ ] `repository_dispatch` dari tombol "Tampilkan" (butuh `GITHUB_DISPATCH_TOKEN`).
9. [ ] Tugas retensi 90 hari.

**Fase 3, bila dibutuhkan**
10. [ ] Akun verifikator per lembaga (bukan satu sandi admin bersama).
11. [ ] Saran `area_id` otomatis dari titik terdekat.
12. [ ] Jalur WhatsApp/SMS untuk warga tanpa data internet (butuh persetujuan pemilik untuk layanan pesan keluar).

## Keputusan pemilik (9 Desember 2026)

- **Dari warga untuk warga.** Untuk sementara penyaringan dipegang tim pemilik sendiri lewat `/admin/laporan`, bukan lembaga. Laporan tampil di peta sebagai "belum diverifikasi" (garis putus-putus) segera setelah tim menyaringnya.
- Status `terverifikasi` dipakai bila tim sudah memastikan kondisi itu (misalnya lewat kontak pelapor atau sumber kedua). `diverifikasi_oleh` diisi nama tim, mis. "Tim The Drying Memories", bukan nama orang. Akun verifikator per lembaga (Fase 3, butir 10) ditunda sampai ada lembaga yang ikut.
- **Tetap paket Vercel Hobby dan tim Vercel yang sama**, tanpa proyek atau paket baru. Karena Hobby hanya mengizinkan cron harian, tarikan 15 menit dan `repository_dispatch` dijalankan GitHub Actions di repo ini. Satu-satunya cron baru di The Drying Memories adalah tugas retensi harian (Fase 2), yang masih dalam batas Hobby.

## Catatan pembangunan Fase 1 (9 Desember 2026)

- **The Drying Memories:** migrasi `supabase/migrations/0004_laporan_warga.sql`, `lib/laporan.ts`, `POST /api/laporan`, `GET /api/laporan/publik`, halaman statis `public/lapor/` (± 6 KB gzip, antrean IndexedDB, service worker), panel `/admin/laporan`.
- **Video warga ikut tampil.** Video di `/admin/kiriman` yang sudah disetujui bisa diberi kategori, daerah atau koordinat, lalu dicentang "Tampilkan di peta operasi". Ekspor memberi kolom `video` berisi tautan tetap `/api/kiriman/<id>/video` yang mengalihkan ke signed URL 1 jam, karena bucket video tetap privat.
- **Terbit hanya bila berubah.** "Laporan warga" tidak dimasukkan ke pemicu `workflow_run` "Terbitkan situs"; workflow ini memanggil `gh workflow run pages.yml` hanya setelah berkas berubah, agar situs tidak diterbitkan ulang tiap 15 menit.
- **Bila situs TDM tidak terjangkau,** skrip menulis peringatan dan mempertahankan berkas lama, tanpa menggagalkan workflow.
- Foto (Fase 2) belum dibangun; kolom `foto` di skema tetap disiapkan.
