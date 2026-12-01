'use client';

import { useId, useState } from 'react';
import { formatRupiah } from '@/lib/anggaran';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { InputRupiah } from '@/ui/komponen/input-rupiah';
import { PilihanChip } from '@/ui/komponen/pilihan';

const OPSI_HARI = [
  { nilai: '28', label: '28 hari' },
  { nilai: '30', label: '30 hari' },
  { nilai: '31', label: '31 hari' },
] as const;

type Hari = (typeof OPSI_HARI)[number]['nilai'];

/**
 * Simulasi sederhana untuk pengunjung: rumus yang sama dengan aplikasi (uang harian dibagi jumlah hari),
 * ditambah berapa yang terkumpul bila sebagian jatah dicelengin setiap malam. Tidak menyimpan apa pun.
 */
export function Simulasi() {
  const id = useId();
  const [uangMasuk, setUangMasuk] = useState<number | null>(3_000_000);
  const [tetap, setTetap] = useState<number | null>(1_320_000);
  const [nabung, setNabung] = useState<number | null>(200_000);
  const [celengin, setCelengin] = useState<number | null>(10_000);
  const [hari, setHari] = useState<Hari>('30');

  const jumlahHari = Number(hari);
  const uangHarian = (uangMasuk ?? 0) - (tetap ?? 0) - (nabung ?? 0);
  const kurang = uangHarian < 0;
  const jatah = kurang ? 0 : Math.floor(uangHarian / jumlahHari);
  const celenginPerHari = Math.min(celengin ?? 0, jatah);
  const sebulan = (nabung ?? 0) + celenginPerHari * jumlahHari;
  const setahun = sebulan * 12;
  const kosong = uangMasuk === null || uangMasuk === 0;

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:gap-12">
      <form className="grid content-start gap-4 rounded-3xl bg-permukaan p-5 sm:p-6" onSubmit={(e) => e.preventDefault()} aria-label="Isian simulasi">
        <InputRupiah id={`${id}-masuk`} label="Uang belanja sebulan" nilai={uangMasuk} onUbah={setUangMasuk} />
        <InputRupiah
          id={`${id}-tetap`}
          label="Tagihan tetap dan uang jajan"
          keterangan="Listrik, SPP, cicilan, pulsa, jajan anak. Total sebulan."
          nilai={tetap}
          onUbah={setTetap}
        />
        <InputRupiah
          id={`${id}-nabung`}
          label="Nabung di depan"
          keterangan="Disisihkan langsung saat gajian."
          nilai={nabung}
          onUbah={setNabung}
        />
        <InputRupiah
          id={`${id}-celengin`}
          label="Sisa jatah yang dicelengin per hari"
          keterangan="Kira-kira berapa yang tidak terpakai setiap malam."
          nilai={celengin}
          onUbah={setCelengin}
        />
        <PilihanChip nama={`${id}-hari`} legend="Sampai gajian" opsi={OPSI_HARI} dipilih={hari} onPilih={setHari} />
      </form>

      <div className="grid content-start gap-3" aria-live="polite">
        {kosong ? (
          <p className="rounded-3xl bg-permukaan p-6 text-lg">Isi uang belanja sebulan dulu, nanti hasilnya muncul di sini.</p>
        ) : kurang ? (
          <p className="rounded-3xl bg-persik p-6 text-lg leading-relaxed">
            <span className="font-bold">Kurang {formatRupiah(-uangHarian)}.</span> Tagihan dan tabungan lebih besar dari
            uang belanja. Di aplikasi, periode seperti ini belum bisa disimpan sampai alokasinya dikurangi.
          </p>
        ) : (
          <>
            <div className="rounded-3xl bg-catatan p-5 sm:p-6">
              <p className="font-bold text-redup">Jatah belanja per hari</p>
              <p className="mt-1">
                <AngkaRupiah nilai={jatah} />
              </p>
              <p className="mt-2 text-sm text-redup">
                Uang harian {formatRupiah(uangHarian)} dibagi {jumlahHari} hari.
              </p>
            </div>
            <div className="rounded-3xl bg-mint p-5 sm:p-6">
              <p className="font-bold text-redup">Bisa disisihkan bulan ini</p>
              <p className="mt-1">
                <AngkaRupiah nilai={sebulan} />
              </p>
              <p className="mt-2 text-sm text-redup">
                Nabung di depan {formatRupiah(nabung ?? 0)} + {formatRupiah(celenginPerHari)} × {jumlahHari} hari dicelengin.
              </p>
              <p className="mt-1 text-sm font-bold">Buat tabungan, skincare, atau jajanmu sendiri.</p>
            </div>
            <div className="rounded-3xl bg-mentega p-5 sm:p-6">
              <p className="font-bold text-redup">Kalau dijalani setahun</p>
              <p className="mt-1">
                <AngkaRupiah nilai={setahun} />
              </p>
            </div>
            {celengin !== null && celengin > jatah ? (
              <p className="rounded-2xl bg-persik px-4 py-3 text-sm">
                Sisa yang dicelengin tidak bisa lebih dari jatah per hari, jadi dihitung {formatRupiah(jatah)}.
              </p>
            ) : null}
          </>
        )}
        <p className="px-1 text-sm leading-relaxed text-redup">
          Ini hitungan dari angka yang kamu isi, bukan janji hasil. Di aplikasi, jatah dihitung ulang setiap hari dari
          belanja yang benar-benar dicatat.
        </p>
      </div>
    </div>
  );
}
