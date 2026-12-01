'use client';

import { useId, useMemo, useState } from 'react';
import {
  catatPengeluaran,
  formatRupiah,
  hitungJatahHari,
  hapusPengeluaran,
  saldoAmplop,
  saldoCelengan,
  ubahPengeluaran,
  type Periode,
  type Tanggal,
  type TransaksiPengeluaran,
} from '@/lib/anggaran';
import { formatTanggal } from '../format';
import { useData } from '../data/penyedia-data';
import { AngkaRupiah } from '../komponen/angka';
import { INPUT, KETERANGAN, TOMBOL_KEDUA, TOMBOL_UTAMA } from '../komponen/gaya';
import { Keypad, tanganiKeyboard } from '../komponen/keypad';
import { Lembar } from '../komponen/lembar';
import { PilihanChip, type OpsiPilihan } from '../komponen/pilihan';
import { nominalDariTeks, tekanKeypad, teksDariNominal, type TombolKeypad } from '../keypad-nilai';
import { kunciPos, posDariKunci, saranCatatan } from '../label';

const GAGAL_SIMPAN = 'Catatan belum tersimpan. Coba sekali lagi.';

/**
 * Catat belanja baru, atau ubah/hapus catatan lama bila `ubahId` diisi. `tanggal` dipakai untuk
 * mencatat belanja hari lalu yang terlupa sebelum hari itu ditutup; bawaannya hari ini.
 */
