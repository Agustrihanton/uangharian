'use client';

import { useEffect, useState } from 'react';

/** Cek versi baru paling sering sekali per jam, saat aplikasi kembali dibuka dari latar belakang. */
const JEDA_CEK_MS = 60 * 60 * 1000;

export function DaftarSw() {
  const [adaVersiBaru, setAdaVersiBaru] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    // Halaman yang sudah dikendalikan service worker lama: pergantian controller berarti versi baru aktif.
    const sudahTerkendali = Boolean(sw.controller);
    const saatGanti = () => {
      if (sudahTerkendali) setAdaVersiBaru(true);
    };
    sw.addEventListener('controllerchange', saatGanti);

    let registrasi: ServiceWorkerRegistration | null = null;
    let cekTerakhir = Date.now();
    // Gagal mendaftar hanya mematikan mode offline; aplikasi tetap jalan online.
    sw.register('/sw.js')
      .then((r) => {
        registrasi = r;
      })
      .catch(() => undefined);

    // Aplikasi terpasang yang dibiarkan terbuka tidak pernah bernavigasi, jadi tidak pernah cek versi sendiri.
    const saatTerlihat = () => {
      if (document.visibilityState !== 'visible' || !registrasi) return;
      if (Date.now() - cekTerakhir < JEDA_CEK_MS) return;
      cekTerakhir = Date.now();
      registrasi.update().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', saatTerlihat);
    return () => {
      sw.removeEventListener('controllerchange', saatGanti);
      document.removeEventListener('visibilitychange', saatTerlihat);
    };
  }, []);

  if (!adaVersiBaru) return null;
  // Tidak memuat ulang otomatis: pengguna mungkin sedang mengetik nominal.
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-30 border-b border-garis bg-catatan pt-[env(safe-area-inset-top)]"
    >
      <div className="mx-auto flex max-w-[30rem] items-center justify-between gap-3 px-4 py-2">
        <p className="text-sm leading-snug">Versi baru Uang Harian sudah siap.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-11 shrink-0 items-center px-1 font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta"
        >
          Muat ulang
        </button>
      </div>
    </div>
  );
}
