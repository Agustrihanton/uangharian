'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { formatRupiah } from '@/lib/anggaran';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { KoinTerbang } from '@/ui/komponen/koin-terbang';
import { MaskotCelengan } from '@/ui/komponen/maskot';
import { MeterSisa } from '@/ui/komponen/meter';
import { useBolehPutar } from './pemutar';
import { CONTOH_BULAN, ringkasSimulasi, simulasiBulan } from './simulasi-bulan';

/** Angka contoh yang sama dengan kartu "Contoh satu bulan" dan hari pertama simulasi sebulan gaya biasa. */
const JATAH = 133_333;
/** Nabung di depan, disebut tabungan keluarga; sisa jatah yang dicelengin disebut tabungan hasil hemat. */
const TABUNGAN_KELUARGA = CONTOH_BULAN.nabungDiDepan;
const BELANJA_PAGI = { nama: 'Sayur dan lauk', nominal: 55_000 };
const BELANJA_SORE = { nama: 'Gas dan galon', nominal: 25_000 };
const SISA_MALAM = JATAH - BELANJA_PAGI.nominal - BELANJA_SORE.nominal;
const SEBULAN = ringkasSimulasi(simulasiBulan('biasa'));
/** Keadaan uang dapur di akhir contoh sebulan, langsung dari simulasi. */
const DAPUR_CUKUP = SEBULAN.kurangAkhir === 0;
const UANG_DAPUR = DAPUR_CUKUP ? `cukup ${CONTOH_BULAN.hari} hari` : `kurang ${formatRupiah(SEBULAN.kurangAkhir)}`;

const PILIHAN_CEPAT = ['Sayur dan lauk', 'Jajan', 'Gas dan galon', 'Beras dan sembako'];
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'hapus'];

const BARIS_GAJIAN = [
  { label: 'Uang masuk', nilai: 'Rp 10.000.000' },
  { label: 'Cicilan, listrik, SPP', nilai: '−Rp 3.700.000' },
  { label: 'Jajan anak', nilai: '−Rp 550.000' },
  { label: 'Uang pribadi', nilai: '−Rp 750.000' },
  { label: 'Tabungan keluarga', nilai: '−Rp 1.000.000' },
];

interface Belanja {
  nama: string;
  nominal: number;
}

type Layar =
  | { jenis: 'gajian'; baris: number; hasil: boolean }
  | { jenis: 'hari-ini'; besok?: boolean; belanja: Belanja[]; hasilHemat: number; tekan?: boolean }
  | { jenis: 'catat'; sebelumnya: Belanja[]; ketik: number; tombol?: string; pilihan?: string; simpan?: boolean }
  | { jenis: 'tutup-hari'; tahap: 'tanya' | 'tekan' | 'selesai' }
  | { jenis: 'tutup-periode' };

interface Frame {
  adegan: number;
  durasi: number;
  layar: Layar;
}

const ADEGAN: { waktu: string; judul: string; isi: string; warna: string }[] = [
  {
    waktu: 'Gajian',
    judul: 'Kunci dulu yang pasti keluar',
    isi: 'Tagihan, jajan anak, uang pribadi, dan tabungan keluarga disisihkan di depan. Sisanya dibagi rata sampai gajian berikutnya.',
    warna: 'bg-catatan',
  },
  {
    waktu: '07.00',
    judul: 'Pagi: cukup lihat satu angka',
    isi: `Tidak perlu menghitung. Hari ini boleh belanja ${formatRupiah(JATAH)}, itu saja yang perlu diingat.`,
    warna: 'bg-catatan',
  },
  {
    waktu: '09.30',
    judul: 'Di pasar: catat sambil jalan',
    isi: 'Ketik nominal di keypad besar, ketuk "Sayur dan lauk", lalu simpan. Sisa jatah langsung berkurang di depan mata.',
    warna: 'bg-catatan',
  },
  {
    waktu: '16.00',
    judul: 'Sore: catat lagi',
    isi: `Beli gas ${formatRupiah(BELANJA_SORE.nominal)}. Terpakai ${formatRupiah(JATAH - SISA_MALAM)}, sisa jatah hari ini ${formatRupiah(SISA_MALAM)}.`,
    warna: 'bg-catatan',
  },
  {
    waktu: '21.00',
    judul: 'Malam: tutup hari, celengin sisanya',
    isi: `Sisa ${formatRupiah(SISA_MALAM)} dicicil ke celengan jadi tabungan hasil hemat. Terkumpul terpisah, uang buat kamu sendiri.`,
    warna: 'bg-sisih',
  },
  {
    waktu: 'Besok',
    judul: 'Jatah besok tetap',
    isi: `Pagi berikutnya jatahnya kembali ${formatRupiah(JATAH)}. Kalau kemarin kebablasan, jatah menyesuaikan sendiri, tanpa omelan.`,
    warna: 'bg-catatan',
  },
  {
    waktu: 'Hari ke-30',
    judul: 'Gajian lagi: lihat hasil hematmu',
    isi: `Contoh sebulan dengan belanja biasa: uang dapur ${UANG_DAPUR}, tabungan keluarga ${formatRupiah(TABUNGAN_KELUARGA)} aman, dan ${formatRupiah(SEBULAN.sisaDicelengin)} hasil hemat jadi milikmu.`,
    warna: 'bg-sisih',
  },
];

