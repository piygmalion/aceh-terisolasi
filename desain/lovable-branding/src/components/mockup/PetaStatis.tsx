import {
  TandaDesa,
  TandaFasilitas,
  TandaJalan,
  TandaKelompok,
  TandaLaporan,
  TandaMedsos,
  type StatusJalan,
} from "@/components/brand/Ikon";

type Titik =
  | { j: "desa" | "jalan" | "kelompok"; s: StatusJalan; x: number; y: number }
  | { j: "fasilitas" | "laporan" | "medsos"; x: number; y: number };

// Letak tanda hanya contoh tata letak, bukan data lapangan.
const TITIK: Titik[] = [
  { j: "kelompok", s: "terputus", x: 600, y: 250 },
  { j: "kelompok", s: "terputus", x: 690, y: 300 },
  { j: "kelompok", s: "terbatas", x: 640, y: 380 },
  { j: "desa", s: "terputus", x: 560, y: 330 },
  { j: "desa", s: "belum", x: 760, y: 250 },
  { j: "desa", s: "pulih", x: 730, y: 420 },
  { j: "desa", s: "terbatas", x: 820, y: 360 },
  { j: "jalan", s: "terputus", x: 660, y: 215 },
  { j: "jalan", s: "terbatas", x: 520, y: 290 },
  { j: "jalan", s: "terbatas", x: 790, y: 470 },
  { j: "jalan", s: "terputus", x: 860, y: 560 },
  { j: "jalan", s: "belum", x: 930, y: 640 },
  { j: "laporan", x: 585, y: 395 },
  { j: "medsos", x: 705, y: 355 },
  { j: "fasilitas", x: 620, y: 310 },
  { j: "fasilitas", x: 775, y: 305 },
];

function Tanda({ t }: { t: Titik }) {
  switch (t.j) {
    case "desa":
      return <TandaDesa status={t.s} size={30} x={t.x - 13} y={t.y - 30} />;
    case "jalan":
      return <TandaJalan status={t.s} size={26} x={t.x - 13} y={t.y - 13} />;
    case "kelompok":
      return <TandaKelompok status={t.s} size={36} x={t.x - 18} y={t.y - 18} />;
    case "fasilitas":
      return <TandaFasilitas size={20} x={t.x - 10} y={t.y - 10} />;
    case "laporan":
      return <TandaLaporan size={26} x={t.x - 13} y={t.y - 13} />;
    case "medsos":
      return <TandaMedsos size={26} x={t.x - 13} y={t.y - 13} />;
  }
}

const NAMA: Array<[string, number, number]> = [
  ["BENER MERIAH", 700, 170],
  ["ACEH TENGAH", 610, 545],
  ["GAYO LUES", 800, 610],
  ["ACEH TENGGARA", 1010, 720],
];

/** Latar peta statis dari SVG sebaris: tanpa pustaka peta dan tanpa unduhan ubin. */
export function PetaStatis({
  viewBox = "0 0 1200 800",
  className = "",
  tanda = true,
}: {
  viewBox?: string;
  className?: string;
  tanda?: boolean;
}) {
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label="Peta statis contoh. Letak tanda bukan data lapangan."
    >
      <rect x="-400" y="-400" width="2000" height="1600" fill="var(--at-peta-latar)" />
      <g fill="none" stroke="var(--at-peta-kontur)" strokeWidth="1.6">
        <path d="M140 120c120-60 260-40 330 30s60 170-40 220-250 30-320-50-70-160 30-200z" />
        <path d="M210 170c80-36 170-22 216 24s40 110-26 142-162 20-208-32-46-104 18-134z" />
        <path d="M560 90c150-50 330-10 400 80s20 210-110 250-300 0-370-90-40-200 80-240z" />
        <path d="M620 150c100-34 220-6 268 54s14 140-74 168-200 0-248-60-26-134 54-162z" />
        <path d="M680 520c110-50 260-30 330 40s50 160-50 200-250 20-320-50-60-150 40-190z" />
        <path d="M740 570c70-30 164-18 208 26s32 100-32 126-158 12-202-32-38-94 26-120z" />
        <path d="M120 520c90-40 220-30 280 30s40 150-50 180-220 10-270-50-40-130 40-160z" />
        <path d="M980 300c80-30 180-10 220 50s10 130-70 150-180-10-210-70 0-110 60-130z" />
      </g>
      <g fill="none" stroke="var(--at-peta-air)" strokeLinecap="round">
        <path d="M-20 360c120 10 200 60 300 40s150-70 250-60" strokeWidth="6" />
        <path d="M900 -10c-30 110 40 190 20 290s-90 150-70 260 110 170 130 270" strokeWidth="6" />
      </g>
      <ellipse cx="470" cy="300" rx="78" ry="24" transform="rotate(-14 470 300)" fill="var(--at-peta-air)" />
      <g fill="none" stroke="var(--at-abu)" strokeWidth="1.4" strokeDasharray="7 7" opacity="0.6">
        <path d="M380 60c60 90 180 110 300 150s230 20 340 -40" />
        <path d="M560 500c90 -20 180 10 260 -30s150 -60 240 -40" />
        <path d="M900 580c-10 80 30 140 20 230" />
      </g>
      <g fill="none" stroke="var(--at-peta-jalan)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M300 220c90 30 170 50 260 70s150 -10 240 20 170 100 250 190 150 170 230 260" />
        <path d="M660 215c10 60 -20 110 -20 165s60 80 150 90" />
        <path d="M560 330c-40 60 -60 120 -110 170s-140 80 -230 110" />
        <path d="M820 360c70 -30 150 -40 240 -30" />
      </g>
      <g fill="var(--at-abu)" fontSize="14" fontWeight="600" letterSpacing="2" textAnchor="middle">
        {NAMA.map(([nama, x, y]) => (
          <text key={nama} x={x} y={y}>
            {nama}
          </text>
        ))}
      </g>
      {tanda ? TITIK.map((t, i) => <Tanda key={i} t={t} />) : null}
    </svg>
  );
}
