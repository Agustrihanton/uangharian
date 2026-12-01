import { hashUntuk, type Layar } from '../format';
import { MaskotCelengan } from './maskot';

const TUJUAN: { layar: Layar; label: string }[] = [
  { layar: 'hari-ini', label: 'Hari ini' },
  { layar: 'amplop', label: 'Amplop' },
  { layar: 'celengan', label: 'Celengan' },
  { layar: 'atur', label: 'Atur' },
];

/**
 * Empat tujuan nyata, label teks tanpa ikon. Di HP menempel di bawah (jangkauan jempol); di layar
 * komputer (lg) menjadi kolom kiri dengan nama aplikasi, dan isi layar bergeser `lg:pl-64`.
 */
export function NavUtama({ aktif }: { aktif: Layar }) {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-latar pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:flex lg:w-64 lg:flex-col lg:border-t-0 lg:border-r lg:px-4 lg:pt-8 lg:pb-6"
    >
      <div aria-hidden="true" className="hidden items-center gap-3 px-2 lg:flex">
        <MaskotCelengan className="w-12 shrink-0" />
        <span className="font-judul text-[1.375rem] leading-tight font-bold">Uang Harian</span>
      </div>
      <ul className="mx-auto grid max-w-[30rem] grid-cols-4 lg:mx-0 lg:mt-10 lg:max-w-none lg:grid-cols-1 lg:gap-1">
        {TUJUAN.map((t) => {
          const sekarang = t.layar === aktif;
          return (
            <li key={t.layar}>
              <a
                href={hashUntuk(t.layar)}
                aria-current={sekarang ? 'page' : undefined}
                className={`transisi-tekan flex min-h-14 flex-col items-center justify-center px-1 text-center text-[0.9375rem] leading-tight lg:min-h-12 lg:flex-row lg:justify-start lg:rounded-full lg:px-4 lg:text-left lg:text-base ${
                  sekarang ? 'font-bold text-tinta lg:bg-catatan' : 'font-medium text-redup hover:text-tinta lg:hover:bg-catatan'
                }`}
              >
                {t.label}
                <span
                  aria-hidden="true"
                  className={`mt-1 h-[3px] w-6 rounded-full lg:order-first lg:mt-0 lg:mr-3 lg:size-2 ${sekarang ? 'bg-aksen' : 'bg-transparent'}`}
                />
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto hidden px-2 text-sm text-redup lg:block">Catatan hanya tersimpan di perangkat ini. Tidak perlu akun.</p>
    </nav>
  );
}
