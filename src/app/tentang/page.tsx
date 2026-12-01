import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { TOMBOL_KEDUA, TOMBOL_UTAMA } from '@/ui/komponen/gaya';
import { MeterSisa } from '@/ui/komponen/meter';
import { ALAMAT_SITUS, DESKRIPSI, metaBerbagi, NAMA_PRODUK } from '../seo';
import { Simulasi } from './simulasi';

const JUDUL = `${NAMA_PRODUK}: hari ini boleh belanja berapa?`;

export const metadata: Metadata = {
  title: { absolute: JUDUL },
  description: DESKRIPSI,
  alternates: { canonical: '/tentang/' },
  ...metaBerbagi(JUDUL, DESKRIPSI, '/tentang/'),
};

const LEBAR = 'mx-auto w-full max-w-5xl px-4 sm:px-6';
const JUDUL_BAGIAN = 'text-[clamp(1.625rem,4.5vw,2.25rem)] leading-tight font-bold';

/** Contoh hitung dari BRIEF.md, angka yang sama dengan test mesin hitung. */
const CONTOH: { label: string; keterangan?: string; nilai: string; tebal?: boolean }[] = [
  { label: 'Uang masuk', nilai: 'Rp 3.000.000' },
  { label: 'Listrik, SPP, cicilan', keterangan: 'Tagihan tetap', nilai: '−Rp 800.000' },
  { label: 'Jajan anak', keterangan: 'Rp 10.000 × 22 hari sekolah', nilai: '−Rp 220.000' },
  { label: 'Uang pribadi ibu', keterangan: 'Amplop', nilai: '−Rp 300.000' },
  { label: 'Nabung di depan', keterangan: 'Langsung ke celengan', nilai: '−Rp 200.000' },
  { label: 'Uang harian', keterangan: 'Dibagi 30 hari', nilai: 'Rp 1.480.000', tebal: true },
];

const PENELITIAN: { teori: string; temuan: ReactNode; diAplikasi: string; sumber: string }[] = [
  {
    teori: 'Uang habis di awal bulan itu pola umum, bukan soal kurang disiplin',
    temuan: (
      <>
        Penerima tunjangan di Amerika Serikat makan lebih sedikit menjelang tunjangan berikutnya: asupan kalori turun 10
        sampai 15 persen selama 30 hari setelah kupon makanan diterima. Pada pensiunan penerima jaminan sosial, belanja
        juga naik tepat setelah uang cair lalu menurun.
      </>
    ),
    diAplikasi: 'Uang dibagi per hari sejak awal, jadi hari-hari menjelang gajian tetap kebagian.',
    sumber: 'Shapiro (2005); Stephens (2003)',
  },
  {
    teori: 'Akuntansi mental: uang yang diberi label lebih mudah dijaga',
    temuan: (
      <>
        Orang tidak memperlakukan semua uang sama. Uang yang sudah diberi nama (&ldquo;uang listrik&rdquo;, &ldquo;uang
        jajan&rdquo;) cenderung dipakai sesuai namanya. Richard Thaler, peraih Nobel Ekonomi 2017, menyebutnya{' '}
        <i>mental accounting</i>.
      </>
    ),
    diAplikasi: 'Tagihan, amplop, celengan, dan jatah hari ini masing-masing punya tempat sendiri.',
    sumber: 'Thaler (1999)',
  },
  {
    teori: 'Uang yang dipisah ke amplop lebih tahan godaan',
    temuan: (
      <>
        Dalam percobaan lapangan dengan buruh berupah mingguan di pedesaan India, sebagian upah disisihkan ke amplop
        tertutup. Rumah tangga yang tabungannya dipecah ke dua amplop menabung lebih banyak: mereka lebih sadar target
        dan lebih jarang membongkar amplop kedua.
      </>
    ),
    diAplikasi: 'Uang per orang dikunci di amplop sendiri dan tidak ikut terpakai untuk belanja dapur.',
    sumber: 'Soman & Cheema (2011); Cheema & Soman (2008)',
  },
  {
    teori: 'Menyisihkan tabungan di depan, bukan menunggu sisa',
    temuan: (
      <>
        Nasabah bank di Filipina yang ditawari rekening tabungan &ldquo;terkunci&rdquo; sampai target tercapai menabung 81
        persen lebih banyak dibanding kelompok pembanding setelah 12 bulan.
      </>
    ),
    diAplikasi: 'Nabung di depan langsung masuk celengan saat periode dibuat, sebelum jatah harian dihitung.',
    sumber: 'Ashraf, Karlan & Yin (2006)',
  },
  {
    teori: 'Uang pas-pasan menyita pikiran',
    temuan: (
      <>
        Saat uang terbatas, sebagian besar perhatian habis untuk menghitung dan khawatir, sehingga keputusan lain jadi
        lebih sulit. Mullainathan dan Shafir menyebutnya beban <i>scarcity</i>.
      </>
    ),
    diAplikasi: 'Yang perlu diingat hanya satu angka: sisa jatah hari ini. Rumusnya dikerjakan aplikasi.',
    sumber: 'Mullainathan & Shafir (2013)',
  },
  {
    teori: 'Belanja yang dicatat terasa lebih nyata',
    temuan: (
      <>
        Rasa &ldquo;sakitnya membayar&rdquo; ikut mengerem belanja. Saat pembayaran terpisah dari saat menikmati
        barangnya, misalnya dibayar belakangan dengan kartu kredit, rasa itu melemah dan orang cenderung belanja lebih
        banyak.
      </>
    ),
    diAplikasi: 'Setiap belanja dicatat saat itu juga dan sisa jatah langsung berkurang di depan mata, jadi pengeluaran tetap terasa.',
    sumber: 'Prelec & Loewenstein (1998)',
  },
];

