import type { Metadata } from 'next';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { Ilustrasi, type NamaIlustrasi } from '@/ui/komponen/ilustrasi';
import { KoinTerbang } from '@/ui/komponen/koin-terbang';
import { MaskotCelengan } from '@/ui/komponen/maskot';
import { MeterSisa } from '@/ui/komponen/meter';
import { URL_DUKUNGAN } from '@/ui/dukungan';
import { SKRIP_ALIHKAN } from '@/ui/penanda-data';
import { AjakanMelekat } from './_landing/ajakan-melekat';
import { AlihkanTerpasang } from './_landing/alihkan-terpasang';
import { CeritaSehari } from './_landing/cerita-sehari';
import { LabelSeksi, LangitMalam, Stabilo } from './_landing/hias';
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
  'transisi-tekan inline-flex min-h-14 items-center justify-center rounded-full bg-aksen px-7 text-center text-[1.0625rem] font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:scale-[0.98]';
const TOMBOL_LEMBUT =
  'transisi-tekan inline-flex min-h-14 items-center justify-center rounded-full bg-catatan px-7 text-center text-[1.0625rem] font-extrabold hover:bg-sorot active:scale-[0.98]';
const TAUTAN = 'underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta';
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

type Ubin = { judul: string; isi: string; ilustrasi: NamaIlustrasi };

/** Urutannya memang urutan pemakaian: saat gajian, sehari-hari, lalu malam hari. */
const LANGKAH: Ubin[] = [
  { judul: 'Kunci tagihan dulu', isi: 'Tagihan, jajan anak, dan tabungan disisihkan saat gajian.', ilustrasi: 'gembok' },
  { judul: 'Dapat jatah harian', isi: 'Sisanya dibagi rata sampai gajian. Cukup lihat satu angka.', ilustrasi: 'koin' },
  { judul: 'Sisa malam dicelengin', isi: 'Ada sisa jatah? Tutup hari, sisanya masuk celengan.', ilustrasi: 'bulan' },
];

const IDE_SISA: Ubin[] = [
  { judul: 'Tabungan sendiri', isi: 'Pegangan kalau ada perlu mendadak.', ilustrasi: 'kantong-uang' },
  { judul: 'Skincare', isi: 'Rawat diri tanpa rasa bersalah.', ilustrasi: 'losion' },
  { judul: 'Jajan kesukaan', isi: 'Boba, bakso, atau kopi sore.', ilustrasi: 'boba' },
  { judul: 'Hadiah kecil', isi: 'Buat diri sendiri atau orang tersayang.', ilustrasi: 'kado' },
];

const AMAN: Ubin[] = [
  { judul: 'Tanpa akun dan rekening', isi: 'Tidak perlu daftar, tidak login bank.', ilustrasi: 'rahasia' },
  { judul: 'Bisa tanpa internet', isi: 'Setelah dibuka sekali, jalan offline.', ilustrasi: 'pesawat' },
  { judul: 'Backup ke file', isi: 'Simpan ke Google Drive atau WhatsApp sendiri.', ilustrasi: 'map' },
  { judul: 'Kirim ke WhatsApp', isi: 'Ringkasan belanja hari ini, sekali ketuk.', ilustrasi: 'balon-chat' },
];

