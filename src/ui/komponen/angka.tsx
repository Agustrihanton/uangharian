import { formatAngka, formatRupiah } from '@/lib/anggaran';

const UKURAN = {
  fokus: 'text-[clamp(2.75rem,14vw,4rem)] lg:text-[4.5rem]',
  keypad: 'text-[clamp(2.25rem,11vw,3rem)]',
  sedang: 'text-[1.75rem]',
} as const;

/**
 * Angka rupiah besar dengan "Rp" kecil di depannya (motif identitas, lihat DESIGN.md).
 * Pembaca layar membaca teks utuh "Rp 49.333".
 */
export function AngkaRupiah({
  nilai,
  ukuran = 'fokus',
  redup = false,
}: {
  nilai: number;
  ukuran?: keyof typeof UKURAN;
  redup?: boolean;
}) {
  return (
    <span className={`angka inline-flex max-w-full items-baseline gap-[0.15em] leading-none font-bold ${UKURAN[ukuran]} ${redup ? 'text-redup' : ''}`}>
      <span className="sr-only">{formatRupiah(nilai)}</span>
      <span aria-hidden="true" className="text-[0.42em] font-semibold">
        {nilai < 0 ? '-Rp' : 'Rp'}
      </span>
      <span aria-hidden="true" className="break-all">
        {formatAngka(nilai)}
      </span>
    </span>
  );
}
