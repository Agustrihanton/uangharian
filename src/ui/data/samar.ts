'use client';

import { useCallback } from 'react';
import { rupiahTampil } from '../rupiah';
import { useData } from './penyedia-data';

export interface NilaiSamar {
  /** Mode sembunyikan angka sedang aktif. */
  samar: boolean;
  /** Format nominal saldo atau jatah: disamarkan bila mode aktif. Angka yang sedang diketik jangan lewat sini. */
  rp: (nilai: number) => string;
  ubahSamar: (samar: boolean) => Promise<void>;
}

/** Mode sembunyikan angka dari pengaturan HP (BRIEF P20). */
export function useSamar(): NilaiSamar {
  const d = useData();
  const samar = d.pengaturan.sembunyikanNominal === true;
  const { ubahAtur } = d;
  const rp = useCallback((nilai: number) => rupiahTampil(nilai, samar), [samar]);
  const ubahSamar = useCallback((nilai: boolean) => ubahAtur({ sembunyikanNominal: nilai }), [ubahAtur]);
  return { samar, rp, ubahSamar };
}
