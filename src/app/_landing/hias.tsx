import type { ReactNode } from 'react';

/**
 * Hiasan landing page (DESIGN.md, Motif identitas). Semuanya dekoratif: tidak membawa arti warna,
 * jadi hanya memakai `pipi`, `catatan`, dan tinta.
 */

/** Stabilo pink di bawah kata kunci judul. Ukurannya ikut besar huruf judul. */
export function Stabilo({ children, masuk = false }: { children: ReactNode; masuk?: boolean }) {
  return (
    <span className="relative inline-block">
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden="true"
        className={`absolute inset-x-[-0.04em] bottom-[0.06em] h-[0.26em] rounded-full bg-pipi/70 ${masuk ? 'stabilo-masuk' : ''}`}
      />
    </span>
  );
}

/** Label kecil di atas judul seksi: menyebut topik seksi supaya halaman panjang mudah dipindai. */
export function LabelSeksi({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`mb-3 flex items-center gap-2 text-sm font-extrabold tracking-[0.08em] text-redup uppercase ${className}`}>
      <span aria-hidden="true" className="h-1.5 w-6 rounded-full bg-pipi" />
      {children}
    </p>
  );
}

export type NamaIkon =
  | 'tabungan'
  | 'skincare'
  | 'jajan'
  | 'hadiah'
  | 'tanpa-akun'
  | 'offline'
  | 'backup'
  | 'rekening'
  | 'kalender'
  | 'label'
  | 'amplop'
  | 'gembok'
  | 'pikiran'
  | 'nota';

/** Garis ikon 24×24, gaya sama dengan ikon WhatsApp di halaman: garis 2px, ujung bulat. */
const GARIS: Record<NamaIkon, ReactNode> = {
  tabungan: (
    <>
      <ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" />
      <path d="M5.5 6.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5" />
      <path d="M5.5 11.5v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5" />
    </>
  ),
  skincare: (
    <>
      <path d="M9.5 3h5v3.5h-5z" />
      <path d="M8 9.5a2 2 0 0 1 2-3h4a2 2 0 0 1 2 3v9a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 8 18.5z" />
      <path d="M10.5 13.5h3" />
    </>
  ),
  jajan: (
    <>
      <path d="M6 8h12l-1.6 11.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8z" />
      <path d="M13 8l2-5h2.5" />
      <circle cx="10" cy="16.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="13" cy="17.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  hadiah: (
    <>
      <rect x="4" y="9" width="16" height="4" rx="1" />
      <path d="M5.5 13v6a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-6" />
      <path d="M12 9v11.5" />
      <path d="M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9c2 0 5.5-.5 5.5-1.5S13.5 5.5 12 9z" />
    </>
  ),
  'tanpa-akun': (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5.5 19.5c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" />
      <path d="M4 4l16 16" />
    </>
  ),
  offline: (
    <>
      <path d="M5 10.5a10 10 0 0 1 14 0" />
      <path d="M8.5 14a5 5 0 0 1 7 0" />
      <circle cx="12" cy="17.5" r="1" fill="currentColor" stroke="none" />
      <path d="M4 4l16 16" />
    </>
  ),
  backup: (
    <>
      <path d="M14 3H7.5A1.5 1.5 0 0 0 6 4.5v15A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V7z" />
      <path d="M14 3v4h4" />
      <path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5" />
    </>
  ),
  rekening: (
    <>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  kalender: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16M8.5 3v4M15.5 3v4" />
      <path d="M8 14h2M8 17h2M12.5 14h2" />
    </>
  ),
  label: (
    <>
      <path d="M3.5 12.5V5a1.5 1.5 0 0 1 1.5-1.5h7.5l8 8a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z" />
      <circle cx="8" cy="8" r="1.3" />
    </>
  ),
  amplop: (
    <>
      <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
      <path d="M4 7l8 6 8-6" />
    </>
  ),
  gembok: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2.5" />
    </>
  ),
  pikiran: (
    <>
      <path d="M7.5 16.5A4.5 4.5 0 0 1 6 8a5 5 0 0 1 9.5-1.5A4 4 0 0 1 19 13a3.5 3.5 0 0 1-3.5 3.5z" />
      <circle cx="7" cy="19.5" r="1.2" />
      <circle cx="4.5" cy="21.5" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  nota: (
    <>
      <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
};

/**
 * Ikon dalam ubin seperti stiker: latar `catatan`, tepi dan bibir stiker, sedikit miring.
 * `latar` diganti `permukaan` bila ubin berada di atas blok `catatan`.
 */
export function IkonStiker({
  nama,
  miring = -4,
  latar = 'bg-catatan',
  className = '',
}: {
  nama: NamaIkon;
  miring?: number;
  latar?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ rotate: `${miring}deg` }}
      className={`stiker inline-flex size-12 shrink-0 items-center justify-center rounded-2xl text-tinta ${latar} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {GARIS[nama]}
      </svg>
    </span>
  );
}

/** Bintang kecil berkedip di blok malam. Posisi tetap supaya tidak berubah tiap render. */
const BINTANG: { kiri: string; atas: string; ukuran: number; tunda: string }[] = [
  { kiri: '8%', atas: '14%', ukuran: 14, tunda: '0s' },
  { kiri: '18%', atas: '62%', ukuran: 9, tunda: '1.1s' },
  { kiri: '30%', atas: '24%', ukuran: 7, tunda: '2s' },
  { kiri: '72%', atas: '12%', ukuran: 10, tunda: '0.6s' },
  { kiri: '86%', atas: '40%', ukuran: 15, tunda: '1.6s' },
  { kiri: '80%', atas: '78%', ukuran: 8, tunda: '2.4s' },
];

export function LangitMalam() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {BINTANG.map((b) => (
        <svg
          key={`${b.kiri}-${b.atas}`}
          viewBox="0 0 24 24"
          className="gerak-bintang absolute text-di-malam/70"
          style={{ left: b.kiri, top: b.atas, width: b.ukuran, height: b.ukuran, animationDelay: b.tunda }}
        >
          <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}
