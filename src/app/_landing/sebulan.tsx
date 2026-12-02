'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatRupiah } from '@/lib/anggaran';
import { AngkaRupiah } from '@/ui/komponen/angka';
import { MaskotCelengan } from '@/ui/komponen/maskot';
import { PilihanChip } from '@/ui/komponen/pilihan';
import { useBolehPutar } from './pemutar';
import {
  BELANJA_HARIAN,
  CONTOH_BULAN,
  GAYA_BELANJA,
  NAMA_HARI,
  NAMA_HARI_PENDEK,
  ringkasSimulasi,
  simulasiBulan,
  simulasiTanpaPatokan,
  URUTAN_GAYA,
  type GayaBelanja,
  type HariSimulasi,
} from './simulasi-bulan';

const N = CONTOH_BULAN.hari;
/** Satu hari simulasi per ketukan ini: 30 hari kira-kira 20 detik. */
const KETUKAN = 620;
const OPSI_GAYA = URUTAN_GAYA.map((g) => ({ nilai: g, label: GAYA_BELANJA[g].label }));

function tanggal(h: HariSimulasi): string {
  return `${NAMA_HARI[h.hariMinggu]}, ${CONTOH_BULAN.tanggalPertama + h.ke - 1} ${CONTOH_BULAN.bulan}`;
}

/** Satu kalimat yang menjelaskan apa yang terjadi hari itu, tanpa nada menegur. */
function ceritaHari(h: HariSimulasi | undefined, besok: HariSimulasi | undefined, jatahPertama: number): string {
  if (!h) {
    return `Gajian! Uang harian ${formatRupiah(CONTOH_BULAN.uangHarian)} dibagi ${N} hari, jadi jatah pertama ${formatRupiah(jatahPertama)}. Nabung di depan ${formatRupiah(CONTOH_BULAN.nabungDiDepan)} langsung masuk celengan sebagai tabungan keluarga.`;
  }
  const nama = BELANJA_HARIAN[h.hariMinggu];
  if (h.sisaJatah > 0) {
    const lanjut = besok ? ` Jatah besok ${besok.jatah >= h.jatah ? 'tetap' : formatRupiah(besok.jatah)}.` : '';
    const menutup = h.sisaJatah - h.dicelengin;
    if (menutup === 0) {
      return `${nama} ${formatRupiah(h.belanja)}. Malamnya sisa ${formatRupiah(h.dicelengin)} dicelengin jadi hasil hemat.${lanjut}`;
    }
    const celengin = h.dicelengin > 0 ? ` dan ${formatRupiah(h.dicelengin)} dicelengin` : '';
    return `${nama} ${formatRupiah(h.belanja)}. Sisa ${formatRupiah(menutup)} dipakai menutup belanja lebih sebelumnya${celengin}.${lanjut}`;
  }
  if (h.sisaJatah === 0) return `${nama} pas ${formatRupiah(h.belanja)}, tidak ada sisa untuk dicelengin.`;
  if (h.jatah === 0) {
    return `${nama} ${formatRupiah(h.belanja)}, padahal uang harian sudah habis. Uang dapur kurang ${formatRupiah(-h.saldoAkhir)}.`;
  }
  const lanjut = !besok
    ? h.saldoAkhir < 0
      ? `Uang dapur kurang ${formatRupiah(-h.saldoAkhir)} sampai gajian.`
      : 'Tidak apa-apa, besok sudah gajian.'
    : h.saldoAkhir <= 0
      ? `Uang harian habis, ${N - h.ke} hari sisanya tanpa jatah.`
      : `Tidak apa-apa, kelebihannya dibagi ke ${N - h.ke} hari sisanya: jatah besok ${formatRupiah(besok.jatah)}.`;
  return `${nama} ${formatRupiah(h.belanja)}, lebih ${formatRupiah(-h.sisaJatah)} dari jatah. ${lanjut}`;
}

function Koin({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={className}>
      <circle cx="10" cy="11" r="8" fill="#c9861a" />
      <circle cx="10" cy="9.6" r="8" fill="#ffd24d" />
      <circle cx="10" cy="9.6" r="5.4" fill="none" stroke="#e2a024" strokeWidth="1.4" />
    </svg>
  );
}

function Keranjang({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h16l-1.6 9.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8z" />
      <path d="M9 9l2-5M15 9l-2-5" />
    </svg>
  );
}

