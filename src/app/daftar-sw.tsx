'use client';

import { useEffect } from 'react';

export function DaftarSw() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    // Registration failure only disables offline mode; the app keeps working online.
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);
  return null;
}
