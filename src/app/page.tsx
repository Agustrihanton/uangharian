import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { MaskotCelengan } from '@/ui/komponen/maskot';
import { KoinTerbang } from '@/ui/komponen/koin-terbang';
import { MeterSisa } from '@/ui/komponen/meter';
import { AjakanMelekat } from './_landing/ajakan-melekat';
import { AlihkanTerpasang } from './_landing/alihkan-terpasang';
import { CeritaSehari } from './_landing/cerita-sehari';
import { IkonStiker, LabelSeksi, LangitMalam, Stabilo, type NamaIkon } from './_landing/hias';
import { SimulasiSebulan } from './_landing/sebulan';
import { Simulasi } from './_landing/simulasi';
import { ALAMAT_SITUS, DESKRIPSI, metaBerbagi, NAMA_PRODUK } from './seo';

const JUDUL = `${NAMA_PRODUK}: hari ini boleh belanja berapa?`;

export const metadata: Metadata = {
  title: { absolute: JUDUL },
  description: DESKRIPSI,
  alternates: { canonical: '/' },
  ...metaBerbagi(JUDUL, DESKRIPSI, '/'),
};

const LEBAR = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const JUDUL_BAGIAN = 'font-judul text-[clamp(1.875rem,5vw,2.75rem)] leading-[1.1] font-semibold';
const TOMBOL_BESAR =
  'transisi-tekan inline-flex min-h-14 items-center justify-center rounded-full bg-aksen px-7 text-center text-[1.0625rem] font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:translate-y-1 active:shadow-none';
const TOMBOL_LEMBUT =
  'transisi-tekan inline-flex min-h-14 items-center justify-center rounded-full border-2 border-garis-kuat bg-permukaan px-7 text-center text-[1.0625rem] font-extrabold shadow-tombol-kedua hover:bg-sorot active:translate-y-[3px] active:shadow-none';
const APP = '/app/';

/** Pesan usulan ke pasangan/keluarga. Pengguna sendiri yang memilih kontak dan menekan kirim di WhatsApp. */
const TEKS_USULAN = [
  'Hai, aku mau coba atur uang belanja pakai Uang Harian.',
  '',
  'Tagihan, kebutuhan, dan tabungan keluarga tetap dikunci dulu di awal bulan, sisanya dibagi jadi jatah per hari sampai gajian. Jadi uang rumah dan tabungan keluarga tetap aman.',
  '',
  'Usulanku: kalau tiap malam ada sisa jatah, sisanya boleh jadi tabunganku atau buat keperluanku sendiri ya, misalnya skincare atau jajan. Biar aku makin semangat hemat.',
  '',
  'Ini aplikasinya: https://uangharian.vercel.app',
].join('\n');
const TAUTAN_USULAN = `https://wa.me/?text=${encodeURIComponent(TEKS_USULAN)}`;

const IDE_SISA: { judul: string; isi: string; ikon: NamaIkon }[] = [
  { judul: 'Tabungan sendiri', isi: 'Pegangan kalau ada keperluan mendadak, tanpa harus minta lagi.', ikon: 'tabungan' },
  { judul: 'Skincare', isi: 'Rawat diri dari hasil hemat sendiri, tanpa rasa bersalah.', ikon: 'skincare' },
  { judul: 'Jajan kesukaan', isi: 'Boba, bakso, atau kopi sore. Tenang, memang dari sisa jatahmu.', ikon: 'jajan' },
  { judul: 'Hadiah kecil', isi: 'Buat diri sendiri, anak, atau orang tua di akhir bulan.', ikon: 'hadiah' },
];

const PRIVASI: { judul: string; isi: string; ikon: NamaIkon }[] = [
  { judul: 'Tanpa akun', isi: 'Buka, isi uang masuk, langsung dapat jatah hari ini.', ikon: 'tanpa-akun' },
  { judul: 'Bisa tanpa internet', isi: 'Setelah dibuka sekali, aplikasi jalan offline.', ikon: 'offline' },
  { judul: 'Backup ke file', isi: 'Simpan file backup ke Google Drive atau WhatsApp diri sendiri.', ikon: 'backup' },
  { judul: 'Tidak menyentuh rekening', isi: 'Transfer tetap kamu lakukan sendiri; aplikasi hanya mencatat.', ikon: 'rekening' },
];

/** Kemiringan ubin ikon bergantian, seperti stiker yang ditempel tangan. */
const MIRING = [-4, 3, -2, 4, -3, 2];

const COCOK = ['Ibu rumah tangga', 'Ibu bekerja', 'Pengantin baru', 'Anak kos', 'Yang pegang uang belanja keluarga'];

/** Contoh hitung landing, sama dengan `CONTOH_BULAN` (`tests/ui/simulasi-bulan.test.ts` mencocokkannya ke mesin hitung). */
const CONTOH: { label: string; keterangan?: string; nilai: string; tebal?: boolean }[] = [
  { label: 'Uang masuk', nilai: 'Rp 10.000.000' },
  { label: 'Cicilan, listrik, SPP', keterangan: 'Tagihan tetap', nilai: '−Rp 3.700.000' },
  { label: 'Jajan anak', keterangan: 'Rp 25.000 × 22 hari sekolah', nilai: '−Rp 550.000' },
  { label: 'Uang pribadi', keterangan: 'Amplop', nilai: '−Rp 750.000' },
  { label: 'Nabung di depan', keterangan: 'Tabungan keluarga, langsung ke celengan', nilai: '−Rp 1.000.000' },
  { label: 'Uang harian', keterangan: 'Dibagi 30 hari', nilai: 'Rp 4.000.000', tebal: true },
];

