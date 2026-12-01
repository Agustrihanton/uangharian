// Layar keadaan aplikasi: memuat, galat penyimpanan, dan belum ada periode.
import { hashUntuk } from '../format';
import { JUDUL_LAYAR, KOLOM, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';

export function LayarMemuat() {
  return (
    <main className={`${KOLOM} flex min-h-dvh items-center justify-center`}>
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

export function LayarKosong() {
  return (
    <main className={`${KOLOM} flex min-h-dvh flex-col justify-center py-10`}>
      <p className="font-semibold text-redup">Jatah Harian</p>
      <h1 className="mt-2 text-[1.75rem] leading-tight font-bold">Hari ini boleh belanja berapa?</h1>
      <p className="mt-4">
        Isi uang yang masuk dan tanggal gajian berikutnya. Tagihan dan uang per orang disisihkan dulu, sisanya dibagi
        rata menjadi jatah harian sampai gajian.
      </p>
      <p className="mt-3 text-sm text-redup">Semua catatan hanya tersimpan di HP ini. Tidak perlu akun.</p>
      <a href="/tentang/" className={`${TOMBOL_TEKS} -ml-1 self-start`}>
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
