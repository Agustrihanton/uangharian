import { hashUntuk, type Layar } from '../format';

const TUJUAN: { layar: Layar; label: string }[] = [
  { layar: 'hari-ini', label: 'Hari ini' },
  { layar: 'amplop', label: 'Amplop' },
  { layar: 'celengan', label: 'Celengan' },
  { layar: 'atur', label: 'Atur' },
];

/** Empat tujuan nyata, label teks tanpa ikon, di jangkauan jempol. */
export function NavBawah({ aktif }: { aktif: Layar }) {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-latar pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-[30rem] grid-cols-4">
        {TUJUAN.map((t) => {
          const sekarang = t.layar === aktif;
          return (
            <li key={t.layar}>
              <a
                href={hashUntuk(t.layar)}
                aria-current={sekarang ? 'page' : undefined}
                className={`transisi-tekan flex min-h-14 flex-col items-center justify-center px-1 text-center text-[0.9375rem] leading-tight ${
                  sekarang ? 'font-bold text-tinta' : 'font-medium text-redup hover:text-tinta'
                }`}
              >
                {t.label}
                <span
                  aria-hidden="true"
                  className={`mt-1 h-[3px] w-6 rounded-full ${sekarang ? 'bg-aksen' : 'bg-transparent'}`}
                />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
