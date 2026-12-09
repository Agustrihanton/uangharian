'use client';

import type { KeyboardEvent } from 'react';
import { tombolDariKey, type TombolKeypad } from '../keypad-nilai';

const BARIS: TombolKeypad[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'hapus'];

/**
 * Keypad angka besar: tombol 56px, tiga kolom, selalu di jangkauan jempol. `ringkas` untuk layar pendek:
 * tombol 48px dan jarak lebih rapat, masih di atas target sentuh 44px.
 */
export function Keypad({ onTekan, ringkas = false }: { onTekan: (tombol: TombolKeypad) => void; ringkas?: boolean }) {
  return (
    <div className={`grid grid-cols-3 ${ringkas ? 'gap-1.5' : 'gap-2'}`} role="group" aria-label="Keypad angka">
      {BARIS.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onTekan(t)}
          aria-label={t === 'hapus' ? 'Hapus satu angka' : t === '000' ? 'Tiga nol' : undefined}
          className={`transisi-tekan angka flex items-center justify-center rounded-2xl bg-catatan text-[1.5rem] font-bold text-tinta hover:bg-sorot active:scale-[0.96] active:bg-sorot ${ringkas ? 'min-h-12' : 'min-h-14'}`}
        >
          {t === 'hapus' ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
              <path d="M9 5h11v14H9l-6-7z" />
              <path d="M12.5 9.5l5 5M17.5 9.5l-5 5" />
            </svg>
          ) : (
            t
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * Pasang di pembungkus keypad supaya keyboard fisik (angka, Backspace) juga bisa mengisi nominal.
 * Ketikan di kolom teks (catatan) dibiarkan.
 */
export function tanganiKeyboard(e: KeyboardEvent, onTekan: (tombol: TombolKeypad) => void): void {
  const target = e.target;
  if (target instanceof HTMLTextAreaElement) return;
  // Chip pilihan (radio/checkbox tersembunyi) tetap meneruskan angka ke keypad; kolom teks tidak.
  if (target instanceof HTMLInputElement && target.type !== 'radio' && target.type !== 'checkbox') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tombol = tombolDariKey(e.key);
  if (!tombol) return;
  e.preventDefault();
  onTekan(tombol);
}
