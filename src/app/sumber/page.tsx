import type { Metadata } from 'next';
import { metaBerbagi } from '../seo';

const JUDUL = 'Sumber penelitian';
const DESKRIPSI = 'Daftar lengkap penelitian di Indonesia dan negara lain yang dirujuk Uang Harian.';

export const metadata: Metadata = {
  title: JUDUL,
  description: DESKRIPSI,
  alternates: { canonical: '/sumber/' },
  ...metaBerbagi(`${JUDUL} · Uang Harian`, DESKRIPSI, '/sumber/'),
};

// Gaya APA, urut abjad di tiap kelompok. Ringkasan temuannya ada di bagian "Kenapa cara ini masuk akal" di landing page.
const DI_INDONESIA = [
  'Ajija, S. R., & Siddiqui, A. I. (2021). Impact of joining rotating savings and credit associations (ROSCAs) on household assets in Indonesia. The Journal of Developing Areas, 55(3), 205–216.',
  'Chrisandi, A. A., Halim S., L. V., & Yuwanto, L. (2019). Hubungan mental budgeting dan management of household finance dengan mediator self control pada ibu rumah tangga. Calyptra: Jurnal Ilmiah Mahasiswa Universitas Surabaya, 7(2).',
  'Cole, S., Sampson, T., & Zia, B. (2011). Prices or knowledge? What drives demand for financial services in emerging markets? The Journal of Finance, 66(6), 1933–1967.',
  'Otoritas Jasa Keuangan, Lembaga Penjamin Simpanan, & Badan Pusat Statistik. (2026). Survei Nasional Literasi dan Inklusi Keuangan (SNLIK) Tahun 2026. Jakarta.',
];

const NEGARA_LAIN = [
  'Ashraf, N., Karlan, D., & Yin, W. (2006). Tying Odysseus to the mast: Evidence from a commitment savings product in the Philippines. Quarterly Journal of Economics, 121(2), 635–672.',
  'Cheema, A., & Soman, D. (2008). The effect of partitions on controlling consumption. Journal of Marketing Research, 45(6), 665–675.',
  'Mullainathan, S., & Shafir, E. (2013). Scarcity: Why having too little means so much. New York: Times Books.',
  'Prelec, D., & Loewenstein, G. (1998). The red and the black: Mental accounting of savings and debt. Marketing Science, 17(1), 4–28.',
  'Shapiro, J. M. (2005). Is there a daily discount rate? Evidence from the food stamp nutrition cycle. Journal of Public Economics, 89(2–3), 303–325.',
  'Soman, D., & Cheema, A. (2011). Earmarking and partitioning: Increasing saving by low-income households. Journal of Marketing Research, 48(SPL), S14–S22.',
  'Stephens, M. (2003). “3rd of tha month”: Do Social Security recipients smooth consumption between checks? American Economic Review, 93(1), 406–422.',
  'Thaler, R. H. (1999). Mental accounting matters. Journal of Behavioral Decision Making, 12(3), 183–206.',
];

function Daftar({ judul, isi, warna }: { judul: string; isi: string[]; warna: string }) {
  return (
    <section className="mt-10">
      <h2 className={`inline-flex rounded-full px-4 py-1.5 font-extrabold ${warna}`}>{judul}</h2>
      <ul className="garis-nota mt-4 rounded-3xl bg-permukaan px-5 sm:px-7">
        {isi.map((p) => (
          <li key={p} className="py-4 pl-6 -indent-6 leading-relaxed">
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function HalamanSumber() {
  return (
    <main className="mx-auto w-full max-w-[48rem] px-4 pt-6 pb-20 sm:px-6">
      <a
        href="/"
        className="inline-flex min-h-11 items-center font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta"
      >
        Uang Harian
      </a>
      <h1 className="mt-6 text-[clamp(1.875rem,6vw,2.5rem)] leading-tight font-bold">{JUDUL}</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Penelitian yang dirujuk di halaman utama. Penelitian ini menguji prinsipnya, bukan aplikasi Uang Harian.
        Penelitian yang memakai data survei menunjukkan hubungan, belum tentu sebab-akibat.
      </p>

      <Daftar judul="Penelitian di Indonesia" isi={DI_INDONESIA} warna="bg-catatan" />
      <Daftar judul="Penelitian di negara lain" isi={NEGARA_LAIN} warna="bg-catatan" />

      <p className="mt-10">
        <a
          href="/#penelitian"
          className="inline-flex min-h-11 items-center font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta"
        >
          Kembali ke ringkasan temuannya
        </a>
      </p>
    </main>
  );
}
