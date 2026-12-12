'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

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

/**
 * Teks keadaan yang bergulir selama menunggu jawaban (audit bisa 5 sampai 15 detik), berhenti di teks terakhir.
 * Hanya teks yang berganti, tanpa gerakan, jadi aman untuk kurangi gerakan.
 */
export function useTahapMenunggu(aktif: boolean, daftar: readonly string[], jedaMs = 2_500): string {
  const [indeks, setIndeks] = useState(0);
  useEffect(() => {
    setIndeks(0);
    if (!aktif) return;
    const id = window.setInterval(() => setIndeks((i) => Math.min(i + 1, daftar.length - 1)), jedaMs);
    return () => window.clearInterval(id);
  }, [aktif, daftar.length, jedaMs]);
  return daftar[indeks] ?? '';
}
