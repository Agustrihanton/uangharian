'use client';

// Navigasi berbasis hash. Langkah wizard ikut masuk riwayat browser (`#ubah-periode/cek`) supaya
// tombol kembali Android kembali ke langkah sebelumnya, bukan membuang seluruh isian form.
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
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

/** Bagian hash sesudah garis miring (`#coretan/abc` menjadi `abc`), atau `null` bila tidak ada. */
export function useBagianHash(): string | null {
  return useSyncExternalStore(
    langgan,
    () => langkahDariHash(window.location.hash),
    () => null,
  );
}

/** Ganti layar tanpa menambah riwayat, misalnya setelah wizard selesai disimpan. */
export function gantiLayar(layar: Layar): void {
  window.history.replaceState(null, '', hashUntuk(layar));
  beriTahu();
}

/** Ganti hash lengkap tanpa menambah riwayat, misalnya pindah tab Audit dan Tanya di layar Penasihat. */
export function gantiHash(hash: string): void {
  window.history.replaceState(null, '', hash);
  beriTahu();
}

const PENANDA = 'uangHarianLangkah';

/**
 * Langkah milik entri-entri riwayat wizard di belakang entri sekarang, dari yang terlama. Disimpan di
 * `history.state` setiap kali maju, jadi tetap ada setelah halaman dimuat ulang. Entri lama (`true`) dianggap kosong.
 */
function jejak(): string[] {
  const state: unknown = window.history.state;
  if (!state || typeof state !== 'object' || !(PENANDA in state)) return [];
  const nilai = (state as Record<string, unknown>)[PENANDA];
  return Array.isArray(nilai) && nilai.every((x) => typeof x === 'string') ? nilai : [];
}

/**
 * Kembali ke langkah `tujuan`. Bila entri riwayat untuk langkah itu ada di belakang, pakai `history.go`
 * supaya tombol kembali HP dan tombol di layar sama; bila tidak (misalnya wizard dibuka dari tautan
 * langsung, atau langkah itu tadi dilompati), ganti hash entri sekarang saja.
 */
function mundurKe(tujuan: string, hash: string): void {
  const j = jejak();
  const i = j.lastIndexOf(tujuan);
  if (i >= 0) {
    window.history.go(-(j.length - i));
    return;
  }
  window.history.replaceState({ [PENANDA]: j }, '', hash);
  beriTahu();
}

/**
 * Langkah wizard untuk `layar`. Maju (Lanjut, atau stepper ke langkah yang sudah boleh) menambah satu entri
 * riwayat; mundur kembali lewat riwayat. `bolehSampai` adalah indeks langkah terjauh yang isiannya sudah
 * memungkinkan: langkah di hash yang lebih jauh dari itu (misalnya setelah halaman dimuat ulang dan isian
 * hilang) dikembalikan ke sana.
 */
export function useLangkah<T extends string>(
  layar: Layar,
  urutan: readonly [T, ...T[]],
  bolehSampai: number = urutan.length - 1,
): [T, (berikut: T) => void] {
  const mentah = useSyncExternalStore(
    langgan,
    () => langkahDariHash(window.location.hash),
    () => null,
  );
  const langkah = (urutan as readonly string[]).includes(mentah ?? '') ? (mentah as T) : urutan[0];
  const hashUntukLangkah = useCallback(
    (l: T) => (l === urutan[0] ? hashUntuk(layar) : `${hashUntuk(layar)}/${l}`),
    [layar, urutan],
  );

  // Hanya saat hash berganti, bukan saat isian berubah, supaya pengguna tidak terlempar mundur sambil mengetik.
  const batasRef = useRef(bolehSampai);
  batasRef.current = bolehSampai;
  const sudahDiperiksa = useRef<string | null>(null);
  useEffect(() => {
    const hash = window.location.hash;
    // StrictMode menjalankan efek dua kali, sedangkan `history.go` baru selesai belakangan: jangan mundur dua kali.
    if (sudahDiperiksa.current === hash) return;
    sudahDiperiksa.current = hash;
    const batas = Math.max(0, Math.min(batasRef.current, urutan.length - 1));
    if (urutan.indexOf(langkah) > batas) {
      const tujuan = urutan[batas] as T;
      mundurKe(tujuan, hashUntukLangkah(tujuan));
    }
  }, [langkah, urutan, hashUntukLangkah]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [langkah]);

  const pindah = useCallback(
    (berikut: T) => {
      const dari = urutan.indexOf(langkah);
      const ke = urutan.indexOf(berikut);
      if (ke === dari || ke < 0) return;
      const hash = hashUntukLangkah(berikut);
      if (ke > dari) {
        window.history.pushState({ [PENANDA]: [...jejak(), langkah] }, '', hash);
        beriTahu();
        return;
      }
      mundurKe(berikut, hash);
    },
    [urutan, langkah, hashUntukLangkah],
  );
  return [langkah, pindah];
}
