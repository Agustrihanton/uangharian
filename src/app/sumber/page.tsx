import type { Metadata } from 'next';
import { metaBerbagi } from '../seo';
import { RingkasanPenelitian } from './penelitian';
import { DI_INDONESIA, NEGARA_LAIN } from './pustaka';

const JUDUL = 'Daftar pustaka';
const DESKRIPSI = 'Daftar pustaka dan ringkasan temuan penelitian di Indonesia dan negara lain yang dirujuk Uang Harian.';

export const metadata: Metadata = {
  title: JUDUL,
  description: DESKRIPSI,
  alternates: { canonical: '/sumber/' },
  ...metaBerbagi(`${JUDUL} · Uang Harian`, DESKRIPSI, '/sumber/'),
};

const TAUTAN = 'inline-flex min-h-11 items-center font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta';

function Daftar({ judul, isi }: { judul: string; isi: readonly string[] }) {
  return (
    <section className="mt-8">
      <h2 className="inline-flex rounded-full bg-catatan px-4 py-1.5 font-extrabold">{judul}</h2>
      <ul className="garis-nota kartu mt-4 rounded-3xl px-5 sm:px-7">
        {isi.map((p) => (
          <li key={p} className="py-4 pl-6 -indent-6 leading-relaxed">
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Halaman daftar pustaka (P22 di BRIEF): landing hanya menautkannya dari footer. */
export default function HalamanSumber() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-20 sm:px-6">
      <a href="/" className={TAUTAN}>
        Uang Harian
      </a>
      <h1 className="mt-6 text-[clamp(1.875rem,6vw,2.5rem)] leading-tight font-bold">{JUDUL}</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Cara kerja Uang Harian disusun dari penelitian ekonomi perilaku berikut. Penelitian ini menguji prinsipnya, bukan
        aplikasi Uang Harian, dan hasil tiap keluarga bisa berbeda.
      </p>

      <Daftar judul="Penelitian di Indonesia" isi={DI_INDONESIA} />
      <Daftar judul="Penelitian di negara lain" isi={NEGARA_LAIN} />

      <section className="mt-14" aria-labelledby="judul-ringkasan">
        <h2 id="judul-ringkasan" className="font-judul text-2xl leading-snug font-semibold">
          Ringkasan temuan
        </h2>
        <p className="mt-2 leading-relaxed text-redup">
          Penelitian yang memakai data survei menunjukkan hubungan, belum tentu sebab-akibat.
        </p>
        <RingkasanPenelitian />
      </section>

      <p className="mt-10">
        <a href="/" className={TAUTAN}>
          Kembali ke halaman utama
        </a>
      </p>
    </main>
  );
}
