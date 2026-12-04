'use client';

import { useEffect, useState } from 'react';
import { TOMBOL_TEKS } from '@/ui/komponen/gaya';
import { Ilustrasi } from '@/ui/komponen/ilustrasi';

/** Cek versi baru paling sering sekali per jam, saat aplikasi kembali dibuka dari latar belakang. */
const JEDA_CEK_MS = 60 * 60 * 1000;

export function DaftarSw() {
  const [adaVersiBaru, setAdaVersiBaru] = useState(false);
  // "Nanti": versi baru tetap terpasang dan dipakai saat aplikasi dibuka lagi.
  const [ditunda, setDitunda] = useState(false);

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

  if (!adaVersiBaru || ditunda) return null;
  // Tidak memuat ulang otomatis dan tidak merebut fokus: pengguna mungkin sedang mengetik nominal.
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]"
    >
      <div className="kartu pointer-events-auto mx-auto flex max-w-[28rem] items-start gap-3 rounded-3xl p-4">
        <Ilustrasi nama="kado" ukuran={40} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Versi baru Uang Harian sudah siap</p>
          <p className="mt-0.5 text-sm leading-snug text-redup">Muat ulang untuk memakainya. Catatan di HP ini tetap aman.</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="transisi-tekan inline-flex min-h-11 items-center rounded-full bg-aksen px-5 font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:scale-[0.98] active:bg-aksen-tekan"
            >
              Muat ulang
            </button>
            <button type="button" onClick={() => setDitunda(true)} className={TOMBOL_TEKS}>
              Nanti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
