'use client';

import { namaMetode, type CatatanRekap, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { jamDari, labelPos } from '../label';

const BARIS = 'flex min-h-14 items-center justify-between gap-3 py-2';

/**
 * Baris catatan satu hari: belanja bisa ditekan untuk diubah atau dihapus, uang masuk hanya ditampilkan.
 * Tanpa `onUbah` (periode yang sudah ditutup) semua baris hanya ditampilkan.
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
  onUbah?: (id: string) => void;
  className?: string;
}) {
  const { rp } = useSamar();
  const metode = useData().pengaturan.metodeBayar;
  return (
    <ul className={`garis-nota ${className}`}>
      {catatan.map((t) => {
        if (t.jenis === 'uang-masuk') {
          return (
            <li key={t.id} className={BARIS}>
              <span className="min-w-0">
                <span className="block break-words">{t.catatan ?? 'Uang masuk'}</span>
                <span className="block text-sm text-redup">
                  {jamDari(t.dibuatPada)}, {t.tujuan === 'harian' ? 'ke uang harian' : 'ke celengan'}
                </span>
              </span>
              <span className="angka shrink-0 font-semibold">+{rp(t.nominal)}</span>
            </li>
          );
        }
        const nama = t.catatan ?? labelPos(periode, t.pos);
        // Tunai tidak ditulis supaya baris tetap pendek; metode lain ditulis sesudah pos.
        const bayar = t.metodeBayar ? `, ${namaMetode(metode, t.metodeBayar)}` : '';
        const isi = (
          <>
            <span className="min-w-0">
              <span className="block break-words">{nama}</span>
              <span className="block text-sm text-redup">
                {jamDari(t.dibuatPada)}
                {t.catatan ? `, ${labelPos(periode, t.pos)}` : ''}
                {bayar}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="angka font-semibold">{rp(t.nominal)}</span>
              {/* Panah kecil menandai baris yang bisa ditekan untuk diubah; baris periode lama tidak punya. */}
              {onUbah ? (
                <svg aria-hidden="true" viewBox="0 0 24 24" className="-mr-1 size-4 text-garis-kuat" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              ) : null}
            </span>
          </>
        );
        if (!onUbah) {
          return (
            <li key={t.id} className={BARIS}>
              {isi}
            </li>
          );
        }
        return (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onUbah(t.id)}
              className="transisi-tekan -mx-2 flex min-h-14 w-[calc(100%_+_1rem)] items-center justify-between gap-3 rounded-xl px-2 py-2 text-left hover:bg-sorot active:bg-sorot"
              aria-label={`Ubah catatan ${nama} ${rp(t.nominal)}`}
            >
              {isi}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
