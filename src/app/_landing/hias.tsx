import type { ReactNode } from 'react';

/**
 * Hiasan landing page (DESIGN.md, Motif identitas). Semuanya dekoratif: tidak membawa arti warna,
 * jadi hanya memakai `pipi`, `redup`, dan `di-malam`. Ilustrasi berwarna ada di `@/ui/komponen/ilustrasi`.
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

/** Label kecil di atas judul seksi: menyebut topik seksi supaya halaman mudah dipindai. */
export function LabelSeksi({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`mb-3 flex items-center gap-2 text-sm font-extrabold tracking-[0.08em] text-redup uppercase ${className}`}>
      <span aria-hidden="true" className="h-1.5 w-6 rounded-full bg-pipi" />
      {children}
    </p>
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