const PAGI = [BELANJA_PAGI];
const SEHARI = [BELANJA_PAGI, BELANJA_SORE];

/** Ketukan keypad untuk mengetik nominal: "5", "5", lalu "000" menjadi 55.000. */
function ketikNominal(adegan: number, sebelumnya: Belanja[], belanja: Belanja): Frame[] {
  const angka = String(belanja.nominal / 1000);
  const frame: Frame[] = [{ adegan, durasi: 450, layar: { jenis: 'catat', sebelumnya, ketik: 0 } }];
  for (let i = 1; i <= angka.length; i++) {
    frame.push({ adegan, durasi: 380, layar: { jenis: 'catat', sebelumnya, ketik: Number(angka.slice(0, i)), tombol: angka[i - 1] } });
  }
  frame.push(
    { adegan, durasi: 480, layar: { jenis: 'catat', sebelumnya, ketik: belanja.nominal, tombol: '000' } },
    { adegan, durasi: 800, layar: { jenis: 'catat', sebelumnya, ketik: belanja.nominal, pilihan: belanja.nama } },
    { adegan, durasi: 450, layar: { jenis: 'catat', sebelumnya, ketik: belanja.nominal, pilihan: belanja.nama, simpan: true } },
  );
  return frame;
}

const FRAME: Frame[] = [
  ...[1, 2, 3, 4, 5].map((baris): Frame => ({ adegan: 0, durasi: baris === 1 ? 900 : 650, layar: { jenis: 'gajian', baris, hasil: false } })),
  { adegan: 0, durasi: 2600, layar: { jenis: 'gajian', baris: 5, hasil: true } },
  { adegan: 1, durasi: 2600, layar: { jenis: 'hari-ini', belanja: [], hasilHemat: 0 } },
  { adegan: 1, durasi: 450, layar: { jenis: 'hari-ini', belanja: [], hasilHemat: 0, tekan: true } },
  ...ketikNominal(2, [], BELANJA_PAGI),
  { adegan: 2, durasi: 2400, layar: { jenis: 'hari-ini', belanja: PAGI, hasilHemat: 0 } },
  { adegan: 3, durasi: 700, layar: { jenis: 'hari-ini', belanja: PAGI, hasilHemat: 0 } },
  { adegan: 3, durasi: 450, layar: { jenis: 'hari-ini', belanja: PAGI, hasilHemat: 0, tekan: true } },
  ...ketikNominal(3, PAGI, BELANJA_SORE),
  { adegan: 3, durasi: 2400, layar: { jenis: 'hari-ini', belanja: SEHARI, hasilHemat: 0 } },
  { adegan: 4, durasi: 2000, layar: { jenis: 'tutup-hari', tahap: 'tanya' } },
  // Koin pertama dilempar 0,5 detik setelah muncul dan terbang 1,35 detik, jadi frame ini cukup untuk satu koin.
  { adegan: 4, durasi: 2300, layar: { jenis: 'tutup-hari', tahap: 'tekan' } },
  { adegan: 4, durasi: 2000, layar: { jenis: 'tutup-hari', tahap: 'selesai' } },
  { adegan: 5, durasi: 3200, layar: { jenis: 'hari-ini', besok: true, belanja: [], hasilHemat: SISA_MALAM } },
  { adegan: 6, durasi: 4800, layar: { jenis: 'tutup-periode' } },
];

