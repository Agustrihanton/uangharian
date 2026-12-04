'use client';

import type { CatatanRekap, Periode } from '@/lib/anggaran';
import { useSamar } from '../data/samar';
import { jamDari, labelPos } from '../label';

/**
 * Baris catatan satu hari: belanja bisa ditekan untuk diubah atau dihapus, uang masuk hanya ditampilkan.
 * Dipakai di layar Hari ini dan layar Catatan periode ini supaya keduanya sama.
 */
export function DaftarCatatan({
  periode,
  catatan,
  onUbah,
  className = 'mt-2',
}: {
  periode: Periode;
  catatan: readonly CatatanRekap[];
  onUbah: (id: string) => void;
  className?: string;
}) {
  const { rp } = useSamar();
  return (
    <ul className={`garis-nota ${className}`}>
      {catatan.map((t) =>
        t.jenis === 'pengeluaran' ? (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onUbah(t.id)}
              className="transisi-tekan -mx-2 flex min-h-14 w-[calc(100%_+_1rem)] items-center justify-between gap-3 rounded-lg px-2 py-2 text-left hover:bg-sorot"
              aria-label={`Ubah catatan ${t.catatan ?? labelPos(periode, t.pos)} ${rp(t.nominal)}`}
            >
              <span className="min-w-0">
                <span className="block break-words">{t.catatan ?? labelPos(periode, t.pos)}</span>
                <span className="block text-sm text-redup">
                  {jamDari(t.dibuatPada)}
                  {t.catatan ? `, ${labelPos(periode, t.pos)}` : ''}
                </span>
              </span>
              <span className="angka shrink-0 font-semibold">{rp(t.nominal)}</span>
            </button>
          </li>
        ) : (
          <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block break-words">{t.catatan ?? 'Uang masuk'}</span>
              <span className="block text-sm text-redup">
                {jamDari(t.dibuatPada)}, {t.tujuan === 'harian' ? 'ke uang harian' : 'ke celengan'}
              </span>
            </span>
            <span className="angka shrink-0 font-semibold">+{rp(t.nominal)}</span>
          </li>
        ),
      )}
    </ul>
  );
}
