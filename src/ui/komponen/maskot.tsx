/**
 * Maskot celengan babi (SVG inline, tanpa file gambar). Warna tetap, bukan token, supaya tokohnya
 * sama di tema terang dan gelap. Selalu dekoratif kecuali `label` diisi.
 */
export function MaskotCelengan({
  className = '',
  label,
  koin = true,
  hidup = false,
  sasaranKoin = false,
}: {
  className?: string;
  label?: string;
  koin?: boolean;
  /** Koin berulang kali masuk celengan dan kilau berkedip (berhenti bila pengguna memilih kurangi gerakan). */
  hidup?: boolean;
  /** Tandai badan dan celah untuk `KoinTerbang` (`data-koin-celengan`, `data-koin-tujuan`). */
  sasaranKoin?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 220 190"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-koin-celengan={sasaranKoin ? '' : undefined}
    >
      <ellipse cx="108" cy="178" rx="70" ry="7" fill="#3d2342" opacity="0.08" />
      {koin ? (
        <g className={hidup ? 'maskot-koin-loop' : 'maskot-koin'}>
          <circle cx="104" cy="26" r="17" fill="#ffd66b" />
          <circle cx="104" cy="26" r="11.5" fill="none" stroke="#e9b23f" strokeWidth="3" />
          <path d="M104 32c-5.5-3.6-8.5-6.6-8.5-10a4.3 4.3 0 0 1 8.5-1.2 4.3 4.3 0 0 1 8.5 1.2c0 3.4-3 6.4-8.5 10z" fill="#e0618f" />
        </g>
      ) : null}
      {/* kaki */}
      <rect x="52" y="138" width="22" height="32" rx="10" fill="#f08bb0" />
      <rect x="82" y="144" width="22" height="28" rx="10" fill="#f6a2c0" />
      <rect x="122" y="144" width="22" height="28" rx="10" fill="#f6a2c0" />
      <rect x="150" y="138" width="22" height="32" rx="10" fill="#f08bb0" />
      {/* ekor keriting */}
      <path d="M33 104c-12-2-14 12-4 13 9 1 8-12-1-9" fill="none" stroke="#f08bb0" strokeWidth="5" strokeLinecap="round" />
      {/* badan */}
      <ellipse cx="108" cy="108" rx="76" ry="60" fill="#ffb8cd" />
      <ellipse cx="96" cy="88" rx="40" ry="22" fill="#ffd0de" opacity="0.7" />
      {/* telinga */}
      <path d="M62 62c-6-20 4-32 14-30 8 2 12 14 10 24z" fill="#f08bb0" />
      <path d="M128 54c4-20 18-28 26-22 7 6 4 18-4 26z" fill="#f08bb0" />
      <path d="M67 58c-3-11 2-18 8-17 4 1 6 8 5 13z" fill="#ffd0de" />
      {/* celah koin */}
      <rect x="86" y="50" width="36" height="8" rx="4" fill="#d4608b" data-koin-tujuan={sasaranKoin ? '' : undefined} />
      {/* moncong */}
      <ellipse cx="176" cy="112" rx="22" ry="18" fill="#ff9fbe" />
      <ellipse cx="170" cy="111" rx="3.6" ry="5" fill="#c74f7c" />
      <ellipse cx="183" cy="111" rx="3.6" ry="5" fill="#c74f7c" />
      {/* mata dan pipi */}
      <circle cx="146" cy="92" r="6" fill="#3d2342" />
      <circle cx="148" cy="90" r="2" fill="#ffffff" />
      <ellipse cx="150" cy="118" rx="11" ry="7" fill="#ff7fa6" opacity="0.55" />
      <path d="M140 128q8 7 16 0" fill="none" stroke="#3d2342" strokeWidth="3" strokeLinecap="round" />
      {/* kilau */}
      <path className={hidup ? 'maskot-kilau' : undefined} d="M30 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd66b" />
      <path className={hidup ? 'maskot-kilau-2' : undefined} d="M192 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ff9fbe" />
    </svg>
  );
}