const PUSTAKA = [
  'Ashraf, N., Karlan, D., & Yin, W. (2006). Tying Odysseus to the mast: Evidence from a commitment savings product in the Philippines. Quarterly Journal of Economics, 121(2), 635–672.',
  'Cheema, A., & Soman, D. (2008). The effect of partitions on controlling consumption. Journal of Marketing Research, 45(6), 665–675.',
  'Mullainathan, S., & Shafir, E. (2013). Scarcity: Why having too little means so much. New York: Times Books.',
  'Prelec, D., & Loewenstein, G. (1998). The red and the black: Mental accounting of savings and debt. Marketing Science, 17(1), 4–28.',
  'Shapiro, J. M. (2005). Is there a daily discount rate? Evidence from the food stamp nutrition cycle. Journal of Public Economics, 89(2–3), 303–325.',
  'Soman, D., & Cheema, A. (2011). Earmarking and partitioning: Increasing saving by low-income households. Journal of Marketing Research, 48(SPL), S14–S22.',
  'Stephens, M. (2003). “3rd of tha month”: Do Social Security recipients smooth consumption between checks? American Economic Review, 93(1), 406–422.',
  'Thaler, R. H. (1999). Mental accounting matters. Journal of Behavioral Decision Making, 12(3), 183–206.',
];

