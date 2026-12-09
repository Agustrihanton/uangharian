'use client';

import type { ReactNode } from 'react';
import type { TombolKeypad } from '../keypad-nilai';
import { useLayarPendek } from '../layar-pendek';
import { AngkaRupiah } from './angka';
import { Keypad } from './keypad';

/**
 * Angka yang sedang diketik, keypad, dan tombol simpan dalam satu blok seperti kalkulator. Di layar yang
 * cukup tinggi blok ini menempel di bawah lembar (`.papan-nominal` di globals.css), jadi angka dan keypad
 * selalu terlihat tanpa menggulir; isian lain bergulir di atasnya.
 */
export function PapanNominal({
  nominal,
  info,
  onTekan,
  children,
}: {
  nominal: number;
  /** Satu baris di bawah angka, misalnya sisa jatah sesudah belanja ini. Tempatnya selalu disediakan supaya keypad tidak bergeser. */
  info?: ReactNode;
  onTekan: (tombol: TombolKeypad) => void;
  /** Pesan galat dan tombol aksi di bawah keypad. */
  children: ReactNode;
}) {
  const pendek = useLayarPendek();
  return (
    <div className="papan-nominal -mx-4 mt-4 border-t border-garis bg-permukaan px-4 pt-3 pb-1">
      <p className="text-center" aria-live="polite">
        <AngkaRupiah nilai={nominal} ukuran="keypad" redup={nominal === 0} />
      </p>
      <div className="mt-1 flex min-h-5 items-center justify-center text-center text-sm leading-tight" aria-live="polite">
        {info}
      </div>
      <div className="mt-2">
        <Keypad onTekan={onTekan} ringkas={pendek} />
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