const AWAL_ADEGAN = ADEGAN.map((_, i) => FRAME.findIndex((f) => f.adegan === i));
/** Frame yang ditampilkan saat adegan dipilih tanpa diputar: keadaan yang paling menjelaskan adegan itu. */
const UTAMA_ADEGAN = ADEGAN.map((_, i) => {
  const milik = FRAME.map((f, j) => ({ f, j })).filter((x) => x.f.adegan === i);
  const catat = milik.find((x) => x.f.layar.jenis === 'catat' && x.f.layar.pilihan && !x.f.layar.simpan);
  if (catat) return catat.j;
  return milik.filter((x) => !(x.f.layar.jenis === 'hari-ini' && x.f.layar.tekan)).at(-1)!.j;
});

function Tombol({ children, tekan = false, className = '', ...data }: { children: ReactNode; tekan?: boolean; className?: string; 'data-cerita-asal'?: string }) {
  return (
    <div
      {...data}
      className={`gerak-tekan flex min-h-11 items-center justify-center rounded-full font-extrabold ${tekan ? 'scale-95 bg-aksen-tekan text-di-aksen' : 'bg-aksen text-di-aksen'} ${className}`}
    >
      {children}
    </div>
  );
}

function LayarHariIni({ layar }: { layar: Extract<Layar, { jenis: 'hari-ini' }> }) {
  const terpakai = layar.belanja.reduce((n, b) => n + b.nominal, 0);
  const sisa = JATAH - terpakai;
  return (
    <div className="flex h-full flex-col px-5 pt-6 pb-5">
      <p className="text-sm text-redup">{layar.besok ? 'Rabu, 2 Desember' : 'Selasa, 1 Desember'}</p>
      <p className="text-sm font-bold">{layar.besok ? 29 : 30} hari lagi sampai gajian</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-redup">Sisa jatah hari ini</p>
        <p key={layar.hasilHemat} className="gerak-angka flex shrink-0 items-center gap-1 rounded-full bg-sisih py-1 pr-2.5 pl-1.5 text-xs font-extrabold">
          <MaskotCelengan className="w-6" koin={false} />
          <span className="angka">{formatRupiah(layar.hasilHemat)}</span>
        </p>
      </div>
      <p key={sisa} className="gerak-angka mt-1 origin-left">
        <AngkaRupiah nilai={sisa} ukuran="keypad" />
      </p>
      <div className="mt-3">
        <MeterSisa sisa={sisa} dari={JATAH} tebal />
      </div>
      <p className="mt-2 text-sm leading-snug">
        {terpakai > 0
          ? `Terpakai ${formatRupiah(terpakai)} dari jatah ${formatRupiah(JATAH)}.`
          : layar.besok
            ? `Jatah tetap ${formatRupiah(JATAH)}, sisa kemarin sudah di celengan.`
            : `Jatah hari ini ${formatRupiah(JATAH)}.`}
      </p>
      <Tombol tekan={layar.tekan} className="mt-4 min-h-12">
        Catat belanja
      </Tombol>
      <ul className="garis-nota mt-4 text-sm">
        {layar.belanja.length === 0 ? (
          <li className="py-2 text-redup">Belum ada belanja hari ini.</li>
        ) : (
          layar.belanja.map((b) => (
            <li key={b.nama} className="gerak-muncul flex justify-between py-2">
              <span>{b.nama}</span>
              <span className="angka font-bold">{formatRupiah(b.nominal)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

/** Lembar bawah di atas layar "Hari ini" yang diredupkan, seperti di aplikasi. */
function Lembar({ latar, children }: { latar: ReactNode; children: ReactNode }) {
  return (
    <>
      {latar}
      <div className="gerak-tirai absolute inset-0 bg-[var(--tirai)]" />
      <div className="gerak-lembar absolute inset-x-0 bottom-0 rounded-t-3xl bg-permukaan px-4 pt-4 pb-4 shadow-[0_-8px_24px_rgb(0_0_0/0.15)]">
        {children}
      </div>
    </>
  );
}

function LayarCatat({ layar }: { layar: Extract<Layar, { jenis: 'catat' }> }) {
  const terpakai = layar.sebelumnya.reduce((n, b) => n + b.nominal, 0);
  return (
    <Lembar latar={<LayarHariIni layar={{ jenis: 'hari-ini', belanja: layar.sebelumnya, hasilHemat: 0 }} />}>
      <p className="font-judul text-lg font-semibold">Catat belanja</p>
      <p className="mt-1 text-center">
        <AngkaRupiah nilai={layar.ketik} ukuran="sedang" />
      </p>
      <p className="text-center text-xs text-redup">
        {layar.ketik > 0 ? `Sisa jatah jadi ${formatRupiah(JATAH - terpakai - layar.ketik)}` : 'Ketik nominalnya'}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PILIHAN_CEPAT.map((c) => (
          <span
            key={c}
            className={`gerak-tekan rounded-full px-2.5 py-1 text-xs font-bold ${c === layar.pilihan ? 'bg-aksen text-di-aksen' : 'bg-catatan'}`}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {KEYPAD.map((k) => (
          <span
            key={k}
            className={`gerak-tekan angka flex h-9 items-center justify-center rounded-xl font-bold ${k === layar.tombol ? 'scale-90 bg-aksen text-di-aksen' : 'bg-latar'}`}
          >
            {k === 'hapus' ? (
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
                <path d="M9 5h11v14H9l-6-7z" />
                <path d="M12.5 9.5l5 5M17.5 9.5l-5 5" />
              </svg>
            ) : (
              k
            )}
          </span>
        ))}
      </div>
      <Tombol tekan={layar.simpan} className="mt-3">
        Simpan
      </Tombol>
    </Lembar>
  );
}

function LayarTutupHari({ tahap }: { tahap: 'tanya' | 'tekan' | 'selesai' }) {
  const selesai = tahap === 'selesai';
  return (
    <Lembar latar={<LayarHariIni layar={{ jenis: 'hari-ini', belanja: SEHARI, hasilHemat: 0 }} />}>
      <p className="font-judul text-lg font-semibold">Tutup hari ini</p>
      <p className="text-sm text-redup">Selasa, 1 Desember</p>
      <dl className="garis-nota mt-3 text-sm">
        <div className="flex justify-between py-1.5">
          <dt>Jatah</dt>
          <dd className="angka">{formatRupiah(JATAH)}</dd>
        </div>
        <div className="flex justify-between py-1.5">
          <dt>Terpakai</dt>
          <dd className="angka">{formatRupiah(JATAH - SISA_MALAM)}</dd>
        </div>
        <div className="flex justify-between py-1.5 font-extrabold">
          <dt>Sisa jatah</dt>
          <dd className="angka">{formatRupiah(SISA_MALAM)}</dd>
        </div>
      </dl>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-sisih p-3">
        <MaskotCelengan sasaranKoin koin={false} className="w-16 shrink-0" />
        <p data-cerita-sorot="" className="text-sm leading-snug">
          {selesai ? (
            <>
              <strong className="angka">+{formatRupiah(SISA_MALAM)}</strong> jadi tabungan hasil hemat. Jatah besok tetap.
            </>
          ) : (
            'Sisanya dicelengin jadi hasil hemat, jatah besok tetap.'
          )}
        </p>
      </div>
      <Tombol tekan={tahap === 'tekan'} className="mt-4" data-cerita-asal="">
        {selesai ? 'Hari ditutup' : `Celengin ${formatRupiah(SISA_MALAM)}`}
      </Tombol>
      {tahap === 'tekan' ? (
        <KoinTerbang asal="[data-cerita-asal]" tujuan="[data-koin-tujuan]" celengan="[data-koin-celengan]" sorot="[data-cerita-sorot]" ukuran={30} jeda={6000} />
      ) : null}
    </Lembar>
  );
}

function LayarGajian({ baris, hasil }: { baris: number; hasil: boolean }) {
  return (
    <div className="flex h-full flex-col px-5 pt-6 pb-5">
      <p className="text-sm text-redup">Atur uang sampai gajian</p>
      <p className="font-judul text-xl leading-tight font-semibold">1 sampai 30 Desember</p>
      <dl className="garis-nota mt-4 text-sm">
        {BARIS_GAJIAN.map((b, i) => (
          <div key={b.label} className={`flex justify-between gap-2 py-2 ${i < baris ? 'gerak-muncul' : 'opacity-0'}`}>
            <dt>{b.label}</dt>
            <dd className="angka font-bold">{b.nilai}</dd>
          </div>
        ))}
      </dl>
      <div className={`mt-auto rounded-2xl bg-catatan p-4 ${hasil ? 'gerak-muncul' : 'opacity-0'}`}>
        <p className="text-sm font-bold text-redup">Jatah per hari</p>
        <p className="mt-1">
          <AngkaRupiah nilai={JATAH} ukuran="keypad" />
        </p>
        <p className="mt-1 text-xs text-redup">Uang harian {formatRupiah(CONTOH_BULAN.uangHarian)} dibagi 30 hari</p>
      </div>
    </div>
  );
}

function LayarTutupPeriode() {
  return (
    <div className="flex h-full flex-col items-center px-5 pt-6 pb-5 text-center">
      <p className="text-sm text-redup">30 Desember, besok gajian</p>
      <p className="font-judul text-2xl font-semibold">Sebulan selesai!</p>
      <MaskotCelengan hidup className="gerak-muncul mt-2 w-28" />
      <p className="mt-2 text-sm font-bold text-redup">Tabungan hasil hematmu</p>
      <p className="gerak-angka">
        <AngkaRupiah nilai={SEBULAN.sisaDicelengin} ukuran="keypad" />
      </p>
      <p className="text-xs text-redup">Dicicil dari sisa jatah, {SEBULAN.hariDicelengin} malam</p>
      <dl className="garis-nota mt-3 w-full text-left text-sm">
        <div className="flex justify-between gap-2 py-1.5">
          <dt>Tabungan keluarga</dt>
          <dd className="angka">{formatRupiah(TABUNGAN_KELUARGA)}</dd>
        </div>
        <div className="flex justify-between gap-2 py-1.5 font-bold">
          <dt>Uang dapur</dt>
          <dd>{DAPUR_CUKUP ? `Cukup ${CONTOH_BULAN.hari} hari` : `Kurang ${formatRupiah(SEBULAN.kurangAkhir)}`}</dd>
        </div>
      </dl>
      <Tombol className="mt-auto w-full">Mulai bulan baru</Tombol>
    </div>
  );
}

function IsiLayar({ layar }: { layar: Layar }) {
  switch (layar.jenis) {
    case 'gajian':
      return <LayarGajian baris={layar.baris} hasil={layar.hasil} />;
    case 'hari-ini':
      return <LayarHariIni layar={layar} />;
    case 'catat':
      return <LayarCatat layar={layar} />;
    case 'tutup-hari':
      return <LayarTutupHari tahap={layar.tahap} />;
    case 'tutup-periode':
      return <LayarTutupPeriode />;
  }
}

function IkonPanah({ kiri = false }: { kiri?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={kiri ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  );
}

const TOMBOL_KONTROL =
  'transisi-tekan inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-garis-kuat bg-permukaan px-4 font-extrabold hover:bg-catatan';

/**
 * Cerita satu hari memakai aplikasi, diputar seperti video pendek di contoh layar HP: gajian, catat belanja,
 * tutup hari dan celengin, jatah besok, sampai tutup bulan. Berjalan sendiri hanya saat terlihat; tanpa
 * kurangi gerakan, pengunjung tetap bisa memilih adegan satu per satu.
 */
export function CeritaSehari() {
  const wadah = useRef<HTMLDivElement>(null);
  const { aktif, kurangiGerak } = useBolehPutar(wadah);
  const [frame, setFrame] = useState(UTAMA_ADEGAN[0]!);
  const [dijeda, setDijeda] = useState<boolean | null>(null);
  const [putaran, setPutaran] = useState(0);
  const sudahMulai = useRef(false);

  const otomatis = dijeda === null ? !kurangiGerak : !dijeda;
  const jalan = aktif && otomatis;
  const sekarang = FRAME[frame]!;
  const adegan = sekarang.adegan;

  useEffect(() => {
    // Putaran pertama selalu dari awal cerita, bukan dari keadaan diam yang dirender di server.
    if (jalan && !sudahMulai.current) {
      sudahMulai.current = true;
      setFrame(0);
    }
  }, [jalan]);

  useEffect(() => {
    if (!jalan) return;
    const t = window.setTimeout(() => setFrame((f) => (f + 1) % FRAME.length), sekarang.durasi);
    return () => window.clearTimeout(t);
  }, [jalan, frame, putaran, sekarang.durasi]);

  function lompat(i: number) {
    const n = (i + ADEGAN.length) % ADEGAN.length;
    sudahMulai.current = true;
    setFrame(jalan ? AWAL_ADEGAN[n]! : UTAMA_ADEGAN[n]!);
    setPutaran((p) => p + 1);
  }

  // Batang kemajuan adegan: setiap frame mengisi dari posisi awal ke akhir frame itu.
  const awalAdegan = AWAL_ADEGAN[adegan]!;
  const milikAdegan = FRAME.filter((f) => f.adegan === adegan);
  const totalAdegan = milikAdegan.reduce((n, f) => n + f.durasi, 0);
  const sebelum = FRAME.slice(awalAdegan, frame).reduce((n, f) => n + f.durasi, 0);
  const posisiAwal = sebelum / totalAdegan;
  const posisiAkhir = (sebelum + sekarang.durasi) / totalAdegan;
  const info = ADEGAN[adegan]!;

  return (
    <div ref={wadah} className="grid items-center gap-10 md:grid-cols-[19rem_minmax(0,1fr)] md:gap-14">
      <figure className="relative mx-auto w-full max-w-[19rem]">
        {/* Di HP kartu keterangan ada di bawah contoh layar, jadi judul adegan diulang singkat di atasnya. */}
        <p aria-hidden="true" className="mb-3 flex min-h-11 items-center gap-2 md:hidden">
          <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-extrabold ${info.warna}`}>{info.waktu}</span>
          <span key={adegan} className="gerak-muncul font-judul text-lg leading-tight font-semibold">
            {info.judul}
          </span>
        </p>
        <div className="rounded-[2.5rem] border-[6px] border-tinta/90 bg-permukaan p-2 shadow-[0_30px_60px_-30px_rgb(61_35_66/0.55)]">
          <div className="relative h-[31rem] overflow-hidden rounded-[1.9rem] bg-latar" aria-hidden="true">
            <div key={sekarang.layar.jenis === 'hari-ini' && sekarang.layar.besok ? 'besok' : sekarang.layar.jenis} className={`h-full ${sekarang.layar.jenis === 'catat' || sekarang.layar.jenis === 'tutup-hari' ? '' : 'gerak-layar'}`}>
              <IsiLayar layar={sekarang.layar} />
            </div>
          </div>
        </div>
        <figcaption className="sr-only">Contoh layar aplikasi untuk adegan: {info.judul}.</figcaption>
      </figure>

      <div className="min-w-0">
        <div className="rounded-3xl bg-permukaan p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className={`inline-flex rounded-full px-3 py-1 text-sm font-extrabold ${info.warna}`}>{info.waktu}</p>
            <p className="text-sm font-bold text-redup">
              {adegan + 1} dari {ADEGAN.length}
            </p>
          </div>
          <h3 className="mt-4 font-judul text-2xl leading-snug font-semibold">{info.judul}</h3>
          <p className="mt-2 min-h-[5lh] text-lg leading-relaxed sm:min-h-[4lh]">{info.isi}</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-garis" aria-hidden="true">
            <div
              key={`${frame}-${putaran}-${jalan}`}
              className={`h-full origin-left rounded-full bg-tinta ${jalan ? 'gerak-progres' : ''}`}
              style={
                {
                  '--awal': posisiAwal,
                  '--akhir': posisiAkhir,
                  transform: `scaleX(${jalan ? posisiAkhir : posisiAwal})`,
                  animationDuration: `${sekarang.durasi}ms`,
                } as CSSProperties
              }
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => lompat(adegan - 1)} className={`${TOMBOL_KONTROL} px-3`} aria-label="Adegan sebelumnya">
              <IkonPanah kiri />
            </button>
            <button type="button" onClick={() => setDijeda(jalan)} className={`${TOMBOL_KONTROL} min-w-28`}>
              {jalan ? (
                <>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1.5" />
                    <rect x="14" y="5" width="4" height="14" rx="1.5" />
                  </svg>
                  Jeda
                </>
              ) : (
                <>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
                    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
                  </svg>
                  Putar
                </>
              )}
            </button>
            <button type="button" onClick={() => lompat(adegan + 1)} className={`${TOMBOL_KONTROL} px-3`} aria-label="Adegan berikutnya">
              <IkonPanah />
            </button>
          </div>
        </div>

        <ol className="tanpa-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          {ADEGAN.map((a, i) => (
            <li key={a.waktu} className="shrink-0">
              <button
                type="button"
                onClick={() => lompat(i)}
                aria-current={i === adegan ? 'step' : undefined}
                className={`transisi-tekan relative inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold ${
                  i === adegan ? 'bg-tinta text-latar' : i < adegan ? 'bg-garis hover:bg-sorot' : 'bg-catatan hover:bg-sorot'
                }`}
              >
                {a.waktu}
                <span className="sr-only">: {a.judul}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
