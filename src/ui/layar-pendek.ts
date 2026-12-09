'use client';

import { useSyncExternalStore } from 'react';

/**
 * Layar yang tingginya tidak cukup untuk lembar bernominal utuh (kira-kira di bawah 760px, misalnya HP
 * 360×640). Batasnya harus sama dengan `@media (max-height: 47.4rem)` untuk `.lembar` di globals.css.
 */
const KUERI = '(max-height: 47.4rem)';

function langgan(ubah: () => void): () => void {
  const mq = window.matchMedia(KUERI);
  mq.addEventListener('change', ubah);
  return () => mq.removeEventListener('change', ubah);
}

/** `true` di layar pendek: lembar bernominal merapat (label disembunyikan, keypad 48px) supaya isiannya tidak tertutup keypad. */
export function useLayarPendek(): boolean {
  return useSyncExternalStore(
    langgan,
    () => window.matchMedia(KUERI).matches,
    () => false,
  );
}
