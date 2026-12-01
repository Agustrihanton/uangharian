import type { ReactNode } from 'react';

/** Bulatan bertitik: penanda uang yang sudah aman tersisih. */
export function IkonSisih({ className = 'size-5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Keranjang belanja: penanda belanja yang melebihi jatah, tanpa tanda seru atau segitiga peringatan. */
export function IkonLebih({ className = 'size-5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z" />
      <path d="M9 9l2-5M15 9l-2-5" />
    </svg>
  );
}

/**
 * Kotak keadaan hari: hijau untuk uang yang masuk celengan, lila untuk belanja yang melebihi jatah.
 * Ikon dan kalimat ikut membawa arti, jadi tidak bergantung pada warna saja (DESIGN.md, Palet).
 */
export function KotakStatus({ jenis, children, className = '' }: { jenis: 'sisih' | 'lebih'; children: ReactNode; className?: string }) {
  const sisih = jenis === 'sisih';
  return (
    <div className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${sisih ? 'bg-sisih' : 'bg-lebih'} ${className}`}>
      <span className={`mt-0.5 shrink-0 ${sisih ? 'text-sisih-kuat' : 'text-lebih-kuat'}`}>{sisih ? <IkonSisih /> : <IkonLebih />}</span>
      <div className="min-w-0 leading-snug">{children}</div>
    </div>
  );
}
