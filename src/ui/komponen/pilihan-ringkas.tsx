'use client';

import type { ReactNode } from 'react';

export interface ButirRingkas<K extends string> {
  kunci: K;
  /** Label kecil di atas nilai, misalnya "Dari". */
  judul: string;
  /** Pilihan yang sekarang berlaku, misalnya "Uang harian". */
  nilai: ReactNode;
}

/**
 * Pilihan yang jarang diganti diringkas jadi satu baris tombol berisi nilai sekarang, mirip kolom pilihan
 * (select). Menekan satu tombol membuka popup daftar pilihannya (`LembarPilihan`, dirender pemanggil).
 * Alasan: tiga kelompok chip yang selalu terbuka mendorong keypad keluar layar di HP kecil.
 */
export function PilihanRingkas<K extends string>({
  butir,
  terbuka,
  onBuka,
}: {
  butir: readonly ButirRingkas<K>[];
  /** Tombol yang popupnya sedang terbuka, diberi latar `sorot`. */
  terbuka: K | null;
  onBuka: (kunci: K) => void;
}) {
  return (
    // Lebar mengikuti isi lalu sisanya dibagi rata, supaya nilai pendek ("Tunai") memberi tempat ke nilai panjang.
    <div className="flex gap-2">
      {butir.map((b) => (
        <button
          key={b.kunci}
          type="button"
          aria-haspopup="dialog"
          onClick={(e) => {
            // Safari tidak memfokus tombol saat diketuk; fokus di sini supaya kembali ke tombol ini saat popup ditutup.
            e.currentTarget.focus({ preventScroll: true });
            onBuka(b.kunci);
          }}
          className={`transisi-tekan flex min-h-13 min-w-0 flex-[1_1_auto] items-center justify-between gap-1 rounded-2xl py-1.5 pr-2 pl-3 text-left active:scale-[0.98] ${
            b.kunci === terbuka ? 'bg-sorot' : 'bg-catatan hover:bg-sorot'
          }`}
        >
          <span className="min-w-0">
            <span className="block text-[0.8125rem] leading-tight text-redup">{b.judul}</span>
            <span className="block truncate text-[0.9375rem] leading-snug font-bold">{b.nilai}</span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-redup" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      ))}
    </div>
  );
}
