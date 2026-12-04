'use client';

import { useEffect } from 'react';
import { NAMA_DB } from '@/lib/db/koneksi';
import { tandaiAdaData } from '@/ui/penanda-data';

/**
 * Cadangan untuk `SKRIP_ALIHKAN` (BRIEF P26): pengguna yang sudah punya catatan sebelum penanda di
 * localStorage ada belum punya penandanya. Database dicek hanya bila memang sudah ada, lewat
 * `indexedDB.databases()`, supaya kunjungan pertama tidak membuat database kosong.
 */
export function AlihkanTerpasang() {
  useEffect(() => {
    const r = document.referrer;
    let dariSitus = false;
    try {
      dariSitus = r !== '' && new URL(r).origin === window.location.origin;
    } catch {
      // Referrer tidak terbaca: anggap dari luar.
    }
    if (dariSitus || typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return;

    let batal = false;
    void (async () => {
      const daftar = await indexedDB.databases();
      if (!daftar.some((db) => db.name === NAMA_DB)) return;
      const { semuaPeriode, tutupDb } = await import('@/lib/db');
      const ada = (await semuaPeriode()).length > 0;
      await tutupDb();
      if (!ada || batal) return;
      tandaiAdaData(true);
      window.location.replace(`/app/${window.location.hash}`);
    })().catch(() => undefined);
    return () => {
      batal = true;
    };
  }, []);
  return null;
}
