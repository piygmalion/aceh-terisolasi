import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import {
  IkonCari,
  IkonCek,
  IkonKurang,
  IkonLapisan,
  IkonObrolan,
  IkonPanah,
  IkonSalin,
  IkonTambah,
  IkonTurun,
  IkonTutup,
  IkonVideo,
  STATUS_JALAN,
  TandaDesa,
  TandaFasilitas,
  TandaJalan,
  TandaKelompok,
  TandaLaporan,
  TandaMedsos,
  type StatusJalan,
} from "@/components/brand/Ikon";
import { LogoGarisPutus, LogoMendatar, Tanda, Wordmark } from "@/components/brand/Logo";
import { BilahMode, ButirPrioritas, KartuPeringatan, PanelTampilan, UbinAngka } from "@/components/mockup/peta";
import { KELOMPOK_TOKEN, PASANGAN_KONTRAS, cssToken, kontras } from "@/lib/tokens";

export const Route = createFileRoute("/merek")({
  head: () => ({
    meta: [
      { title: "Panduan merek — Aceh Terisolasi" },
      {
        name: "description",
        content: "Logo, palet, tipografi, ikon, tombol, kartu, lencana status, dan tabel token untuk Aceh Terisolasi.",
      },
      { property: "og:title", content: "Panduan merek — Aceh Terisolasi" },
      {
        property: "og:description",
        content: "Logo, palet, tipografi, ikon, tombol, kartu, lencana status, dan tabel token untuk Aceh Terisolasi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HalamanMerek,
});

const DAFTAR_ISI = [
  ["logo", "Logo"],
  ["palet", "Palet"],
  ["token", "Tabel token"],
  ["tipografi", "Tipografi"],
  ["ikon", "Ikon"],
  ["tombol", "Tombol"],
  ["kartu", "Kartu"],
  ["lencana", "Lencana status"],
  ["contoh", "Benar dan salah"],
] as const;

function Bagian({ id, judul, ket, children }: { id: string; judul: string; ket?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-4" aria-labelledby={`${id}-judul`}>
      <h2 id={`${id}-judul`} className="at-serif m-0 text-[34px]">
        {judul}
      </h2>
      {ket ? <p className="mt-1 max-w-[75ch] text-abu">{ket}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Kotak({ judul, children, className = "" }: { judul?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`at-kartu p-4 ${className}`} style={{ boxShadow: "none" }}>
      {judul ? <h3 className="m-0 mb-3 text-[14px] font-semibold text-abu">{judul}</h3> : null}
      {children}
    </div>
  );
}

/* ---------- Logo ---------- */
function ContohLogo({ nama, pakai, children }: { nama: string; pakai: string; children: ReactNode }) {
  return (
    <div className="at-kartu overflow-hidden" style={{ boxShadow: "none" }}>
      <div className="flex min-h-[120px] items-center justify-center p-5">{children}</div>
      <div className="at-bingkai flex min-h-[120px] items-center justify-center p-5">{children}</div>
      <div className="border-t border-tepi p-4">
        <h3 className="m-0 text-[16px] font-semibold">{nama}</h3>
        <p className="m-0 mt-1 text-[14px] text-abu">{pakai}</p>
      </div>
    </div>
  );
}

/* ---------- Palet ---------- */
function Cuplik({ hex, nama, peran }: { hex: string; nama: string; peran: string }) {
  return (
    <div className="at-kartu overflow-hidden" style={{ boxShadow: "none" }}>
      <div className="h-14 border-b border-tepi" style={{ background: hex }} />
      <div className="p-2.5">
        <code className="text-[13px] font-semibold">{hex}</code>
        <p className="m-0 text-[13px]">{nama.replace("--at-", "")}</p>
        <p className="m-0 text-[13px] text-abu">{peran}</p>
      </div>
    </div>
  );
}

/* ---------- Benar / salah ---------- */
function Banding({ aturan, benar, salah }: { aturan: string; benar: ReactNode; salah: ReactNode }) {
  const sel = "flex min-h-[96px] flex-wrap items-center gap-3 p-4";
  return (
    <div className="at-kartu overflow-hidden" style={{ boxShadow: "none" }}>
      <p className="m-0 border-b border-tepi p-4 font-semibold">{aturan}</p>
      <div className="grid sm:grid-cols-2">
        <div className="border-b border-tepi sm:border-b-0 sm:border-r">
          <p className="m-0 flex items-center gap-2 px-4 pt-3 text-[14px] font-semibold">
            <IkonCek /> Benar
          </p>
          <div className={sel}>{benar}</div>
        </div>
        <div>
          <p className="m-0 flex items-center gap-2 px-4 pt-3 text-[14px] font-semibold">
            <IkonTutup /> Salah
          </p>
          <div className={sel}>{salah}</div>
        </div>
      </div>
    </div>
  );
}

const TINGKAT = ["awas", "siaga", "waspada", "normal"] as const;
const STATUS = Object.keys(STATUS_JALAN) as StatusJalan[];

const IKON_ANTARMUKA: Array<[string, ReactNode]> = [
  ["Unggah video", <IkonVideo key="v" />],
  ["Medsos", <IkonObrolan key="o" />],
  ["Cari", <IkonCari key="c" />],
  ["Lapisan", <IkonLapisan key="l" />],
  ["Perbesar", <IkonTambah key="t" />],
  ["Perkecil", <IkonKurang key="k" />],
  ["Buka/tutup", <IkonTurun key="b" />],
  ["Lanjut", <IkonPanah key="p" />],
  ["Tutup", <IkonTutup key="x" />],
  ["Salin", <IkonSalin key="s" />],
];

function HalamanMerek() {
  const [tersalin, setTersalin] = useState(false);
  const css = cssToken();

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(css);
      setTersalin(true);
    } catch {
      setTersalin(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1120px] px-4 py-8">
      <h1 className="at-serif m-0 text-[48px]">Panduan merek</h1>
      <p className="mt-2 max-w-[70ch] text-abu">
        Tenang, tepercaya, dan berpihak pada warga. Navy membingkai, jingga hanya menandai satu aksi utama, dan warna
        status tidak pernah berubah. Semua contoh di halaman ini dibuat dengan CSS biasa agar mudah dipindahkan.
      </p>
      <nav aria-label="Isi panduan" className="mt-4 flex flex-wrap gap-x-1">
        {DAFTAR_ISI.map(([id, nama]) => (
          <a key={id} href={`#${id}`} className="at-tautan inline-flex min-h-11 items-center px-2 text-[15px]">
            {nama}
          </a>
        ))}
      </nav>

      <Bagian
        id="logo"
        judul="Logo"
        ket="Tiga usulan. Setiap varian tampil di atas kertas dan di atas navy. Logo tidak pernah berwarna jingga."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <ContohLogo nama="A · Tanda + wordmark" pakai="Usulan utama. Untuk kepala situs dan pop-up pembuka.">
            <LogoMendatar ukuran={30} />
          </ContohLogo>
          <ContohLogo nama="B · Wordmark serif" pakai="“Terisolasi” miring. Untuk ruang sempit dan dokumen cetak.">
            <Wordmark ukuran={36} />
          </ContohLogo>
          <ContohLogo nama="C · Garis terputus" pakai="Garis bawah yang putus sebagai lambang akses terputus. Untuk sampul dan media sosial.">
            <LogoGarisPutus ukuran={34} />
          </ContohLogo>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Kotak judul="Tanda saja (ikon tab peramban, ikon aplikasi)">
            <div className="flex items-end gap-4">
              <Tanda size={64} />
              <Tanda size={40} />
              <Tanda size={24} />
              <span className="text-[14px] text-abu">Ukuran terkecil 24px</span>
            </div>
          </Kotak>
          <Kotak judul="Aturan pakai">
            <ul className="m-0 list-disc space-y-1 pl-5 text-[15px]">
              <li>Ruang kosong di sekeliling logo minimal setengah tinggi tanda.</li>
              <li>Wordmark minimal 18px; di bawah itu pakai tanda saja.</li>
              <li>Warna logo hanya navy, putih, atau warna teks utama.</li>
              <li>Tanda: punggung dataran tinggi di atas garis jalan yang terputus.</li>
            </ul>
          </Kotak>
        </div>
      </Bagian>

      <Bagian id="palet" judul="Palet" ket="Tema terang. Nilai tema gelap ada di tabel token.">
        <div className="space-y-6">
          {KELOMPOK_TOKEN.map((k) => (
            <div key={k.judul}>
              <h3 className="m-0 text-[18px] font-semibold">{k.judul}</h3>
              {k.catatan ? <p className="m-0 text-[14px] text-abu">{k.catatan}</p> : null}
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {k.token.map((t) => (
                  <Cuplik key={t.nama} hex={t.terang} nama={t.nama} peran={t.peran} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Bagian>

      <Bagian
        id="token"
        judul="Tabel token"
        ket="Nama, hex, dan peran. Tanda “=” berarti nilai tema gelap sama dengan tema terang."
      >
        <button type="button" className="at-tombol at-tombol--bingkai" onClick={salin}>
          {tersalin ? <IkonCek /> : <IkonSalin />} {tersalin ? "CSS tersalin" : "Salin sebagai CSS"}
        </button>
        <div className="at-kartu mt-3 overflow-x-auto" style={{ boxShadow: "none" }}>
          <table className="w-full min-w-[640px] border-collapse text-left text-[15px]" data-testid="tabel-token">
            <thead>
              <tr className="text-[14px] text-abu">
                <th className="p-3 font-semibold">Nama</th>
                <th className="p-3 font-semibold">Hex terang</th>
                <th className="p-3 font-semibold">Hex gelap</th>
                <th className="p-3 font-semibold">Peran</th>
              </tr>
            </thead>
            <tbody>
              {KELOMPOK_TOKEN.flatMap((k) =>
                k.token.map((t) => (
                  <tr key={t.nama} className="border-t border-tepi">
                    <td className="p-3">
                      <code>{t.nama}</code>
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-5 w-5 rounded border border-tepi" style={{ background: t.terang }} />
                        <code>{t.terang}</code>
                      </span>
                    </td>
                    <td className="p-3">
                      {t.gelap ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="h-5 w-5 rounded border border-tepi" style={{ background: t.gelap }} />
                          <code>{t.gelap}</code>
                        </span>
                      ) : (
                        <span className="text-abu">=</span>
                      )}
                    </td>
                    <td className="p-3">{t.peran}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        <details className="mt-3">
          <summary className="at-tautan inline-flex min-h-11 cursor-pointer items-center">Lihat CSS</summary>
          <pre className="at-kartu mt-1 overflow-x-auto p-4 text-[13px]" style={{ boxShadow: "none" }}>
            {css}
          </pre>
        </details>

        <h3 className="mb-0 mt-8 text-[18px] font-semibold">Kontras teks</h3>
        <p className="m-0 text-[14px] text-abu">Dihitung langsung dari nilai hex. Batas WCAG 2.2 AA: 4,5:1.</p>
        <div className="at-kartu mt-2 overflow-x-auto" style={{ boxShadow: "none" }}>
          <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="text-[14px] text-abu">
                <th className="p-3 font-semibold">Pasangan</th>
                <th className="p-3 font-semibold">Contoh</th>
                <th className="p-3 font-semibold">Rasio</th>
                <th className="p-3 font-semibold">Hasil</th>
              </tr>
            </thead>
            <tbody>
              {PASANGAN_KONTRAS.map((p) => {
                const r = kontras(p.teks, p.latar);
                return (
                  <tr key={p.nama} className="border-t border-tepi">
                    <td className="p-3">{p.nama}</td>
                    <td className="p-3">
                      <span className="inline-block rounded px-2 py-0.5 font-semibold" style={{ background: p.latar, color: p.teks }}>
                        Aa 123
                      </span>
                    </td>
                    <td className="p-3">{r.toFixed(1).replace(".", ",")}:1</td>
                    <td className="p-3">{r >= 4.5 ? "Lulus AA" : p.dilarang ? "Gagal — dilarang" : "Gagal"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Bagian>

      <Bagian
        id="tipografi"
        judul="Tipografi"
        ket="Judul memakai Instrument Serif (satu berkas huruf, tegak dan miring). Teks badan memakai huruf sans bawaan perangkat, jadi tidak ada yang perlu diunduh."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Kotak judul="Judul — Instrument Serif">
            <p className="at-serif m-0 text-[52px]">Setahun berlalu</p>
            <p className="m-0 text-[13px] text-abu">Judul pembuka · 52px / 1,05</p>
            <p className="at-serif m-0 mt-3 text-[34px]">Panduan merek</p>
            <p className="m-0 text-[13px] text-abu">Judul halaman · 34px / 1,1</p>
            <p className="at-serif m-0 mt-3 text-[24px]">Pantauan prioritas</p>
            <p className="m-0 text-[13px] text-abu">Judul panel · 24px / 1,15</p>
            <p className="at-serif m-0 mt-3 text-[26px]">
              <i>Akses kembali rusak</i>
            </p>
            <p className="m-0 text-[13px] text-abu">Anak judul miring · 26px / 1,2</p>
          </Kotak>
          <Kotak judul="Badan — sans sistem">
            <p className="m-0 text-[16px]">Teks badan 16px / 1,5. Dipakai untuk uraian, daftar, dan isian.</p>
            <p className="m-0 mt-3 text-[15px] font-semibold">Label tombol 15px tebal 600</p>
            <p className="m-0 mt-3 text-[14px] text-abu">Teks sekunder 14px warna abu</p>
            <p className="m-0 mt-3 text-[13px] text-abu">Keterangan terkecil 13px. Tidak ada teks di bawah 13px.</p>
            <pre className="mt-4 overflow-x-auto whitespace-pre-wrap text-[13px] text-abu">
              {'font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;'}
            </pre>
          </Kotak>
        </div>
      </Bagian>

      <Bagian
        id="ikon"
        judul="Ikon"
        ket="Bentuk menunjukkan jenis tanda, warna menunjukkan keadaan, dan glif di dalamnya membantu yang sulit membedakan warna. Semua ikon berupa SVG sebaris."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Kotak judul="Bentuk tanda di peta">
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 text-[15px]">
              <li className="flex items-center gap-3">
                <TandaDesa status="belum" size={32} /> Desa
              </li>
              <li className="flex items-center gap-3">
                <TandaJalan status="belum" size={28} /> Jalan/jembatan
              </li>
              <li className="flex items-center gap-3">
                <TandaKelompok status="belum" size={32} /> Kelompok tanda
              </li>
              <li className="flex items-center gap-3">
                <TandaFasilitas size={28} /> Fasilitas umum
              </li>
              <li className="flex items-center gap-3">
                <TandaLaporan size={28} /> Laporan warga
              </li>
              <li className="flex items-center gap-3">
                <TandaMedsos size={28} /> Kabar medsos
              </li>
            </ul>
          </Kotak>
          <Kotak judul="Keadaan jalan pada tanda">
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 text-[15px]">
              {STATUS.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <TandaDesa status={s} size={32} />
                  <TandaJalan status={s} size={28} />
                  <TandaKelompok status={s} size={32} />
                  <span className="sr-only">{STATUS_JALAN[s].label}</span>
                </li>
              ))}
            </ul>
            <p className="m-0 mt-3 text-[14px] text-abu">
              Urutan: Terputus (✕), Terbatas (!), Belum diketahui (?), Pulih (✓). Angka pada kelompok ditulis “—” sampai
              ada data.
            </p>
          </Kotak>
          <Kotak judul="Ikon antarmuka — garis 2px, ukuran 20px" className="md:col-span-2">
            <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-3 p-0 text-[14px]">
              {IKON_ANTARMUKA.map(([nama, ikon]) => (
                <li key={nama} className="flex items-center gap-2">
                  {ikon} {nama}
                </li>
              ))}
            </ul>
          </Kotak>
        </div>
      </Bagian>

      <Bagian id="tombol" judul="Tombol" ket="Tinggi minimal 44px. Hanya satu tombol utama (jingga) per layar.">
        <div className="grid gap-4 md:grid-cols-2">
          <Kotak judul="Di atas kertas">
            <div className="flex flex-wrap gap-3">
              <button type="button" className="at-tombol at-tombol--utama">
                <IkonVideo /> Unggah video
              </button>
              <button type="button" className="at-tombol at-tombol--bingkai">
                Terapkan
              </button>
              <button type="button" className="at-tombol at-tombol--garis">
                <IkonObrolan /> Pemantauan Medsos
              </button>
              <button type="button" className="at-tombol at-tombol--senyap">
                Lewati
              </button>
            </div>
            <p className="m-0 mt-3 text-[14px] text-abu">Utama · Bingkai · Garis · Senyap</p>
          </Kotak>
          <Kotak judul="Di atas navy (kepala situs)">
            <div className="at-bingkai flex flex-wrap gap-3 rounded-lg p-4">
              <button type="button" className="at-tombol at-tombol--garis">
                <IkonObrolan /> Pemantauan Medsos
              </button>
              <button type="button" className="at-tombol at-tombol--utama">
                <IkonVideo /> Unggah video
              </button>
            </div>
          </Kotak>
          <Kotak judul="Keadaan" className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-4">
              <button type="button" className="at-tombol at-tombol--utama">
                Biasa
              </button>
              <button type="button" className="at-tombol at-tombol--utama" style={{ background: "var(--at-jingga-hover)" }}>
                Disorot
              </button>
              <button type="button" className="at-tombol at-tombol--utama at-fokus-contoh">
                Fokus keyboard
              </button>
              <button type="button" className="at-tombol at-tombol--utama" disabled>
                Nonaktif
              </button>
              <button type="button" className="at-tombol at-tombol--garis at-tombol--ikon" aria-label="Tutup">
                <IkonTutup />
              </button>
            </div>
            <p className="m-0 mt-3 text-[14px] text-abu">
              Cincin fokus 3px berjarak 2px: navy di tema terang, abu terang di tema gelap, putih di atas navy. Tombol
              ikon tetap 44 × 44px.
            </p>
          </Kotak>
        </div>
      </Bagian>

      <Bagian id="kartu" judul="Kartu" ket="Kertas dengan garis tepi tipis dan sudut 10px. Tanpa gradasi dan tanpa bayangan tebal.">
        <div className="grid gap-4 md:grid-cols-2">
          <Kotak judul="Ubin angka — angka yang belum ada ditulis “—”">
            <div className="grid grid-cols-3 gap-2">
              <UbinAngka label="desa terputus" />
              <UbinAngka label="jalan atau jembatan putus" />
              <UbinAngka label="warga terdampak" />
            </div>
          </Kotak>
          <Kotak judul="Butir pantauan prioritas">
            <ol className="m-0 list-none p-0">
              <ButirPrioritas nomor={1} kabupaten="Aceh Tengah" status="terputus" />
            </ol>
          </Kotak>
          <Kotak judul="Peringatan dini — contoh tiap tingkat, bukan data" className="md:col-span-2">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
              {TINGKAT.map((t) => (
                <KartuPeringatan key={t} kabupaten="Nama kabupaten" tingkat={t} />
              ))}
              <KartuPeringatan kabupaten="Nama kabupaten" />
            </div>
          </Kotak>
          <PanelTampilan />
          <Kotak judul="Bilah mode">
            <BilahMode />
          </Kotak>
        </div>
      </Bagian>

      <Bagian
        id="lencana"
        judul="Lencana status"
        ket="Warna status selalu sebagai isian dengan label tertulis, tidak pernah sebagai warna teks. Kuning memakai teks #262626."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Kotak judul="Keadaan jalan">
            <div className="flex flex-wrap gap-2">
              {STATUS.map((s) => (
                <span key={s} className={`at-lencana at-lencana--${s}`}>
                  {STATUS_JALAN[s].label}
                </span>
              ))}
            </div>
          </Kotak>
          <Kotak judul="Tingkat hujan">
            <div className="flex flex-wrap gap-2">
              {TINGKAT.map((t) => (
                <span key={t} className={`at-lencana at-lencana--${t}`}>
                  Hujan {t}
                </span>
              ))}
            </div>
          </Kotak>
          <Kotak judul="Lapisan">
            <div className="flex flex-wrap gap-2">
              <span className="at-lencana at-lencana--laporan">Laporan warga</span>
              <span className="at-lencana at-lencana--medsos">Kabar medsos</span>
              <span className="at-lencana at-lencana--fasilitas">Fasilitas umum</span>
            </div>
          </Kotak>
        </div>
      </Bagian>

      <Bagian id="contoh" judul="Benar dan salah">
        <div className="grid gap-4">
          <Banding
            aturan="Jingga hanya sebagai isian tombol utama, dengan teks #262626."
            benar={
              <button type="button" className="at-tombol at-tombol--utama">
                Unggah video
              </button>
            }
            salah={
              <>
                <span className="at-tombol" style={{ background: "#FE7F2D", color: "#FFFFFF" }}>
                  Teks putih
                </span>
                <span className="at-tombol" style={{ border: "2px solid #FE7F2D" }}>
                  Garis tepi jingga
                </span>
                <span style={{ color: "#FE7F2D", fontWeight: 600 }}>Teks jingga</span>
              </>
            }
          />
          <Banding
            aturan="Satu aksi utama per layar."
            benar={
              <>
                <button type="button" className="at-tombol at-tombol--garis">
                  Pemantauan Medsos
                </button>
                <button type="button" className="at-tombol at-tombol--utama">
                  Unggah video
                </button>
              </>
            }
            salah={
              <>
                <span className="at-tombol at-tombol--utama">Pemantauan Medsos</span>
                <span className="at-tombol at-tombol--utama">Unggah video</span>
              </>
            }
          />
          <Banding
            aturan="Tidak ada jingga di atas peta: bisa dikira hujan “Siaga”."
            benar={
              <>
                <TandaDesa status="terputus" size={34} />
                <TandaDesa status="terbatas" size={34} />
                <TandaDesa status="pulih" size={34} />
                <span className="text-[14px] text-abu">Tanda hanya memakai warna status</span>
              </>
            }
            salah={
              <>
                <svg width="29" height="34" viewBox="0 0 24 28" aria-hidden="true">
                  <path
                    d="M12 1.5c-5.2 0-9.5 4.1-9.5 9.3 0 6.6 9.5 15.7 9.5 15.7s9.5-9.1 9.5-15.7c0-5.2-4.3-9.3-9.5-9.3z"
                    fill="#FE7F2D"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                  />
                </svg>
                <span className="at-lencana at-lencana--siaga">Hujan siaga</span>
                <span className="text-[14px] text-abu">Tanda jingga mirip warna Siaga</span>
              </>
            }
          />
          <Banding
            aturan="Angka yang belum ada ditulis “—” atau “belum ada data”."
            benar={
              <div className="w-40">
                <UbinAngka label="desa terputus" />
              </div>
            }
            salah={
              <>
                <div className="w-40">
                  <UbinAngka label="desa terputus" nilai="0" />
                </div>
                <span className="text-[14px] text-abu">Nol berarti “tidak ada desa terputus”, padahal datanya belum ada.</span>
              </>
            }
          />
          <Banding
            aturan="Status tidak hanya dibedakan dengan warna."
            benar={
              <>
                <TandaDesa status="terputus" size={30} />
                <span className="at-lencana at-lencana--terputus">Terputus</span>
              </>
            }
            salah={
              <>
                <span className="h-4 w-4 rounded-full" style={{ background: "#C8102E" }} />
                <span className="h-4 w-4 rounded-full" style={{ background: "#0F7A55" }} />
                <span className="text-[14px] text-abu">Titik warna tanpa label atau glif</span>
              </>
            }
          />
        </div>
      </Bagian>
    </main>
  );
}
