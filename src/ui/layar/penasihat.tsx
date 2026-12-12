'use client';

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { akhirPeriode, apakahTanggal, type Periode, type Tanggal } from '@/lib/anggaran';
import {
  denganAuditTerakhir,
  hitungMetrikAudit,
  tanggalAuditPertama,
  teksBulanDanaDarurat,
  teksKonteks,
  type HasilAudit,
  type MetrikAudit,
  type PesanChat,
} from '@/lib/penasihat';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { formatRentang, formatTanggal } from '../format';
import {
  INPUT,
  JUDUL_BAGIAN,
  JUDUL_LAYAR,
  KETERANGAN,
  KOLOM,
  KOTAK_GALAT,
  KOTAK_INFO,
  LABEL,
  TOMBOL_KEDUA,
  TOMBOL_TEKS,
  TOMBOL_UTAMA,
} from '../komponen/gaya';
import { Ilustrasi } from '../komponen/ilustrasi';
import { IkonLebih, IkonSisih } from '../komponen/kotak-status';
import { MeterSisa } from '../komponen/meter';
import { Centang, PilihanChip } from '../komponen/pilihan';
import { gantiHash, useBagianHash } from '../navigasi';
import { INFO_ASPEK, NAMA_ASPEK, faktaAspek } from '../penasihat/aspek';
import { useDaring } from '../penasihat/daring';
import { AlurJatah, DaftarIstilah } from '../penasihat/istilah';
import { mintaAudit, mintaJawaban } from '../penasihat/klien';
import { BATAS_HARIAN, pakaiKuota, simpanSetuju, sisaKuota, sudahSetuju } from '../penasihat/kuota';
import {
  ambilAuditTerakhir,
  ambilPercakapan,
  hapusDraf,
  lihatDraf,
  siapkanDraf,
  simpanAuditTerakhir,
  simpanPercakapan,
  type AuditTersimpan,
} from '../penasihat/sesi';
import { StepperAudit, type LangkahAudit } from '../penasihat/stepper-audit';
import { blokJawaban } from '../penasihat/teks-jawaban';
import { LabelBeta } from './coretan';
import { TautanKembali } from './keadaan';

// recharts cukup besar, jadi grafik dimuat terpisah hanya saat hasil audit tampil.
const GrafikAudit = lazy(() => import('../penasihat/grafik'));

type Tab = 'audit' | 'tanya';

/**
 * Penasihat keuangan AI (BRIEF P34). `#penasihat` membuka Audit, `#penasihat/tanya` membuka Tanya.
 * Ringkasan catatan baru dikirim ke `/api/ai` sesudah pengguna setuju dan menekan tombolnya sendiri.
 */
export function LayarPenasihat({ periode }: { periode: Periode }) {
  const bagian = useBagianHash();
  const tab: Tab = bagian === 'tanya' ? 'tanya' : 'audit';
  const [setuju, setSetuju] = useState(() => sudahSetuju());

  useEffect(() => {
    document.title = `${tab === 'tanya' ? 'Tanya penasihat' : 'Audit keuangan'} · Uang Harian`;
  }, [tab]);

  return (
    <main className={`${KOLOM} pt-6 pb-32 lg:max-w-[40rem] lg:pt-10 lg:pb-16`}>
      <TautanKembali label="Hari ini" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className={JUDUL_LAYAR}>Penasihat keuangan</h1>
        <LabelBeta />
      </div>
      <p className="mt-1 text-redup">Audit belanja, tabungan, tagihan, dan amplop, lalu tanya soal atur uang rumah. Dari catatan di HP ini.</p>

      <nav aria-label="Bagian penasihat" className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-catatan p-1">
        {(
          [
            ['audit', 'Audit', '#penasihat'],
            ['tanya', 'Tanya', '#penasihat/tanya'],
          ] as const
        ).map(([nilai, label, hash]) => {
          const aktif = tab === nilai;
          return (
            <a
              key={nilai}
              href={hash}
              aria-current={aktif ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (!aktif) gantiHash(hash);
              }}
              className={`transisi-tekan flex min-h-11 items-center justify-center rounded-full px-3 font-bold active:scale-[0.98] ${
                aktif ? 'bg-permukaan text-tinta shadow-kartu' : 'text-redup hover:text-tinta'
              }`}
            >
              {label}
            </a>
          );
        })}
      </nav>

      {!setuju ? (
        <Persetujuan
          onSetuju={() => {
            simpanSetuju();
            setSetuju(true);
          }}
        />
      ) : tab === 'audit' ? (
        <BagianAudit periode={periode} />
      ) : (
        <BagianTanya periode={periode} />
      )}
    </main>
  );
}