/** Jalur 30 hari: hari yang masih ada uang belanjanya terisi, hari tanggal tua bergaris. */
function Jalur({ hariTampil, habisHariKe }: { hariTampil: number; habisHariKe: number | null }) {
  return (
    <div className="flex gap-[3px]" aria-hidden="true">
      {Array.from({ length: N }, (_, i) => {
        const ke = i + 1;
        const tua = habisHariKe !== null && ke > habisHariKe;
        const warna =
          ke > hariTampil
            ? 'bg-garis'
            : tua
              ? 'bg-[repeating-linear-gradient(135deg,var(--garis-kuat)_0_2px,transparent_2px_5px)]'
              : 'bg-tinta';
        return <span key={ke} className={`h-3 flex-1 rounded-[3px] ${warna}`} />;
      })}
    </div>
  );
}

/**
 * Simulasi sebulan yang diputar cepat: kalender terisi hari demi hari dengan rumus aplikasi, tabungan
 * hasil hemat bertambah tiap malam ada sisa, dan jalur pembanding "tanpa patokan harian" menunjukkan kapan tanggal tua
 * dimulai. Saat pertama terlihat diputar dari hari gajian; dengan kurangi gerakan, hasil akhirnya langsung tampil.
 */
export function SimulasiSebulan({ hrefAplikasi }: { hrefAplikasi: string }) {
  const wadah = useRef<HTMLDivElement>(null);
  const { aktif, pernahTerlihat, kurangiGerak } = useBolehPutar(wadah, 0.3);
  const [gaya, setGaya] = useState<GayaBelanja>('biasa');
  /** Jumlah hari yang sudah terlewati: 0 berarti hari gajian, N berarti selesai. */
  const [hariTampil, setHariTampil] = useState<number>(N);
  const [dijeda, setDijeda] = useState(true);
  const [dipilih, setDipilih] = useState<number | null>(null);
  const sudahOtomatis = useRef(false);

  const hari = useMemo(() => simulasiBulan(gaya), [gaya]);
  const tanpa = useMemo(() => simulasiTanpaPatokan(gaya), [gaya]);
  const ringkasan = useMemo(() => ringkasSimulasi(hari), [hari]);
  const selesai = hariTampil >= N;
  const jalan = aktif && !dijeda && !selesai;

  useEffect(() => {
    if (!pernahTerlihat || kurangiGerak || sudahOtomatis.current) return;
    sudahOtomatis.current = true;
    setHariTampil(0);
    setDijeda(false);
  }, [pernahTerlihat, kurangiGerak]);

  useEffect(() => {
    if (!jalan) return;
    const t = window.setTimeout(() => setHariTampil((h) => Math.min(h + 1, N)), hariTampil === 0 ? KETUKAN * 2 : KETUKAN);
    return () => window.clearTimeout(t);
  }, [jalan, hariTampil]);

  function putarDariAwal() {
    sudahOtomatis.current = true;
    setDipilih(null);
    setHariTampil(0);
    setDijeda(false);
  }

  function pilihGaya(g: GayaBelanja) {
    setGaya(g);
    // Dengan kurangi gerakan, hasil gaya baru langsung tampil tanpa diputar.
    if (kurangiGerak) {
      setDipilih(null);
      setHariTampil(N);
    } else putarDariAwal();
  }

  function pilihHari(ke: number) {
    setDipilih(ke);
    setDijeda(true);
  }

  const keTampil = dipilih ?? hariTampil;
  const h = keTampil > 0 ? hari[keTampil - 1] : undefined;
  const besok = keTampil > 0 ? hari[keTampil] : undefined;
  const hasilHemat = h?.hasilHemat ?? 0;
  /** Uang harian yang tersisa untuk hari-hari berikutnya; sisa yang dicelengin sudah dipindah ke celengan. */
  const sisaHarian = hariTampil > 0 ? hari[hariTampil - 1]!.saldoAkhir : CONTOH_BULAN.uangHarian;
  const sisaTanpa = hariTampil > 0 ? tanpa.saldoAkhir[hariTampil - 1]! : CONTOH_BULAN.uangHarian;
  const habisTerlihat = tanpa.habisHariKe !== null && hariTampil >= tanpa.habisHariKe;
  const habisHarianTerlihat = ringkasan.habisHariKe !== null && hariTampil >= ringkasan.habisHariKe;
  /** Uang dapur cukup sampai gajian; gaya yang belanjanya melebihi uang harian tidak. */
  const cukup = ringkasan.kurangAkhir === 0;
  // BRIEF P13: saat gajian, kekurangan uang dapur ditutup dari hasil hemat bulan itu, sisanya mengurangi uang harian bulan depan.
  const diambilSaatGajian = Math.min(ringkasan.kurangAkhir, ringkasan.sisaDicelengin);
  const kurangBulanDepan = ringkasan.kurangAkhir - diambilSaatGajian;
  const setahunHemat = ringkasan.sisaDicelengin * 12;
  const setahunKeluarga = CONTOH_BULAN.nabungDiDepan * 12;
  const label = selesai ? 'Putar lagi' : jalan ? 'Jeda' : 'Lanjut putar';
  const statusHarian = habisHarianTerlihat
    ? `Habis hari ke-${ringkasan.habisHariKe}`
    : selesai
      ? cukup
        ? `Cukup ${N} dari ${N} hari`
        : `Kurang ${formatRupiah(ringkasan.kurangAkhir)}`
      : sisaHarian < 0
        ? `Kurang ${formatRupiah(-sisaHarian)}`
        : `Sisa ${formatRupiah(sisaHarian)}`;

  return (
    <div ref={wadah} className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PilihanChip nama="gaya-belanja" legend="Gaya belanjamu" opsi={OPSI_GAYA} dipilih={gaya} onPilih={pilihGaya} />
        <button
          type="button"
          onClick={() => {
            if (selesai) putarDariAwal();
            else if (jalan) setDijeda(true);
            else {
              setDipilih(null);
              setDijeda(false);
            }
          }}
          className="transisi-tekan inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full border-2 border-garis-kuat bg-permukaan px-5 font-extrabold hover:bg-catatan sm:self-auto"
        >
          {jalan ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1.5" />
              <rect x="14" y="5" width="4" height="14" rx="1.5" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          )}
          {label}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-6">
        <div className="rounded-3xl bg-permukaan p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-judul text-xl font-semibold">{CONTOH_BULAN.bulan}</p>
            <p className="angka text-sm font-bold text-redup">
              {hariTampil === 0 ? 'Hari gajian' : `Hari ke-${hariTampil} dari ${N}`}
            </p>
          </div>
          {/* Di HP kartu hasil hemat ada jauh di bawah kalender, jadi isinya diringkas di sini. */}
          <p aria-hidden="true" className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sisih px-3 py-1 text-sm font-extrabold lg:hidden">
            <Koin className="size-4" />
            Hasil hemat <span className="angka">{formatRupiah(hari[hariTampil - 1]?.hasilHemat ?? 0)}</span>
          </p>
          <div className="mt-3 grid grid-cols-7 gap-1.5 text-center sm:gap-2" role="group" aria-label={`Kalender ${CONTOH_BULAN.bulan}, ketuk tanggal untuk melihat ceritanya`}>
            {NAMA_HARI_PENDEK.map((n) => (
              <span key={n} aria-hidden="true" className="pb-1 text-xs font-bold text-redup">
                {n}
              </span>
            ))}
            {Array.from({ length: CONTOH_BULAN.hariPertama }, (_, i) => (
              <span key={`kosong-${i}`} aria-hidden="true" />
            ))}
            {hari.map((x) => {
              const tgl = CONTOH_BULAN.tanggalPertama + x.ke - 1;
              if (x.ke > hariTampil) {
                return (
                  <span key={x.ke} aria-hidden="true" className="angka flex aspect-square items-start justify-start rounded-xl border border-dashed border-garis-kuat/60 p-1 text-xs text-redup sm:p-1.5 sm:text-sm">
                    {tgl}
                  </span>
                );
              }
              const lebih = x.sisaJatah < 0;
              const aktifIni = x.ke === keTampil;
              return (
                <button
                  key={x.ke}
                  type="button"
                  onClick={() => pilihHari(x.ke)}
                  aria-pressed={dipilih === x.ke}
                  aria-label={`${tgl} ${CONTOH_BULAN.bulan}: belanja ${formatRupiah(x.belanja)}, ${
                    lebih
                      ? `lebih ${formatRupiah(-x.sisaJatah)}`
                      : x.dicelengin > 0
                        ? `${formatRupiah(x.dicelengin)} dicelengin`
                        : x.sisaJatah > 0
                          ? 'sisanya menutup belanja lebih'
                          : 'pas jatah'
                  }`}
                  className={`gerak-muncul angka relative flex aspect-square flex-col items-start justify-between rounded-xl p-1 text-left text-xs font-bold sm:p-1.5 sm:text-sm ${
                    lebih ? 'bg-lebih' : x.dicelengin > 0 ? 'bg-sisih' : 'bg-catatan'
                  } ${aktifIni ? 'ring-2 ring-tinta ring-offset-2 ring-offset-permukaan' : ''}`}
                >
                  {tgl}
                  {lebih ? (
                    <Keranjang className="size-3.5 self-end text-lebih-kuat sm:size-4" />
                  ) : x.dicelengin > 0 ? (
                    <Koin className="size-3.5 self-end sm:size-4" />
                  ) : null}
                </button>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-redup">
            <li className="inline-flex items-center gap-1.5">
              <Koin className="size-4" /> Ada sisa, dicelengin jadi hasil hemat
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Keranjang className="size-4" /> Belanja lebih, jatah berikutnya menyesuaikan
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-4 rounded-[4px] bg-catatan" /> Tanpa koin: sisanya menutup belanja lebih
            </li>
          </ul>
        </div>

        <div className="grid content-start gap-4">
          <div className="rounded-3xl bg-permukaan p-5 sm:p-6">
            <p className="text-sm font-bold text-redup">{h ? `Hari ke-${h.ke} · ${tanggal(h)}` : `Hari gajian · 1 ${CONTOH_BULAN.bulan}`}</p>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-bold text-redup">Jatah</p>
                <AngkaRupiah nilai={h?.jatah ?? hari[0]!.jatah} ukuran="sedang" />
              </div>
              <div>
                <p className="text-sm font-bold text-redup">Belanja</p>
                <AngkaRupiah nilai={h?.belanja ?? 0} ukuran="sedang" />
              </div>
            </div>
            <p className="mt-3 min-h-[4lh] leading-relaxed sm:min-h-[3lh]">{ceritaHari(h, besok, hari[0]!.jatah)}</p>
          </div>

          <div className="rounded-3xl bg-sisih p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <MaskotCelengan key={hasilHemat} koin={false} className="gerak-pantul w-20 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-redup">Tabungan hasil hemat</p>
                <AngkaRupiah nilai={hasilHemat} ukuran="sedang" />
                <p className="mt-1 text-sm">Dicicil dari sisa jatah yang benar-benar lebih. Ini buat kamu.</p>
              </div>
            </div>
            <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-dashed border-garis-kuat pt-3 text-sm">
              <span>
                <span className="font-extrabold">Tabungan keluarga</span>
                <span className="block text-redup">Nabung di depan, aman sejak gajian</span>
              </span>
              <span className="angka shrink-0 font-bold">{formatRupiah(CONTOH_BULAN.nabungDiDepan)}</span>
            </p>
          </div>

          <div className="rounded-3xl bg-permukaan p-5 sm:p-6">
            <p className="font-judul text-lg font-semibold">Uang dapur sampai gajian</p>
            <div className="mt-3 grid gap-4">
              <div>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-extrabold">Pakai Uang Harian</span>
                  <span className="text-redup">{statusHarian}</span>
                </div>
                <div className="mt-1.5">
                  <Jalur hariTampil={hariTampil} habisHariKe={ringkasan.habisHariKe} />
                </div>
                {selesai && !cukup ? (
                  <p className="gerak-muncul mt-1.5 text-sm">
                    Belanja sebulan {formatRupiah(ringkasan.totalBelanja)}, lebih dari uang harian {formatRupiah(CONTOH_BULAN.uangHarian)}.
                  </p>
                ) : null}
              </div>
              <div>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-extrabold">Tanpa patokan harian</span>
                  <span className="text-redup">
                    {habisTerlihat ? `Habis hari ke-${tanpa.habisHariKe}` : `Sisa ${formatRupiah(sisaTanpa)}`}
                  </span>
                </div>
                <div className="mt-1.5">
                  <Jalur hariTampil={hariTampil} habisHariKe={tanpa.habisHariKe} />
                </div>
                {habisTerlihat ? (
                  <p className="gerak-muncul mt-1.5 text-sm">{N - tanpa.habisHariKe!} hari terakhir tanggal tua.</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hanya ringkasan akhir yang dibacakan pembaca layar, bukan setiap hari yang lewat. */}
      <p aria-live="polite" className="sr-only">
        {selesai
          ? cukup
            ? `Simulasi selesai. Uang dapur cukup ${N} hari, tabungan keluarga ${formatRupiah(CONTOH_BULAN.nabungDiDepan)}, dan tabungan hasil hemat ${formatRupiah(ringkasan.sisaDicelengin)}.`
            : `Simulasi selesai. Uang dapur kurang ${formatRupiah(ringkasan.kurangAkhir)} sampai gajian, tabungan keluarga ${formatRupiah(CONTOH_BULAN.nabungDiDepan)}, dan tabungan hasil hemat ${formatRupiah(ringkasan.sisaDicelengin - diambilSaatGajian)} sesudah dipakai menutup kekurangan.`
          : ''}
      </p>
      <div id="ajakan-sebulan" className="rounded-3xl bg-catatan p-6 sm:p-8">
        {selesai ? (
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
            {cukup ? (
              <div>
                <p className="font-judul text-2xl leading-snug font-semibold">
                  Gajian lagi! Uang dapur cukup {N} hari, dan {formatRupiah(ringkasan.sisaDicelengin)} hasil hemat jadi milikmu.
                </p>
                <p className="mt-2 leading-relaxed">
                  Tabungan keluarga {formatRupiah(CONTOH_BULAN.nabungDiDepan)} sudah aman sejak gajian. Gaya belanja{' '}
                  {GAYA_BELANJA[gaya].label.toLowerCase()}: {ringkasan.hariDicelengin} malam ada sisa yang dicicil ke celengan
                  {ringkasan.hariLebih > 0
                    ? `, ${ringkasan.hariLebih} hari belanja lebih yang ditutup dari sisa jatah hari sesudahnya`
                    : ''}
                  . Kalau sama tiap bulan, setahun hasil hematmu <strong className="angka">{formatRupiah(setahunHemat)}</strong> dan
                  tabungan keluarga <strong className="angka">{formatRupiah(setahunKeluarga)}</strong>.
                  {tanpa.habisHariKe === null
                    ? ` Tanpa patokan harian uangnya juga cukup, tapi sisa ${formatRupiah(tanpa.saldoAkhir.at(-1)!)} tercampur di dompet dan tidak terasa terkumpul.`
                    : ''}
                </p>
              </div>
            ) : (
              // Belanja gaya ini melebihi uang harian: tidak ada klaim hasil hemat setahun.
              <div>
                <p className="font-judul text-2xl leading-snug font-semibold">
                  Gajian lagi, tapi uang dapur kurang {formatRupiah(ringkasan.kurangAkhir)}.
                </p>
                <p className="mt-2 leading-relaxed">
                  Gaya belanja {GAYA_BELANJA[gaya].label.toLowerCase()} menghabiskan {formatRupiah(ringkasan.totalBelanja)} sebulan,
                  lebih dari uang harian {formatRupiah(CONTOH_BULAN.uangHarian)}.{' '}
                  {diambilSaatGajian > 0
                    ? `Hasil hemat ${formatRupiah(diambilSaatGajian)} dipakai menutup kekurangan itu saat gajian.`
                    : 'Tidak ada hasil hemat, karena sisa jatah di hari lain dipakai dulu menutup belanja lebih.'}{' '}
                  {kurangBulanDepan > 0
                    ? `Sisanya ${formatRupiah(kurangBulanDepan)} mengurangi uang harian bulan depan.`
                    : ''}{' '}
                  Jatah yang mengecil sesudah hari kebablasan jadi tanda untuk mengerem lebih awal. Tabungan keluarga{' '}
                  {formatRupiah(CONTOH_BULAN.nabungDiDepan)} tetap aman sejak gajian.
                </p>
              </div>
            )}
            <a
              href={hrefAplikasi}
              className="transisi-tekan inline-flex min-h-14 items-center justify-center rounded-full bg-aksen px-7 text-center text-[1.0625rem] font-extrabold text-di-aksen shadow-[0_10px_24px_-12px_var(--aksen)] hover:bg-aksen-tekan"
            >
              Coba untuk bulan ini
            </a>
          </div>
        ) : (
          <p className="leading-relaxed">
            <span className="font-extrabold">Sampai gajian berikutnya: </span>
            <span className="angka">{N - hariTampil}</span> hari lagi. Ringkasannya muncul di sini begitu bulannya selesai.
          </p>
        )}
      </div>
    </div>
  );
}
