'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { DataAnggaran, Meta, Periode, Tanggal, Transaksi } from '@/lib/anggaran';
import {
  ambilPengaturan,
  muatData,
  siapkanPenyimpanan,
  simpanData,
  ubahPengaturan,
  type Pengaturan,
} from '@/lib/db';
import { buatMeta, sekarang } from './waktu';

export type TahapMuat = { tahap: 'memuat' } | { tahap: 'galat'; pesan: string } | { tahap: 'siap' };

export interface NilaiData {
  data: DataAnggaran;
  pengaturan: Pengaturan;
  /** Periode berstatus aktif, atau `null` bila belum ada. */
  periode: Periode | null;
  hariIni: Tanggal;
  jam: string;
  persisten: boolean;
  /** Simpan record hasil fungsi mesin hitung (atomik), lalu muat ulang data. Melempar galat bila gagal. */
  simpan: (perubahan: { periode?: Periode[]; transaksi?: Transaksi[] }) => Promise<void>;
  ubahAtur: (perubahan: Partial<Pengaturan>) => Promise<void>;
  muatUlang: () => Promise<void>;
  meta: () => Meta;
}

const KonteksData = createContext<NilaiData | null>(null);

export function useData(): NilaiData {
  const nilai = useContext(KonteksData);
  if (!nilai) throw new Error('useData harus dipakai di dalam PenyediaData.');
  return nilai;
}

function pesanGalat(galat: unknown): string {
  return galat instanceof Error && galat.message ? galat.message : 'Penyimpanan di HP ini tidak bisa dibuka.';
}

export function PenyediaData({
  children,
  tampilanMuat,
}: {
  children: ReactNode;
  /** Dirender selama memuat atau saat galat; `children` hanya dirender saat data siap. */
  tampilanMuat: (tahap: Exclude<TahapMuat, { tahap: 'siap' }>, cobaLagi: () => void) => ReactNode;
}) {
  const [tahap, setTahap] = useState<TahapMuat>({ tahap: 'memuat' });
  const [data, setData] = useState<DataAnggaran>({ periode: [], transaksi: [] });
  const [pengaturan, setPengaturan] = useState<Pengaturan | null>(null);
  const [persisten, setPersisten] = useState(false);
  const [waktu, setWaktu] = useState(() => sekarang());
  const sudahSiap = useRef(false);

  const muatUlang = useCallback(async () => {
    const [dataBaru, aturBaru] = await Promise.all([muatData(), ambilPengaturan()]);
    setData(dataBaru);
    setPengaturan(aturBaru);
  }, []);

  const bukaPertama = useCallback(async () => {
    setTahap({ tahap: 'memuat' });
    try {
      const w = sekarang();
      setWaktu(w);
      if (!sudahSiap.current) {
        setPersisten(await siapkanPenyimpanan(w.hariIni));
        sudahSiap.current = true;
      }
      await muatUlang();
      setTahap({ tahap: 'siap' });
    } catch (galat) {
      setTahap({ tahap: 'galat', pesan: pesanGalat(galat) });
    }
  }, [muatUlang]);

  useEffect(() => {
    void bukaPertama();
  }, [bukaPertama]);

  // HP yang dibiarkan terbuka melewati tengah malam atau jam 19.00 tetap memakai tanggal yang benar.
  useEffect(() => {
    const perbarui = () => {
      const w = sekarang();
      setWaktu((lama) => (lama.hariIni === w.hariIni && lama.jam === w.jam ? lama : w));
    };
    const saatTerlihat = () => {
      if (document.visibilityState === 'visible') perbarui();
    };
    document.addEventListener('visibilitychange', saatTerlihat);
    window.addEventListener('focus', perbarui);
    const jeda = window.setInterval(perbarui, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', saatTerlihat);
      window.removeEventListener('focus', perbarui);
      window.clearInterval(jeda);
    };
  }, []);

  const simpan = useCallback<NilaiData['simpan']>(
    async (perubahan) => {
      await simpanData(perubahan);
      await muatUlang();
    },
    [muatUlang],
  );

  const ubahAtur = useCallback<NilaiData['ubahAtur']>(
    async (perubahan) => {
      await ubahPengaturan(perubahan);
      setPengaturan(await ambilPengaturan());
    },
    [],
  );

  const nilai = useMemo<NilaiData | null>(() => {
    if (!pengaturan) return null;
    return {
      data,
      pengaturan,
      periode: data.periode.find((p) => p.status === 'aktif') ?? null,
      hariIni: waktu.hariIni,
      jam: waktu.jam,
      persisten,
      simpan,
      ubahAtur,
      muatUlang,
      meta: buatMeta,
    };
  }, [data, pengaturan, waktu, persisten, simpan, ubahAtur, muatUlang]);

  if (tahap.tahap !== 'siap' || !nilai) {
    const tampil: Exclude<TahapMuat, { tahap: 'siap' }> = tahap.tahap === 'galat' ? tahap : { tahap: 'memuat' };
    return <>{tampilanMuat(tampil, () => void bukaPertama())}</>;
  }
  return <KonteksData.Provider value={nilai}>{children}</KonteksData.Provider>;
}
