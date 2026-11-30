'use client';

import { formatAngka } from '@/lib/anggaran';
import { nominalDariKetikan } from '../keypad-nilai';
import { INPUT, KETERANGAN, LABEL } from './gaya';

/** Kolom rupiah dengan titik ribuan otomatis. Nilai `null` berarti kosong. */
export function InputRupiah({
  id,
  label,
  nilai,
  onUbah,
  keterangan,
  labelTersembunyi = false,
}: {
  id: string;
  label: string;
  nilai: number | null;
  onUbah: (nilai: number | null) => void;
  keterangan?: string;
  labelTersembunyi?: boolean;
}) {
  const idKet = keterangan ? `${id}-ket` : undefined;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelTersembunyi ? 'sr-only' : LABEL}>
        {label}
      </label>
      <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-redup">
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="next"
          aria-describedby={idKet}
          value={nilai === null ? '' : formatAngka(nilai)}
          onChange={(e) => onUbah(nominalDariKetikan(e.target.value))}
          className={`${INPUT} angka pl-10`}
        />
      </div>
      {keterangan ? (
        <p id={idKet} className={`mt-1 ${KETERANGAN}`}>
          {keterangan}
        </p>
      ) : null}
    </div>
  );
}
