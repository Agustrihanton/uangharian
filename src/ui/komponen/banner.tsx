import type { ReactNode } from 'react';

/**
 * Pengingat yang bisa ditunda. Latar kertas lebih gelap, bukan kuning atau merah: pengingat adalah
 * ajakan, bukan alarm (DESIGN.md, Nada). Aksi di dalamnya memakai teks tinta, bukan rose.
 */
export function Banner({ children, aksi }: { children: ReactNode; aksi: ReactNode }) {
  return (
    <section className="rounded-2xl bg-catatan px-4 pt-3 pb-1" aria-label="Pengingat">
      <p className="leading-snug">{children}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4">{aksi}</div>
    </section>
  );
}
