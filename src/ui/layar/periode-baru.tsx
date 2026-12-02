'use client';

import { useMemo, useState } from 'react';
import { buatPeriode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { apakahLangkahIsi, batasLangkah, galatSemuaLangkah, isiAwal, keInput, type IsiForm } from '../isi-periode';
import { gantiLayar, useLangkah } from '../navigasi';
import { pratinjauPeriode, type Pratinjau } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, RingkasanAlokasi } from './periode-form';

const LANGKAH = ['uang', 'tagihan', 'amplop', 'nabung', 'cek'] as const;
const ALUR = 'Atur uang sampai gajian';

/** Periode pertama (atau periode baru bila tidak ada periode aktif). */
export function LayarPeriodeBaru() {
  const d = useData();
  const [isi, setIsi] = useState<IsiForm>(() => isiAwal(d.hariIni));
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
  const galatLangkah = galatSemuaLangkah(isi, pratinjau);
  const batas = batasLangkah(LANGKAH, galatLangkah);
  const [langkah, setLangkah] = useLangkah('periode-baru', LANGKAH, batas);

  const pindah = (l: (typeof LANGKAH)[number]) => {
    setGalat(null);
    setLangkah(l);
  };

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

  const atas = <TautanKembali label="Batal" />;

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    return (
      <RingkasanAlokasi
        atas={atas}
        alur={ALUR}
        urutan={LANGKAH}
        aktif="cek"
        onPindah={pindah}
        bolehSampai={batas}
        input={hasilInput.input}
        alokasi={pratinjau.alokasi}
        jatahAwal={pratinjau.jatahAwal}
        sisaDibawa={0}
        kurangDibawa={0}
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Simpan dan mulai"
        onSimpan={simpan}
        onUbah={() => pindah('nabung')}
      />
    );
  }

  const langkahIsi = apakahLangkahIsi(langkah) ? langkah : 'uang';
  return (
    <FormPeriode
      atas={atas}
      alur={ALUR}
      pengantar="Isi sekali di awal periode, empat langkah singkat. Jatah per hari langsung terlihat sambil mengisi."
      langkah={langkahIsi}
      urutan={LANGKAH}
      onPindah={pindah}
      bolehSampai={batas}
      galat={galatLangkah[langkahIsi]}
      isi={isi}
      setIsi={setIsi}
      pratinjau={pratinjau}
      periodeLalu={periodeLalu}
      labelCek="Cek rinciannya"
    />
  );
}
