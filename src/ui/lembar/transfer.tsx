'use client';

import { useState } from 'react';
import { formatRupiah, saldoCelengan, tandaiTransfer } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { AngkaRupiah } from '../komponen/angka';
import { KETERANGAN, TOMBOL_UTAMA } from '../komponen/gaya';
import { Keypad, tanganiKeyboard } from '../komponen/keypad';
import { Lembar } from '../komponen/lembar';
import { nominalDariTeks, tekanKeypad, teksDariNominal, type TombolKeypad } from '../keypad-nilai';

/** Tandai uang celengan yang sudah ditransfer sendiri ke rekening bank. Nominal awal = semua yang belum. */
export function LembarTransfer({ onTutup }: { onTutup: () => void }) {
  const d = useData();
  const saldo = saldoCelengan(d.data.periode, d.data.transaksi);
  const [teks, setTeks] = useState(() => teksDariNominal(Math.max(saldo.belumDitransfer, 0)));
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const nominal = nominalDariTeks(teks);

  const tekan = (t: TombolKeypad) => {
    setGalat(null);
    setTeks((x) => tekanKeypad(x, t));
  };

  async function simpan() {
    const hasil = tandaiTransfer(d.data, { nominal }, d.hariIni, d.meta());
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      onTutup();
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  return (
    <Lembar
      judul="Sudah transfer ke bank"
      keterangan={`Masih di rumah ${formatRupiah(Math.max(saldo.belumDitransfer, 0))}. Ubah nominalnya bila hanya sebagian yang ditransfer.`}
      onTutup={onTutup}
      onKeyDown={(e) => tanganiKeyboard(e, tekan)}
    >
      <div>
        <p className="py-1 text-center" aria-live="polite">
          <AngkaRupiah nilai={nominal} ukuran="keypad" redup={nominal === 0} />
        </p>
        <div className="mt-3">
          <Keypad onTekan={tekan} />
        </div>
        {galat ? (
          <p role="alert" className="mt-3 rounded-xl bg-catatan px-3 py-2">
            {galat}
          </p>
        ) : null}
        <p className={`mt-3 ${KETERANGAN}`}>Aplikasi tidak memindahkan uang. Ini hanya catatan bahwa uangnya sudah ditransfer sendiri.</p>
        <div className="sticky bottom-0 -mx-4 mt-3 bg-permukaan px-4 pt-2 pb-1">
          <button type="button" className={TOMBOL_UTAMA} onClick={simpan} disabled={nominal <= 0 || menyimpan}>
            {menyimpan ? 'Menyimpan…' : nominal > 0 ? `Tandai ${formatRupiah(nominal)} sudah di bank` : 'Ketik nominalnya dulu'}
          </button>
        </div>
      </div>
    </Lembar>
  );
}
