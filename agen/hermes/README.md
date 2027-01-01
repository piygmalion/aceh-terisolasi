# Agen Hermes: Pengembang Aceh

Paket agen [Hermes Agent](https://github.com/NousResearch/hermes-agent) (Nous Research) untuk mengelola pengembangan proyek ini: mengerjakan perubahan lewat PR, mengecek kesehatan workflow dan situs tiap pagi, dan menyiapkan rilis. Agen **tidak pernah merge, tidak menyentuh produksi, DNS, atau Cloudflare** tanpa persetujuan pemilik di Telegram. Folder ini tidak ikut terbit ke situs.

| Berkas | Isi |
|---|---|
| `distribution.yaml` | Nama, versi, dan rahasia yang wajib diisi |
| `SOUL.md` | Identitas dan aturan keras agen |
| `config.yaml` | Kontainer Docker, mode izin manual, daftar perintah yang dilarang mutlak |
| `skills/` | `kerja-pr`, `cek-kesehatan`, `rilis-produksi` |
| `cron/jobs.json` | Cek kesehatan tiap 07.00 WIB (terpasang dalam keadaan jeda) |

## Pasang di VPS

Butuh VPS Linux (Ubuntu 24.04, KVM, RAM 4 GB atau lebih) dengan Docker.

1. Masuk dengan kunci SSH, buat pengguna biasa (jangan root), pasang Docker dan beri pengguna itu grup `docker`.
2. Pasang Hermes dari domain resmi: `curl -fsSL https://hermesagent.com/install.sh | bash`, lalu `hermes --version`.
3. Ambil paket ini dan pasang sebagai agen:
   ```bash
   git clone https://github.com/piygmalion/aceh-terisolasi.git ~/aceh-terisolasi
   hermes profile install ~/aceh-terisolasi/agen/hermes --alias
   ```
4. Pilih model: `pengembang-aceh model` (Nous Portal, OpenRouter, atau Anthropic).
5. Isi rahasia: salin `~/.hermes/profiles/pengembang-aceh/.env.EXAMPLE` ke `.env` di folder yang sama, isi `GH_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ALLOWED_USERS`, lalu `chmod 600 .env`.
6. Jalankan gateway sebagai layanan: `hermes gateway install` (satu gateway melayani semua agen di VPS ini). Di Telegram, kirim `/sethome` ke bot supaya laporan pagi masuk ke chat itu.
7. Uji di chat: "cek kesehatan proyek". Jadwal dari paket terpasang dalam keadaan jeda; aktifkan dengan `hermes -p pengembang-aceh cron resume cekharian01`.

Pembaruan: `git -C ~/aceh-terisolasi pull` lalu `hermes profile update pengembang-aceh`. Pembaruan tidak menimpa `config.yaml` yang sudah disetel; pakai `--force-config` bila ingin mengambil versi repo.

## Token GitHub

Buat token fine-grained di GitHub (Settings → Developer settings → Fine-grained tokens), batasi ke `aceh-terisolasi` dan `thedryingmemories`, izin: Contents, Pull requests, Issues, Actions = Read and write. Jangan beri Administration. Disarankan juga melindungi cabang bawaan kedua repo (wajib lewat PR), supaya token yang bocor pun tidak bisa menulis langsung ke produksi.

## Tugas pertama yang disarankan

Workflow **Prakiraan BMKG** gagal sejak 17 Desember 2026 (format curah hujan dari BMKG berubah). Minta agen: "perbaiki pengurai BMKG lewat PR" lalu tinjau PR-nya.

## Belum termasuk

- Konektor MCP Cloudflare, Vercel, dan Supabase: ditambahkan setelah staging disiapkan dan token baca-saja tersedia.
- Staging: rencana di dokumen "Rencana agen Hermes untuk staging dan produksi".
