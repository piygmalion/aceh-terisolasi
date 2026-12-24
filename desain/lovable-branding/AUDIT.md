# Audit desain: studio branding Lovable

Dibuat dengan skill `frontend-design-audit` (`.claude/skills/frontend-design-audit`, mistyhx, MIT), 18 Des 2026.

**Cakupan:** tiga halaman studio Lovable (Panduan merek, Peta operasi, Pop-up pembuka), tema terang dan gelap, layar lebar dan ponsel 390 px.
**Sumber:** `src/brand.css`, `src/lib/tokens.ts`, `src/components/brand/{Ikon,Logo,tema}.tsx`, `src/components/mockup/{peta,PetaStatis}.tsx`, `src/routes/{__root,index,merek,peta,pembuka}.tsx` (commit Lovable `8e296b4`).
**Jenis antarmuka:** peta operasi bencana (dasbor lapangan) + panduan merek.
**Batasan:** audit dari kode sumber. Pratinjau Lovable tidak bisa dibuka dari lingkungan kerja, jadi tata letak dihitung dari CSS, bukan dari tangkapan layar. Kontras dihitung dari nilai hex. Ini mockup statis, jadi perilaku nyata (data, Leaflet, service worker) dinilai dari situs yang ada, bukan dari sini.

## Status (18 Des 2026)

Ke-17 butir perbaikan (semua temuan kecuali pilihan logo) sudah dikirim ke Lovable dan diterapkan di commit Lovable `918a1df` (13,8 kredit). Sudah diperiksa langsung di kode Lovable: tidak ada lagi muatan Google Fonts, peta dasar tinggal Jalan/Satelit/Hemat data, dan pop-up punya `max-height`. Klaim lain (kontras, 320×568, 360 px) berasal dari laporan Lovable. Salinan di folder ini masih versi yang diaudit (`8e296b4`); tarik ulang saat desain disetujui untuk dipindahkan ke situs.

## Cara membaca

Keparahan 0–4: 4 = pengguna tidak bisa menyelesaikan tugas, 3 = sangat kesulitan, 2 = terganggu tapi bisa mengakali, 1 = kosmetik. Tiap temuan merujuk satu prinsip kegunaan (H1–H15).

## Ringkasan

| Keparahan | Jumlah |
|---|---|
| 4 - Katastrofe | 0 |
| 3 - Besar | 5 |
| 2 - Kecil | 10 |
| 1 - Kosmetik | 3 |
| **Total** | **18** |

## Perbaikan cepat

1. **"Gelap" muncul dua kali dengan arti berbeda** (3): ganti nama peta dasar "Gelap" jadi "Malam" atau hapus, karena tema gelap sudah memilih ubin gelap.
2. **Pop-up terpotong di ponsel pendek** (3): beri `.at-pembuka` `max-height: calc(100dvh - 24px); overflow-y: auto`.
3. **Pakai token gelap yang sudah ada** (3): buang netral gelap baru dari Lovable, petakan ke `malam*` di `operasi/token.mjs`.
4. **Chevron palsu di legenda** (2): jadikan judul legenda `<button aria-expanded>`.

## Temuan

### [3] Kesegaran data hanya di teks 13 px di kepala situs
- **Prinsip:** H1 Visibilitas status sistem
- **Lokasi:** `src/components/mockup/peta.tsx` `Kepala` (`.at-kepala__meta`); `UbinAngka`
- **Masalah:** "Data daerah: belum ada data · BMKG: belum ada data" ditulis kecil dan redup di bilah navy. Ubin angka dan kartu peringatan tidak membawa tanggal sumber sama sekali.
- **Dampak:** relawan tidak bisa membedakan angka hari ini dari angka tiga hari lalu. Untuk peta bencana, data basi yang tampak segar lebih berbahaya daripada data kosong. Ambang 72 jam jalan / 48 jam kebutuhan sudah disepakati di konsep v2.
- **Perbaikan:** tambahkan baris "Diperbarui …" di bawah judul tiap panel (Pantauan prioritas, Peringatan dini). Bila lewat ambang, tampilkan lencana `--at-belum` "Data lama, cek ulang". Kartu peringatan menulis "Prakiraan BMKG, berlaku s.d. …".

