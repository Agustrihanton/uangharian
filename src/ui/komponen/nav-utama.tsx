import type { ReactNode } from 'react';
import { hashUntuk, type Layar } from '../format';
import { MaskotCelengan } from './maskot';

/** Ikon garis sederhana 24x24 untuk menu. Ilustrasi berwarna sengaja tidak dipakai di sini supaya menu tetap rapi. */
const IKON: Record<'hari-ini' | 'amplop' | 'celengan' | 'coretan' | 'atur', ReactNode> = {
  'hari-ini': (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" />
    </>
  ),
  amplop: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="3" />
      <path d="M4.2 7.6l7.8 5.4 7.8-5.4" />
    </>
  ),
  celengan: (
    <>
      <path d="M4.5 12.5c0-3.6 3.4-6.2 7.6-6.2 2.9 0 5.3 1.1 6.5 2.9h1.4v4.1h-1.5a6.2 6.2 0 0 1-2.4 2.7V19h-2.6v-1.6H10V19H7.4v-2.6a5.4 5.4 0 0 1-2.9-3.9z" />
      <path d="M10 6.5l.4-2.5 2.3 2" />
      <circle cx="15.6" cy="10.6" r="0.6" fill="currentColor" />
    </>
  ),
  coretan: (
    <>
      <path d="M4.5 19.5h4.2L19 9.2a2.3 2.3 0 0 0-3.2-3.2L5.5 16.3z" />
      <path d="M14.3 7.5l3.2 3.2M13 19.5h6.5" />
    </>
  ),
  atur: (
    <>
      <path d="M4 7.5h9M17.5 7.5H20M4 16.5h3M11.5 16.5H20" />
      <circle cx="15.2" cy="7.5" r="2.2" />
      <circle cx="9.2" cy="16.5" r="2.2" />
    </>
  ),
};

const TUJUAN: { layar: keyof typeof IKON; label: string }[] = [
  { layar: 'hari-ini', label: 'Hari ini' },
  { layar: 'amplop', label: 'Amplop' },
  { layar: 'celengan', label: 'Celengan' },
  { layar: 'coretan', label: 'Coretan' },
  { layar: 'atur', label: 'Atur' },
];

/**
 * Lima tujuan nyata, ikon dengan label teks. Yang aktif diberi pil `sorot` dan ikon `aksen`. Di HP
 * menempel di bawah (jangkauan jempol); di layar komputer (lg) menjadi kolom kiri dengan nama aplikasi,
 * dan isi layar bergeser `lg:pl-64`.
 */
export function NavUtama({ aktif }: { aktif: Layar }) {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-tepi bg-permukaan pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:flex lg:w-64 lg:flex-col lg:border-t-0 lg:border-r lg:px-4 lg:pt-8 lg:pb-6"
    >
      <div aria-hidden="true" className="hidden items-center gap-3 px-2 lg:flex">
        <MaskotCelengan className="w-12 shrink-0" />
        <span className="font-judul text-[1.375rem] leading-tight font-bold">Uang Harian</span>
      </div>
      <ul className="mx-auto grid max-w-[30rem] grid-cols-5 lg:mx-0 lg:mt-10 lg:max-w-none lg:grid-cols-1 lg:gap-1">
        {TUJUAN.map((t) => {
          const sekarang = t.layar === aktif;
          return (
            <li key={t.layar}>
              <a
                href={hashUntuk(t.layar)}
                aria-current={sekarang ? 'page' : undefined}
                className={`group transisi-tekan flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-center text-[0.8125rem] leading-tight lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-3 lg:py-0 lg:text-left lg:text-base active:scale-[0.96] lg:active:scale-[0.98] ${
                  sekarang ? 'font-bold text-tinta lg:bg-sorot' : 'font-semibold text-redup hover:text-tinta lg:hover:bg-sorot'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-14 items-center justify-center rounded-full lg:h-8 lg:w-8 ${
                    sekarang ? 'bg-sorot text-aksen' : 'group-hover:bg-sorot'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {IKON[t.layar]}
                  </svg>
                </span>
                {t.label}
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-auto hidden px-2 text-sm text-redup lg:block">Catatan hanya tersimpan di perangkat ini. Tidak perlu akun.</p>
    </nav>
  );
}
