'use client';

import { useId, type ReactNode } from 'react';
import { JUDUL_LAYAR, KOLOM, KOLOM_LEBAR, TOMBOL_KEDUA, TOMBOL_UTAMA } from './gaya';
import { Stepper } from './stepper';

/**
 * Kerangka satu langkah wizard. Di HP: stepper di atas judul, isian, lalu bilah tombol yang menempel di bawah.
 * Di komputer (lg): isian di kiri, dan di kanan kolom yang ikut bergulir berisi stepper bernama dan `sisi`.
 */
export function KerangkaWizard<T extends string>({
  atas,
  alur,
  urutan,
  aktif,
  label,
  onPindah,
  bolehSampai,
  judul,
  pengantar,
  children,
  sisi,
  bilahMenempel = true,
}: {
  atas?: ReactNode;
  /** Nama alurnya, misalnya "Atur uang sampai gajian". Judul `h1` adalah nama langkahnya. */
  alur: string;
  urutan: readonly T[];
  aktif: T;
  label: (langkah: T) => string;
  onPindah: (langkah: T) => void;
  /** Indeks langkah terjauh yang boleh dibuka dari stepper. */
  bolehSampai: number;
  judul: string;
  pengantar?: ReactNode;
  children: ReactNode;
  /** Bilah tombol (dan ringkasan) di sisi kanan layar komputer; di HP tampil sesudah isian atau menempel di bawah. */
  sisi: ReactNode;
  /** `true` bila `sisi` adalah `BilahLangkah` yang menempel di bawah layar HP, supaya isian tidak tertutup. */
  bilahMenempel?: boolean;
}) {
  return (
    <main
      className={`${KOLOM_LEBAR} pt-4 ${bilahMenempel ? 'pb-60' : 'pb-12'} lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-x-14 lg:pt-10 lg:pb-16`}
    >
      <div className="min-w-0 lg:max-w-[40rem]">
        {atas}
        <p className="mt-2 font-semibold text-redup">{alur}</p>
        <div className="mt-2 lg:hidden">
          <Stepper tata="baris" urutan={urutan} aktif={aktif} label={label} onPilih={onPindah} bolehSampai={bolehSampai} />
        </div>
        <h1 className={`${JUDUL_LAYAR} mt-3 lg:mt-1 lg:text-[1.875rem]`}>{judul}</h1>
        {pengantar ? <div className="mt-2 text-redup">{pengantar}</div> : null}
        {children}
      </div>
      <div className="lg:sticky lg:top-10">
        <div className="hidden rounded-3xl bg-permukaan p-3 lg:block">
          <Stepper tata="kolom" urutan={urutan} aktif={aktif} label={label} onPilih={onPindah} bolehSampai={bolehSampai} />
        </div>
        {sisi}
      </div>
    </main>
  );
}

/**
 * Bilah Kembali dan Lanjut. Di HP menempel di bawah layar supaya status (jatah per hari atau alasan belum
 * bisa lanjut) selalu terlihat; di komputer menjadi kartu di kolom kanan. `rincian` hanya tampil di komputer.
 */
export function BilahLangkah({
  status,
  labelLanjut,
  bisaLanjut,
  onLanjut,
  onKembali,
  rincian,
}: {
  status: ReactNode;
  labelLanjut: string;
  bisaLanjut: boolean;
  onLanjut: () => void;
  onKembali?: () => void;
  rincian?: ReactNode;
}) {
  const idStatus = useId();
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-latar pb-[env(safe-area-inset-bottom)] lg:static lg:mt-4 lg:rounded-3xl lg:border-0 lg:bg-permukaan lg:pb-0">
      <div className={`${KOLOM} py-3 lg:max-w-none lg:p-5`}>
        {rincian ? <div className="hidden lg:mb-4 lg:block">{rincian}</div> : null}
        <div id={idStatus} aria-live="polite" className="min-h-12">
          {status}
        </div>
        <div className="mt-2 flex gap-2">
          {onKembali ? (
            <button type="button" className={`${TOMBOL_KEDUA} min-h-14 shrink-0`} onClick={onKembali}>
              Kembali
            </button>
          ) : null}
          <button
            type="button"
            className={`${TOMBOL_UTAMA} min-w-0 flex-1`}
            onClick={onLanjut}
            disabled={!bisaLanjut}
            aria-describedby={idStatus}
          >
            {labelLanjut}
          </button>
        </div>
      </div>
    </div>
  );
}
