import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Halaman tidak ditemukan',
  robots: { index: false, follow: true },
};

export default function TidakDitemukan() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col justify-center px-4 py-10">
      <p className="font-semibold text-redup">Uang Harian</p>
      <h1 className="mt-2 text-[1.75rem] leading-tight font-bold">Halaman ini tidak ada</h1>
      <p className="mt-3">Mungkin alamatnya salah ketik. Catatan Anda tetap aman di HP ini.</p>
      <div className="mt-8 grid gap-3">
        <a
          href="/"
          className="transisi-tekan inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-aksen px-5 text-[1.0625rem] font-bold text-di-aksen hover:bg-aksen-tekan"
        >
          Buka aplikasi
        </a>
        <a
          href="/tentang/"
          className="transisi-tekan inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-garis-kuat bg-permukaan px-4 font-semibold hover:bg-catatan"
        >
          Kenalan dengan Uang Harian
        </a>
      </div>
    </main>
  );
}
