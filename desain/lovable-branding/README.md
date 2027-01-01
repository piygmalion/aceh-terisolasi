# Salinan kode studio branding Lovable

Kode desain dari proyek Lovable **"Aceh Terisolasi — Branding Visual"**
(`4242fbe8-d2f8-441d-8e8b-0113c6a3fd46`, commit `8e296b4`, 18 Des 2026), ditarik ke sini untuk diaudit.

- **Bukan bagian situs.** Folder ini tidak disalin ke GitHub Pages (`pages.yml` hanya menerbitkan
  `index.html`, `operasi/`, `lib/`, `vendor/`, dst.) dan tidak dibangun atau diuji oleh `npm test`.
- Proyek Lovable memakai React + TanStack Start + Tailwind. Yang disalin hanya berkas desain:
  token dan komponen merek (`src/brand.css`, `src/lib/tokens.ts`, `src/components/brand/`),
  mockup (`src/components/mockup/`), dan halaman (`src/routes/`). Komponen bawaan shadcn/ui,
  konfigurasi build, dan uji Lovable tidak disalin.
- Citra latar pop-up adalah `operasi/citra-pembuka.webp` (Sentinel-2) yang diunggah ke Lovable;
  di sini dirujuk lewat `src/assets/citra-pembuka.webp.asset.json` milik Lovable dan tidak disalin ulang.
- Hasil audit: [`AUDIT.md`](AUDIT.md).

Sumber kebenaran tetap di Lovable. Untuk memperbarui salinan ini, tarik ulang berkas yang sama lewat
konektor Lovable dan catat commit-nya di atas.
