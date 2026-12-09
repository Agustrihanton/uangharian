'use client';

import type { ReactNode, RefObject } from 'react';

export interface ButirRingkas<K extends string> {
  kunci: K;
  /** Label kecil di atas nilai, misalnya "Dari". */
  judul: string;
  /** Pilihan yang sekarang berlaku, misalnya "Uang harian". */
  nilai: ReactNode;
  /** `id` panel pilihan yang dibuka tombol ini. */
  idPanel: string;
  tombolRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Pilihan yang jarang diganti diringkas jadi satu baris tombol berisi nilai sekarang. Menekan satu
 * tombol membuka panel pilihannya (dirender pemanggil di bawah baris ini); hanya satu panel terbuka.
 * Alasan: tiga kelompok chip yang selalu terbuka mendorong keypad keluar layar di HP kecil.
 */
export function PilihanRingkas<K extends string>({
  butir,
  terbuka,
  onBuka,
}: {
  butir: readonly ButirRingkas<K>[];
  terbuka: K | null;
  onBuka: (kunci: K | null) => void;
}) {
  return (
    // Lebar mengikuti isi lalu sisanya dibagi rata, supaya nilai pendek ("Tunai") memberi tempat ke nilai panjang.
    <div className="flex gap-2">
      {butir.map((b) => {
        const buka = b.kunci === terbuka;
        return (
          <button
            key={b.kunci}
            ref={b.tombolRef}
            type="button"
            aria-expanded={buka}
            aria-controls={b.idPanel}
            onClick={() => onBuka(buka ? null : b.kunci)}
            className={`transisi-tekan flex min-h-13 min-w-0 flex-[1_1_auto] items-center justify-between gap-1 rounded-2xl py-1.5 pr-2 pl-3 text-left active:scale-[0.98] ${
              buka ? 'bg-sorot' : 'bg-catatan hover:bg-sorot'
            }`}
          >
            <span className="min-w-0">
              <span className="block text-[0.8125rem] leading-tight text-redup">{b.judul}</span>
              <span className="block truncate text-[0.9375rem] leading-snug font-bold">{b.nilai}</span>
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={`transisi-putar size-4 shrink-0 text-redup ${buka ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