### [3] "Gelap" berarti dua hal di panel yang sama
- **Prinsip:** H4 Konsistensi, H2 Kesesuaian dengan dunia nyata
- **Lokasi:** `peta.tsx` `PanelTampilan`: `PilihTema` (Terang/Gelap) di atas `PETA_DASAR` ("Jalan", "Gelap", "Satelit", "Hemat data")
- **Masalah:** tombol "Gelap" muncul dua kali, sekali untuk tema dan sekali untuk peta dasar. Memilih tema gelap tidak mengubah pilihan peta dasar, dan sebaliknya.
- **Dampak:** pengguna menekan "Gelap" yang salah dan mendapat peta gelap dengan panel terang, atau sebaliknya.
- **Perbaikan:** biarkan tema gelap otomatis memilih ubin gelap (sudah begitu di situs, CARTO dark), lalu hapus "Gelap" dari peta dasar. Kalau tetap dipakai, namai "Malam".

### [3] Pop-up pembuka terpotong di ponsel pendek
- **Prinsip:** H13 Aksesibilitas (reflow WCAG 1.4.10), H3 Kendali pengguna
- **Lokasi:** `brand.css` `.at-pembuka` (`overflow: hidden`, tanpa `max-height`), `.at-pembuka--ringkas .at-pembuka__isi { margin-top: 130px }`
- **Masalah:** isi di 390 px kira-kira 630 px plus 130 px citra. Di ponsel 320×568 (sudah pernah diuji di audit aksesibilitas 15 Des) tombol "Merawat Ingatan" jatuh di bawah layar dan tidak bisa digulir.
- **Dampak:** di ponsel murah, satu-satunya jalan masuk ke peta adalah tombol tutup.
- **Perbaikan:** `max-height: calc(100dvh - 24px); overflow-y: auto` pada `.at-pembuka`. Kecilkan citra atas jadi `clamp(80px, 18vh, 170px)`. Situs sekarang sudah lulus di 320×568, jadi pertahankan perilaku itu saat dipindahkan.

### [3] Token gelap baru menduplikasi token yang sudah ada
- **Prinsip:** H4 Konsistensi (koherensi sistem desain)
- **Lokasi:** `brand.css` `.at-gelap`, `tokens.ts` kelompok Netral
- **Masalah:** Lovable membuat netral gelap baru (`#0F1A20`, `#17272F`, `#EAF0F3`, `#AEBCC4`, `#3A4F5C`) yang hampir sama dengan `malamLatar #0e1b23`, `malamPermukaan #172a35`, `malamTeks #eef3f6`, `malamTeksLemah #b3c4ce`, `malamGaris #345262` di `operasi/token.mjs`. Nama `--at-*` juga berbeda dari `WARNA` di repo.
- **Dampak:** dua sistem token yang nyaris sama. `test/sistem-desain.test.mjs` akan menolak warna mentah di luar `:root`, dan perbedaan sekecil ini tidak terlihat mata, tapi menggandakan pekerjaan perawatan.
- **Perbaikan:** saat dipindahkan, petakan ke nama yang ada (`--sunset`, `--adventure`, `--akses-terputus`, `malam*`). Ambil yang benar-benar baru saja: `--at-navy-redup #C9D6DD` (teks sekunder di atas navy, kontras 7,7:1) dan pilihan aktif terang `#D5E3EA` di tema gelap.

### [3] Huruf miring Instrument Serif belum ada di repo, dan Lovable memuat dari CDN
- **Prinsip:** H8 Desain minimalis (berat halaman), aturan repo "tanpa CDN"
- **Lokasi:** `__root.tsx` (memuat `fonts.googleapis.com`, tegak + miring), `Logo.tsx` `Wordmark` (`<i>Terisolasi</i>`), `.at-pembuka__sub` (`italic`)
- **Masalah:** repo hanya mem-vendor `instrument-serif-latin-400-normal.woff2`. Wordmark varian A/B dan anak judul pop-up memakai versi miring.
- **Dampak:** kalau dipindahkan apa adanya, peramban memalsukan huruf miring (miring buatan, jelek), atau ada yang menambah CDN Google dan melanggar aturan repo serta aturan luring.
- **Perbaikan:** pilih satu. (a) vendor `instrument-serif-latin-400-italic.woff2` (±20 KB, hanya dimuat bersama pop-up), atau (b) wordmark tanpa miring, dan anak judul tegak abu. Saya sarankan (a), karena miring adalah ciri wordmark baru.

### [2] Judul legenda bergaya bisa dibuka-tutup padahal bukan tombol
- **Prinsip:** H11 Afordans
- **Lokasi:** `peta.tsx` `Legenda`: `<h2>Arti tanda di peta <IkonTurun/></h2>`
- **Masalah:** chevron menjanjikan bisa dilipat, tapi elemennya `h2` biasa.
- **Perbaikan:** `<h2><button aria-expanded="true" aria-controls="isi-legenda">…</button></h2>`, chevron diputar saat tertutup. Di ponsel, legenda mulai tertutup.