/** `diIndonesia`: temuan penelitian di Indonesia yang menguatkan prinsip yang sama (sumbernya ikut ditulis di `sumber`). */
const PENELITIAN: {
  teori: string;
  temuan: ReactNode;
  diIndonesia?: ReactNode;
  diAplikasi: string;
  sumber: string;
  ikon: NamaIkon;
  /** Angka temuan yang ditonjolkan, diambil apa adanya dari `temuan` atau `diIndonesia`. */
  angka?: { nilai: string; arti: string };
}[] = [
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
    ikon: 'kalender',
    angka: { nilai: '10–15%', arti: 'turunnya asupan kalori keluarga di Amerika Serikat dalam 30 hari setelah kupon makanan diterima' },
  },
  {
    teori: 'Uang yang diberi label lebih mudah dijaga',
    temuan: (
      <>
        Orang tidak memperlakukan semua uang sama. Uang yang sudah diberi nama (&ldquo;uang listrik&rdquo;, &ldquo;uang
        jajan&rdquo;) cenderung dipakai sesuai namanya. Richard Thaler, peraih Nobel Ekonomi 2017, menyebutnya{' '}
        <i>mental accounting</i>.
      </>
    ),
    diIndonesia: (
      <>
        Survei terhadap 124 ibu rumah tangga di Surabaya menemukan: ibu yang lebih terbiasa memilah uang ke pos-pos
        tertentu (<i>mental budgeting</i>) cenderung lebih baik mengelola keuangan rumah tangga.
      </>
    ),
    diAplikasi: 'Tagihan, amplop, celengan, dan jatah hari ini masing-masing punya tempat sendiri.',
    sumber: 'Thaler (1999); Chrisandi, Halim & Yuwanto (2019)',
    ikon: 'label',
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
    ikon: 'amplop',
  },
  {
    teori: 'Nabung di depan, bukan menunggu sisa',
    temuan: (
      <>
        Nasabah bank di Filipina yang ditawari rekening tabungan &ldquo;terkunci&rdquo; sampai target tercapai menabung 81
        persen lebih banyak dibanding kelompok pembanding setelah 12 bulan.
      </>
    ),
    diIndonesia: (
      <>
        Arisan bekerja dengan prinsip serupa. Data survei rumah tangga IFLS tahun 2000, 2007, dan 2014 menunjukkan ikut
        arisan berdampak positif pada total aset rumah tangga, dan pesertanya sebagian besar perempuan. Menurut
        penelitinya, setoran rutin itulah yang memaksa disiplin menabung.
      </>
    ),
    diAplikasi: 'Tabungan keluarga (nabung di depan) langsung masuk celengan saat periode dibuat, sebelum jatah harian dihitung.',
    sumber: 'Ashraf, Karlan & Yin (2006); Ajija & Siddiqui (2021)',
    ikon: 'gembok',
    angka: { nilai: '81%', arti: 'lebih banyak tabungan nasabah di Filipina setelah 12 bulan memakai rekening terkunci' },
  },
  {
    teori: 'Uang pas-pasan bikin pikiran penuh',
    temuan: (
      <>
        Saat uang terbatas, sebagian besar perhatian habis untuk menghitung dan khawatir, sehingga keputusan lain jadi
        lebih sulit. Mullainathan dan Shafir menyebutnya beban <i>scarcity</i>.
      </>
    ),
    diIndonesia: (
      <>
        Tahu saja belum cukup. Sebanyak 93,61 persen masyarakat sudah memakai layanan keuangan, tetapi baru 69,57 persen
        yang melek keuangan. Dalam percobaan lapangan di Indonesia, pelatihan keuangan tidak membuat keluarga
        membuka tabungan, kecuali yang tidak pernah sekolah. Dorongan kecil yang praktis justru berpengaruh: menaikkan
        hadiah dari US$3 ke US$14 membuat yang membuka rekening naik dari 3,5 menjadi 12,7 persen.
      </>
    ),
    diAplikasi: 'Yang perlu diingat hanya satu angka: sisa jatah hari ini. Rumusnya dikerjakan aplikasi.',
    sumber: 'Mullainathan & Shafir (2013); OJK, LPS & BPS (2026); Cole, Sampson & Zia (2011)',
    ikon: 'pikiran',
    angka: { nilai: '69,57%', arti: 'masyarakat Indonesia yang melek keuangan, padahal 93,61% sudah memakai layanan keuangan' },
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
    diAplikasi: 'Setiap belanja dicatat saat itu juga dan sisa jatah langsung berkurang di depan mata.',
    sumber: 'Prelec & Loewenstein (1998)',
    ikon: 'nota',
  },
];

const KELOMPOK_TANYA = [
  { nama: 'Sehari-hari', warna: 'bg-catatan' },
  { nama: 'Catatan dan HP', warna: 'bg-catatan' },
] as const;