const TANYA: { tanya: string; jawab: string }[] = [
  {
    tanya: 'Kalau hari ini belanja lebih dari jatah?',
    jawab:
      'Sisa jatah hari ini jadi Rp 0 dan kelebihannya otomatis dibagi ke hari-hari berikutnya. Tidak ada angka merah atau teguran. Belanja lebih itu wajar; aplikasi hanya memberi tahu jatah besok yang baru.',
  },
  {
    tanya: 'Kalau ada sisa jatah di malam hari?',
    jawab:
      'Setiap malam aplikasi bertanya: sisanya dicelengin atau jadi tambahan jatah besok. Kalau dicelengin, jatah besok tidak turun, karena yang ditabung hanya sisa yang memang tidak terpakai.',
  },
  {
    tanya: 'Salah isi uang masuk atau tagihan di awal?',
    jawab: 'Buka menu Atur, lalu Ubah periode ini. Catatan belanja tetap aman dan jatah dihitung ulang mulai hari ini.',
  },
  {
    tanya: 'Data saya dikirim ke mana?',
    jawab:
      'Tidak ke mana-mana. Semua catatan tersimpan di HP Anda sendiri. Tidak ada akun, tidak ada server, tidak terhubung ke rekening bank. Supaya aman kalau HP rusak atau ganti HP, simpan file backup dari menu Atur.',
  },
  {
    tanya: 'Apakah bisa memindahkan uang ke rekening?',
    jawab:
      'Tidak. Celengan di aplikasi adalah catatan. Transfer tetap Anda lakukan sendiri lewat bank atau ATM, lalu tandai di aplikasi supaya catatannya sama dengan rekening.',
  },
  {
    tanya: 'Bisa dipakai berdua di dua HP?',
    jawab: 'Belum. Untuk sekarang satu HP dengan satu orang yang mencatat, biasanya yang memegang uang belanja.',
  },
];

function ContohLayar() {
  return (
    <figure className="mx-auto w-full max-w-[20rem]" aria-label="Contoh layar Hari ini di aplikasi">
      <div className="rounded-[2rem] border border-garis-kuat bg-latar p-2 shadow-[0_24px_60px_-28px_rgb(30_27_46/0.45)]">
        <div className="rounded-[1.5rem] bg-permukaan px-5 pt-6 pb-5" aria-hidden="true">
          <p className="text-sm text-redup">Selasa, 1 Desember</p>
          <p className="text-sm font-semibold">30 hari lagi sampai gajian</p>
          <p className="mt-6 text-sm font-semibold text-redup">Sisa jatah hari ini</p>
          <p className="mt-1">
            <AngkaRupiah nilai={29_333} ukuran="keypad" />
          </p>
          <div className="mt-3">
            <MeterSisa sisa={29_333} dari={49_333} tebal />
          </div>
          <p className="mt-2 text-sm leading-snug">Terpakai Rp 20.000 dari jatah Rp 49.333.</p>
          <div className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-aksen font-bold text-di-aksen">
            Catat belanja
          </div>
          <ul className="garis-nota mt-5 text-sm">
            <li className="flex justify-between py-2">
              <span>Sayur dan tempe</span>
              <span className="angka font-semibold">Rp 20.000</span>
            </li>
            <li className="flex justify-between py-2 text-redup">
              <span>Jajan anak</span>
              <span className="angka">Rp 10.000</span>
            </li>
          </ul>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-redup">Satu angka besar: sisa jatah hari ini.</figcaption>
    </figure>
  );
}

