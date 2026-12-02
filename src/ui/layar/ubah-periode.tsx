'use client';

import { useState } from 'react';
import { ubahPeriode, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { formatTanggal } from '../format';
import { apakahLangkahIsi, batasLangkah, galatSemuaLangkah, isiUntukUbah, keInput, type IsiForm } from '../isi-periode';
import { gantiLayar, useLangkah } from '../navigasi';
import { pratinjauUbahPeriode } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, RingkasanAlokasi } from './periode-form';

const LANGKAH = ['uang', 'tagihan', 'amplop', 'nabung', 'cek'] as const;
const ALUR = 'Ubah periode ini';

/**
 * Ubah susunan periode yang sedang berjalan: uang masuk, tanggal, tagihan, amplop, dan nabung.
 * Catatan belanja dan celengan tidak disentuh; jatah dihitung ulang dari susunan baru.
 */
export function LayarUbahPeriode({ periode }: { periode: Periode }) {
  const d = useData();
  const [isi, setIsi] = useState<IsiForm>(() => isiUntukUbah(periode));
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const hasilInput = keInput(isi);
  const pratinjau = hasilInput.ok
    ? pratinjauUbahPeriode(d.data, periode.id, hasilInput.input, d.hariIni)
    : { ok: false as const, pesan: hasilInput.pesan, alokasi: null };
  const galatLangkah = galatSemuaLangkah(isi, pratinjau);
  const batas = batasLangkah(LANGKAH, galatLangkah);
  const [langkah, setLangkah] = useLangkah('ubah-periode', LANGKAH, batas);

  const pindah = (l: (typeof LANGKAH)[number]) => {
    setGalat(null);
    setLangkah(l);
  };

  async function simpan() {
    if (!hasilInput.ok) return;
    const hasil = ubahPeriode(d.data, periode.id, hasilInput.input, d.meta());
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ periode: [hasil.nilai.periode], transaksi: hasil.nilai.transaksi });
      gantiLayar('hari-ini');
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  const atas = <TautanKembali label="Batal" />;

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    const tanggal = pratinjau.tanggalJatah ?? hasilInput.input.mulai;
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
        sisaDibawa={pratinjau.sisaDibawa}
        kurangDibawa={pratinjau.kurangDibawa}
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Simpan perubahan"
        pengantar="Catatan belanja dan celengan tetap seperti semula."
        labelJatah={tanggal === d.hariIni ? 'Jatah hari ini jadi' : `Jatah ${formatTanggal(tanggal, d.hariIni)} jadi`}
        keteranganJatah={`Dihitung dari uang harian yang tersisa dibagi sisa hari sampai ${formatTanggal(pratinjau.alokasi.akhir, d.hariIni)}.`}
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
      pengantar="Ubah uang masuk, tanggal, tagihan, atau amplop. Catatan belanja tetap aman, dan jatah dihitung ulang mulai hari ini."
      langkah={langkahIsi}
      urutan={LANGKAH}
      onPindah={pindah}
      bolehSampai={batas}
      galat={galatLangkah[langkahIsi]}
      isi={isi}
      setIsi={setIsi}
      pratinjau={pratinjau}
      labelCek="Cek perubahannya"
    />
  );
}