### [2] "Ganti ke tingkat hujan" adalah tautan ke dirinya sendiri
- **Prinsip:** H11 Afordans, H1 Status
- **Lokasi:** `Legenda`: `<a href="#legenda">`
- **Masalah:** tindakan yang mengubah pewarnaan peta ditulis sebagai tautan, dan tidak ada tanda pewarnaan mana yang sedang aktif.
- **Perbaikan:** kelompok tombol `aria-pressed` "Warna menurut: Keadaan jalan | Tingkat hujan" memakai `.at-pilih` yang sudah ada.

### [2] Tab "Prioritas / Jalan / Detail" diletakkan di bawah isinya dan tanpa panel
- **Prinsip:** H12 Struktur, H13 Aksesibilitas
- **Lokasi:** `PanelRingkasan`: `role="tablist"` di dasar kartu, tanpa `role="tabpanel"`, `aria-controls`, atau navigasi tombol panah
- **Masalah:** pengguna membaca daftar dulu, baru di bawahnya tahu ada tab lain. Pembaca layar mengumumkan tab yang tidak mengendalikan apa pun.
- **Perbaikan:** pindahkan tab ke atas daftar (di bawah judul "Pantauan prioritas"), tambahkan `tabpanel` + panah kiri/kanan. Di situs sekarang tab ada di atas; pertahankan itu.

### [2] Tiga gaya "terpilih" yang berbeda
- **Prinsip:** H4 Konsistensi, H14 Keterlihatan
- **Lokasi:** `.at-pilih [aria-pressed]` (navy; di gelap `#D5E3EA`), `.at-mode [aria-pressed]` (putih), `.at-tab[aria-selected]` (garis atas 3 px), `.at-navtaut[aria-current]` (navy)
- **Masalah:** empat cara menandai "yang aktif". Di tema gelap, pilihan aktif berwarna biru pucat, sedangkan mode aktif putih.
- **Perbaikan:** dua pola saja. Isian (`--at-aktif`) untuk segmen dan mode, garis bawah tebal untuk tab. Bilah mode di atas navy boleh tetap putih, karena itu `--at-aktif` versi di atas bingkai.

### [2] Panel di atas peta tenggelam di tema gelap
- **Prinsip:** H12 Struktur, H14 Keterlihatan
- **Lokasi:** `.at-gelap` `--at-kertas #17272F` di atas `--at-peta-latar #121F26`; `--at-tepi #3A4F5C` (1,8:1 terhadap kertas)
- **Masalah:** permukaan panel dan peta hampir sama gelap, dan bayangan tidak terlihat di latar gelap.
- **Dampak:** di malam hari batas panel dan peta kabur, sehingga tanda di bawah tepi panel terlewat.
- **Perbaikan:** tepi panel gelap `#62808F` (≥3:1 terhadap peta dan panel), atau permukaan panel satu langkah lebih terang.

### [2] Tidak ada keadaan kosong untuk pencarian dan daftar prioritas
- **Prinsip:** H6 Kenali daripada mengingat, H9 Pemulihan galat
- **Lokasi:** `PanelRingkasan` (input cari, `<ol>` prioritas)
- **Masalah:** mockup hanya menunjukkan daftar terisi. Tidak ada rancangan untuk "tidak ada desa cocok dengan 'Karang…'" atau "belum ada data prioritas".
- **Perbaikan:** satu baris teks abu + tautan "Hapus saringan". Pola yang sama untuk daftar kosong.

### [2] Angka "—" dibacakan lewat `aria-label` pada `<b>`
- **Prinsip:** H13 Aksesibilitas
- **Lokasi:** `UbinAngka`: `<b aria-label="belum ada data">—</b>`
- **Masalah:** `aria-label` pada elemen tanpa peran diabaikan banyak pembaca layar, sehingga "—" dibacakan "tanda pisah" atau dilewati.
- **Perbaikan:** `<b aria-hidden="true">—</b><span class="sr-only">belum ada data</span>`.

### [2] Pop-up: `role="dialog"` tanpa `aria-modal`, tombol utama tidak menyebut tujuannya
- **Prinsip:** H13 Aksesibilitas, H2 Kesesuaian
- **Lokasi:** `pembuka.tsx` `PopUp`
- **Masalah:** tidak ada `aria-modal="true"`, dan Esc ditulis di catatan tapi tidak ada di kode (wajar untuk mockup). "Merawat Ingatan" adalah pilihan pemilik dan tetap dipertahankan, tapi pengguna baru tidak tahu tombol itu membuka peta.
- **Perbaikan:** saat dipindahkan, gunakan `<dialog>` + `showModal()` (sudah dipakai di situs). Tambahkan teks kecil di bawah tombol, "Lanjut ke peta", tanpa mengubah label pemilik.

