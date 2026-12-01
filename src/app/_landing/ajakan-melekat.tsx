'use client';

import { useEffect, useState } from 'react';

/**
 * Bilah ajakan di bawah layar HP. Muncul setelah tombol di bagian atas terlewat, dan sembunyi lagi saat
 * ajakan lain (ringkasan simulasi, ajakan penutup) atau footer terlihat, supaya tidak ada dua tombol yang sama di satu layar.
 */
export function AjakanMelekat({ href, atas, sembunyiDi }: { href: string; atas: string; sembunyiDi: readonly string[] }) {
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    const elAtas = document.getElementById(atas);
    if (!elAtas) return;
    const elSembunyi = sembunyiDi.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    let atasTerlewat = false;
    const terlihat = new Set<Element>();
    const pengamat = new IntersectionObserver((entri) => {
      for (const e of entri) {
        if (e.target === elAtas) atasTerlewat = !e.isIntersecting && e.boundingClientRect.top < 0;
        else if (e.isIntersecting) terlihat.add(e.target);
        else terlihat.delete(e.target);
      }
      setTampil(atasTerlewat && terlihat.size === 0);
    });
    pengamat.observe(elAtas);
    for (const el of elSembunyi) pengamat.observe(el);
    return () => pengamat.disconnect();
  }, [atas, sembunyiDi]);

  return (
    <div
      inert={!tampil}
      className={`transisi-geser fixed inset-x-0 bottom-0 z-30 border-t border-garis bg-permukaan px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(61_35_66/0.35)] md:hidden ${
        tampil ? 'translate-y-0' : 'translate-y-[calc(100%+1rem)]'
      }`}
    >
      <div className="mx-auto flex max-w-md items-center gap-3">
        <p className="min-w-0 flex-1 text-sm leading-snug">
          <span className="block font-extrabold">Hari ini boleh belanja berapa?</span>
          <span className="text-redup">Gratis, tanpa daftar</span>
        </p>
        <a
          href={href}
          className="transisi-tekan inline-flex min-h-12 shrink-0 items-center rounded-full bg-aksen px-5 font-extrabold text-di-aksen hover:bg-aksen-tekan"
        >
          Coba gratis
        </a>
      </div>
    </div>
  );
}
