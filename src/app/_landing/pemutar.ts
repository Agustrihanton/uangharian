'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Status untuk animasi cerita di landing page: berjalan hanya saat bagian itu terlihat di layar dan tab
 * aktif (hemat baterai), dan tidak berjalan sendiri bila pengguna memilih kurangi gerakan.
 */
export function useBolehPutar(ref: RefObject<HTMLElement | null>, ambang = 0.35) {
  const [terlihat, setTerlihat] = useState(false);
  const [tabAktif, setTabAktif] = useState(true);
  const [kurangiGerak, setKurangiGerak] = useState(false);
  const [pernahTerlihat, setPernahTerlihat] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ubahGerak = () => setKurangiGerak(media.matches);
    const ubahTab = () => setTabAktif(document.visibilityState === 'visible');
    ubahGerak();
    ubahTab();
    const pengamat = new IntersectionObserver(
      ([e]) => {
        const ya = Boolean(e?.isIntersecting);
        setTerlihat(ya);
        if (ya) setPernahTerlihat(true);
      },
      { threshold: ambang },
    );
    pengamat.observe(el);
    media.addEventListener('change', ubahGerak);
    document.addEventListener('visibilitychange', ubahTab);
    return () => {
      pengamat.disconnect();
      media.removeEventListener('change', ubahGerak);
      document.removeEventListener('visibilitychange', ubahTab);
    };
  }, [ref, ambang]);

  return { aktif: terlihat && tabAktif, pernahTerlihat, kurangiGerak };
}
