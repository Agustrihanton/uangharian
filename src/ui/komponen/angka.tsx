import { formatAngka, formatRupiah } from '@/lib/anggaran';
import { LABEL_SAMAR, TITIK_SAMAR } from '../rupiah';

const UKURAN = {
  fokus: 'text-[clamp(2.75rem,14vw,4rem)] lg:text-[4.5rem]',
  keypad: 'text-[clamp(2.25rem,11vw,3rem)]',
  sedang: 'text-[1.75rem]',
} as const;

/**
 * Angka rupiah besar dengan "Rp" kecil di depannya (motif identitas, lihat DESIGN.md).
 * Pembaca layar membaca teks utuh "Rp 49.333". `samar` menyembunyikan angka dan tandanya (BRIEF P20);
 * angka yang sedang diketik di keypad jangan disamarkan.
 */
export function AngkaRupiah({
  nilai,
  ukuran = 'fokus',
  redup = false,
  samar = false,
}: {
  nilai: number;
  ukuran?: keyof typeof UKURAN;
  redup?: boolean;
  samar?: boolean;
}) {
  return (
    <span className={`angka inline-flex max-w-full items-baseline gap-[0.15em] leading-none font-bold ${UKURAN[ukuran]} ${redup ? 'text-redup' : ''}`}>
      <span className="sr-only">{samar ? LABEL_SAMAR : formatRupiah(nilai)}</span>
      <span aria-hidden="true" className="text-[0.42em] font-semibold">
        {!samar && nilai < 0 ? '-Rp' : 'Rp'}
      </span>
      <span aria-hidden="true" className="break-all">
        {samar ? TITIK_SAMAR : formatAngka(nilai)}
      </span>
    </span>
  );
}
