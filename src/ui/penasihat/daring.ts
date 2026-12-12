'use client';

import { useSyncExternalStore } from 'react';

function langgan(ubah: () => void): () => void {
  window.addEventListener('online', ubah);
  window.addEventListener('offline', ubah);
  return () => {
    window.removeEventListener('online', ubah);
    window.removeEventListener('offline', ubah);
  };
}

/** `false` saat HP tidak tersambung ke internet; penasihat AI butuh internet, aplikasi lainnya tidak. */
export function useDaring(): boolean {
  return useSyncExternalStore(
    langgan,
    () => navigator.onLine,
    () => true,
  );
}
