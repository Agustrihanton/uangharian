'use client';

import type { ReactNode } from 'react';

export interface OpsiPilihan<T extends string> {
  nilai: T;
  label: ReactNode;
  keterangan?: ReactNode;
}

export function Centang() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export const CHIP_DASAR =
  'transisi-tekan inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-1.5 text-left font-semibold';
export const CHIP_PILIH = 'border-aksen bg-aksen text-di-aksen';
/** Chip yang belum dipilih: pil krem tanpa tepi terlihat, sama dengan tombol kedua. */
export const CHIP_BIASA = 'border-transparent bg-catatan text-tinta hover:bg-sorot';

/**
 * Satu pilihan dari beberapa (radio), tampil sebagai chip bulat. Chip terpilih terisi rose dan
 * bercentang, jadi tidak bergantung pada warna saja.
 */
export function PilihanChip<T extends string>({
  nama,
  legend,
  opsi,
  dipilih,
  onPilih,
  legendTersembunyi = false,
  gulir = false,
}: {
  nama: string;
  legend: string;
  opsi: readonly OpsiPilihan<T>[];
  dipilih: T;
  onPilih: (nilai: T) => void;
  legendTersembunyi?: boolean;
  /** Satu baris yang bisa digeser ke samping, untuk lembar yang tingginya terbatas. */
  gulir?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={legendTersembunyi ? 'sr-only' : 'mb-2 font-semibold'}>{legend}</legend>
      <div className={gulir ? 'tanpa-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1' : 'flex flex-wrap gap-2'}>
        {opsi.map((o) => {
          const aktif = o.nilai === dipilih;
          return (
            <label key={o.nilai} className={`${CHIP_DASAR} ${gulir ? 'shrink-0' : ''} ${aktif ? CHIP_PILIH : CHIP_BIASA}`}>
              <input
                type="radio"
                className="sr-only"
                name={nama}
                value={o.nilai}
                checked={aktif}
                onChange={() => onPilih(o.nilai)}
              />
              {aktif ? <Centang /> : null}
              <span className="min-w-0">
                <span className="block leading-snug">{o.label}</span>
                {o.keterangan ? (
                  <span className={`block text-sm leading-snug font-normal ${aktif ? '' : 'text-redup'}`}>{o.keterangan}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Banyak pilihan (checkbox), tampil sebagai chip; dipakai untuk hari berlaku amplop. */
export function CentangChip({
  label,
  aktif,
  onUbah,
}: {
  label: string;
  aktif: boolean;
  onUbah: (aktif: boolean) => void;
}) {
  return (
    <label className={`${CHIP_DASAR} justify-center px-3 ${aktif ? CHIP_PILIH : CHIP_BIASA}`}>
      <input type="checkbox" className="sr-only" checked={aktif} onChange={(e) => onUbah(e.target.checked)} />
      {aktif ? <Centang /> : null}
      {label}
    </label>
  );
}