const TANYA: { tanya: string; jawab: string; kelompok: (typeof KELOMPOK_TANYA)[number]['nama'] }[] = [
  {
    kelompok: 'Sehari-hari',
    tanya: 'Kalau hari ini belanja lebih dari jatah?',
    jawab:
      'Sebelum disimpan, aplikasi bertanya sekali dan memberi tahu jatah besok yang baru. Ini sekalian menjaga dari salah ketik nominal. Kalau disimpan, sisa jatah hari ini jadi Rp 0 dan kelebihannya dibagi ke hari-hari berikutnya. Tidak ada angka merah atau teguran; belanja lebih itu wajar.',
  },
  {
    kelompok: 'Sehari-hari',
    tanya: 'Kalau ada sisa jatah di malam hari?',
    jawab:
      'Setiap malam mulai jam pengingat (bawaan 21.00), aplikasi mengajak tutup hari, lalu sisanya dicelengin dan terkumpul terpisah di celengan. Kalau hari sebelumnya belanja lebih, sisa jatah dipakai dulu menutup kelebihan itu, baru lebihnya dicelengin. Jadi yang masuk celengan hanya yang benar-benar hemat, dan jatah besok tetap seperti biasa. Lupa mencatat sesudah hari ditutup? Tutup hari terakhir bisa dibuka lagi.',
  },
  {
    kelompok: 'Sehari-hari',
    tanya: 'Sisa jatah boleh dipakai untuk diri sendiri?',
    jawab:
      'Boleh, justru itu tujuannya. Tagihan, kebutuhan rumah, dan tabungan keluarga (nabung di depan) sudah dikunci di awal, jadi sisa jatah harian yang kamu celengin jadi tabungan hasil hematmu sendiri: untuk tabungan, skincare, atau jajan. Supaya jelas, sepakati dulu dengan pasangan; ada pesan usulan siap kirim lewat WhatsApp di halaman ini.',
  },
  {
    kelompok: 'Sehari-hari',
    tanya: 'Bisa dicatat belanja apa dan pakai uang yang mana?',
    jawab:
      'Bisa. Saat mencatat, tulis belanja apa atau ketuk pilihan cepat seperti Sayur dan lauk, lalu pilih uangnya diambil dari uang harian, amplop, atau celengan. Belanja dari amplop atau celengan tidak mengurangi jatah harian.',
  },
  {
    kelompok: 'Sehari-hari',
    tanya: 'Bisa kirim catatan belanja ke WhatsApp?',
    jawab:
      'Bisa. Di layar Hari ini ada tombol Kirim ke WhatsApp. Ringkasan belanja hari ini terbuka di WhatsApp dan kamu tinggal pilih mau dikirim ke siapa. Tidak ada yang terkirim tanpa kamu tekan kirim sendiri.',
  },
  {
    kelompok: 'Sehari-hari',
    tanya: 'Salah isi uang masuk atau tagihan di awal?',
    jawab: 'Buka menu Atur, lalu Ubah periode ini. Catatan belanja tetap aman dan jatah dihitung ulang mulai hari ini.',
  },
  {
    kelompok: 'Catatan dan HP',
    tanya: 'Data saya dikirim ke mana?',
    jawab:
      'Tidak ke mana-mana. Semua catatan tersimpan di HP kamu sendiri. Tidak ada akun, tidak ada server, tidak terhubung ke rekening bank. Supaya aman kalau HP rusak atau ganti HP, simpan file backup dari menu Atur.',
  },
  {
    kelompok: 'Catatan dan HP',
    tanya: 'Bisa dipakai berdua di dua HP?',
    jawab:
      'Belum. Untuk sekarang satu HP dengan satu orang yang mencatat, biasanya yang memegang uang belanja. Yang lain bisa dikirimi ringkasan lewat WhatsApp.',
  },
];

