'use client';

import { useMemo, useState } from 'react';
import { buatPeriode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { gantiLayar, useLangkah } from '../navigasi';
import { pratinjauPeriode, type Pratinjau } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, isiAwal, keInput, RingkasanAlokasi, type IsiForm } from './periode-form';

const LANGKAH = ['isi', 'cek'] as const;

/** Periode pertama (atau periode baru bila tidak ada periode aktif). */
export function LayarPeriodeBaru() {
  const d = useData();
  const [isi, setIsi] = useState<IsiForm>(() => isiAwal(d.hariIni));
  const [langkah, setLangkah] = useLangkah('periode-baru', LANGKAH);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const periodeLalu = useMemo(
    () => [...d.data.periode].sort((a, b) => (a.mulai < b.mulai ? 1 : -1))[0] ?? null,
    [d.data.periode],
  );
  const hasilInput = keInput(isi);
  const pratinjau: Pratinjau = hasilInput.ok
    ? pratinjauPeriode(hasilInput.input)
    : { ok: false, pesan: hasilInput.pesan, alokasi: null };

  async function simpan() {
    if (!hasilInput.ok) return;
    const hasil = buatPeriode(hasilInput.input, d.data.periode, d.meta());
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ periode: [hasil.nilai.periode] });
      gantiLayar('hari-ini');
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    return (
      <RingkasanAlokasi
        input={hasilInput.input}
        alokasi={pratinjau.alokasi}
        jatahAwal={pratinjau.jatahAwal}
        sisaDibawa={0}
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Simpan dan mulai"
        onSimpan={simpan}
        onUbah={() => {
          setGalat(null);
          setLangkah('isi');
        }}
      />
    );
  }

  return (
    <FormPeriode
      atas={<TautanKembali />}
      judul="Atur uang sampai gajian"
      pengantar="Isi sekali di awal periode. Angka jatah per hari muncul di bawah sambil mengisi."
      isi={isi}
      setIsi={setIsi}
      pratinjau={pratinjau}
      periodeLalu={periodeLalu}
      labelLanjut="Lanjut, cek rinciannya"
      onLanjut={() => {
        setGalat(null);
        setLangkah('cek');
      }}
    />
  );
}