export function LembarCatat({
  periode,
  ubahId,
  tanggal,
  onTutup,
}: {
  periode: Periode;
  ubahId?: string;
  tanggal?: Tanggal;
  onTutup: () => void;
}) {
  const d = useData();
  const lama = useMemo(
    () =>
      ubahId
        ? (d.data.transaksi.find((t): t is TransaksiPengeluaran => t.id === ubahId && t.jenis === 'pengeluaran') ?? null)
        : null,
    [d.data.transaksi, ubahId],
  );
  const [teks, setTeks] = useState(() => teksDariNominal(lama?.nominal ?? 0));
  const [pos, setPos] = useState(() => (lama ? kunciPos(lama.pos) : 'harian'));
  const [catatan, setCatatan] = useState(lama?.catatan ?? '');
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [tanyaHapus, setTanyaHapus] = useState(false);
  const idCatatan = useId();

  const nominal = nominalDariTeks(teks);
  const tanggalCatat = lama?.tanggal ?? tanggal ?? d.hariIni;
  const hariLain = tanggalCatat !== d.hariIni;
  const jatahHari = useMemo(() => hitungJatahHari(periode, d.data.transaksi, tanggalCatat), [periode, d.data.transaksi, tanggalCatat]);
  const sudahDitutup = !lama && jatahHari.ok && jatahHari.nilai.tutupHari !== null;

  const opsiPos = useMemo<OpsiPilihan<string>[]>(() => {
    const amplop = saldoAmplop(periode, d.data.transaksi);
    const celengan = saldoCelengan(d.data.periode, d.data.transaksi);
    return [
      { nilai: 'harian', label: 'Uang harian' },
      ...amplop.map((a) => ({
        nilai: `amplop:${a.amplopId}`,
        label: a.nama,
        keterangan: a.sisa > 0 ? `sisa ${formatRupiah(a.sisa)}` : 'sudah habis',
      })),
      {
        nilai: 'celengan',
        label: 'Celengan',
        keterangan: celengan.total > 0 ? `darurat, ada ${formatRupiah(celengan.total)}` : 'masih kosong',
      },
    ];
  }, [periode, d.data]);

  const saran = useMemo(() => saranCatatan(d.data.transaksi), [d.data.transaksi]);

  const tekan = (t: TombolKeypad) => {
    setGalat(null);
    setTeks((x) => tekanKeypad(x, t));
  };

  async function simpan() {
    if (nominal <= 0 || menyimpan) return;
    const meta = d.meta();
    const isi = { nominal, pos: posDariKunci(pos), catatan };
    const hasil = lama
      ? ubahPengeluaran(d.data, lama.id, { ...isi, tanggal: lama.tanggal }, d.hariIni, meta.waktu)
      : catatPengeluaran(d.data, { ...isi, periodeId: periode.id, tanggal: tanggalCatat }, d.hariIni, meta);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      onTutup();
    } catch {
      setGalat(GAGAL_SIMPAN);
      setMenyimpan(false);
    }
  }

  async function hapus() {
    if (!lama || menyimpan) return;
    const hasil = hapusPengeluaran(d.data, lama.id, d.meta().waktu);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      onTutup();
    } catch {
      setGalat(GAGAL_SIMPAN);
      setMenyimpan(false);
    }
  }

  return (
    <Lembar
      judul={lama ? 'Ubah catatan' : 'Catat belanja'}
      keterangan={hariLain ? `Untuk ${formatTanggal(tanggalCatat, d.hariIni)}` : undefined}
      onTutup={onTutup}
      onKeyDown={(e) => tanganiKeyboard(e, tekan)}
    >
      <div>
        {sudahDitutup && pos === 'harian' ? (
          <p className="mb-2 rounded-xl bg-catatan px-3 py-2 text-sm leading-snug">
            {hariLain ? 'Hari itu' : 'Hari ini'} sudah ditutup. Belanja dari uang harian ini mengurangi jatah hari-hari berikutnya.
          </p>
        ) : null}
        <p className="py-1 text-center" aria-live="polite">
          <AngkaRupiah nilai={nominal} ukuran="keypad" redup={nominal === 0} />
        </p>

        <div className="mt-4">
          <label htmlFor={idCatatan} className="mb-2 block font-semibold">
            Belanja apa? <span className="font-normal text-redup">(boleh kosong)</span>
          </label>
          <input
            id={idCatatan}
            type="text"
            value={catatan}
            maxLength={80}
            enterKeyHint="done"
            autoComplete="off"
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Misalnya: sayur dan telur"
            className={INPUT}
          />
          <div role="group" aria-label="Pilihan cepat belanja apa" className="tanpa-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1">
            {saran.map((teks) => {
              const aktif = catatan.trim().toLocaleLowerCase('id-ID') === teks.toLocaleLowerCase('id-ID');
              return (
                <button
                  key={teks}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setCatatan(aktif ? '' : teks)}
                  className={`transisi-tekan inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${
                    aktif ? 'border-aksen bg-aksen text-di-aksen' : 'border-garis-kuat bg-permukaan text-tinta hover:bg-catatan'
                  }`}
                >
                  {teks}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <PilihanChip nama="pos" legend="Diambil dari uang apa?" opsi={opsiPos} dipilih={pos} onPilih={setPos} gulir />
        </div>

        <div className="mt-3">
          <Keypad onTekan={tekan} />
        </div>

        {galat ? (
          <p role="alert" className="mt-3 rounded-xl bg-catatan px-3 py-2">
            {galat}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 mt-3 bg-permukaan px-4 pt-2 pb-1">
          {tanyaHapus ? (
            <div className="rounded-xl border border-garis-kuat p-3">
              <p className="font-semibold">Hapus catatan {formatRupiah(lama?.nominal ?? 0)} ini?</p>
              <p className={KETERANGAN}>Jatah hari ini akan dihitung tanpa catatan ini.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaHapus(false)}>
                  Batal
                </button>
                <button type="button" className={`${TOMBOL_KEDUA} border-tinta`} onClick={hapus} disabled={menyimpan}>
                  Ya, hapus
                </button>
              </div>
            </div>
          ) : (
            <div className={lama ? 'grid grid-cols-[auto_1fr] gap-2' : ''}>
              {lama ? (
                <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaHapus(true)}>
                  Hapus
                </button>
              ) : null}
              <button type="button" className={TOMBOL_UTAMA} onClick={simpan} disabled={nominal <= 0 || menyimpan}>
                {menyimpan ? 'Menyimpan…' : nominal > 0 ? `Simpan ${formatRupiah(nominal)}` : 'Ketik nominalnya dulu'}
              </button>
            </div>
          )}
        </div>
      </div>
    </Lembar>
  );
}
