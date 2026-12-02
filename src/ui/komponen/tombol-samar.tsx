'use client';

import { useState } from 'react';
import { useSamar } from '../data/samar';

/** Mata dicoret: aksi menyembunyikan. Ikon mengikuti kebiasaan kolom password, yaitu aksi yang akan terjadi. */
function IkonMataTutup() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12s3.5-6.5 9-6.5c1.6 0 3 .5 4.2 1.2M21 12s-3.5 6.5-9 6.5c-1.6 0-3-.5-4.2-1.2" />
      <path d="M4 20L20 4" />
    </svg>
  );
}

/** Mata terbuka: aksi menampilkan. */
function IkonMataBuka() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12s3.5-6.5 9-6.5 9 6.5 9 6.5-3.5 6.5-9 6.5S3 12 3 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

/**
 * Tombol mode sembunyikan angka (BRIEF P20). `ringkas` hanya ikon, untuk kepala lembar di samping
 * tombol Tutup; selain itu ikon dan kata, untuk kepala layar.
 */
export function TombolSamar({ ringkas = false, className = '' }: { ringkas?: boolean; className?: string }) {
  const { samar, ubahSamar } = useSamar();
  const [sibuk, setSibuk] = useState(false);
  const aksi = samar ? 'Tampilkan' : 'Sembunyikan';

  async function ganti() {
    if (sibuk) return;
    setSibuk(true);
    try {
      await ubahSamar(!samar);
    } catch {
      // Gagal tersimpan: tampilan tidak berubah, pengguna bisa menekan lagi.
    } finally {
      setSibuk(false);
    }
  }

  const ikon = samar ? <IkonMataBuka /> : <IkonMataTutup />;
  if (ringkas) {
    return (
      <button
        type="button"
        onClick={ganti}
        disabled={sibuk}
        aria-label={`${aksi} angka`}
        className={`transisi-tekan inline-flex size-11 shrink-0 items-center justify-center rounded-full text-tinta hover:bg-sorot active:bg-sorot disabled:opacity-40 ${className}`}
      >
        {ikon}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={ganti}
      disabled={sibuk}
      className={`transisi-tekan inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold text-tinta hover:bg-sorot active:bg-sorot disabled:opacity-40 ${className}`}
    >
      {ikon}
      {/* Di HP sempit (di bawah 400px) hanya ikon supaya judul layar tidak patah; namanya tetap terbaca pembaca layar. */}
      <span className="max-[400px]:sr-only">{aksi}</span>
      <span className="sr-only"> angka</span>
    </button>
  );
}
