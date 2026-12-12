'use client';

import type { ReactNode } from 'react';
import type { PeriodeAudit } from '@/lib/penasihat';
import { useSamar } from '../data/samar';

/**
 * Hitungan jatah ala nota belanja, dengan angka periode pengguna sendiri: dari uang masuk sampai uang harian,
 * lalu uang harian dibagi hari menjadi jatah. Menjawab "apa bedanya uang harian dan jatah harian".
 */
export function AlurJatah({ p }: { p: PeriodeAudit }) {
  const { rp } = useSamar();
  const kurangLalu = p.posHarian - p.posHarianAwal;
  const j = p.jatahHariIni;
  return (
    <div className="kartu rounded-2xl p-4">
      <dl className="garis-nota text-sm">
        <Baris label="Uang masuk" nilai={rp(p.uangMasuk)} tebal />
        {p.tagihan > 0 ? <Baris label="Dikurangi tagihan" nilai={`- ${rp(p.tagihan)}`} /> : null}
        {p.totalAmplop > 0 ? <Baris label="Dikurangi amplop" nilai={`- ${rp(p.totalAmplop)}`} /> : null}
        {p.nabungDiDepan > 0 ? <Baris label="Dikurangi nabung di depan" nilai={`- ${rp(p.nabungDiDepan)}`} /> : null}
        {kurangLalu > 0 ? <Baris label="Dikurangi kekurangan periode lalu" nilai={`- ${rp(kurangLalu)}`} /> : null}
        <Baris label={`Uang harian, untuk ${p.jumlahHari} hari`} nilai={rp(p.posHarianAwal)} tebal />
        <Baris label={`Dibagi ${p.jumlahHari} hari, jatah awal per hari`} nilai={rp(p.jatahAwal)} tebal />
      </dl>
      {j && !j.saldoHabis ? (
        <p className="mt-3 rounded-xl bg-catatan px-3 py-2.5 text-sm leading-snug">
          <span className="font-bold">Jatah hari ini {rp(j.jatah)}</span>: sisa uang harian {rp(j.sisaUangHarian)} dibagi {j.sisaHari} hari
          yang tersisa sampai gajian.
        </p>
      ) : null}
    </div>
  );
}

function Baris({ label, nilai, tebal = false }: { label: string; nilai: string; tebal?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-2 ${tebal ? 'font-bold' : ''}`}>
      <dt className="min-w-0">{label}</dt>
      <dd className="angka shrink-0">{nilai}</dd>
    </div>
  );
}

const ISTILAH: { nama: string; arti: ReactNode }[] = [
  { nama: 'Uang masuk', arti: 'Uang yang dipegang untuk satu periode, dari gajian sampai gajian berikutnya.' },
  { nama: 'Tagihan', arti: 'Pengeluaran tetap seperti listrik, SPP, atau cicilan. Uangnya disisihkan di awal, jadi tidak mengganggu jatah.' },
  {
    nama: 'Amplop',
    arti: 'Uang per orang atau keperluan yang dipegang terpisah, misalnya jajan anak. Belanja dari amplop tidak mengurangi jatah harian.',
  },
  { nama: 'Nabung di depan', arti: 'Tabungan yang disisihkan begitu gajian, sebelum belanja apa pun.' },
  {
    nama: 'Uang harian',
    arti: 'Sisa uang masuk sesudah tagihan, amplop, dan nabung. Ini "kantong besar" untuk belanja sehari-hari sampai gajian.',
  },
  {
    nama: 'Jatah harian',
    arti: 'Bagian uang harian untuk satu hari: sisa uang harian dibagi sisa hari. Dihitung ulang setiap hari, jadi belanja lebih hari ini membuat jatah hari berikutnya sedikit turun.',
  },
  { nama: 'Lebih jatah', arti: 'Belanja dari uang harian di satu hari melebihi jatah hari itu.' },
  {
    nama: 'Tutup hari dan dicelengin',
    arti: 'Tiap malam hari ditutup. Sisa jatah yang benar-benar lebih bisa dicelengin, yaitu dipindah ke celengan.',
  },
  { nama: 'Celengan', arti: 'Tempat semua uang yang disisihkan: nabung di depan, sisa jatah yang dicelengin, dan uang masuk ke celengan.' },
];

/** Daftar istilah aplikasi dalam satu kalimat masing-masing. */
export function DaftarIstilah() {
  return (
    <dl className="space-y-3">
      {ISTILAH.map((x) => (
        <div key={x.nama}>
          <dt className="font-bold">{x.nama}</dt>
          <dd className="mt-0.5 text-sm leading-snug text-redup">{x.arti}</dd>
        </div>
      ))}
    </dl>
  );
}