### [2] Bilah mode di ponsel 390 px nyaris tidak muat
- **Prinsip:** H12 Struktur
- **Lokasi:** `.at-mode button` (16 px + keterangan 13 px, padding 16 px), `PetaPonsel`
- **Masalah:** "Analisis / rute jalan dan kawasan" dan "Lapangan / desa, sekolah, masjid" butuh ±370 px dengan padding. Di 360 px (ponsel Android murah yang umum) baris kedua akan terlipat atau meluap.
- **Perbaikan:** di bawah 400 px sembunyikan `<small>` dan pakai `title`/teks di legenda, atau kecilkan padding jadi 10 px.

### [2] Nama yang berbeda untuk daftar yang sama
- **Prinsip:** H4 Konsistensi
- **Lokasi:** layar lebar "Pantauan prioritas", ponsel "Paling perlu didatangi"
- **Perbaikan:** pilih satu. "Paling perlu didatangi" lebih jelas bagi relawan karena menyebut tindakannya.

### [2] Warna status kuning sebagai garis kiri kartu peringatan tidak terlihat
- **Prinsip:** H14 Keterlihatan (WCAG 1.4.11 kontras non-teks)
- **Lokasi:** `.at-peringatan--waspada` garis kiri `#FABA00` di atas putih (1,7:1)
- **Masalah:** untuk tingkat Waspada, garis kiri hampir hilang. Makna tetap terbaca dari lencana, jadi ini bukan kegagalan, tapi kartu Waspada tampak "biasa saja".
- **Perbaikan:** tambahkan garis tepi luar 1 px `#8A6700` pada garis kuning, atau latar kartu `tintKuning` (sudah ada di token repo).

### [1] Lima ubin angka di kisi tiga kolom
- **Prinsip:** H8 Estetika
- **Lokasi:** `PanelRingkasan` `grid-cols-3` dengan 5 ubin
- **Masalah:** baris kedua berisi dua ubin dan satu lubang.
- **Perbaikan:** tampilkan 3 angka terpenting di baris pertama dan 2 di baris kedua dengan `grid-column: span …`, atau gunakan 5 kolom kecil di layar lebar.

### [1] Tombol segmen dan tab tanpa keadaan sorot
- **Prinsip:** H14 Keterlihatan
- **Lokasi:** `.at-pilih button`, `.at-tab`
- **Perbaikan:** `:hover { background: var(--at-kertas) }` untuk segmen, dan `:hover { color: var(--at-teks) }` untuk tab, memakai transisi 0,12 s yang sama.

### [1] Tiga usulan logo belum diputuskan
- **Prinsip:** H4 Konsistensi
- **Lokasi:** `merek.tsx` bagian Logo
- **Masalah:** varian C (garis terputus) mengulang gagasan tanda A (jalan terputus). Kalau dua-duanya dipakai, merek punya dua lambang.
- **Perbaikan:** pemilik memilih satu. Saran: A untuk situs (tanda tetap terbaca di 24 px sebagai ikon tab), B untuk cetak; C dibuang.

## Kekuatan (jangan diubah)

- **Status dikodekan tiga kali** (bentuk + warna + glif ✕ ! ? ✓): terbaca bagi buta warna dan saat dicetak hitam putih. (H13, H14)
- **Disiplin data kosong**: semua angka "—"/"belum ada data", dengan contoh "salah" yang menjelaskan kenapa 0 menyesatkan. Sesuai aturan repo. (H1, H2)
- **Disiplin jingga**: hanya satu isian jingga per layar, dengan alasan tertulis (tidak dikira hujan Siaga). Kontras teks gelap di atas jingga 6,0:1, sedangkan putih (2,5:1) dilarang dengan contoh. (H8, H4)
- **Tabel kontras otomatis** di panduan merek, dihitung dari hex dan bukan diklaim. (H10)
- **Target sentuh 44 px**, fokus keyboard 3 px dengan warna yang disesuaikan untuk tiap latar, dan `prefers-reduced-motion` dihormati. (H13)
- **Ringan**: huruf badan bawaan sistem, ikon SVG sebaris dari satu set yang sama (garis 2 px), citra pop-up 38 KB. (H8)

## Yang tidak diaudit

Perilaku nyata Leaflet, data, dan service worker (ini mockup statis); tampilan visual sebenarnya (pratinjau Lovable tidak terjangkau dari lingkungan kerja); halaman 404/galat bawaan Lovable (memakai token shadcn, bukan token merek, tapi tidak akan dipindahkan ke situs).
