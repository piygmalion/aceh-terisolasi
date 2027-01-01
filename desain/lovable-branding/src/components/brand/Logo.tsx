/** Tanda merek: punggung dataran tinggi di atas garis jalan yang terputus. */
export function Tanda({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <rect width="40" height="40" rx="9" fill="var(--at-tanda-isi)" />
      <g
        fill="none"
        stroke="var(--at-tanda-garis)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 22l8-10 5 6 5-7 8 11" />
        <path d="M7 29h10M23 29h10" />
      </g>
    </svg>
  );
}

/** Wordmark serif; warna mengikuti teks induk. */
export function Wordmark({ ukuran = 28 }: { ukuran?: number }) {
  return (
    <span className="at-serif whitespace-nowrap" style={{ fontSize: ukuran }}>
      Aceh <i>Terisolasi</i>
    </span>
  );
}

/** Varian A: tanda + wordmark mendatar. */
export function LogoMendatar({ ukuran = 30 }: { ukuran?: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <Tanda size={Math.round(ukuran * 1.35)} />
      <Wordmark ukuran={ukuran} />
    </span>
  );
}

/** Varian C: wordmark dengan garis bawah yang terputus. */
export function LogoGarisPutus({ ukuran = 30 }: { ukuran?: number }) {
  return (
    <span className="inline-flex flex-col gap-1.5">
      <span className="at-serif whitespace-nowrap" style={{ fontSize: ukuran }}>
        Aceh Terisolasi
      </span>
      <span className="flex gap-[14%]" aria-hidden="true">
        <span className="h-[3px] flex-[3] rounded-full bg-current" />
        <span className="h-[3px] flex-[5] rounded-full bg-current" />
      </span>
    </span>
  );
}
