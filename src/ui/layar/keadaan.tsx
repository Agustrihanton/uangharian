'use client';

// Layar keadaan aplikasi: memuat, galat penyimpanan, dan belum ada periode.
import { useEffect, useState } from 'react';
import { hashUntuk } from '../format';
import { KoinTerbang } from '../komponen/koin-terbang';
import { MaskotCelengan } from '../komponen/maskot';
import { JUDUL_LAYAR, KOLOM, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';

export function LayarMemuat() {
  return (
    <main className={`${KOLOM} gerak-tunda flex min-h-dvh flex-col items-center justify-center gap-3`}>
      <MaskotCelengan className="w-24" />
      <p role="status" className="text-redup">
        Membuka catatan…
      </p>
    </main>
  );
}

export function LayarGalat({ pesan, onCobaLagi }: { pesan: string; onCobaLagi: () => void }) {
  return (
    <main className={`${KOLOM} pt-16 pb-10`}>
      <h1 className={JUDUL_LAYAR}>Catatan belum bisa dibuka</h1>
      <p className="mt-3">
        Aplikasi ini menyimpan catatan di dalam HP. Penyimpanan itu sedang tidak bisa dipakai, biasanya karena
        browser dalam mode penyamaran (incognito) atau memori HP penuh.
      </p>
      <p className="mt-3 text-sm text-redup">Keterangan dari browser: {pesan}</p>
      <ul className="mt-4 list-disc space-y-1 pl-5">
        <li>Tutup mode penyamaran, lalu buka aplikasi dari layar utama HP.</li>
        <li>Kosongkan sedikit memori HP bila hampir penuh.</li>
      </ul>
      <div className="mt-8">
        <button type="button" className={TOMBOL_UTAMA} onClick={onCobaLagi}>
          Coba buka lagi
        </button>
      </div>
    </main>
  );
}

/**
 * iPhone menyimpan data aplikasi di layar utama terpisah dari Safari. Bila belum dipasang, catatan yang
 * diisi di Safari tidak ikut pindah, jadi pasang dulu sebelum mulai mengisi.
 */
function useIphoneBelumDipasang(): boolean {
  const [hasil, setHasil] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const terpasang =
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;
    setHasil(ios && !terpasang);
  }, []);
  return hasil;
}

export function LayarKosong() {
  const iphoneBelumDipasang = useIphoneBelumDipasang();
  return (
    <main
      className={`${KOLOM} flex min-h-dvh flex-col justify-center py-10 lg:grid lg:max-w-[60rem] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:px-10`}
    >
      <div className="relative w-32 lg:w-full lg:max-w-[18rem] lg:justify-self-center">
        <MaskotCelengan koin={false} hidup sasaranKoin className="w-full" />
        <KoinTerbang tujuan="[data-koin-tujuan]" celengan="[data-koin-celengan]" tinggiHujan={90} jeda={1900} ukuran={28} />
      </div>
      <div className="flex flex-col">
        <p className="mt-4 font-bold text-redup">Uang Harian</p>
        <h1 className="mt-2 text-[1.75rem] leading-tight font-bold">Hari ini boleh belanja berapa?</h1>
        <p className="mt-4">
          Isi uang yang masuk dan tanggal gajian berikutnya. Tagihan dan uang per orang disisihkan dulu, sisanya dibagi
          rata menjadi jatah harian sampai gajian.
        </p>
        <p className="mt-3 text-sm text-redup">Semua catatan hanya tersimpan di HP ini. Tidak perlu akun.</p>
        {iphoneBelumDipasang ? (
          <p className="mt-4 rounded-xl bg-catatan px-3 py-2 text-sm leading-snug">
            Di iPhone, pasang dulu ke layar utama sebelum mulai mengisi: ketuk tombol Bagikan, lalu &ldquo;Tambah ke Layar
            Utama&rdquo;. Catatan yang diisi di Safari tidak ikut pindah ke aplikasi di layar utama.
          </p>
        ) : null}
        <a href="/" className={`${TOMBOL_TEKS} -ml-1 self-start`}>
          Kenapa cara ini berhasil?
        </a>
        <div className="mt-8 grid gap-3">
          <a href={hashUntuk('periode-baru')} className={TOMBOL_UTAMA}>
            Atur uang sampai gajian
          </a>
          <a href={hashUntuk('atur')} className={`${TOMBOL_KEDUA} w-full`}>
            Pulihkan dari file backup
          </a>
        </div>
      </div>
    </main>
  );
}

/** Tautan kembali untuk layar yang dibuka tanpa navigasi bawah. */
export function TautanKembali({ ke = 'hari-ini', label = 'Kembali' }: { ke?: Parameters<typeof hashUntuk>[0]; label?: string }) {
  return (
    <a href={hashUntuk(ke)} className={`${TOMBOL_TEKS} -ml-1`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {label}
    </a>
  );
}
