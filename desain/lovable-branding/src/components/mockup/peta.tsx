import { useState } from "react";

import {
  IkonCari,
  IkonKurang,
  IkonLapisan,
  IkonObrolan,
  IkonTambah,
  IkonTurun,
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
import { Tanda, Wordmark } from "@/components/brand/Logo";
import { PilihTema } from "@/components/brand/tema";
import { PetaStatis } from "@/components/mockup/PetaStatis";

export const KABUPATEN = ["Bener Meriah", "Aceh Tengah", "Gayo Lues", "Aceh Tenggara"] as const;

export const RINGKASAN = [
  "desa terputus",
  "jalan atau jembatan putus",
  "daerah hujan siaga/awas",
  "butuh bantuan segera",
  "warga terdampak",
] as const;

const BELUM = "belum ada data";

/* ---------- Kepala situs ---------- */
export function Kepala({ ringkas = false }: { ringkas?: boolean }) {
  return (
    <header className={`at-bingkai at-kepala ${ringkas ? "at-kepala--ringkas" : ""}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Tanda size={ringkas ? 34 : 38} />
        <div className="min-w-0">
          <p className="m-0">
            <Wordmark ukuran={ringkas ? 23 : 26} />
          </p>
          <p className="at-kepala__meta">
            Peta operasi daerah terisolasi · Data daerah: {BELUM} · BMKG: {BELUM}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" className="at-tombol at-tombol--garis">
          <IkonObrolan /> Pemantauan Medsos
        </button>
        <button type="button" className="at-tombol at-tombol--utama">
          <IkonVideo /> Unggah video
        </button>
      </div>
    </header>
  );
}

/* ---------- Ubin angka ---------- */
export function UbinAngka({ label, nilai = "—" }: { label: string; nilai?: string }) {
  return (
    <div className="at-angka">
      <b aria-label={nilai === "—" ? BELUM : nilai}>{nilai}</b>
      <span>{label}</span>
    </div>
  );
}

/* ---------- Butir pantauan prioritas ---------- */
export function ButirPrioritas({
  nomor,
  kabupaten,
  status,
  ringkas = false,
}: {
  nomor: number;
  kabupaten: string;
  status: StatusJalan;
  ringkas?: boolean;
}) {
  return (
    <li className="flex gap-3 border-t border-tepi py-3 first:border-t-0">
      <TandaDesa status={status} size={30} />
      <div className="min-w-0 flex-1">
        <p className="m-0 flex flex-wrap items-center justify-between gap-x-2 font-semibold">
          <span>
            <span className="text-abu">{nomor}.</span> Nama desa
          </span>
          {ringkas ? null : (
            <span className={`at-lencana at-lencana--${status}`}>Jalan {STATUS_JALAN[status].label.toLowerCase()}</span>
          )}
        </p>
        <p className="m-0 text-[14px] text-abu">Desa · Kecamatan, {kabupaten}</p>
        {ringkas ? null : (
          <p className="m-0 text-[14px] text-abu">— kebutuhan mendesak · — jiwa terisolasi</p>
        )}
      </div>
    </li>
  );
}

/* ---------- Kartu peringatan dini ---------- */
export type TingkatHujan = "awas" | "siaga" | "waspada" | "normal";

export function KartuPeringatan({ kabupaten, tingkat }: { kabupaten: string; tingkat?: TingkatHujan }) {
  return (
    <div className={`at-peringatan ${tingkat ? `at-peringatan--${tingkat}` : ""}`}>
      <strong>{kabupaten}</strong>
      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-abu">
        {tingkat ? (
          <>
            <span className={`at-lencana at-lencana--${tingkat}`}>Hujan {tingkat}</span> keadaan cuaca
          </>
        ) : (
          <span className="at-lencana at-lencana--belum">Belum ada data</span>
        )}
      </span>
    </div>
  );
}

/* ---------- Panel ---------- */
function PanelRingkasan() {
  const [tab, setTab] = useState("Prioritas");
  return (
    <section className="at-kartu" aria-label="Ringkasan dan pantauan prioritas">
      <div className="p-3">
        <div className="grid grid-cols-3 gap-2">
          {RINGKASAN.map((l) => (
            <UbinAngka key={l} label={l} />
          ))}
        </div>
        <h2 className="at-judul-panel mt-4">Pantauan prioritas</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-[14px] text-abu">
            Kabupaten
            <select className="at-masukan" defaultValue="">
              <option value="">Semua</option>
              {KABUPATEN.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label className="text-[14px] text-abu">
            Keadaan jalan
            <select className="at-masukan" defaultValue="">
              <option value="">Semua</option>
              {Object.values(STATUS_JALAN).map((s) => (
                <option key={s.label}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="relative mt-2 block">
          <span className="sr-only">Cari desa, ruas, kecamatan</span>
          <IkonCari className="pointer-events-none absolute left-3 top-3 text-abu" />
          <input className="at-masukan" style={{ paddingLeft: 40 }} placeholder="Cari desa, ruas, kecamatan" />
        </label>
        <ol className="m-0 mt-2 list-none p-0">
          <ButirPrioritas nomor={1} kabupaten="Aceh Tengah" status="terputus" />
          <ButirPrioritas nomor={2} kabupaten="Bener Meriah" status="terbatas" />
        </ol>
      </div>
      <div className="flex border-t border-tepi" role="tablist" aria-label="Daftar">
        {["Prioritas", "Jalan", "Detail"].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className="at-tab" onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
    </section>
  );
}

function PanelPeringatan() {
  return (
    <section className="at-kartu p-3" aria-label="Peringatan dini">
      <h2 className="at-judul-panel">Peringatan dini</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {KABUPATEN.map((k) => (
          <KartuPeringatan key={k} kabupaten={k} />
        ))}
      </div>
    </section>
  );
}

const PETA_DASAR = ["Jalan", "Gelap", "Satelit", "Hemat data"];

export function PanelTampilan() {
  const [dasar, setDasar] = useState("Jalan");
  return (
    <section className="at-kartu p-3" aria-label="Tampilan peta">
      <div className="flex items-center justify-between gap-2">
        <h2 className="at-judul-panel">Tampilan peta</h2>
        <PilihTema label="Tema tampilan" />
      </div>
      <p className="mb-1 mt-3 text-[14px] text-abu">Peta dasar</p>
      <div className="at-pilih flex w-full" role="group" aria-label="Peta dasar">
        {PETA_DASAR.map((d) => (
          <button key={d} type="button" className="flex-1" style={{ padding: "0 6px" }} aria-pressed={dasar === d} onClick={() => setDasar(d)}>
            {d}
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- Legenda ---------- */
export function Legenda() {
  const baris = "flex items-center gap-3 py-1 text-[15px]";
  return (
    <section className="at-kartu p-3" aria-label="Arti tanda di peta">
      <h2 className="m-0 flex items-center justify-between text-[16px] font-semibold">
        Arti tanda di peta <IkonTurun />
      </h2>
      <p className="mb-1 mt-2 text-[13px] font-semibold text-abu">Bentuk tanda</p>
      <ul className="m-0 list-none p-0">
        <li className={baris}>
          <TandaDesa status="belum" size={24} /> Desa yang terisolasi
        </li>
        <li className={baris}>
          <TandaJalan status="belum" size={22} /> Jalan atau jembatan rusak
        </li>
        <li className={baris}>
          <TandaKelompok status="belum" size={24} /> Beberapa tanda berdekatan
        </li>
        <li className={baris}>
          <TandaFasilitas size={22} /> Sekolah, masjid, puskesmas
        </li>
        <li className={baris}>
          <TandaLaporan size={22} /> Laporan warga
        </li>
        <li className={baris}>
          <TandaMedsos size={22} /> Kabar medsos
        </li>
      </ul>
      <p className="mb-1 mt-2 text-[13px] font-semibold text-abu">Warna = keadaan jalan</p>
      <ul className="m-0 list-none p-0">
        {(Object.keys(STATUS_JALAN) as StatusJalan[]).map((s) => (
          <li key={s} className={baris}>
            <TandaDesa status={s} size={24} />
            <span>
              <b>{STATUS_JALAN[s].label}</b>
              <span className="block text-[13px] text-abu">{STATUS_JALAN[s].ket}</span>
            </span>
          </li>
        ))}
      </ul>
      <a href="#legenda" className="at-tautan mt-1 inline-flex min-h-11 items-center text-[15px]">
        Ganti ke tingkat hujan
      </a>
    </section>
  );
}

/* ---------- Bilah mode ---------- */
export function BilahMode() {
  const [mode, setMode] = useState<"lapangan" | "analisis">("lapangan");
  return (
    <div className="at-mode" role="group" aria-label="Mode peta">
      <button type="button" aria-pressed={mode === "lapangan"} onClick={() => setMode("lapangan")}>
        Lapangan<small>desa, sekolah, masjid</small>
      </button>
      <button type="button" aria-pressed={mode === "analisis"} onClick={() => setMode("analisis")}>
        Analisis<small>rute jalan dan kawasan</small>
      </button>
    </div>
  );
}

function Perbesar() {
  return (
    <div className="at-kartu flex flex-col overflow-hidden">
      <button type="button" className="at-tombol at-tombol--senyap at-tombol--ikon" aria-label="Perbesar peta">
        <IkonTambah />
      </button>
      <span className="h-px bg-tepi" />
      <button type="button" className="at-tombol at-tombol--senyap at-tombol--ikon" aria-label="Perkecil peta">
        <IkonKurang />
      </button>
    </div>
  );
}

/* ---------- Layar lebar ---------- */
export function PetaLebar() {
  return (
    <div className="at-layar" style={{ minWidth: 1240, height: 1110 }} data-testid="peta-lebar">
      <Kepala />
      <div className="relative min-h-0 flex-1">
        <PetaStatis className="absolute inset-0 h-full w-full" viewBox="150 60 1000 700" />
        <aside className="absolute bottom-3 left-3 top-3 flex w-[384px] flex-col gap-3 overflow-y-auto pr-1">
          <PanelRingkasan />
          <PanelPeringatan />
          <PanelTampilan />
        </aside>
        <div className="absolute right-3 top-3">
          <Perbesar />
        </div>
        <div className="absolute bottom-3 right-3 w-[300px]" id="legenda">
          <Legenda />
        </div>
        <div className="absolute bottom-3" style={{ left: "calc(50% + 42px)", transform: "translateX(-50%)" }}>
          <BilahMode />
        </div>
      </div>
    </div>
  );
}

/* ---------- Ponsel 390px ---------- */
export function PetaPonsel() {
  return (
    <div className="at-layar" style={{ width: 390, height: 844 }} data-testid="peta-ponsel">
      <Kepala ringkas />
      <div className="relative min-h-0 flex-1">
        <PetaStatis className="absolute inset-0 h-full w-full" viewBox="480 180 420 320" />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-2">
          <button type="button" className="at-tombol at-tombol--garis" style={{ padding: "0 12px" }}>
            Arti tanda <IkonTurun />
          </button>
          <button type="button" className="at-tombol at-tombol--garis" style={{ padding: "0 12px" }}>
            <IkonLapisan /> Tampilan peta
          </button>
        </div>
        <div className="absolute right-2 top-2">
          <Perbesar />
        </div>
        <div className="absolute inset-x-0 bottom-2 flex justify-center">
          <BilahMode />
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto border-t border-tepi bg-latar p-2" aria-label="Peringatan dini">
        {KABUPATEN.map((k) => (
          <div key={k} className="min-w-[168px]">
            <KartuPeringatan kabupaten={k} />
          </div>
        ))}
      </div>
      <section className="rounded-t-2xl border-t border-tepi bg-kertas px-3 pb-3 pt-2" aria-label="Ringkasan">
        <span className="mx-auto block h-1 w-10 rounded-full bg-tepi" aria-hidden="true" />
        <p className="my-2 text-center text-[14px] text-abu">Daftar lengkap: — desa, — jalan/jembatan</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {RINGKASAN.map((l) => (
            <div key={l} className="min-w-[104px] flex-1">
              <UbinAngka label={l} />
            </div>
          ))}
        </div>
        <h2 className="mb-0 mt-2 text-[14px] font-semibold text-abu">Paling perlu didatangi</h2>
        <ol className="m-0 list-none p-0">
          <ButirPrioritas nomor={1} kabupaten="Aceh Tengah" status="terputus" ringkas />
        </ol>
      </section>
    </div>
  );
}
