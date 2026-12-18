---
name: rilis-produksi
description: Bawa perubahan dari staging ke produksi, atau ubah domain/DNS/Cloudflare, hanya dengan persetujuan tertulis pemilik untuk langkah itu
version: 0.1.0
metadata:
  hermes:
    tags: [release, dns]
    category: devops
---

# Rilis ke produksi

## Kapan dipakai
Pemilik meminta rilis, pindah domain, atau perubahan DNS/Cloudflare/Vercel.

## Langkah
1. Tulis rencana singkat ke pemilik: apa yang berubah, di mana (repo, proyek Vercel, zona DNS), cara membatalkan, dan apa yang bisa terganggu (misalnya email bila nameserver dipindah).
2. Tunggu jawaban yang jelas menyetujui langkah itu. Diam, emoji, atau "nanti" bukan persetujuan.
3. Produksi aceh-terisolasi dan thedryingmemories terbit otomatis saat PR di-merge. Jalanmu adalah memastikan PR siap (uji lulus, preview Vercel dicek) lalu meminta pemilik merge.
4. Untuk DNS: catat semua rekaman lama dulu (ekspor), ubah satu per satu, lalu cek dengan `dig` dari luar. Pemindahan nameserver dari Rumahweb ke Cloudflare selalu dikerjakan pemilik di panel Rumahweb.
5. Setelah rilis, jalankan skill `cek-kesehatan` dan laporkan hasilnya.

## Jebakan
- Perintah `vercel --prod`, `vercel domains`, `vercel env`, `wrangler`, dan `supabase db push` diblokir di konfigurasi. Itu disengaja; jangan mencari jalan memutar.
