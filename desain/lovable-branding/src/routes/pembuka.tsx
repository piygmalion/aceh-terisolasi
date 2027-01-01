import { createFileRoute } from "@tanstack/react-router";

import citra from "@/assets/citra-pembuka.webp.asset.json";
import { IkonPanah, IkonTutup } from "@/components/brand/Ikon";
import { PetaStatis } from "@/components/mockup/PetaStatis";

export const Route = createFileRoute("/pembuka")({
  head: () => ({
    meta: [
      { title: "Pop-up pembuka — Aceh Terisolasi" },
      {
        name: "description",
        content: "Mockup pop-up pembuka baru: citra satelit sebagai latar, judul serif, dan tombol Merawat Ingatan.",
      },
      { property: "og:title", content: "Pop-up pembuka — Aceh Terisolasi" },
      {
        property: "og:description",
        content: "Mockup pop-up pembuka baru: citra satelit sebagai latar, judul serif, dan tombol Merawat Ingatan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HalamanPembuka,
});

function PopUp({ ringkas = false }: { ringkas?: boolean }) {
  const id = ringkas ? "judul-pembuka-ponsel" : "judul-pembuka";
  return (
    <div
      className={`at-pembuka w-full ${ringkas ? "at-pembuka--ringkas" : ""}`}
      style={{ maxWidth: ringkas ? 366 : 820 }}
      role="dialog"
      aria-labelledby={id}
    >
      <img
        className="at-pembuka__citra"
        src={citra.url}
        alt=""
        width={1018}
        height={506}
        decoding="async"
        {...(ringkas ? { loading: "lazy" as const } : { fetchPriority: "high" as const })}
      />
      <button type="button" className="at-tombol at-tombol--garis at-tombol--ikon at-pembuka__tutup" aria-label="Tutup">
        <IkonTutup />
      </button>
      <div className="at-pembuka__isi">
        <h2 id={id} className="at-pembuka__judul">
          Setahun berlalu, Aceh belum pulih.
        </h2>
        <p className="at-pembuka__sub">
          Ada bagian yang terisolasi, akses kembali rusak sebelum sempat diperbaiki.
        </p>
        <p className="at-pembuka__badan">
          Peta analisis jaringan jalan untuk menggambarkan bobot prioritas. Keluhan warga di sosial media
          diinventarisasi, rekaman situasi oleh warga adalah arsip agar mereka tidak hanyut dibawa lupa.
        </p>
        <button type="button" className="at-tombol at-tombol--utama" style={{ minHeight: 48, padding: "0 22px", fontSize: 16 }}>
          Merawat Ingatan <IkonPanah />
        </button>
        <p className="at-pembuka__catatan">Latar: citra Sentinel-2, 9 Des 2026, jalan dan jembatan di Aceh Tengah dan Bener Meriah. Contains modified Copernicus Sentinel data 2026.</p>
      </div>
    </div>
  );
}

function Bingkai({ ringkas = false }: { ringkas?: boolean }) {
  return (
    <div
      className="at-layar"
      style={ringkas ? { width: 390, height: 844 } : { minHeight: 700 }}
      data-testid={ringkas ? "pembuka-ponsel" : "pembuka-lebar"}
    >
      <PetaStatis className="absolute inset-0 h-full w-full" tanda={false} />
      <div className="absolute inset-0" style={{ background: "rgba(15, 26, 32, 0.6)" }} />
      <div className={`relative flex flex-1 items-center justify-center ${ringkas ? "p-3" : "p-6"}`}>
        <PopUp ringkas={ringkas} />
      </div>
    </div>
  );
}

const CATATAN = [
  "Judul dan anak judul memakai Instrument Serif; anak judul miring, tidak lagi berwarna jingga.",
  "Jingga hanya pada tombol “Merawat Ingatan”, dengan teks #262626.",
  "Tema terang: teks di atas panel kertas, citra terlihat di sekelilingnya. Tema gelap: teks putih di atas citra dengan tabir navy.",
  "Citra: satu berkas WebP lebar 1018px, sekitar 38 KB. Warna navy tampil lebih dulu selagi citra dimuat.",
  "Tombol tutup 44px di kanan atas; pop-up juga bisa ditutup dengan tombol Esc.",
];

function HalamanPembuka() {
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8">
      <h1 className="at-serif m-0 text-[44px]">Pop-up pembuka</h1>
      <p className="mt-2 max-w-[70ch] text-abu">
        Layar pertama yang dilihat pengunjung sebelum peta. Ganti tema lewat tombol Terang/Gelap di atas.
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
        <h2 id="lebar" className="at-judul-panel mb-3">
          Layar lebar
        </h2>
        <Bingkai />
      </section>

      <section className="mt-10" aria-labelledby="ponsel">
        <h2 id="ponsel" className="at-judul-panel mb-3">
          Ponsel 390px
        </h2>
        <div className="overflow-x-auto pb-2">
          <Bingkai ringkas />
        </div>
      </section>
    </main>
  );
}
