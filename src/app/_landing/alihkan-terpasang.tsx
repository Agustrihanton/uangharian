'use client';

import { useEffect } from 'react';

/**
 * Aplikasi yang sudah terpasang dari versi lama masih membuka `/` (start_url lama) sampai manifest
 * diperbarui browser. Di mode terpasang, langsung ke aplikasi, bukan ke landing page.
 */
export function AlihkanTerpasang() {
  useEffect(() => {
    const terpasang =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (terpasang) window.location.replace(`/app/${window.location.hash}`);
  }, []);
  return null;
}
