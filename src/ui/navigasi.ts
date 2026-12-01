'use client';

// Navigasi berbasis hash. Langkah wizard ikut masuk riwayat browser (`#ubah-periode/cek`) supaya
// tombol kembali Android kembali ke langkah sebelumnya, bukan membuang seluruh isian form.
import { useCallback, useSyncExternalStore } from 'react';
import { hashUntuk, langkahDariHash, layarDariHash, type Layar } from './format';

function langgan(ubah: () => void): () => void {
  window.addEventListener('hashchange', ubah);
  window.addEventListener('popstate', ubah);
  return () => {
    window.removeEventListener('hashchange', ubah);
    window.removeEventListener('popstate', ubah);
  };
}

function beriTahu(): void {
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useLayar(): Layar {
  return useSyncExternalStore(
    langgan,
    () => layarDariHash(window.location.hash),
    () => 'hari-ini' as Layar,
  );
}

/** Ganti layar tanpa menambah riwayat, misalnya setelah wizard selesai disimpan. */
export function gantiLayar(layar: Layar): void {
  window.history.replaceState(null, '', hashUntuk(layar));
  beriTahu();
}

const PENANDA = 'uangHarianLangkah';

/**
 * Langkah wizard untuk `layar`. Maju menambah satu entri riwayat; mundur lewat tombol di layar memakai
 * `history.back()` bila entri itu dibuat oleh wizard ini, supaya tombol kembali HP dan tombol di layar sama.
 */
export function useLangkah<T extends string>(layar: Layar, urutan: readonly [T, ...T[]]): [T, (berikut: T) => void] {
  const mentah = useSyncExternalStore(
    langgan,
    () => langkahDariHash(window.location.hash),
    () => null,
  );
  const langkah = (urutan as readonly string[]).includes(mentah ?? '') ? (mentah as T) : urutan[0];

  const pindah = useCallback(
    (berikut: T) => {
      const hash = berikut === urutan[0] ? hashUntuk(layar) : `${hashUntuk(layar)}/${berikut}`;
      const maju = urutan.indexOf(berikut) > urutan.indexOf(langkah);
      const state: unknown = window.history.state;
      if (maju) {
        window.history.pushState({ [PENANDA]: true }, '', hash);
      } else if (state && typeof state === 'object' && PENANDA in state) {
        window.history.back();
        return;
      } else {
        window.history.replaceState(null, '', hash);
      }
      beriTahu();
      window.scrollTo(0, 0);
    },
    [layar, urutan, langkah],
  );
  return [langkah, pindah];
}
