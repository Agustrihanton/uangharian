'use client';

import { useEffect } from 'react';
import { useData } from '../data/penyedia-data';
import { URL_DUKUNGAN } from '../dukungan';
import { TOMBOL_KEDUA, TOMBOL_TEKS } from '../komponen/gaya';
import { Ilustrasi } from '../komponen/ilustrasi';
import { Lembar } from '../komponen/lembar';

/**
 * Terima kasih sekali seumur pemakaian, sesudah tutup hari ke-3 (BRIEF P23), dengan tautan traktir cendol.
 * Nadanya menawarkan, tidak meminta. Ditandai sudah tampil saat dibuka, jadi menutupnya dengan cara apa
 * pun tidak memunculkannya lagi.
 */
export function LembarDukungan({ onTutup }: { onTutup: () => void }) {
  const { ubahAtur } = useData();

  useEffect(() => {
    void ubahAtur({ sudahAjakDukungan: true });
  }, [ubahAtur]);

  return (
    <Lembar judul="Terima kasih sudah rutin tutup hari" onTutup={onTutup}>
      <div className="flex items-start gap-3">
        <Ilustrasi nama="kado" ukuran={48} className="shrink-0" />
        <p className="leading-relaxed">
          Uang Harian gratis dan tanpa iklan. Kalau bermanfaat, boleh traktir cendol untuk pembuatnya lewat Trakteer.
        </p>
      </div>
      <div className="mt-5 grid gap-2">
        <a href={URL_DUKUNGAN} target="_blank" rel="noopener noreferrer" className={TOMBOL_KEDUA} onClick={onTutup}>
          Traktir cendol
        </a>
      </div>
      <div className="mt-3 flex justify-center">
        <button type="button" className={TOMBOL_TEKS} onClick={onTutup}>
          Tutup
        </button>
      </div>
    </Lembar>
  );
}