function Persetujuan({ onSetuju }: { onSetuju: () => void }) {
  return (
    <section aria-labelledby="judul-setuju" className="kartu mt-6 rounded-3xl p-5">
      <Ilustrasi nama="gembok" ukuran={56} />
      <h2 id="judul-setuju" className={`${JUDUL_BAGIAN} mt-3`}>
        Sebelum memakai penasihat AI
      </h2>
      <ul className="mt-3 space-y-2.5 leading-snug">
        <Butir>
          Ringkasan catatan baru dikirim saat tombol Audit atau Kirim ditekan: angka periode (uang masuk, tagihan, amplop, jatah,
          belanja per hari), keterangan belanja, dan pertanyaan yang diketik.
        </Butir>
        <Butir>
          Ringkasan itu diteruskan server Uang Harian ke Groq, layanan AI di Amerika Serikat, untuk dijawab. Uang Harian tidak
          menyimpan ringkasan maupun jawabannya.
        </Butir>
        <Butir>Tanpa nama, nomor HP, atau akun. Catatan lengkap tetap hanya di HP ini.</Butir>
        <Butir>Jawaban AI bisa keliru. Pakai sebagai bahan pertimbangan, bukan nasihat resmi.</Butir>
        <Butir>
          Batas per hari: {BATAS_HARIAN.audit} audit dan {BATAS_HARIAN.chat} pertanyaan.
        </Butir>
      </ul>
      <button type="button" className={`${TOMBOL_UTAMA} mt-6`} onClick={onSetuju}>
        Setuju, lanjutkan
      </button>
      <a href="/privasi/#penasihat" className={`${TOMBOL_TEKS} mt-2 -ml-1`}>
        Baca kebijakan privasi
      </a>
    </section>
  );
}

