'use client';

import { useEffect, useState } from 'react';
import { perkiraanPenyimpanan, type PerkiraanPenyimpanan } from '@/lib/db';
import { useData } from './penyedia-data';

/**
 * Perkiraan ruang penyimpanan, dibaca ulang setiap kali data berubah. `null` selama dibaca atau bila
 * browser tidak mendukungnya.
 */
export function usePenyimpanan(): PerkiraanPenyimpanan | null {
  const { data } = useData();
  const [nilai, setNilai] = useState<PerkiraanPenyimpanan | null>(null);
  useEffect(() => {
    let aktif = true;
    void perkiraanPenyimpanan().then((p) => {
      if (aktif) setNilai(p);
    });
    return () => {
      aktif = false;
    };
  }, [data]);
  return nilai;
}