const TANYA: { tanya: string; jawab: string }[] = [
  {
    tanya: 'Kalau hari ini belanja lebih dari jatah?',
    jawab:
      'Sebelum disimpan, aplikasi bertanya sekali, sekalian menjaga dari salah ketik nominal. Kelebihannya dibagi ke hari-hari berikutnya. Tidak ada angka merah atau teguran.',
  },
  {
    tanya: 'Kalau ada sisa jatah di malam hari?',
    jawab:
      'Mulai jam pengingat (bawaan 21.00), aplikasi mengajak tutup hari. Sisanya bisa dicelengin dan terkumpul terpisah. Kalau hari sebelumnya belanja lebih, sisa dipakai menutup kelebihan itu dulu.',
  },
  {
    tanya: 'Sisa jatah boleh dipakai untuk diri sendiri?',
    jawab:
      'Boleh, justru itu tujuannya. Tagihan, kebutuhan rumah, dan tabungan keluarga sudah dikunci di awal. Sepakati dulu dengan pasangan; pesan usulannya ada di halaman ini.',
  },
  {
    tanya: 'Data saya dikirim ke mana?',
    jawab:
      'Tidak ke mana-mana. Semua catatan tersimpan di HP kamu, tanpa akun, tanpa server, dan tidak terhubung ke rekening bank. Simpan file backup dari menu Atur supaya aman kalau ganti HP.',
  },
  {
    tanya: 'Bisa dipakai berdua di dua HP?',
    jawab: 'Belum. Untuk sekarang satu HP untuk yang memegang uang belanja. Yang lain bisa dikirimi ringkasan lewat WhatsApp.',
  },
  {
    tanya: 'Bagaimana memasang di layar utama HP?',
    jawab:
      'Android (Chrome): buka aplikasi, ketuk menu titik tiga, lalu pilih Instal aplikasi atau Tambahkan ke layar utama. iPhone (Safari): buka aplikasi tanpa mengisi apa pun, ketuk Bagikan, pilih Tambah ke Layar Utama, lalu mulai mengisi dari ikon itu. Catatan yang diisi di Safari tidak ikut pindah ke ikon.',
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
    <figure className="relative isolate mx-auto w-full max-w-76" aria-label="Contoh layar Hari ini di aplikasi">
      {/* Bulatan krem di belakang HP: memberi kedalaman tanpa gradien. */}
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 -z-10 size-84 -translate-1/2 rounded-full bg-catatan sm:size-108" />
      <div className="rounded-[2.6rem] bg-tinta p-1.75 shadow-ponsel">
        <div className="rounded-[2.15rem] bg-latar px-5 pt-6 pb-5" aria-hidden="true">
          <p className="text-sm text-redup">Selasa, 1 Desember</p>
          <p className="text-sm font-bold">30 hari lagi sampai gajian</p>
          <div className="kartu mt-4 rounded-2xl p-4">
            <p className="text-sm font-bold text-redup">Sisa jatah hari ini</p>
            <p className="mt-1" data-koin-asal="">
              <AngkaRupiah nilai={78_333} ukuran="keypad" />
            </p>
            <div className="mt-3">
              <MeterSisa sisa={78_333} dari={133_333} tebal />
            </div>
            <p className="mt-2 text-sm leading-snug">Terpakai Rp&nbsp;55.000 dari jatah Rp&nbsp;133.333.</p>
            <div className="gerak-denyut mt-4 flex min-h-12 items-center justify-center rounded-full bg-aksen font-extrabold text-di-aksen shadow-tombol">
              Catat belanja
            </div>
          </div>
          <ul className="garis-nota mt-3 text-sm">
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

/** Ubin bergambar: ilustrasi, judul pendek, dan satu kalimat. */
function KartuUbin({ ubin, className = '' }: { ubin: Ubin; className?: string }) {
  return (
    <li className={`kartu flex flex-col gap-2 rounded-3xl p-4 sm:p-5 ${className}`}>
      <Ilustrasi nama={ubin.ilustrasi} ukuran={48} />
      <span className="font-judul text-lg leading-snug font-semibold">{ubin.judul}</span>
      <span className="text-sm leading-snug text-redup sm:text-base">{ubin.isi}</span>
    </li>
  );
}

/** Hati kecil untuk tautan traktir cendol (Trakteer); warna aksen karena ia tautan (aksi). */
function IkonHati() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-aksen" fill="currentColor">
      <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.1 3.5 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.5 0 5.5 3.6 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
    </svg>
  );
}

