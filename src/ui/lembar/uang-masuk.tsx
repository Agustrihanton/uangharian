'use client';

import { useId, useState } from 'react';
import { catatUangMasuk, formatRupiah, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { AngkaRupiah } from '../komponen/angka';
import { INPUT, KETERANGAN, KOTAK_GALAT, TOMBOL_KEDUA, TOMBOL_UTAMA } from '../komponen/gaya';
import { tanganiKeyboard } from '../komponen/keypad';
import { Lembar } from '../komponen/lembar';
import { PapanNominal } from '../komponen/papan-nominal';
import { PilihanChip } from '../komponen/pilihan';
import { nominalDariTeks, tekanKeypad, type TombolKeypad } from '../keypad-nilai';
import { useLayarPendek } from '../layar-pendek';

type Tujuan = 'harian' | 'celengan';

// Label pendek supaya kedua pilihan muat sebaris di HP 360px dan tidak tertutup blok keypad.
const OPSI_TUJUAN = [
  { nilai: 'harian', label: 'Uang harian', keterangan: 'jatah ikut naik' },
  { nilai: 'celengan', label: 'Celengan', keterangan: 'disisihkan' },
] as const;

/** Uang masuk tambahan (bonus, THR, kiriman). Ada langkah konfirmasi karena belum bisa dikoreksi. */
export function LembarUangMasuk({ periode, onTutup }: { periode: Periode; onTutup: () => void }) {
  const d = useData();
  const [teks, setTeks] = useState('');
  const [tujuan, setTujuan] = useState<Tujuan>('harian');
  const [catatan, setCatatan] = useState('');
  const [yakin, setYakin] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const idCatatan = useId();
  const pendek = useLayarPendek();
  const nominal = nominalDariTeks(teks);

  const tekan = (t: TombolKeypad) => {
    setGalat(null);
    setTeks((x) => tekanKeypad(x, t));
  };

  async function simpan() {
    const hasil = catatUangMasuk(
      d.data,
      { periodeId: periode.id, tanggal: d.hariIni, nominal, tujuan, catatan },
      d.hariIni,
      d.meta(),
    );
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      setYakin(false);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      onTutup();
    } catch {
      setGalat('Uang masuk belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  if (yakin) {
    return (
      <Lembar judul="Uang masuk lagi" keterangan="Cek sekali lagi sebelum disimpan." onTutup={onTutup}>
        <p className="text-center">
          <AngkaRupiah nilai={nominal} ukuran="keypad" />
        </p>
        <p className="mt-4">
          {tujuan === 'harian'
            ? 'Ditambahkan ke uang harian. Jatah hari ini dan hari-hari berikutnya ikut naik.'
            : 'Dimasukkan ke celengan, belum ditransfer ke bank.'}
        </p>
        {catatan.trim() ? <p className={`mt-1 ${KETERANGAN}`}>Catatan: {catatan.trim()}</p> : null}
        <p className={`mt-3 ${KETERANGAN}`}>Uang masuk belum bisa diubah atau dihapus setelah disimpan, jadi cek lagi nominalnya.</p>
        {galat ? (
          <p role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
            {galat}
          </p>
        ) : null}
        <div className="mt-5 grid gap-2">
          <button type="button" className={TOMBOL_UTAMA} onClick={simpan} disabled={menyimpan}>
            {menyimpan ? 'Menyimpan…' : `Ya, simpan ${formatRupiah(nominal)}`}
          </button>
          <button type="button" className={TOMBOL_KEDUA} onClick={() => setYakin(false)} disabled={menyimpan}>
            Kembali ubah
          </button>
        </div>
      </Lembar>
    );
  }

  return (
    <Lembar
      judul="Uang masuk lagi"
      keterangan="Bonus, THR, atau kiriman di luar gajian."
      onTutup={onTutup}
      onKeyDown={(e) => tanganiKeyboard(e, tekan)}
    >
      <div>
        <PilihanChip nama="tujuan" legend="Masuk ke mana?" opsi={OPSI_TUJUAN} dipilih={tujuan} onPilih={setTujuan} gulir />
        <div className="mt-4">
          <label htmlFor={idCatatan} className={pendek ? 'sr-only' : 'mb-2 block font-semibold'}>
            Catatan <span className="font-normal text-redup">(boleh kosong)</span>
          </label>
          <input
            id={idCatatan}
            type="text"
            value={catatan}
            maxLength={80}
            enterKeyHint="done"
            autoComplete="off"
            onChange={(e) => setCatatan(e.target.value)}
            placeholder={pendek ? 'Catatan (boleh kosong)' : 'Misalnya: kiriman dari ibu'}
            className={INPUT}
          />
        </div>
        <PapanNominal nominal={nominal} onTekan={tekan}>
          {galat ? (
            <p role="alert" className={`mb-3 ${KOTAK_GALAT}`}>
              {galat}
            </p>
          ) : null}
          <button type="button" className={TOMBOL_UTAMA} onClick={() => setYakin(true)} disabled={nominal <= 0}>
            {nominal > 0 ? 'Lanjut' : 'Ketik nominalnya dulu'}
          </button>
        </PapanNominal>
      </div>
    </Lembar>
  );
}