function Butir({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-redup" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/* ------------------------------------------------------------------ Audit */

type Cakupan = 'hari' | 'periode' | 'rentang';

const OPSI_CAKUPAN = [
  { nilai: 'hari', label: 'Satu hari' },
  { nilai: 'periode', label: 'Periode ini' },
  { nilai: 'rentang', label: 'Pilih tanggal' },
] as const;

const PESAN_LUAR_JARINGAN = 'HP sedang tidak tersambung ke internet. Penasihat bisa dipakai lagi setelah tersambung.';

/** Pindah ke tab Tanya dengan pertanyaan yang sudah terisi tetapi belum dikirim. */
function tanyakan(teks: string) {
  siapkanDraf(teks);
  gantiHash('#penasihat/tanya');
}

/** Ringkasan persis yang dikirim ke penasihat, supaya pengguna bisa memeriksanya sendiri. */
function RincianKiriman({ judul, teks }: { judul: string; teks: string }) {
  return (
    <details className="mt-2 rounded-2xl border border-tepi px-4 py-1">
      <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold text-redup">{judul}</summary>
      <pre className="mb-3 max-h-72 overflow-auto font-sans text-xs leading-relaxed whitespace-pre-wrap text-redup">{teks}</pre>
    </details>
  );
}

function BagianAudit({ periode }: { periode: Periode }) {
  const d = useData();
  const { rp } = useSamar();
  const pertama = tanggalAuditPertama(d.data) ?? periode.mulai;
  const akhirIni = akhirPeriode(periode);
  const ujungPeriode = d.hariIni < akhirIni ? d.hariIni : akhirIni;
  const [cakupan, setCakupan] = useState<Cakupan>('periode');
  const [tanggalHari, setTanggalHari] = useState<Tanggal>(d.hariIni);
  const [dari, setDari] = useState<Tanggal>(periode.mulai < d.hariIni ? periode.mulai : d.hariIni);
  const [sampai, setSampai] = useState<Tanggal>(d.hariIni);
  const [sisa, setSisa] = useState(() => sisaKuota('audit', d.hariIni));
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [hasil, setHasil] = useState<AuditTersimpan | null>(() => ambilAuditTerakhir());
  const hasilRef = useRef<HTMLElement>(null);
  const stepperRef = useRef<HTMLDivElement>(null);
  const daring = useDaring();
  // Jawaban sudah datang; hasil baru tampil sesudah stepper selesai mencentang semua langkah.
  const [jawabanDatang, setJawabanDatang] = useState(false);
  const [putaran, setPutaran] = useState(0);
  const tertunda = useRef<AuditTersimpan | null>(null);

  // Hitungan kuota mengikuti tanggal: lewat tengah malam, jatah audit kembali penuh.
  useEffect(() => setSisa(sisaKuota('audit', d.hariIni)), [d.hariIni]);

  const rentangDari = cakupan === 'hari' ? tanggalHari : cakupan === 'periode' ? periode.mulai : dari;
  const rentangSampai = cakupan === 'hari' ? tanggalHari : cakupan === 'periode' ? ujungPeriode : sampai;
  const judul =
    cakupan === 'hari'
      ? `Audit satu hari, ${formatTanggal(tanggalHari, d.hariIni)}`
      : cakupan === 'periode'
        ? 'Audit periode gajian ini sampai hari ini'
        : `Audit rentang ${formatRentang(dari <= sampai ? dari : sampai, dari <= sampai ? sampai : dari, d.hariIni)}`;

  const metrik = useMemo(
    () => hitungMetrikAudit(d.data, { dari: rentangDari, sampai: rentangSampai }, d.hariIni, d.pengaturan.metodeBayar),
    [d.data, rentangDari, rentangSampai, d.hariIni, d.pengaturan.metodeBayar],
  );
  const konteks = useMemo(() => teksKonteks(metrik, { judul, hariMaks: 45 }), [metrik, judul]);
  const bisaAudit = metrik.jumlahCatatanBelanja > 0 && sisa > 0 && !memuat && daring;
  const fakta = useMemo(() => faktaAspek(metrik, rp), [metrik, rp]);
  const langkah = useMemo<LangkahAudit[]>(
    () => [
      { judul: 'Membaca catatan', detail: `${metrik.hari.length} hari, ${metrik.jumlahCatatanBelanja} catatan belanja`, ilustrasi: 'map-terbuka' },
      ...NAMA_ASPEK.map((n) => ({ judul: n, detail: fakta[n], ilustrasi: INFO_ASPEK[n].ilustrasi })),
      { judul: 'Menyusun saran', detail: 'Membandingkan dengan pegangan umum keuangan rumah tangga', ilustrasi: 'balon-chat' },
    ],
    [metrik, fakta],
  );

  async function audit() {
    if (!bisaAudit) return;
    setMemuat(true);
    setJawabanDatang(false);
    setPutaran((n) => n + 1);
    setGalat(null);
    requestAnimationFrame(() => stepperRef.current?.scrollIntoView({ block: 'nearest' }));
    const h = await mintaAudit(konteks);
    if (!h.ok) {
      setMemuat(false);
      setGalat(h.pesan);
      return;
    }
    setSisa(pakaiKuota('audit', d.hariIni));
    tertunda.current = { audit: h.nilai, metrik, judul };
    setJawabanDatang(true);
  }

  const tampilkanHasil = useCallback(() => {
    const baru = tertunda.current;
    if (!baru) return;
    tertunda.current = null;
    simpanAuditTerakhir(baru);
    setHasil(baru);
    setMemuat(false);
    setJawabanDatang(false);
    // Pindahkan pembaca layar dan tampilan ke hasil yang baru muncul.
    requestAnimationFrame(() => {
      hasilRef.current?.focus({ preventScroll: true });
      hasilRef.current?.scrollIntoView({ block: 'start' });
    });
  }, []);

  return (
    <>
      <section aria-labelledby="judul-cakupan" className="mt-6">
        <h2 id="judul-cakupan" className="sr-only">
          Yang diaudit
        </h2>
        <PilihanChip nama="cakupan-audit" legend="Yang diaudit" opsi={OPSI_CAKUPAN} dipilih={cakupan} onPilih={setCakupan} />

        {cakupan === 'hari' ? (
          <div className="mt-4">
            <label htmlFor="audit-tanggal" className={LABEL}>
              Tanggal
            </label>
            <input
              id="audit-tanggal"
              type="date"
              className={INPUT}
              min={pertama}
              max={d.hariIni}
              value={tanggalHari}
              onChange={(e) => apakahTanggal(e.target.value) && setTanggalHari(e.target.value)}
            />
          </div>
        ) : null}
        {cakupan === 'rentang' ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="audit-dari" className={LABEL}>
                Dari
              </label>
              <input
                id="audit-dari"
                type="date"
                className={INPUT}
                min={pertama}
                max={sampai}
                value={dari}
                onChange={(e) => apakahTanggal(e.target.value) && setDari(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="audit-sampai" className={LABEL}>
                Sampai
              </label>
              <input
                id="audit-sampai"
                type="date"
                className={INPUT}
                min={dari}
                max={d.hariIni}
                value={sampai}
                onChange={(e) => apakahTanggal(e.target.value) && setSampai(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        <p className="mt-4 rounded-2xl bg-catatan px-4 py-3 leading-snug">
          <span className="font-semibold">
            {metrik.hari.length} hari · {metrik.jumlahCatatanBelanja} catatan belanja
          </span>
          <span className="block text-sm text-redup">Total belanja {rp(metrik.belanja.total)}</span>
        </p>
        {metrik.jumlahCatatanBelanja === 0 ? (
          <p className={`mt-2 ${KETERANGAN}`}>Belum ada catatan belanja di rentang ini, jadi belum ada yang bisa diaudit.</p>
        ) : (
          <RincianKiriman judul="Lihat ringkasan yang akan dikirim" teks={konteks} />
        )}
        {!daring ? <p className={`mt-3 ${KOTAK_INFO}`}>{PESAN_LUAR_JARINGAN}</p> : null}

        <button type="button" className={`${TOMBOL_UTAMA} mt-4`} onClick={audit} disabled={!bisaAudit} aria-describedby="sisa-audit">
          {memuat ? 'Sedang mengaudit…' : hasil ? 'Audit lagi' : 'Audit sekarang'}
        </button>
        <p id="sisa-audit" className={`mt-2 text-center ${KETERANGAN}`}>
          {sisa > 0 ? `Sisa ${sisa} dari ${BATAS_HARIAN.audit} audit hari ini.` : 'Jatah audit hari ini sudah habis. Bisa lagi besok.'}
        </p>
        {galat ? (
          <div role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
            <p>{galat}</p>
            {bisaAudit ? (
              <button type="button" className={`${TOMBOL_TEKS} -ml-1`} onClick={audit}>
                Coba lagi
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <div ref={stepperRef} className="scroll-mt-6">
        {memuat ? <StepperAudit key={putaran} langkah={langkah} selesai={jawabanDatang} onSelesai={tampilkanHasil} /> : null}
      </div>
      {!memuat && hasil ? <HasilAuditTampil ref={hasilRef} simpanan={hasil} /> : null}

      {!memuat && !hasil ? (
        <section aria-labelledby="judul-dinilai" className="mt-10">
          <h2 id="judul-dinilai" className={JUDUL_BAGIAN}>
            Yang dinilai
          </h2>
          <p className={KETERANGAN}>Lima bagian keuangan rumah, masing-masing diberi nilai 0 sampai 100.</p>
          <ul className="mt-3 grid gap-2 lg:grid-cols-2">
            {NAMA_ASPEK.map((n) => (
              <li key={n} className="kartu flex gap-3 rounded-2xl p-3.5">
                <Ilustrasi nama={INFO_ASPEK[n].ilustrasi} ukuran={36} className="mt-0.5" />
                <div className="min-w-0 leading-snug">
                  <p className="font-bold">{n}</p>
                  <p className="mt-0.5 text-sm text-redup">{INFO_ASPEK[n].dinilai}</p>
                  <p className="mt-1.5 text-sm font-semibold">{fakta[n]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!memuat ? (
        <section aria-label="Penjelasan istilah" className="mt-6">
          <details className="kartu mt-4 rounded-2xl px-4">
            <summary className="min-h-12 cursor-pointer py-3 font-bold">Bingung bedanya uang harian dan jatah harian?</summary>
            <div className="pb-4">
              {metrik.periode ? (
                <>
                  <p className="text-sm leading-snug text-redup">Hitungan dari periode ini:</p>
                  <div className="mt-2">
                    <AlurJatah p={metrik.periode} />
                  </div>
                </>
              ) : null}
              <h3 className="mt-5 mb-2 font-bold">Arti istilah di aplikasi</h3>
              <DaftarIstilah />
            </div>
          </details>
        </section>
      ) : null}
    </>
  );
}

function teksPersen(n: number | null): string {
  return n === null ? '-' : `${n}%`;
}

function UbinAngka({ judul, nilai, persen, keterangan, ikon }: { judul: string; nilai: string; persen: number | null; keterangan: ReactNode; ikon?: ReactNode }) {
  return (
    <div className="kartu rounded-2xl p-4">
      <p className="text-sm font-semibold text-redup">{judul}</p>
      <p className="angka mt-1 flex items-center gap-1.5 text-[1.5rem] leading-tight font-extrabold">
        {ikon}
        {nilai}
      </p>
      <div className="mt-2">
        <MeterSisa sisa={persen ?? 0} dari={100} />
      </div>
      <p className="mt-2 text-sm leading-snug text-redup">{keterangan}</p>
    </div>
  );
}

function AngkaKunci({ m }: { m: MetrikAudit }) {
  const { rp } = useSamar();
  const p = m.periode;
  const jumlahHariDinilai = m.hariSesuaiJatah + m.hariLebihJatah;
  return (
    <section aria-labelledby="judul-angka" className="mt-8">
      <h2 id="judul-angka" className={JUDUL_BAGIAN}>
        Angka kunci
      </h2>
      <p className={KETERANGAN}>Dihitung aplikasi dari catatan, sama dengan angka di layar Catatan.</p>
      {p ? (
        <div className="mt-3">
          <p className="mb-2 font-semibold">Dari mana jatah harian?</p>
          <AlurJatah p={p} />
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <UbinAngka
          judul="Hari sesuai jatah"
          nilai={teksPersen(m.persen.hariSesuaiJatah)}
          persen={m.persen.hariSesuaiJatah}
          keterangan={`${m.hariSesuaiJatah} dari ${jumlahHariDinilai} hari`}
        />
        <UbinAngka
          judul="Jatah terpakai"
          nilai={teksPersen(m.persen.jatahTerpakai)}
          persen={m.persen.jatahTerpakai}
          keterangan={`${rp(m.belanja.harian)} dari ${rp(m.totalJatah)}`}
        />
        {p ? (
          <UbinAngka
            judul="Uang harian terpakai"
            nilai={teksPersen(p.persen.uangHarianTerpakai)}
            persen={p.persen.uangHarianTerpakai}
            keterangan={`Periode sudah berjalan ${teksPersen(p.persen.waktuBerjalan)}`}
          />
        ) : null}
        {p ? (
          <UbinAngka
            judul="Disisihkan"
            ikon={<IkonSisih className="size-5 text-sisih-kuat" />}
            nilai={teksPersen(p.persen.disisihkan)}
            persen={p.persen.disisihkan}
            keterangan={`${rp(p.disisihkan)} dari uang masuk periode ini`}
          />
        ) : null}
      </div>
      {m.hariLebihJatah > 0 ? (
        <p className="mt-2 flex items-start gap-2 text-sm leading-snug text-redup">
          <IkonLebih className="mt-0.5 size-4 shrink-0 text-lebih-kuat" />
          {m.hariLebihJatah} hari lebih dari jatah, totalnya {rp(m.totalLebih)}.
        </p>
      ) : null}

      {p && p.uangMasuk > 0 ? (
        <div className="kartu mt-3 rounded-2xl p-4">
          <p className="font-semibold">Pembagian uang masuk {rp(p.uangMasuk)}</p>
          <dl className="mt-2 space-y-2.5">
            {[
              { label: 'Tagihan', nilai: p.tagihan, persen: p.persen.tagihan },
              { label: 'Amplop', nilai: p.totalAmplop, persen: p.persen.amplop },
              { label: 'Nabung di depan', nilai: p.nabungDiDepan, persen: p.persen.nabung },
              { label: 'Uang harian', nilai: p.posHarian, persen: p.persen.harian },
            ]
              .filter((b) => b.nilai > 0)
              .map((b) => (
                <div key={b.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <dt>{b.label}</dt>
                    <dd className="angka font-semibold">
                      {teksPersen(b.persen)} <span className="font-normal text-redup">· {rp(b.nilai)}</span>
                    </dd>
                  </div>
                  <div className="mt-1">
                    <MeterSisa sisa={b.persen ?? 0} dari={100} />
                  </div>
                </div>
              ))}
          </dl>
        </div>
      ) : null}

      {p ? <KartuTabungan m={m} /> : null}

      {p && p.tagihanRinci.length > 0 ? (
        <div className="kartu mt-3 rounded-2xl p-4">
          <p className="font-semibold">
            Tagihan {rp(p.tagihan)} <span className="font-normal text-redup">· {teksPersen(p.persen.tagihan)} dari uang masuk</span>
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {p.tagihanRinci.map((t, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-words">{t.nama}</span>
                <span className="shrink-0 text-right">
                  <span className="angka font-semibold">{rp(t.nominal)}</span>
                  <span className="text-redup"> · {t.sudahDibayar ? 'sudah dibayar' : 'belum dibayar'}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {m.perKeterangan.length > 0 && m.belanja.total > 0 ? (
        <div className="kartu mt-3 rounded-2xl p-4">
          <p className="font-semibold">Belanja terbesar menurut keterangan</p>
          <dl className="mt-2 space-y-2.5">
            {m.perKeterangan.slice(0, 5).map((k) => {
              const bagian = Math.round((k.total * 100) / m.belanja.total);
              return (
                <div key={k.nama}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <dt className="min-w-0 truncate">
                      {k.nama} <span className="text-redup">· {k.kali}×</span>
                    </dt>
                    <dd className="angka shrink-0 font-semibold">
                      {bagian}% <span className="font-normal text-redup">· {rp(k.total)}</span>
                    </dd>
                  </div>
                  <div className="mt-1">
                    <MeterSisa sisa={bagian} dari={100} />
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}
    </section>
  );
}

function BarisAngka({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="angka shrink-0 font-semibold">{nilai}</dd>
    </div>
  );
}

/** Asal uang tersisih periode ini, celengan, dan perbandingan dana darurat. Hijau `sisih` karena artinya uang tersisih. */
function KartuTabungan({ m }: { m: MetrikAudit }) {
  const { rp } = useSamar();
  const p = m.periode;
  if (!p) return null;
  const s = p.sisihan;
  const lalu = m.periodeLalu[0];
  const bulan = teksBulanDanaDarurat(m);
  return (
    <div className="kartu mt-3 rounded-2xl p-4">
      <p className="flex items-center gap-2 font-semibold">
        <IkonSisih className="size-5 shrink-0 text-sisih-kuat" />
        Tabungan dan celengan
      </p>
      <dl className="mt-2 space-y-1.5 text-sm">
        <BarisAngka label="Nabung di depan" nilai={rp(s.nabungDiDepan)} />
        <BarisAngka label="Sisa jatah dicelengin" nilai={rp(s.dariSisaHarian)} />
        {s.uangMasukCelengan > 0 ? <BarisAngka label="Uang masuk ke celengan" nilai={rp(s.uangMasukCelengan)} /> : null}
        {s.dariTutupPeriode > 0 ? <BarisAngka label="Sisa saat tutup periode" nilai={rp(s.dariTutupPeriode)} /> : null}
        <BarisAngka label={`Total disisihkan · ${teksPersen(p.persen.disisihkan)} dari uang masuk`} nilai={rp(s.total)} />
        {p.diambilDariCelengan > 0 ? <BarisAngka label="Diambil dari celengan untuk belanja" nilai={rp(p.diambilDariCelengan)} /> : null}
      </dl>
      {lalu ? (
        <p className="mt-2 text-sm text-redup">
          Periode sebelumnya disisihkan {teksPersen(lalu.persenDisisihkan)} dari uang masuk.
        </p>
      ) : null}
      <dl className="mt-3 space-y-1.5 border-t border-garis pt-3 text-sm">
        <BarisAngka label="Celengan sekarang" nilai={rp(m.celengan)} />
        {m.celenganBelumDitransfer > 0 ? <BarisAngka label="Masih di rumah, belum ke bank" nilai={rp(m.celenganBelumDitransfer)} /> : null}
        {bulan !== null ? <BarisAngka label="Setara dana darurat" nilai={bulan} /> : null}
      </dl>
      {m.danaDaruratBulan !== null ? (
        <>
          <div className="mt-2">
            <MeterSisa sisa={Math.min(m.danaDaruratBulan, 6)} dari={6} />
          </div>
          <p className="mt-1.5 text-xs leading-snug text-redup">
            Pegangan umum dana darurat 3 sampai 6 bulan pengeluaran. Pengeluaran sebulan di sini {rp(p.pengeluaranRencana)}: uang masuk
            dikurangi nabung di depan.
          </p>
        </>
      ) : null}
    </div>
  );
}

const LABEL_DAMPAK = { tinggi: 'Dampak besar', sedang: 'Dampak sedang', rendah: 'Dampak kecil' } as const;

function PilAngka({ children }: { children: ReactNode }) {
  return <span className="angka inline-block rounded-full bg-catatan px-2.5 py-0.5 text-sm font-bold">{children}</span>;
}

function HasilAuditTampil({ simpanan, ref }: { simpanan: AuditTersimpan; ref: Ref<HTMLElement> }) {
  const { audit: a, metrik, judul } = simpanan;
  // Grafik per hari baru berarti mulai dua hari, sama dengan aturan di grafik.tsx.
  const adaGrafik = metrik.hari.length >= 2 || metrik.perHariMinggu.filter((n) => n > 0).length >= 2;
  return (
    <section ref={ref} tabIndex={-1} aria-labelledby="judul-hasil" className="mt-10 scroll-mt-6 outline-none">
      <h2 id="judul-hasil" className={JUDUL_BAGIAN}>
        Hasil audit
      </h2>
      <p className={KETERANGAN}>{judul}</p>

      <div className="kartu mt-3 rounded-3xl p-5">
        <p className="text-sm font-semibold text-redup">Skor pengelolaan uang</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[3rem] leading-none font-extrabold">{a.skor}</span>
          <span className="text-redup">dari 100</span>
          <span className="ml-auto rounded-full bg-catatan px-3 py-1 text-sm font-bold">{a.label}</span>
        </p>
        <div className="mt-3">
          <MeterSisa sisa={a.skor} dari={100} tebal />
        </div>
        <p className="mt-4 leading-relaxed">{a.ringkasan}</p>
      </div>

      {a.aspek.length > 0 ? (
        <section aria-labelledby="judul-aspek" className="mt-8">
          <h2 id="judul-aspek" className={JUDUL_BAGIAN}>
            Nilai per bagian
          </h2>
          <ul className="kartu mt-3 divide-y divide-garis rounded-2xl px-4">
            {a.aspek.map((x) => (
              <li key={x.nama} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-bold">
                    <Ilustrasi nama={INFO_ASPEK[x.nama].ilustrasi} ukuran={24} />
                    {x.nama}
                  </span>
                  <span className="angka shrink-0 font-bold">
                    {x.skor}
                    <span className="text-sm font-normal text-redup"> dari 100</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <MeterSisa sisa={x.skor} dari={100} />
                </div>
                <p className="mt-1.5 text-sm leading-snug text-redup">{x.catatan}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {adaGrafik ? (
      <section aria-labelledby="judul-grafik" className="mt-8">
        <h2 id="judul-grafik" className={JUDUL_BAGIAN}>
          Grafik
        </h2>
        <p className={KETERANGAN}>Ketuk kolom untuk melihat angkanya.</p>
        <Suspense fallback={<div aria-hidden="true" className="mt-3 h-72 rounded-2xl bg-catatan motion-safe:animate-pulse" />}>
          <GrafikAudit m={metrik} />
        </Suspense>
      </section>
      ) : null}

      <AngkaKunci m={metrik} />

      {a.sudahBagus.length > 0 ? (
        <section aria-labelledby="judul-bagus" className="mt-8">
          <h2 id="judul-bagus" className={`${JUDUL_BAGIAN} flex items-center gap-2`}>
            <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-tinta text-permukaan">
              <Centang />
            </span>
            Sudah bagus
          </h2>
          <ul className="mt-3 space-y-2">
            {a.sudahBagus.map((p, i) => (
              <li key={i} className="kartu rounded-2xl p-4">
                <p className="font-bold leading-snug">{p.judul}</p>
                {p.angka ? (
                  <p className="mt-1.5">
                    <PilAngka>{p.angka}</PilAngka>
                  </p>
                ) : null}
                <p className="mt-2 leading-snug text-redup">{p.bukti}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {a.perluDiperbaiki.length > 0 ? (
        <section aria-labelledby="judul-perbaiki" className="mt-8">
          <h2 id="judul-perbaiki" className={`${JUDUL_BAGIAN} flex items-center gap-2`}>
            <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-tinta text-permukaan">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            Bisa diperbaiki
          </h2>
          <ul className="mt-3 space-y-2">
            {a.perluDiperbaiki.map((p, i) => (
              <li key={i} className="kartu rounded-2xl p-4">
                <p className="text-sm font-semibold text-redup">{LABEL_DAMPAK[p.dampak]}</p>
                <p className="mt-0.5 font-bold leading-snug">{p.judul}</p>
                {p.angka ? (
                  <p className="mt-1.5">
                    <PilAngka>{p.angka}</PilAngka>
                  </p>
                ) : null}
                <p className="mt-2 leading-snug text-redup">{p.bukti}</p>
                {p.saran ? (
                  <p className={`mt-3 leading-snug ${KOTAK_INFO}`}>
                    <span className="font-bold">Coba: </span>
                    {p.saran}
                  </p>
                ) : null}
                <button
                  type="button"
                  className={`${TOMBOL_TEKS} mt-1 -ml-1 text-[0.9375rem]`}
                  onClick={() => tanyakan(`Soal "${p.judul}": langkah apa yang paling mudah untuk mulai memperbaikinya?`)}
                >
                  Tanyakan ini ke penasihat
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {a.langkah.length > 0 ? (
        <section aria-labelledby="judul-langkah" className="mt-8">
          <h2 id="judul-langkah" className={JUDUL_BAGIAN}>
            Mulai besok
          </h2>
          <ol className="kartu mt-3 space-y-3 rounded-2xl p-4">
            {a.langkah.map((l, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden="true" className="angka flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-sm font-bold text-permukaan">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 leading-snug">{l}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {a.literasi.judul && a.literasi.penjelasan ? (
        <section aria-labelledby="judul-literasi" className="mt-8 flex items-start gap-3 rounded-2xl bg-catatan p-4">
          <Ilustrasi nama="nota" ukuran={44} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-redup">Belajar singkat</p>
            <h2 id="judul-literasi" className="font-bold leading-snug">
              {a.literasi.judul}
            </h2>
            <p className="mt-1.5 leading-snug">{a.literasi.penjelasan}</p>
          </div>
        </section>
      ) : null}

      <p className={`mt-6 ${KETERANGAN}`}>
        Angka kunci dihitung aplikasi. Skor, penilaian, dan saran dibuat AI dan bisa keliru; pakai sebagai bahan pertimbangan.
      </p>
      <button
        type="button"
        onClick={() => tanyakan('Dari hasil audit tadi, apa yang paling penting kuperbaiki dulu, dan kenapa?')}
        className={`${TOMBOL_KEDUA} mt-4 w-full`}
      >
        Tanya lebih lanjut ke penasihat
      </button>
    </section>
  );
}

/* ------------------------------------------------------------------ Tanya */

const SARAN_PERTANYAAN = [
  'Apa bedanya uang harian dan jatah harian?',
  'Kenapa uang harian cepat habis?',
  'Belanja apa yang paling besar periode ini?',
  'Berapa dana darurat yang ideal untuk rumah kami?',
  'Cara mulai menabung kalau gaji pas-pasan?',
] as const;

const PERTANYAAN_MAKS = 500;
const PESAN_DIKIRIM_MAKS = 12;
const ISI_DIKIRIM_MAKS = 1_500;

function BagianTanya({ periode }: { periode: Periode }) {
  const d = useData();
  const [pesan, setPesan] = useState<PesanChat[]>(() => ambilPercakapan());
  const [ketik, setKetik] = useState(() => lihatDraf() ?? '');
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sisa, setSisa] = useState(() => sisaKuota('chat', d.hariIni));
  const akhirDaftar = useRef<HTMLDivElement>(null);
  const kotakTanya = useRef<HTMLTextAreaElement>(null);
  const daring = useDaring();
  const bisaTanya = sisa > 0 && !memuat && daring;

  // Pertanyaan yang disiapkan dari hasil audit: isi kotak, fokuskan, lalu buang draf supaya tidak muncul lagi.
  useEffect(() => {
    if (lihatDraf() === null) return;
    hapusDraf();
    const kotak = kotakTanya.current;
    kotak?.focus();
    kotak?.setSelectionRange(kotak.value.length, kotak.value.length);
  }, []);

  useEffect(() => setSisa(sisaKuota('chat', d.hariIni)), [d.hariIni]);
  useEffect(() => simpanPercakapan(pesan), [pesan]);
  useEffect(() => {
    if (pesan.length > 0 || memuat) akhirDaftar.current?.scrollIntoView({ block: 'nearest' });
  }, [pesan.length, memuat]);

  const akhir = akhirPeriode(periode);
  const sampai = d.hariIni < akhir ? d.hariIni : akhir;
  const auditTerakhir = ambilAuditTerakhir();
  const konteks = useMemo(() => {
    const dasar = teksKonteks(hitungMetrikAudit(d.data, { dari: periode.mulai, sampai }, d.hariIni, d.pengaturan.metodeBayar), {
      judul: 'Percakapan; data periode gajian ini sampai hari ini',
      hariMaks: 21,
    });
    return auditTerakhir ? denganAuditTerakhir(dasar, auditTerakhir.audit, auditTerakhir.judul) : dasar;
  }, [d.data, periode.mulai, sampai, d.hariIni, d.pengaturan.metodeBayar, auditTerakhir]);

  async function kirim(teks: string) {
    const isi = teks.trim().slice(0, PERTANYAAN_MAKS);
    if (!isi || !bisaTanya) return;
    const baru: PesanChat[] = [...pesan, { peran: 'pengguna', isi }];
    setPesan(baru);
    setKetik('');
    setGalat(null);
    setMemuat(true);
    const dikirim = baru.slice(-PESAN_DIKIRIM_MAKS).map((m) => ({ ...m, isi: m.isi.slice(0, ISI_DIKIRIM_MAKS) }));
    // Percakapan yang dipotong tidak boleh diawali jawaban penasihat tanpa pertanyaannya.
    while (dikirim.length > 1 && dikirim[0]!.peran === 'penasihat') dikirim.shift();
    const h = await mintaJawaban(konteks, dikirim);
    setMemuat(false);
    if (!h.ok) {
      setPesan(pesan);
      setKetik(isi);
      setGalat(h.pesan);
      return;
    }
    setSisa(pakaiKuota('chat', d.hariIni));
    setPesan([...baru, { peran: 'penasihat', isi: h.nilai }]);
  }

  function kirimForm(e: FormEvent) {
    e.preventDefault();
    void kirim(ketik);
  }

  function tekan(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter mengirim, Shift+Enter membuat baris baru. Saat mengetik dengan IME, Enter memilih kata.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void kirim(ketik);
    }
  }

  return (
    <section aria-label="Tanya penasihat" className="mt-6">
      {pesan.length === 0 ? (
        <div className="flex items-start gap-3 rounded-2xl bg-catatan p-4">
          <Ilustrasi nama="balon-chat" ukuran={44} className="shrink-0" />
          <div className="min-w-0 leading-snug">
            <p className="font-bold">Tanya apa saja soal uang rumah</p>
            <p className="mt-1 text-redup">
              Penasihat membaca ringkasan periode ini, lalu menjawab dengan angka dari catatan dan pelajaran singkat soal mengatur
              uang.
            </p>
          </div>
        </div>
      ) : null}
      {pesan.length === 0 ? <RincianKiriman judul="Lihat data yang dibaca penasihat" teks={konteks} /> : null}

      {pesan.length === 0 ? (
        <div className="mt-4">
          <p className="mb-2 font-semibold">Contoh pertanyaan</p>
          <div className="flex flex-wrap gap-2">
            {SARAN_PERTANYAAN.map((s) => (
              <button
                key={s}
                type="button"
                className={`${TOMBOL_KEDUA} min-h-11 px-4 text-left text-[0.9375rem] font-semibold`}
                onClick={() => void kirim(s)}
                disabled={!bisaTanya}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ol aria-label="Percakapan" className="space-y-3">
          {pesan.map((m, i) => (
            <li key={i} className={m.peran === 'pengguna' ? 'flex justify-end' : 'flex justify-start'}>
              {m.peran === 'pengguna' ? (
                <div className="ml-10 max-w-full rounded-2xl rounded-br-md bg-catatan px-4 py-2.5 leading-snug whitespace-pre-wrap">
                  <span className="sr-only">Pertanyaan: </span>
                  {m.isi}
                </div>
              ) : (
                <div className="kartu mr-6 max-w-full rounded-2xl rounded-bl-md px-4 py-3">
                  <p className="text-sm font-semibold text-redup">
                    <span className="sr-only">Jawaban </span>Penasihat
                  </p>
                  <IsiJawaban teks={m.isi} />
                </div>
              )}
            </li>
          ))}
          {memuat ? (
            <li className="flex justify-start" aria-hidden="true">
              <div className="kartu mr-6 rounded-2xl rounded-bl-md px-4 py-3 text-redup motion-safe:animate-pulse">Penasihat sedang menulis…</div>
            </li>
          ) : null}
        </ol>
      )}
      <div ref={akhirDaftar} />
      <p aria-live="polite" className="sr-only">
        {memuat ? 'Penasihat sedang menulis jawaban.' : pesan.length > 0 && pesan[pesan.length - 1]!.peran === 'penasihat' ? 'Jawaban baru dari penasihat.' : ''}
      </p>

      {galat ? (
        <p role="alert" className={`mt-4 ${KOTAK_GALAT}`}>
          {galat} Pertanyaannya masih ada di kotak bawah; tekan kirim untuk mencoba lagi.
        </p>
      ) : null}
      {!daring ? <p className={`mt-4 ${KOTAK_INFO}`}>{PESAN_LUAR_JARINGAN}</p> : null}

      {/* Kotak tanya menempel di atas menu bawah supaya tetap terjangkau saat percakapan panjang. */}
      <form
        onSubmit={kirimForm}
        className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[5] -mx-4 mt-6 bg-latar px-4 pt-3 pb-2 lg:bottom-0 lg:pb-4"
      >
        <label htmlFor="tanya-isi" className="sr-only">
          Pertanyaan untuk penasihat
        </label>
        <div className="flex items-end gap-2">
          <textarea
            ref={kotakTanya}
            id="tanya-isi"
            rows={2}
            enterKeyHint="send"
            maxLength={PERTANYAAN_MAKS}
            value={ketik}
            onChange={(e) => setKetik(e.target.value)}
            onKeyDown={tekan}
            placeholder={sisa > 0 ? 'Tulis pertanyaan…' : 'Jatah pertanyaan hari ini sudah habis'}
            disabled={sisa <= 0}
            className={`${INPUT} min-h-14 resize-none py-3 leading-snug`}
          />
          <button
            type="submit"
            disabled={!ketik.trim() || !bisaTanya}
            className="transisi-tekan inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-aksen text-di-aksen shadow-tombol hover:bg-aksen-tekan active:scale-[0.96] disabled:bg-garis disabled:text-redup disabled:shadow-none"
          >
            <span className="sr-only">Kirim</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h13M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className={KETERANGAN}>
            {sisa > 0 ? `Sisa ${sisa} dari ${BATAS_HARIAN.chat} pertanyaan hari ini` : 'Bisa bertanya lagi besok'}
          </p>
          {pesan.length > 0 && !memuat ? (
            <button
              type="button"
              className="min-h-11 px-1 text-sm font-semibold text-redup underline decoration-garis-kuat underline-offset-4 hover:text-tinta"
              onClick={() => {
                setPesan([]);
                setGalat(null);
              }}
            >
              Mulai baru
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

function IsiJawaban({ teks }: { teks: string }) {
  const blok = useMemo(() => blokJawaban(teks), [teks]);
  return (
    <div className="mt-1 space-y-2 leading-relaxed">
      {blok.map((b, i) =>
        b.jenis === 'paragraf' ? (
          <p key={i}>{b.isi}</p>
        ) : b.berurut ? (
          <ol key={i} className="list-decimal space-y-1 pl-5">
            {b.butir.map((x, j) => (
              <li key={j}>{x}</li>
            ))}
          </ol>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.butir.map((x, j) => (
              <li key={j}>{x}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