/** Data terstruktur untuk mesin pencari: aplikasi web gratis dan daftar tanya jawab di halaman ini. */
function dataTerstruktur(): string {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: NAMA_PRODUK,
        url: `${ALAMAT_SITUS}/`,
        description: DESKRIPSI,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Android, iOS, browser',
        inLanguage: 'id-ID',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
      },
      {
        '@type': 'FAQPage',
        inLanguage: 'id-ID',
        mainEntity: TANYA.map((t) => ({
          '@type': 'Question',
          name: t.tanya,
          acceptedAnswer: { '@type': 'Answer', text: t.jawab },
        })),
      },
    ],
  };
  // `<` di-escape supaya isi JSON tidak bisa menutup tag <script>.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function HalamanTentang() {
  return (
    <div className="pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: dataTerstruktur() }} />
      <header className={`${LEBAR} flex items-center justify-between py-4`}>
        <a href="/tentang/" className="flex items-center gap-2 font-bold">
          <img src="/ikon.svg" alt="" width={28} height={28} className="rounded-md" />
          Uang Harian
        </a>
        <a href="/" className="inline-flex min-h-11 items-center font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta">
          Buka aplikasi
        </a>
      </header>

      <main>
        <section className={`${LEBAR} grid items-center gap-12 pt-8 pb-16 md:grid-cols-[1.15fr_1fr] md:pt-16`}>
          <div>
            <p className="font-semibold text-redup">Gratis · tanpa akun · data tetap di HP</p>
            <h1 className="mt-3 text-[clamp(2.25rem,7vw,3.75rem)] leading-[1.05] font-bold tracking-tight">
              Hari ini boleh belanja berapa?
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg leading-relaxed">
              Uang Harian membagi uang belanja sampai gajian menjadi satu angka per hari. Tagihan dan uang jajan
              disisihkan dulu, sisanya dibagi rata. Kalau hari ini lebih, jatah besok menyesuaikan sendiri.
            </p>
            <div className="mt-8 grid max-w-[26rem] gap-3 sm:grid-cols-2">
              <a href="/" className={TOMBOL_UTAMA}>
                Coba sekarang
              </a>
              <a href="#hitung" className={`${TOMBOL_KEDUA} min-h-14`}>
                Hitung punya Anda
              </a>
            </div>
            <p className="mt-4 text-sm text-redup">Langsung jalan di browser HP. Bisa dipasang di layar utama dan dipakai tanpa internet.</p>
          </div>
          <ContohLayar />
        </section>

        <section id="hitung" className={`${LEBAR} scroll-mt-4 pb-16`} aria-labelledby="judul-hitung">
          <h2 id="judul-hitung" className={JUDUL_BAGIAN}>
            Hitung punya Anda
          </h2>
          <p className="mt-3 max-w-[40rem] text-lg leading-relaxed">
            Masukkan angka kira-kira. Lihat jatah belanja per hari dan berapa yang bisa disisihkan bulan ini.
          </p>
          <div className="mt-8">
            <Simulasi />
          </div>
        </section>

        <section className="bg-catatan py-16" aria-labelledby="judul-masalah">
          <div className={`${LEBAR} grid gap-8 md:grid-cols-2`}>
            <div>
              <h2 id="judul-masalah" className={JUDUL_BAGIAN}>
                Masalahnya bukan kurang hemat
              </h2>
              <p className="mt-4 text-lg leading-relaxed">
                Tiga juta dibagi tiga puluh hari terlihat seperti seratus ribu sehari. Padahal listrik, SPP, cicilan, dan
                uang jajan anak ikut ada di dalamnya. Angka seratus ribu itu menipu, dan uang habis seminggu sebelum gajian.
              </p>
            </div>
            <div className="self-end">
              <p className="leading-relaxed">
                Penelitian di Amerika Serikat menemukan pola yang sama: belanja melonjak setelah uang cair, lalu rumah
                tangga mengencangkan ikat pinggang di hari-hari terakhir. Satu penelitian mencatat asupan kalori
                keluarga penerima kupon makanan turun 10 sampai 15 persen selama sebulan setelah kupon diterima.
              </p>
              <p className="mt-3 text-sm text-redup">Shapiro (2005); Stephens (2003).</p>
            </div>
          </div>
        </section>

        <section id="cara-kerja" className={`${LEBAR} scroll-mt-4 py-16`} aria-labelledby="judul-cara">
          <h2 id="judul-cara" className={JUDUL_BAGIAN}>
            Cara kerjanya
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-[1fr_1.1fr]">
            <ol className="grid gap-8">
              {[
                ['Kunci dulu yang pasti keluar', 'Isi uang masuk dan tanggal gajian berikutnya. Tagihan tetap, uang per orang, dan tabungan disisihkan di depan.'],
                ['Sisanya jadi jatah harian', 'Uang harian dibagi sisa hari sampai gajian. Setiap belanja dicatat dengan keypad besar, beberapa detik saja.'],
                ['Tutup hari setiap malam', 'Ada sisa? Pilih dicelengin atau jadi tambahan besok. Lebih belanja? Jatah hari berikutnya menyesuaikan sendiri.'],
              ].map(([judul, isi], i) => (
                <li key={judul} className="grid grid-cols-[2.5rem_1fr] gap-4">
                  <span className="angka flex size-10 items-center justify-center rounded-full border border-garis-kuat font-bold">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-bold">{judul}</span>
                    <span className="mt-1 block leading-relaxed">{isi}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="rounded-2xl bg-permukaan p-5 sm:p-6">
              <p className="font-semibold text-redup">Contoh satu bulan</p>
              <dl className="garis-nota mt-3">
                {CONTOH.map((b) => (
                  <div key={b.label} className={`flex items-baseline justify-between gap-4 py-3 ${b.tebal ? 'font-bold' : ''}`}>
                    <dt className="min-w-0">
                      {b.label}
                      {b.keterangan ? <span className="block text-sm font-normal text-redup">{b.keterangan}</span> : null}
                    </dt>
                    <dd className="angka shrink-0">{b.nilai}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex items-baseline justify-between gap-3 rounded-xl bg-catatan px-4 py-3">
                <span>Jatah per hari</span>
                <AngkaRupiah nilai={49_333} ukuran="sedang" />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-redup">
                Hari pertama belanja Rp&nbsp;70.000? Jatah besok otomatis jadi (1.480.000 − 70.000) ÷ 29 = Rp&nbsp;48.620. Tidak
                perlu menghitung sendiri.
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-garis py-16" aria-labelledby="judul-penelitian">
          <div className={LEBAR}>
            <h2 id="judul-penelitian" className={JUDUL_BAGIAN}>
              Kenapa cara ini masuk akal
            </h2>
            <p className="mt-4 max-w-[44rem] text-lg leading-relaxed">
              Uang Harian tidak menemukan cara baru. Aplikasi ini menggabungkan beberapa temuan ekonomi perilaku yang
              sudah lama diteliti, lalu membuatnya praktis untuk uang belanja rumah.
            </p>
            <ul className="mt-10 grid gap-x-10 gap-y-10 md:grid-cols-2">
              {PENELITIAN.map((p) => (
                <li key={p.teori} className="border-t border-dashed border-garis-kuat pt-5">
                  <h3 className="text-lg leading-snug font-bold">{p.teori}</h3>
                  <p className="mt-2 leading-relaxed">{p.temuan}</p>
                  <p className="mt-3 leading-relaxed">
                    <span className="font-semibold">Di aplikasi: </span>
                    {p.diAplikasi}
                  </p>
                  <p className="mt-2 text-sm text-redup">{p.sumber}</p>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[44rem] rounded-xl bg-catatan px-4 py-3 text-sm leading-relaxed">
              Penelitian di atas menguji prinsipnya, bukan aplikasi ini. Uang Harian sendiri masih dalam tahap uji coba
              di rumah tangga. Hasil tiap keluarga bisa berbeda.
            </p>
          </div>
        </section>

        <section className={`${LEBAR} grid gap-10 py-16 md:grid-cols-2`} aria-labelledby="judul-privasi">
          <div>
            <h2 id="judul-privasi" className={JUDUL_BAGIAN}>
              Catatan uang Anda tetap di HP Anda
            </h2>
            <p className="mt-4 text-lg leading-relaxed">
              Tidak perlu daftar, tidak perlu login bank. Semua catatan disimpan di HP, dan aplikasi tetap jalan tanpa
              sinyal.
            </p>
          </div>
          <ul className="garis-nota self-end">
            {[
              ['Tanpa akun', 'Buka, isi uang masuk, langsung dapat jatah hari ini.'],
              ['Bisa tanpa internet', 'Setelah dibuka sekali, aplikasi jalan offline.'],
              ['Backup ke file', 'Simpan file backup ke Google Drive atau WhatsApp diri sendiri.'],
              ['Tidak menyentuh rekening', 'Transfer tetap Anda lakukan sendiri; aplikasi hanya mencatat.'],
            ].map(([judul, isi]) => (
              <li key={judul} className="py-3">
                <span className="block font-bold">{judul}</span>
                <span className="block text-redup">{isi}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-catatan py-16" aria-labelledby="judul-pasang">
          <div className={LEBAR}>
            <h2 id="judul-pasang" className={JUDUL_BAGIAN}>
              Pasang di layar utama HP
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-permukaan p-5">
                <h3 className="text-lg font-bold">Android (Chrome)</h3>
                <ol className="mt-3 list-decimal space-y-1 pl-5 leading-relaxed">
                  <li>Buka aplikasi lewat tombol &ldquo;Coba sekarang&rdquo;.</li>
                  <li>Ketuk menu titik tiga di kanan atas.</li>
                  <li>Pilih &ldquo;Tambahkan ke layar utama&rdquo; atau &ldquo;Instal aplikasi&rdquo;.</li>
                </ol>
              </div>
              <div className="rounded-2xl bg-permukaan p-5">
                <h3 className="text-lg font-bold">iPhone (Safari)</h3>
                <ol className="mt-3 list-decimal space-y-1 pl-5 leading-relaxed">
                  <li>Buka aplikasi lewat tombol &ldquo;Coba sekarang&rdquo;, tapi jangan isi apa pun dulu.</li>
                  <li>Ketuk tombol Bagikan di bawah layar, lalu pilih &ldquo;Tambah ke Layar Utama&rdquo;.</li>
                  <li>Buka Uang Harian dari ikon di layar utama, baru mulai mengisi.</li>
                </ol>
                <p className="mt-3 text-sm leading-relaxed text-redup">
                  Di iPhone, catatan yang diisi di Safari tidak ikut pindah ke aplikasi di layar utama.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className={`${LEBAR} py-16`} aria-labelledby="judul-tanya">
          <h2 id="judul-tanya" className={JUDUL_BAGIAN}>
            Pertanyaan yang sering muncul
          </h2>
          <div className="garis-nota mt-8 max-w-[44rem]">
            {TANYA.map((t) => (
              <details key={t.tanya} className="group py-1">
                <summary className="flex min-h-14 list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {t.tanya}
                  <span aria-hidden="true" className="text-2xl leading-none text-redup transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-4 leading-relaxed">{t.jawab}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={`${LEBAR} pb-8`} aria-labelledby="judul-ajak">
          <div className="rounded-3xl bg-permukaan px-6 py-12 text-center sm:px-12">
            <h2 id="judul-ajak" className={JUDUL_BAGIAN}>
              Coba sampai gajian berikutnya
            </h2>
            <p className="mx-auto mt-4 max-w-[34rem] text-lg leading-relaxed">
              Isi uang masuk dan tanggal gajian, sekitar dua menit. Mulai besok, yang perlu dilihat hanya satu angka.
            </p>
            <a href="/" className={`${TOMBOL_UTAMA} mx-auto mt-8 max-w-[20rem]`}>
              Coba sekarang
            </a>
          </div>
        </section>

        <section className={`${LEBAR} pt-12`} aria-labelledby="judul-pustaka">
          <h2 id="judul-pustaka" className="text-lg font-bold">
            Daftar pustaka
          </h2>
          <ul className="mt-4 grid gap-2 text-sm leading-relaxed text-redup">
            {PUSTAKA.map((p) => (
              <li key={p} className="pl-6 -indent-6">
                {p}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={`${LEBAR} mt-12 border-t border-garis pt-6 text-sm text-redup`}>
        <p>Uang Harian oleh Humaira Labs. Masih dalam tahap uji coba dan bukan nasihat keuangan profesional.</p>
        <p className="mt-2">
          <a href="/privasi/" className="underline decoration-garis-kuat underline-offset-4 hover:decoration-tinta">
            Kebijakan privasi
          </a>
        </p>
      </footer>
    </div>
  );
}
