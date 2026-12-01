'use client';

import { formatRupiah, MIN_HARI_PERKIRAAN, saldoCelengan, sisihanPeriode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { formatTanggal } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { MaskotCelengan } from '../komponen/maskot';
import { JUDUL_BAGIAN, KETERANGAN, KOLOM_LEBAR, TOMBOL_UTAMA } from '../komponen/gaya';
import { riwayatCelengan } from '../label';

const BATAS_RIWAYAT = 30;

/** Saldo celengan: total sebagai angka fokus, dipisah "masih di rumah" dan "sudah di bank". */
export function LayarCelengan({ onTransfer }: { onTransfer: () => void }) {
  const d = useData();
  const saldo = saldoCelengan(d.data.periode, d.data.transaksi);
  const riwayat = riwayatCelengan(d.data);
  const adaDiRumah = saldo.belumDitransfer > 0;
  const sisihan = d.periode ? sisihanPeriode(d.periode, d.data.transaksi, d.hariIni) : null;
  const rincian = sisihan
    ? [
        sisihan.nabungDiDepan > 0 ? `nabung di depan ${formatRupiah(sisihan.nabungDiDepan)}` : null,
        sisihan.dariSisaHarian > 0 ? `sisa harian ${formatRupiah(sisihan.dariSisaHarian)}` : null,
        sisihan.uangMasukCelengan > 0 ? `uang masuk ${formatRupiah(sisihan.uangMasukCelengan)}` : null,
      ].filter((x): x is string => x !== null)
    : [];

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12 lg:pt-10 lg:pb-16`}>
      <div>
        <section aria-labelledby="judul-celengan">
          <h1 id="judul-celengan" className="font-semibold text-redup">
            Isi celengan
          </h1>
          <p className="mt-2">
            <AngkaRupiah nilai={Math.max(saldo.total, 0)} />
          </p>
        </section>

        <dl className="garis-nota mt-6 rounded-2xl bg-permukaan px-4 py-1">
          <div className="flex items-baseline justify-between gap-3 py-3">
            <dt>
              Masih di rumah
              <span className="block text-sm text-redup">Belum ditransfer ke bank</span>
            </dt>
            <dd className="angka shrink-0 font-semibold">{formatRupiah(Math.max(saldo.belumDitransfer, 0))}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 py-3">
            <dt>
              Sudah di bank
              {saldo.transferTerakhir ? (
                <span className="block text-sm text-redup">Terakhir {formatTanggal(saldo.transferTerakhir, d.hariIni)}</span>
              ) : null}
            </dt>
            <dd className="angka shrink-0 font-semibold">{formatRupiah(saldo.sudahDitransfer)}</dd>
          </div>
        </dl>

        {sisihan ? (
          <section className="relative mt-6 rounded-3xl bg-catatan px-4 py-4" aria-labelledby="judul-sisihan">
            <MaskotCelengan hidup className="absolute -top-6 right-3 w-20" />
            <h2 id="judul-sisihan" className="font-semibold text-redup">
              Disisihkan periode ini
            </h2>
            <p className="mt-1">
              <AngkaRupiah nilai={sisihan.total} ukuran="keypad" />
            </p>
            {rincian.length > 0 ? <p className={`mt-2 ${KETERANGAN}`}>Dari {rincian.join(', ')}.</p> : null}
            <p className="mt-2 text-sm font-bold">Hasil hemat sendiri: mau ditabung atau untuk keperluan sendiri, bebas.</p>
            {sisihan.perkiraanAkhir !== null && sisihan.rataPerHari !== null && sisihan.rataPerHari > 0 ? (
              <p className="mt-3 leading-snug">
                Rata-rata {formatRupiah(sisihan.rataPerHari)} sisa harian dicelengin per hari. Kalau terus begini, sampai
                gajian terkumpul sekitar <strong className="angka">{formatRupiah(sisihan.perkiraanAkhir)}</strong>.
              </p>
            ) : (
              <p className={`mt-3 ${KETERANGAN}`}>
                {sisihan.hariDihitung < MIN_HARI_PERKIRAAN
                  ? `Perkiraan sampai gajian muncul setelah ${MIN_HARI_PERKIRAAN} hari berjalan.`
                  : 'Celengin sisa jatah saat tutup hari supaya tabungan periode ini bertambah.'}
              </p>
            )}
          </section>
        ) : null}

        <div className="mt-6">
          <button type="button" className={TOMBOL_UTAMA} onClick={onTransfer} disabled={!adaDiRumah}>
            Sudah saya transfer ke bank
          </button>
          <p className={`mt-2 ${KETERANGAN}`}>
            {adaDiRumah
              ? 'Transfer sendiri lewat bank atau ATM, lalu tandai di sini supaya catatannya sama dengan rekening.'
              : 'Belum ada uang celengan yang perlu ditransfer.'}
          </p>
        </div>
      </div>

      <section className="mt-10 lg:mt-0" aria-labelledby="judul-riwayat-celengan">
        <h2 id="judul-riwayat-celengan" className={JUDUL_BAGIAN}>
          Riwayat celengan
        </h2>
        {riwayat.length === 0 ? (
          <p className={`mt-2 ${KETERANGAN}`}>
            Belum ada setoran. Celengan terisi dari nabung di depan, sisa jatah yang dicelengin saat tutup hari, dan uang masuk
            tambahan.
          </p>
        ) : (
          <ul className="garis-nota mt-2">
            {riwayat.slice(0, BATAS_RIWAYAT).map((b) => (
              <li key={b.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block break-words">{b.label}</span>
                  <span className="block text-sm text-redup">{formatTanggal(b.tanggal, d.hariIni)}</span>
                </span>
                <span className={`angka shrink-0 ${b.transfer ? 'text-redup' : 'font-semibold'}`}>
                  {b.transfer ? `ke bank ${formatRupiah(b.nominal)}` : b.nominal < 0 ? formatRupiah(b.nominal) : `+${formatRupiah(b.nominal)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