/** Data terstruktur untuk mesin pencari: aplikasi web gratis dan daftar tanya jawab di halaman ini. */
function dataTerstruktur(): string {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: NAMA_PRODUK,
        url: `${ALAMAT_SITUS}${APP}`,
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

function ContohLayar() {
  return (
    <figure className="relative isolate mx-auto w-full max-w-[19rem]" aria-label="Contoh layar Hari ini di aplikasi">
      {/* Bulatan krem dan lingkar putus-putus ala nota di belakang HP: memberi kedalaman tanpa gradien. */}
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 -z-10 size-84 -translate-1/2 rounded-full bg-catatan sm:size-108" />
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 -z-10 size-96 -translate-1/2 rounded-full border-2 border-dashed border-garis-kuat/30 sm:size-124" />
      <div className="rounded-[2.5rem] border-[6px] border-tinta/90 bg-permukaan p-2 shadow-[0_30px_60px_-30px_rgb(61_35_66/0.55)]">
        <div className="rounded-[1.9rem] bg-latar px-5 pt-6 pb-5" aria-hidden="true">
          <p className="text-sm text-redup">Selasa, 1 Desember</p>
          <p className="text-sm font-bold">30 hari lagi sampai gajian</p>
          <p className="mt-5 text-sm font-bold text-redup">Sisa jatah hari ini</p>
          <p className="mt-1" data-koin-asal="">
            <AngkaRupiah nilai={78_333} ukuran="keypad" />
          </p>
          <div className="mt-3">
            <MeterSisa sisa={78_333} dari={133_333} tebal />
          </div>
          <p className="mt-2 text-sm leading-snug">Terpakai Rp&nbsp;55.000 dari jatah Rp&nbsp;133.333.</p>
          <div className="gerak-denyut mt-4 flex min-h-12 items-center justify-center rounded-full bg-aksen font-extrabold text-di-aksen">
            Catat belanja
          </div>
          <ul className="garis-nota mt-4 text-sm">
            <li className="flex justify-between py-2">
              <span>Sayur dan tempe</span>
              <span className="angka font-bold">Rp 55.000</span>
            </li>
            <li className="flex justify-between py-2 text-redup">
              <span>Jajan anak</span>
              <span className="angka">Rp 25.000</span>
            </li>
          </ul>
        </div>
      </div>
      {/* Label melayang di luar tepi layar contoh, supaya tidak menutupi isinya. */}
      <div aria-hidden="true" data-koin-sorot="" className="gerak-melayang absolute -top-5 -right-2 rotate-[5deg] rounded-2xl bg-sisih px-3 py-2 text-sm font-extrabold stiker sm:-right-12">
        +Rp 25.000 dicelengin
      </div>
      <div aria-hidden="true" className="gerak-melayang-lambat absolute -right-2 -bottom-5 rotate-[-4deg] rounded-2xl bg-permukaan px-3 py-2 text-sm font-extrabold stiker sm:-right-12">
        Terkirim ke WhatsApp
      </div>
      <MaskotCelengan koin={false} hidup sasaranKoin className="absolute -bottom-10 -left-10 z-10 w-28 sm:-left-16 sm:w-32" />
      <KoinTerbang asal="[data-koin-asal]" tujuan="[data-koin-tujuan]" celengan="[data-koin-celengan]" sorot="[data-koin-sorot]" />
      <figcaption className="sr-only">Satu angka besar: sisa jatah hari ini.</figcaption>
    </figure>
  );
}

function ContohWhatsApp() {
  return (
    <div className="mx-auto w-full max-w-[22rem] rounded-[2rem] bg-[#e9f7ef] p-4 dark:bg-[#1f2c27]" aria-hidden="true">
      <p className="text-center text-xs font-bold text-redup">WhatsApp</p>
      <div className="gerak-melayang-lambat mt-3 ml-auto max-w-[17rem] rounded-2xl rounded-tr-md bg-[#d9fdd3] px-4 py-3 text-sm leading-relaxed text-[#1f2a24] shadow-sm dark:bg-[#1d4a3a] dark:text-[#e9f7ef]">
        <p className="font-bold">Belanja Selasa, 1 Desember</p>
        <p className="mt-2">• Sayur dan tempe: Rp 55.000</p>
        <p>• Jajan anak: Rp 25.000</p>
        <p className="font-bold">Total: Rp 80.000</p>
        <p className="mt-2">Jatah hari ini: Rp 133.333</p>
        <p>Sisa jatah: Rp 78.333</p>
        <p>Uang harian tersisa Rp 3.945.000 untuk 30 hari sampai gajian</p>
        <p className="mt-2 text-xs opacity-75">Dicatat dengan Uang Harian</p>
      </div>
    </div>
  );
}

export default function HalamanUtama() {
  return (
    <div className="overflow-x-clip pb-16">
      <AlihkanTerpasang />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: dataTerstruktur() }} />

      <header className={`${LEBAR} flex items-center justify-between py-4`}>
        <a href="/" className="flex items-center gap-2 font-judul text-xl font-semibold">
          <MaskotCelengan className="w-10" koin={false} />
          Uang Harian
        </a>
        <a href={APP} className="inline-flex min-h-11 items-center rounded-full bg-catatan px-4 font-extrabold hover:bg-garis">
          Buka aplikasi
        </a>
      </header>

      <main>
        <section className={`${LEBAR} grid items-center gap-16 pt-6 pb-20 md:grid-cols-[1.1fr_1fr] md:pt-12`}>
          <div>
            <p className="inline-flex flex-wrap items-center gap-x-2 rounded-full bg-catatan px-4 py-1.5 text-sm font-bold">
              Gratis · tanpa daftar · data aman di HP
            </p>
            <h1 className="mt-5 font-judul text-[clamp(2.5rem,8vw,4.25rem)] leading-[1.02] font-semibold">
              Hari ini boleh belanja <Stabilo masuk>berapa?</Stabilo>
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed">
              Uang Harian membagi uang belanja sampai gajian jadi satu angka per hari. Tagihan dan jajan anak disisihkan
              dulu, sisanya jadi jatah harian. Ada sisa? Celengin buat tabungan, skincare, atau jajanmu sendiri.
            </p>
            <div id="ajakan-atas" className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={APP} className={TOMBOL_BESAR}>
                Coba gratis sekarang
              </a>
              <a href="#hitung" className={TOMBOL_LEMBUT}>
                Hitung punya saya
              </a>
            </div>
            <p className="mt-4 text-sm text-redup">Langsung jalan di browser HP. Bisa dipasang di layar utama dan dipakai tanpa internet.</p>
          </div>
          <ContohLayar />
        </section>

        <section className={`${LEBAR} pb-16`} aria-label="Cocok untuk siapa">
          <p className="text-center font-bold text-redup">Cocok untuk</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {COCOK.map((c) => (
              <li
                key={c}
                className="rounded-full bg-catatan px-4 py-2 font-bold"
              >
                {c}
              </li>
            ))}
          </ul>
        </section>

        <section id="hitung" className="scroll-mt-4 bg-catatan py-16" aria-labelledby="judul-hitung">
          <div className={LEBAR}>
            <LabelSeksi>Hitung sendiri</LabelSeksi>
            <h2 id="judul-hitung" className={JUDUL_BAGIAN}>
              Bulan ini bisa <Stabilo>nyisihkan</Stabilo> berapa?
            </h2>
            <p className="mt-3 max-w-[40rem] text-lg leading-relaxed">
              Masukkan angka kira-kira. Lihat jatah belanja per hari dan berapa yang bisa kamu sisihkan bulan ini.
            </p>
            <div className="mt-8">
              <Simulasi />
            </div>
          </div>
        </section>

        <section className={`${LEBAR} grid gap-8 py-20 md:grid-cols-2`} aria-labelledby="judul-masalah">
          <div>
            <LabelSeksi>Tanggal tua</LabelSeksi>
            <h2 id="judul-masalah" className={JUDUL_BAGIAN}>
              Bukan karena kurang hemat
            </h2>
            <p className="mt-4 text-lg leading-relaxed">
              Sepuluh juta dibagi tiga puluh hari kelihatannya tiga ratus ribu lebih sehari. Padahal cicilan, listrik, SPP,
              dan jajan anak ikut ada di dalamnya. Angka tiga ratus ribu itu menipu, dan uang habis seminggu sebelum gajian.
            </p>
          </div>
          <div className="kartu self-end rounded-3xl p-6">
            <IkonStiker nama="kalender" className="mb-4" />
            <p className="leading-relaxed">
              Penelitian di Amerika Serikat menemukan pola yang sama: belanja melonjak setelah uang cair, lalu rumah tangga
              mengencangkan ikat pinggang di hari-hari terakhir. Satu penelitian mencatat asupan kalori keluarga penerima
              kupon makanan turun 10 sampai 15 persen selama sebulan setelah kupon diterima. Di sini polanya sudah punya
              nama sendiri: tanggal tua.
            </p>
            <p className="mt-3 text-sm text-redup">Shapiro (2005); Stephens (2003).</p>
          </div>
        </section>

        <section id="cara-kerja" className={`${LEBAR} scroll-mt-4 pb-20`} aria-labelledby="judul-cara">
          <LabelSeksi>Cara kerja</LabelSeksi>
          <h2 id="judul-cara" className={JUDUL_BAGIAN}>
            Sehari pakai Uang Harian
          </h2>
          <p className="mt-3 max-w-[40rem] text-lg leading-relaxed">
            Dari gajian, belanja di pasar, sampai sisa jatah masuk celengan. Ketuk waktunya untuk melihat tiap bagian.
          </p>
          <div className="mt-10">
            <CeritaSehari />
          </div>

          <div className="kartu mt-12 grid items-start gap-6 rounded-3xl p-6 sm:p-8 md:grid-cols-[1fr_1fr]">
            <div>
              <p className="font-judul text-xl font-semibold">Contoh satu bulan</p>
              <dl className="garis-nota mt-3">
                {CONTOH.map((b) => (
                  <div key={b.label} className={`flex items-baseline justify-between gap-4 py-3 ${b.tebal ? 'font-extrabold' : ''}`}>
                    <dt className="min-w-0">
                      {b.label}
                      {b.keterangan ? <span className="block text-sm font-normal text-redup">{b.keterangan}</span> : null}
                    </dt>
                    <dd className="angka shrink-0">{b.nilai}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-3xl bg-catatan p-6 md:mt-10">
              <p className="font-bold text-redup">Jatah per hari</p>
              <p className="mt-1">
                <AngkaRupiah nilai={133_333} />
              </p>
              <div className="mt-5 grid gap-3">
                <div className="stiker rounded-2xl bg-permukaan p-4">
                  <p className="font-judul text-lg font-semibold">Belanja lebih dari jatah?</p>
                  <p className="mt-1 leading-relaxed">
                    Hari pertama belanja Rp&nbsp;180.000, lebih Rp&nbsp;46.667. Sebelum disimpan, aplikasi bertanya dulu: yakin
                    dicatat? Kalau ya, kelebihannya dibagi ke hari-hari berikutnya, jadi jatah besok turun jadi (4.000.000 −
                    180.000) ÷ 29 = Rp&nbsp;131.724.
                  </p>
                </div>
                <div className="stiker rounded-2xl bg-permukaan p-4">
                  <p className="font-judul text-lg font-semibold">Masih ada sisa?</p>
                  <p className="mt-1 leading-relaxed">
                    Hari pertama belanja Rp&nbsp;80.000, sisa jatah Rp&nbsp;53.333 langsung kelihatan. Malamnya sisa itu
                    dicelengin, terkumpul terpisah, dan jatah besok tetap Rp&nbsp;133.333.
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-redup">Semua dihitung aplikasi. Tidak perlu menghitung sendiri.</p>
            </div>
          </div>
        </section>

        <section id="sebulan" className="scroll-mt-4 bg-catatan py-20" aria-labelledby="judul-sebulan">
          <div className={LEBAR}>
            <LabelSeksi>Simulasi 30 hari</LabelSeksi>
            <h2 id="judul-sebulan" className={JUDUL_BAGIAN}>
              Sebulan sampai gajian, diputar dalam 20 detik
            </h2>
            <p className="mt-3 max-w-[44rem] text-lg leading-relaxed">
              Contoh di atas, dijalani 30 hari. Pilih gaya belanja yang paling mirip denganmu, lalu lihat jatah harian
              bekerja: sisa jatah yang benar-benar hemat masuk celengan, dan belanja lebih di hari Sabtu ditutup dulu dari sisa
              hari-hari sesudahnya.
            </p>
            <div className="mt-8">
              <SimulasiSebulan hrefAplikasi={APP} />
            </div>
            <p className="mt-6 max-w-[48rem] text-sm leading-relaxed text-redup">
              Jalur &ldquo;tanpa patokan harian&rdquo; adalah ilustrasi, bukan hasil penelitian tentang aplikasi ini.
              Asumsinya: tanpa satu angka per hari, belanja minggu pertama setelah gajian 50 persen lebih longgar, minggu
              kedua 25 persen, sesudahnya 10 persen, mengikuti pola belanja yang naik setelah uang cair (Stephens, 2003;
              Shapiro, 2005). Jalur &ldquo;pakai Uang Harian&rdquo; dihitung dengan rumus yang sama dengan aplikasi; belanja
              tiap hari mengikuti pola gaya belanja dikali jatah biasa, jadi tidak ikut mengecil saat jatah turun.
            </p>
          </div>
        </section>

        <section className="bg-sisih py-20" aria-labelledby="judul-sisa">
          <div className={LEBAR}>
            <div className="grid items-start gap-10 md:grid-cols-[1.1fr_1fr]">
              <div>
                <LabelSeksi>Hasil hemat</LabelSeksi>
                <h2 id="judul-sisa" className={JUDUL_BAGIAN}>
                  Sisa jatah harian, uang buat <Stabilo>kamu sendiri</Stabilo>
                </h2>
                <p className="mt-4 text-lg leading-relaxed">
                  Hemat tidak harus berarti menahan diri terus. Tabungan keluarga sudah disisihkan di depan saat gajian.
                  Sisa jatah tiap malam kamu cicil ke celengan jadi tabungan hasil hemat: mau ditabung, beli skincare, jajan
                  kesukaan, atau hadiah kecil, kamu yang tentukan.
                </p>
                <p className="kartu mt-4 inline-flex flex-wrap items-baseline gap-x-2 rounded-2xl px-5 py-3 text-lg">
                  Sisa <strong className="angka">Rp 25.000</strong> sehari jadi{' '}
                  <strong className="angka font-judul text-2xl">Rp 750.000</strong> sebulan.
                </p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {IDE_SISA.map((ide, i) => (
                    <li key={ide.judul} className="kartu flex items-start gap-4 rounded-3xl p-5">
                      <IkonStiker nama={ide.ikon} miring={MIRING[i]} />
                      <span className="min-w-0">
                        <span className="block font-judul text-lg font-semibold">{ide.judul}</span>
                        <span className="mt-1 block leading-relaxed">{ide.isi}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="kartu rounded-4xl p-6 sm:p-8">
                <h3 className="font-judul text-2xl leading-snug font-semibold">Sepakati dulu dengan pasangan</h3>
                <p className="mt-3 leading-relaxed">
                  Ajak suami atau keluarga sepakat: tagihan, kebutuhan rumah, dan tabungan keluarga tetap aman, sisa jatah
                  harian jadi hak kamu. Kamu jadi semangat hemat, uang rumah tidak takut kurang sampai gajian.
                </p>
                <div className="mt-5 rounded-2xl rounded-tr-md bg-[#d9fdd3] px-4 py-3 text-sm leading-relaxed text-[#1f2a24] dark:bg-[#1d4a3a] dark:text-[#e9f7ef]">
                  <p>Hai, aku mau coba atur uang belanja pakai Uang Harian. &hellip;</p>
                  <p className="mt-2">
                    Usulanku: kalau tiap malam ada sisa jatah, sisanya boleh jadi tabunganku atau buat keperluanku sendiri
                    ya, misalnya skincare atau jajan. Biar aku makin semangat hemat.
                  </p>
                </div>
                <a href={TAUTAN_USULAN} target="_blank" rel="noopener noreferrer" className="transisi-tekan mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-aksen px-4 text-center text-base font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:translate-y-1 active:shadow-none sm:px-7 sm:text-[1.0625rem]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z" />
                    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" />
                  </svg>
                  Kirim usulan lewat WhatsApp
                </a>
                <p className="mt-3 text-center text-sm text-redup">Pesannya bisa kamu ubah dulu sebelum dikirim.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-permukaan py-20" aria-labelledby="judul-wa">
          <div className={`${LEBAR} grid items-center gap-12 md:grid-cols-2`}>
            <div>
              <LabelSeksi>Lapor belanja</LabelSeksi>
              <h2 id="judul-wa" className={JUDUL_BAGIAN}>
                Kirim catatan belanja ke WhatsApp
              </h2>
              <p className="mt-4 text-lg leading-relaxed">
                Mau lapor ke pasangan, ibu, atau simpan untuk diri sendiri? Sekali ketuk, ringkasan belanja hari ini
                terbuka di WhatsApp: daftar belanja, totalnya, dan sisa jatah. Kamu yang pilih mau dikirim ke siapa.
              </p>
              <ul className="mt-6 grid gap-2 font-bold">
                <li>• Rapi, tanpa ketik ulang</li>
                <li>• Tidak terkirim tanpa kamu tekan kirim</li>
                <li>• Catatanmu tetap tersimpan di HP</li>
              </ul>
            </div>
            <ContohWhatsApp />
          </div>
        </section>

        <section id="penelitian" className={`${LEBAR} scroll-mt-4 py-20`} aria-labelledby="judul-penelitian">
          <LabelSeksi>Dasar penelitian</LabelSeksi>
          <h2 id="judul-penelitian" className={JUDUL_BAGIAN}>
            Kenapa cara ini masuk akal
          </h2>
          <p className="mt-4 max-w-[44rem] text-lg leading-relaxed">
            Uang Harian tidak menemukan cara baru. Aplikasi ini menggabungkan beberapa temuan ekonomi perilaku yang sudah
            lama diteliti di banyak negara, termasuk Indonesia, lalu membuatnya praktis untuk uang belanja rumah.
          </p>
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PENELITIAN.map((p, i) => (
              <li key={p.teori} className="kartu flex flex-col rounded-3xl p-6">
                <IkonStiker nama={p.ikon} miring={MIRING[i]} />
                <h3 className="mt-5 font-judul text-xl leading-snug font-semibold">{p.teori}</h3>
                {p.angka ? (
                  <p className="mt-4">
                    <span className="angka block font-judul text-[2.75rem] leading-none font-semibold">{p.angka.nilai}</span>
                    <span className="mt-2 block text-sm leading-snug text-redup">{p.angka.arti}</span>
                  </p>
                ) : null}
                <p className="mt-4 rounded-2xl bg-catatan px-4 py-3 leading-relaxed">
                  <span className="font-extrabold">Di aplikasi: </span>
                  {p.diAplikasi}
                </p>
                {/* Isi temuan dilipat supaya enam kartu tidak jadi dinding teks; tetap ada di halaman untuk mesin pencari. */}
                <details className="group mt-auto pt-4">
                  <summary className="flex min-h-11 list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
                    <span className="underline decoration-garis-kuat decoration-2 underline-offset-4 group-hover:decoration-tinta">
                      Baca temuannya
                    </span>
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="mt-2 leading-relaxed">{p.temuan}</p>
                  {p.diIndonesia ? (
                    <p className="mt-3 border-l-4 border-garis-kuat pl-3 leading-relaxed">
                      <span className="font-extrabold">Di Indonesia: </span>
                      {p.diIndonesia}
                    </p>
                  ) : null}
                </details>
                <p className="mt-2 text-sm text-redup">{p.sumber}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[44rem] rounded-2xl bg-catatan px-5 py-4 text-sm leading-relaxed">
            Penelitian di atas menguji prinsipnya, bukan aplikasi ini. Penelitian yang memakai data survei menunjukkan
            hubungan, belum tentu sebab-akibat. Uang Harian sendiri masih dalam tahap uji coba di rumah tangga. Hasil tiap
            keluarga bisa berbeda.{' '}
            <a href="/sumber/" className="font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta">
              Lihat daftar sumber lengkap
            </a>
            .
          </p>
        </section>

        <section className={`${LEBAR} grid gap-10 pb-20 md:grid-cols-2`} aria-labelledby="judul-privasi">
          <div className="rounded-3xl bg-catatan p-8">
            <LabelSeksi>Privasi</LabelSeksi>
            <h2 id="judul-privasi" className={JUDUL_BAGIAN}>
              Catatan uangmu tetap di <Stabilo>HP-mu</Stabilo>
            </h2>
            <p className="mt-4 text-lg leading-relaxed">
              Tidak perlu daftar, tidak perlu login bank. Semua catatan disimpan di HP, dan aplikasi tetap jalan tanpa
              sinyal.
            </p>
          </div>
          <ul className="grid content-center gap-3">
            {PRIVASI.map((p, i) => (
              <li key={p.judul} className="kartu flex items-center gap-4 rounded-2xl px-5 py-4">
                <IkonStiker nama={p.ikon} miring={MIRING[i]} />
                <span className="min-w-0">
                  <span className="block font-extrabold">{p.judul}</span>
                  <span className="block text-redup">{p.isi}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-catatan py-20" aria-labelledby="judul-pasang">
          <div className={LEBAR}>
            <LabelSeksi>Pasang aplikasi</LabelSeksi>
            <h2 id="judul-pasang" className={JUDUL_BAGIAN}>
              Pasang di layar utama HP
            </h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="kartu rounded-3xl p-6">
                <h3 className="font-judul text-xl font-semibold">Android (Chrome)</h3>
                <ol className="mt-3 list-decimal space-y-1 pl-5 leading-relaxed">
                  <li>Buka aplikasi lewat tombol &ldquo;Coba gratis sekarang&rdquo;.</li>
                  <li>Ketuk menu titik tiga di kanan atas.</li>
                  <li>Pilih &ldquo;Tambahkan ke layar utama&rdquo; atau &ldquo;Instal aplikasi&rdquo;.</li>
                </ol>
              </div>
              <div className="kartu rounded-3xl p-6">
                <h3 className="font-judul text-xl font-semibold">iPhone (Safari)</h3>
                <ol className="mt-3 list-decimal space-y-1 pl-5 leading-relaxed">
                  <li>Buka aplikasi lewat tombol &ldquo;Coba gratis sekarang&rdquo;, tapi jangan isi apa pun dulu.</li>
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

        <section
          className={`${LEBAR} grid gap-10 py-20 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}
          aria-labelledby="judul-tanya"
        >
          <div className="lg:sticky lg:top-8 lg:self-start">
            <LabelSeksi>Tanya jawab</LabelSeksi>
            <h2 id="judul-tanya" className={JUDUL_BAGIAN}>
              Yang sering ditanyakan
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-redup">
              Jawaban singkat soal pemakaian sehari-hari dan ke mana catatanmu disimpan.
            </p>
            <div className="mt-8 hidden items-end gap-3 lg:flex">
              <MaskotCelengan className="w-24 shrink-0" />
              <p className="rounded-3xl rounded-bl-md bg-catatan px-5 py-4 leading-snug">
                Masih ragu? Coba saja langsung. Gratis, tanpa akun, dan catatannya bisa dihapus kapan saja.
              </p>
            </div>
          </div>
          <div className="grid gap-10">
            {KELOMPOK_TANYA.map((k) => (
              <div key={k.nama}>
                <h3 className={`inline-flex rounded-full px-4 py-1.5 font-extrabold ${k.warna}`}>{k.nama}</h3>
                <div className="garis-nota kartu mt-4 rounded-3xl px-5 sm:px-7">
                  {TANYA.filter((t) => t.kelompok === k.nama).map((t) => (
                    <details key={t.tanya} className="group">
                      <summary className="flex min-h-16 list-none items-center justify-between gap-4 py-4 text-[1.0625rem] leading-snug font-bold sm:text-lg [&::-webkit-details-marker]:hidden">
                        {t.tanya}
                        <span
                          aria-hidden="true"
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-catatan text-tinta transition-transform group-open:rotate-180 group-open:bg-aksen group-open:text-di-aksen motion-reduce:transition-none"
                        >
                          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </span>
                      </summary>
                      <p className="max-w-[40rem] pr-2 pb-6 leading-relaxed sm:pr-12">{t.jawab}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="ajakan-bawah" className={`${LEBAR} pb-8`} aria-labelledby="judul-ajak">
          {/* Blok malam: ajakan penutup memakai suasana tutup hari, saat sisa jatah dicelengin. */}
          <div className="relative isolate overflow-hidden rounded-[2.5rem] border border-tepi bg-malam px-6 py-14 text-center text-di-malam sm:px-12">
            <LangitMalam />
            <div className="relative mx-auto w-36">
              <MaskotCelengan koin={false} hidup sasaranKoin className="w-36" />
              <KoinTerbang tujuan="[data-koin-tujuan]" celengan="[data-koin-celengan]" tinggiHujan={110} jeda={1400} ukuran={30} />
            </div>
            <h2 id="judul-ajak" className={`${JUDUL_BAGIAN} mt-4`}>
              Coba sampai gajian berikutnya, yuk
            </h2>
            <p className="mx-auto mt-4 max-w-[34rem] text-lg leading-relaxed">
              Isi uang masuk dan tanggal gajian, kira-kira dua menit. Mulai besok, yang perlu dilihat cuma satu angka.
            </p>
            <a href={APP} className={`${TOMBOL_BESAR} mt-8`}>
              Coba gratis sekarang
            </a>
            <p className="mt-4 text-sm text-malam-redup">Tanpa daftar. Tidak cocok? Catatannya bisa dihapus kapan saja dari menu Atur.</p>
          </div>
        </section>

      </main>

      <AjakanMelekat href={APP} atas="ajakan-atas" sembunyiDi={['ajakan-sebulan', 'ajakan-bawah', 'kaki']} />

      <footer id="kaki" className={`${LEBAR} mt-12 border-t border-garis pt-6 text-sm text-redup`}>
        <p>Uang Harian oleh Humaira Labs. Masih dalam tahap uji coba dan bukan nasihat keuangan profesional.</p>
        <p className="mt-2 flex flex-wrap gap-x-5">
          <a href="/privasi/" className="inline-flex min-h-11 items-center underline decoration-garis-kuat underline-offset-4 hover:decoration-tinta">
            Kebijakan privasi
          </a>
          <a href="/sumber/" className="inline-flex min-h-11 items-center underline decoration-garis-kuat underline-offset-4 hover:decoration-tinta">
            Sumber penelitian
          </a>
          <a href={APP} className="inline-flex min-h-11 items-center underline decoration-garis-kuat underline-offset-4 hover:decoration-tinta">
            Buka aplikasi
          </a>
        </p>
      </footer>
    </div>
  );
}