export default function HalamanUtama() {
  return (
    <div className="overflow-x-clip pb-16">
      {/* Paling atas supaya pengguna yang sudah punya catatan pindah ke aplikasi sebelum landing tergambar. */}
      <script dangerouslySetInnerHTML={{ __html: SKRIP_ALIHKAN }} />
      <AlihkanTerpasang />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: dataTerstruktur() }} />

      <header className={`${LEBAR} flex items-center justify-between py-4`}>
        <a href="/" className="flex items-center gap-2 font-judul text-xl font-semibold">
          <MaskotCelengan className="w-10" koin={false} />
          Uang Harian
        </a>
        <div className="flex items-center gap-2">
          {/* Di HP header tidak muat tiga isi; tautan traktir cendol pindah ke bawah tombol hero. */}
          <a
            href={URL_DUKUNGAN}
            target="_blank"
            rel="noopener noreferrer"
            className="transisi-tekan hidden min-h-11 items-center gap-1.5 rounded-full px-3 font-extrabold hover:bg-sorot sm:inline-flex"
          >
            <IkonHati />
            Traktir cendol
          </a>
          <a href={APP} className="transisi-tekan inline-flex min-h-11 items-center rounded-full bg-catatan px-4 font-extrabold hover:bg-sorot">
            Buka aplikasi
          </a>
        </div>
      </header>

      <main>
        <section className={`${LEBAR} grid items-center gap-16 pt-6 pb-24 md:grid-cols-[1.1fr_1fr] md:pt-12 md:pb-28`}>
          <div>
            <p className="font-bold text-redup">Untuk yang pegang uang belanja rumah</p>
            <h1 className="mt-3 font-judul text-[clamp(2.5rem,8vw,4.25rem)] leading-[1.02] font-semibold">
              Hari ini boleh belanja <Stabilo masuk>berapa?</Stabilo>
            </h1>
            <p className="mt-5 max-w-120 text-lg leading-relaxed">
              Satu angka per hari sampai gajian. Sisanya bisa kamu celengin buat tabungan, skincare, atau jajan.
            </p>
            <div id="ajakan-atas" className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={APP} className={TOMBOL_BESAR}>
                Coba gratis
              </a>
              <a href="#hitung" className={TOMBOL_LEMBUT}>
                Hitung punya saya
              </a>
            </div>
            <p className="mt-4 text-sm text-redup">Gratis · tanpa akun · bisa tanpa internet</p>
            <a
              href={URL_DUKUNGAN}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold sm:hidden ${TAUTAN}`}
            >
              <IkonHati />
              Bermanfaat? Traktir cendol untuk pembuatnya
            </a>
          </div>
          <ContohLayar />
        </section>

        <section id="cara-kerja" className={`${LEBAR} scroll-mt-4 pb-24`} aria-labelledby="judul-cara">
          <LabelSeksi>Cara kerja</LabelSeksi>
          <h2 id="judul-cara" className={JUDUL_BAGIAN}>
            Tiga langkah, satu angka
          </h2>
          <ol className="mt-8 grid gap-3 md:grid-cols-3">
            {LANGKAH.map((l, i) => (
              <li key={l.judul} className="kartu flex items-center gap-4 rounded-3xl p-4 md:flex-col md:items-start md:p-6">
                <Ilustrasi nama={l.ilustrasi} ukuran={56} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-redup">Langkah {i + 1}</span>
                  <span className="block font-judul text-xl leading-snug font-semibold">{l.judul}</span>
                  <span className="mt-1 block leading-snug text-redup">{l.isi}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-16">
            <CeritaSehari />
          </div>
        </section>

        <section id="hitung" className="scroll-mt-4 bg-catatan py-20" aria-labelledby="judul-hitung">
          <div className={LEBAR}>
            <LabelSeksi>Hitung sendiri</LabelSeksi>
            <h2 id="judul-hitung" className={JUDUL_BAGIAN}>
              Bulan ini bisa <Stabilo>nyisihkan</Stabilo> berapa?
            </h2>
            <p className="mt-3 text-lg text-redup">Isi angka kira-kira, hasilnya langsung muncul.</p>
            <div className="mt-8">
              <Simulasi />
            </div>
          </div>
        </section>

        <section className="bg-sisih py-20" aria-labelledby="judul-sisa">
          <div className={`${LEBAR} grid items-start gap-10 md:grid-cols-[1.1fr_1fr]`}>
            <div>
              <LabelSeksi>Hasil hemat</LabelSeksi>
              <h2 id="judul-sisa" className={JUDUL_BAGIAN}>
                Sisa jatah, uang buat <Stabilo>kamu sendiri</Stabilo>
              </h2>
              <p className="kartu mt-5 inline-flex flex-wrap items-baseline gap-x-2 rounded-2xl px-5 py-3 text-lg">
                Sisa <strong className="angka">Rp 25.000</strong> sehari jadi{' '}
                <strong className="angka font-judul text-2xl">Rp 750.000</strong> sebulan.
              </p>
              <ul className="mt-6 grid grid-cols-2 gap-3">
                {IDE_SISA.map((ide) => (
                  <KartuUbin key={ide.judul} ubin={ide} />
                ))}
              </ul>
            </div>
            <div className="kartu rounded-4xl p-6 sm:p-8">
              <h3 className="font-judul text-2xl leading-snug font-semibold">Sepakati dulu dengan pasangan</h3>
              <p className="mt-3 leading-relaxed">Tagihan dan tabungan keluarga tetap aman. Sisa jatah harian jadi hak kamu.</p>
              <div className="mt-5 rounded-2xl rounded-tr-md bg-catatan px-4 py-3 text-sm leading-relaxed">
                <p>Hai, aku mau coba atur uang belanja pakai Uang Harian. &hellip;</p>
                <p className="mt-2">
                  Usulanku: kalau tiap malam ada sisa jatah, sisanya boleh jadi tabunganku atau buat keperluanku sendiri ya,
                  misalnya skincare atau jajan.
                </p>
              </div>
              <a
                href={TAUTAN_USULAN}
                target="_blank"
                rel="noopener noreferrer"
                className="transisi-tekan mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-aksen px-4 text-center text-base font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:scale-[0.98] sm:px-7 sm:text-[1.0625rem]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z" />
                  <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" />
                </svg>
                Kirim usulan lewat WhatsApp
              </a>
              <p className="mt-3 text-center text-sm text-redup">Pesannya bisa kamu ubah dulu sebelum dikirim.</p>
            </div>
          </div>
        </section>

        <section className={`${LEBAR} py-20`} aria-labelledby="judul-aman">
          <LabelSeksi>Aman dan praktis</LabelSeksi>
          <h2 id="judul-aman" className={JUDUL_BAGIAN}>
            Catatan uangmu tetap di <Stabilo>HP-mu</Stabilo>
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {AMAN.map((a) => (
              <KartuUbin key={a.judul} ubin={a} />
            ))}
          </ul>
        </section>

        <section
          className={`${LEBAR} grid gap-10 pb-20 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16`}
          aria-labelledby="judul-tanya"
        >
          <div className="lg:sticky lg:top-8 lg:self-start">
            <LabelSeksi>Tanya jawab</LabelSeksi>
            <h2 id="judul-tanya" className={JUDUL_BAGIAN}>
              Yang sering ditanyakan
            </h2>
            <div className="mt-8 hidden items-end gap-3 lg:flex">
              <MaskotCelengan className="w-24 shrink-0" />
              <p className="rounded-3xl rounded-bl-md bg-catatan px-5 py-4 leading-snug">
                Masih ragu? Coba saja langsung. Gratis, tanpa akun, dan catatannya bisa dihapus kapan saja.
              </p>
            </div>
          </div>
          <div className="garis-nota kartu rounded-3xl px-5 sm:px-7">
            {TANYA.map((t) => (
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
                <p className="max-w-160 pr-2 pb-6 leading-relaxed sm:pr-12">{t.jawab}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="ajakan-bawah" className={`${LEBAR} pb-8`} aria-labelledby="judul-ajak">
          {/* Blok malam: ajakan penutup memakai suasana tutup hari, saat sisa jatah dicelengin. */}
          <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-malam px-6 py-14 text-center text-di-malam sm:px-12">
            <LangitMalam />
            <div className="relative mx-auto w-36">
              <MaskotCelengan koin={false} hidup sasaranKoin className="w-36" />
              <KoinTerbang tujuan="[data-koin-tujuan]" celengan="[data-koin-celengan]" tinggiHujan={110} jeda={1400} ukuran={30} />
            </div>
            <h2 id="judul-ajak" className={`${JUDUL_BAGIAN} mt-4`}>
              Coba sampai gajian berikutnya, yuk
            </h2>
            <p className="mx-auto mt-4 max-w-120 text-lg leading-relaxed">Isi uang masuk dan tanggal gajian, kira-kira dua menit.</p>
            <a href={APP} className={`${TOMBOL_BESAR} mt-8`}>
              Coba gratis
            </a>
            <p className="mt-4 text-sm text-malam-redup">Tanpa daftar. Catatannya bisa dihapus kapan saja dari menu Atur.</p>
          </div>
        </section>
      </main>

      <AjakanMelekat href={APP} atas="ajakan-atas" sembunyiDi={['ajakan-bawah', 'kaki']} />

      <footer id="kaki" className={`${LEBAR} mt-12 border-t border-garis pt-6 text-sm text-redup`}>
        <p>Uang Harian oleh Humaira Labs. Masih dalam tahap uji coba dan bukan nasihat keuangan profesional.</p>
        <p className="mt-1">Cara kerjanya disusun dari penelitian ekonomi perilaku; sumbernya ada di daftar pustaka.</p>
        <p className="mt-2 flex flex-wrap gap-x-5">
          <a href="/privasi/" className={`inline-flex min-h-11 items-center ${TAUTAN}`}>
            Kebijakan privasi
          </a>
          <a href="/sumber/" className={`inline-flex min-h-11 items-center ${TAUTAN}`}>
            Daftar pustaka
          </a>
          <a href={APP} className={`inline-flex min-h-11 items-center ${TAUTAN}`}>
            Buka aplikasi
          </a>
          <a href={URL_DUKUNGAN} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center ${TAUTAN}`}>
            Traktir cendol di Trakteer
          </a>
          <a href="/ilustrasi/LISENSI.txt" className={`inline-flex min-h-11 items-center ${TAUTAN}`}>
            Ilustrasi: Fluent Emoji (MIT)
          </a>
        </p>
      </footer>
    </div>
  );
}
