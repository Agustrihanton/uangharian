'use client';

import { useState } from 'react';
import { ubahPeriode, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { formatTanggal, hashUntuk } from '../format';
import { pratinjauUbahPeriode } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, isiUntukUbah, keInput, RingkasanAlokasi, type IsiForm } from './periode-form';

/**
 * Ubah susunan periode yang sedang berjalan: uang masuk, tanggal, tagihan, amplop, dan nabung.
 * Catatan belanja dan celengan tidak disentuh; jatah dihitung ulang dari susunan baru.
 */
export function LayarUbahPeriode({ periode }: { periode: Periode }) {
  const d = useData();
  const [isi, setIsi] = useState<IsiForm>(() => isiUntukUbah(periode));
  const [langkah, setLangkah] = useState<'isi' | 'cek'>('isi');
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const hasilInput = keInput(isi);
  const pratinjau = hasilInput.ok
    ? pratinjauUbahPeriode(d.data, periode.id, hasilInput.input, d.hariIni)
    : { ok: false as const, pesan: hasilInput.pesan, alokasi: null };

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
      window.location.hash = hashUntuk('hari-ini');
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    const tanggal = pratinjau.tanggalJatah ?? hasilInput.input.mulai;
    return (
      <RingkasanAlokasi
        input={hasilInput.input}
        alokasi={pratinjau.alokasi}
        jatahAwal={pratinjau.jatahAwal}
        sisaDibawa={pratinjau.sisaDibawa}
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Simpan perubahan"
        pengantar="Catatan belanja dan celengan tetap seperti semula."
        labelJatah={tanggal === d.hariIni ? 'Jatah hari ini jadi' : `Jatah ${formatTanggal(tanggal, d.hariIni)} jadi`}
        keteranganJatah={`Dihitung dari uang harian yang tersisa dibagi sisa hari sampai ${formatTanggal(pratinjau.alokasi.akhir, d.hariIni)}.`}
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
      judul="Ubah periode ini"
      pengantar="Ubah uang masuk, tanggal, tagihan, atau amplop. Catatan belanja tetap aman, dan jatah dihitung ulang mulai hari ini."
      isi={isi}
      setIsi={setIsi}
      pratinjau={pratinjau}
      labelLanjut="Lanjut, cek perubahannya"
      onLanjut={() => {
        setGalat(null);
        setLangkah('cek');
        window.scrollTo(0, 0);
      }}
    />
  );
}
