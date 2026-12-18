import { createFileRoute } from "@tanstack/react-router";

import { PetaLebar, PetaPonsel } from "@/components/mockup/peta";

export const Route = createFileRoute("/peta")({
  head: () => ({
    meta: [
      { title: "Mockup peta operasi — Aceh Terisolasi" },
      {
        name: "description",
        content: "Mockup layar peta operasi versi baru untuk layar lebar dan ponsel 390px, tema terang dan gelap.",
      },
      { property: "og:title", content: "Mockup peta operasi — Aceh Terisolasi" },
      {
        property: "og:description",
        content: "Mockup layar peta operasi versi baru untuk layar lebar dan ponsel 390px, tema terang dan gelap.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HalamanPeta,
});

const CATATAN = [
  "Kepala situs menjadi satu bilah navy selebar layar. Tombol “Unggah video” pindah ke dalam bilah itu, sehingga jingga tidak pernah berada di atas peta.",
  "“Unggah video” satu-satunya isian jingga di layar ini. “Pemantauan Medsos” memakai garis tepi putih.",
  "Semua angka ditulis “—” dan waktu pembaruan “belum ada data” sampai data asli dipasang. Letak tanda di peta hanya contoh tata letak.",
  "Pilihan aktif (tab, peta dasar, tema, mode) selalu navy; di tema gelap menjadi abu kebiruan terang agar tetap terbaca.",
  "Keadaan jalan dibedakan dengan warna dan glif (✕, !, ?, ✓), jadi tetap terbaca bagi yang sulit membedakan warna.",
];

function HalamanPeta() {
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8">
      <h1 className="at-serif m-0 text-[44px]">Peta operasi</h1>
      <p className="mt-2 max-w-[70ch] text-abu">
        Mockup statis layar utama. Peta berupa gambar SVG sebaris, tanpa pustaka peta. Ganti tema lewat tombol
        Terang/Gelap di atas atau di panel “Tampilan peta”.
      </p>

      <section className="mt-6" aria-labelledby="catatan">
        <h2 id="catatan" className="at-judul-panel">
          Catatan desain
        </h2>
        <ul className="mt-2 max-w-[80ch] list-disc space-y-1 pl-5">
          {CATATAN.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="lebar">
        <h2 id="lebar" className="at-judul-panel">
          Layar lebar
        </h2>
        <p className="mb-3 mt-1 text-[14px] text-abu">Lebar minimum mockup 1240px. Geser ke samping di layar sempit.</p>
        <div className="overflow-x-auto pb-2">
          <PetaLebar />
        </div>
      </section>

      <section className="mt-10" aria-labelledby="ponsel">
        <h2 id="ponsel" className="at-judul-panel">
          Ponsel 390px
        </h2>
        <p className="mb-3 mt-1 text-[14px] text-abu">
          Kepala dua baris, peta, bilah mode, peringatan dini yang bisa digeser, lalu lembar bawah berisi ringkasan.
        </p>
        <div className="overflow-x-auto pb-2">
          <PetaPonsel />
        </div>
      </section>
    </main>
  );
}
