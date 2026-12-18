import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Dasar({ children, ...p }: P & { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      {children}
    </svg>
  );
}

export const IkonVideo = (p: P) => (
  <Dasar {...p}>
    <rect x="3" y="6" width="12" height="12" rx="2" />
    <path d="m15 10 6-3v10l-6-3" />
  </Dasar>
);
export const IkonObrolan = (p: P) => (
  <Dasar {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
  </Dasar>
);
export const IkonCari = (p: P) => (
  <Dasar {...p}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4.5-4.5" />
  </Dasar>
);
export const IkonTurun = (p: P) => (
  <Dasar {...p}>
    <path d="m6 9 6 6 6-6" />
  </Dasar>
);
export const IkonTambah = (p: P) => (
  <Dasar {...p}>
    <path d="M12 5v14M5 12h14" />
  </Dasar>
);
export const IkonKurang = (p: P) => (
  <Dasar {...p}>
    <path d="M5 12h14" />
  </Dasar>
);
export const IkonPanah = (p: P) => (
  <Dasar {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Dasar>
);
export const IkonTutup = (p: P) => (
  <Dasar {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Dasar>
);
export const IkonCek = (p: P) => (
  <Dasar {...p}>
    <path d="m5 12 5 5 9-10" />
  </Dasar>
);
export const IkonLapisan = (p: P) => (
  <Dasar {...p}>
    <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />
  </Dasar>
);
export const IkonSalin = (p: P) => (
  <Dasar {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a1 1 0 0 1 1-1h10" />
  </Dasar>
);

/* ---------- Tanda peta ---------- */

export type StatusJalan = "terputus" | "terbatas" | "belum" | "pulih";

export const STATUS_JALAN: Record<
  StatusJalan,
  { label: string; ket: string; isi: string; glif: string; d: string }
> = {
  terputus: {
    label: "Terputus",
    ket: "tidak bisa dijangkau lewat darat",
    isi: "var(--at-terputus)",
    glif: "#FFFFFF",
    d: "M-3-3 3 3M3-3-3 3",
  },
  terbatas: {
    label: "Terbatas",
    ket: "masih bisa dilalui sebagian",
    isi: "var(--at-terbatas)",
    glif: "#262626",
    d: "M0-3.6V.8M0 3.6v.1",
  },
  belum: {
    label: "Belum diketahui",
    ket: "keadaan jalan belum dilaporkan",
    isi: "var(--at-belum)",
    glif: "#FFFFFF",
    d: "M-2.2-1.6a2.2 2.2 0 1 1 3.3 1.9C.4.8 0 1.2 0 1.9M0 4v.1",
  },
  pulih: {
    label: "Pulih",
    ket: "jalan sudah bisa dilalui lagi",
    isi: "var(--at-pulih)",
    glif: "#FFFFFF",
    d: "M-3.2.2-1 2.5 3.4-2.5",
  },
};

type TandaProps = { size?: number; x?: number; y?: number };

function Glif({ status, cx, cy }: { status: StatusJalan; cx: number; cy: number }) {
  const s = STATUS_JALAN[status];
  return (
    <path
      d={s.d}
      transform={`translate(${cx} ${cy})`}
      fill="none"
      stroke={s.glif}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Desa: bentuk tetes. Warna + glif menunjukkan keadaan jalan. */
export function TandaDesa({ status, size = 28, x, y }: TandaProps & { status: StatusJalan }) {
  return (
    <svg x={x} y={y} width={(size * 24) / 28} height={size} viewBox="0 0 24 28" aria-hidden="true">
      <path
        d="M12 1.5c-5.2 0-9.5 4.1-9.5 9.3 0 6.6 9.5 15.7 9.5 15.7s9.5-9.1 9.5-15.7c0-5.2-4.3-9.3-9.5-9.3z"
        fill={STATUS_JALAN[status].isi}
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
      <Glif status={status} cx={12} cy={11} />
    </svg>
  );
}

/** Jalan atau jembatan: bentuk belah ketupat. */
export function TandaJalan({ status, size = 24, x, y }: TandaProps & { status: StatusJalan }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.2 21.8 12 12 21.8 2.2 12z"
        fill={STATUS_JALAN[status].isi}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Glif status={status} cx={12} cy={12} />
    </svg>
  );
}

/** Kelompok tanda: cincin berwarna keadaan, jumlah di tengah. */
export function TandaKelompok({
  status,
  size = 32,
  x,
  y,
  isi = "—",
}: TandaProps & { status: StatusJalan; isi?: string }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="12.5" fill="#FFFFFF" stroke={STATUS_JALAN[status].isi} strokeWidth="4" />
      <text x="16" y="20.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#14242E">
        {isi}
      </text>
    </svg>
  );
}

/** Fasilitas umum: persegi biru. */
export function TandaFasilitas({ size = 22, x, y }: TandaProps) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="var(--at-fasilitas)" stroke="#FFFFFF" strokeWidth="1.6" />
      <path d="M12 7.5v9M7.5 12h9" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Laporan warga: balon bicara ungu. */
export function TandaLaporan({ size = 24, x, y }: TandaProps) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 3.5h18v12.5H11.5L6.5 21v-5H3z"
        fill="var(--at-laporan)"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M7 8h10M7 11.5h6" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Kabar medsos: segi enam sian. */
export function TandaMedsos({ size = 24, x, y }: TandaProps) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2 20.7 7v10L12 22 3.3 17V7z"
        fill="var(--at-medsos)"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.6" fill="#FFFFFF" />
      <path d="M8.2 8.8a5 5 0 0 0 0 6.4M15.8 8.8a5 5 0 0 1 0 6.4" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
