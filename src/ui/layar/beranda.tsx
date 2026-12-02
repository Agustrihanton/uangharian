'use client';

import { useState } from 'react';
import {
  batalTutupHari,
  perluPengingatBackup,
  perluPengingatTransfer,
  ringkasanPeriode,
  saldoCelengan,
  sisihanPeriode,
  tambahHari,
  transaksiPeriode,
  tutupHariTerakhir,
  type JatahHari,
  type Periode,
  type Transaksi,
} from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { formatTanggal, hashUntuk, teksSisaHari } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { Banner } from '../komponen/banner';
import { Ilustrasi } from '../komponen/ilustrasi';
import { IkonSisih, KotakStatus } from '../komponen/kotak-status';
import { MaskotCelengan } from '../komponen/maskot';
import { MeterSisa } from '../komponen/meter';
import { TombolSamar } from '../komponen/tombol-samar';
import { KETERANGAN, KOLOM_LEBAR, KOTAK_GALAT, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { tautanWhatsApp, teksRingkasanHari } from '../bagikan';
import { jamDari, labelPos } from '../label';

export type BukaLembar =
  | { jenis: 'catat'; ubahId?: string; tanggal?: string }
  | { jenis: 'uang-masuk' }
  | { jenis: 'tutup-hari'; manual: boolean }
  | { jenis: 'transfer' };

/** Pengingat yang ditunda dengan "Nanti" tidak muncul lagi sampai besok (disimpan per sesi browser). */
function useTunda(kunci: string, hariIni: string): [boolean, () => void] {
  const [tunda, setTunda] = useState(() => {
    try {
      return sessionStorage.getItem(kunci) === hariIni;
    } catch {
      return false;
    }
  });
  return [
    tunda,
    () => {
      try {
        sessionStorage.setItem(kunci, hariIni);
      } catch {
        // sessionStorage bisa ditolak di mode privat; penundaan tetap berlaku sampai layar ditutup.
      }
      setTunda(true);
    },
  ];
}

/**
 * Kalimat di bawah angka sisa jatah. Dua keadaan yang angkanya sama-sama Rp 0 dibedakan dengan kotak:
 * hijau bila sisanya sudah masuk celengan, lila bila belanja melebihi jatah (DESIGN.md, Palet).
 */
function KeteranganJatah({ j, rp }: { j: JatahHari; rp: (nilai: number) => string }) {
  if (j.tutupHari) {
    const dicelengin = j.tutupHari.nominalDicelengin;
    // Sisa yang tidak dicelengin (P12) tetap di uang harian, bukan uang yang masih bisa dibelanjakan hari ini.
    const tertahan = j.sisaJatah - dicelengin;
    const sisaTetap = tertahan > 0 ? ` ${rp(tertahan)} tetap di uang harian untuk hari-hari berikutnya.` : '';
    if (dicelengin > 0) {
      return (
        <KotakStatus jenis="sisih" className="mt-3">
          Hari ini sudah ditutup. <strong className="angka">{rp(dicelengin)}</strong> masuk celengan.{sisaTetap}
        </KotakStatus>
      );
    }
    return <p className="mt-3 leading-snug">Hari ini sudah ditutup.{sisaTetap}</p>;
  }
  if (j.sisaJatah < 0) {
    return (
      <KotakStatus jenis="lebih" className="mt-3">
        Lebih <strong className="angka">{rp(-j.sisaJatah)}</strong> dari jatah {rp(j.jatah)}. Jatah hari
        berikutnya menyesuaikan sendiri.
      </KotakStatus>
    );
  }
  const teks =
    j.terpakai === 0
      ? `Jatah hari ini ${rp(j.jatah)}, belum ada belanja.`
      : j.sisaJatah === 0
        ? `Jatah ${rp(j.jatah)} pas terpakai semua.`
        : `Terpakai ${rp(j.terpakai)} dari jatah ${rp(j.jatah)}.`;
  return <p className="mt-3 leading-snug">{teks}</p>;
}

export function LayarBeranda({
  periode,
  onBuka,
  onDibukaLagi,
}: {
  periode: Periode;
  onBuka: (l: BukaLembar) => void;
  /** Sesudah "Buka lagi": pertanyaan tutup hari otomatis tidak langsung muncul lagi. */
  onDibukaLagi: () => void;
}) {
  const { samar, rp } = useSamar();
  const d = useData();
  const [tanyaBuka, setTanyaBuka] = useState(false);
  const [membuka, setMembuka] = useState(false);
  const [galatBuka, setGalatBuka] = useState<string | null>(null);
  const r = ringkasanPeriode(periode, d.data.transaksi, d.hariIni);
  const celengan = saldoCelengan(d.data.periode, d.data.transaksi);
  const sisihan = sisihanPeriode(periode, d.data.transaksi, d.hariIni);
  const [tundaTransfer, tundaTransferSekarang] = useTunda('jh-tunda-transfer', d.hariIni);
  const [tundaBackup, tundaBackupSekarang] = useTunda('jh-tunda-backup', d.hariIni);
  const ingatTransfer = !tundaTransfer && perluPengingatTransfer(celengan, d.hariIni);
  const ingatBackup = !tundaBackup && perluPengingatBackup(d.pengaturan.backupTerakhir, d.pengaturan.mulaiPakai, d.hariIni);

  const riwayat = transaksiPeriode(d.data.transaksi, periode.id)
    .filter((t): t is Extract<Transaksi, { jenis: 'pengeluaran' | 'uang-masuk' }> => t.tanggal === d.hariIni && (t.jenis === 'pengeluaran' || t.jenis === 'uang-masuk'))
    .sort((a, b) => (a.dibuatPada < b.dibuatPada ? 1 : -1));

  const j = r.jatahHariIni;
  // Sesudah hari ditutup tidak ada sisa jatah yang bisa dibelanjakan: yang tidak dicelengin sudah jadi
  // bagian uang harian hari-hari berikutnya.
  const sisaTampil = j && !j.tutupHari ? Math.max(j.sisaJatah, 0) : 0;

  // "Buka lagi" hanya untuk tutup hari terakhir bila tanggalnya hari ini atau kemarin, dan mesin hitung
  // mengizinkan (misalnya celengin hari itu belum ditransfer).
  const terakhir = tutupHariTerakhir(periode, d.data.transaksi);
  const bisaDibuka =
    terakhir !== null &&
    (terakhir.tanggal === d.hariIni || terakhir.tanggal === tambahHari(d.hariIni, -1)) &&
    batalTutupHari(d.data, { periodeId: periode.id, tanggal: terakhir.tanggal }, d.hariIni, '').ok
      ? terakhir
      : null;
  const bukaHariIni = bisaDibuka?.tanggal === d.hariIni;

  async function bukaLagi() {
    if (!bisaDibuka || membuka) return;
    const hasil = batalTutupHari(d.data, { periodeId: periode.id, tanggal: bisaDibuka.tanggal }, d.hariIni, d.meta().waktu);
    if (!hasil.ok) {
      setGalatBuka(hasil.pesan);
      return;
    }
    setMembuka(true);
    setGalatBuka(null);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      setTanyaBuka(false);
      onDibukaLagi();
    } catch {
      setGalatBuka('Belum tersimpan. Coba sekali lagi.');
    } finally {
      setMembuka(false);
    }
  }

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:pt-10 lg:pb-16`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {/* Di komputer maskot sudah ada di kolom menu. Diam, karena layar Hari ini tanpa animasi berulang. */}
          <MaskotCelengan className="w-12 shrink-0 lg:hidden" />
          <div className="min-w-0">
            <p className="text-redup">{formatTanggal(d.hariIni)}</p>
            {r.status === 'berjalan' ? <p className="font-semibold">{teksSisaHari(r.sisaHari)}</p> : null}
          </div>
        </div>
        <TombolSamar className="-mt-2 -mr-3" />
      </header>

      {ingatTransfer || ingatBackup ? (
        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          {ingatTransfer ? (
            <Banner
              aksi={
                <>
                  <a href={hashUntuk('celengan')} className={TOMBOL_TEKS}>
                    Buka celengan
                  </a>
                  <button type="button" className={TOMBOL_TEKS} onClick={tundaTransferSekarang}>
                    Nanti
                  </button>
                </>
              }
            >
              Ada {rp(celengan.belumDitransfer)} di celengan yang belum ditransfer ke bank.
            </Banner>
          ) : null}
          {ingatBackup ? (
            <Banner
              aksi={
                <>
                  <a href={hashUntuk('atur')} className={TOMBOL_TEKS}>
                    Simpan backup
                  </a>
                  <button type="button" className={TOMBOL_TEKS} onClick={tundaBackupSekarang}>
                    Nanti
                  </button>
                </>
              }
            >
              {d.pengaturan.backupTerakhir
                ? `Backup terakhir ${formatTanggal(d.pengaturan.backupTerakhir, d.hariIni)}. Simpan lagi supaya catatan aman kalau HP rusak atau hilang.`
                : 'Catatan belum pernah di-backup. Simpan satu file backup supaya aman kalau HP rusak atau hilang.'}
            </Banner>
          ) : null}
        </div>
      ) : null}

      {r.status === 'belum-mulai' ? (
        <section className="mt-10 lg:max-w-[36rem]">
          <h1 className="text-[1.375rem] leading-tight font-bold">Periode mulai {formatTanggal(periode.mulai, d.hariIni)}</h1>
          <p className="mt-3">Jatah harian dan catatan belanja bisa dipakai mulai hari itu.</p>
        </section>
      ) : r.status === 'berakhir' ? (
        <section className="mt-10 lg:max-w-[36rem]">
          <h1 className="text-[1.375rem] leading-tight font-bold">Hari gajian sudah tiba</h1>
          <p className="mt-3">
            Periode ini selesai {formatTanggal(r.akhir, d.hariIni)}. Tutup periodenya untuk menyisihkan sisa uang, lalu atur uang
            gajian yang baru.
          </p>
          <a href={hashUntuk('tutup-periode')} className={`${TOMBOL_UTAMA} mt-6`}>
            Tutup periode dan mulai baru
          </a>
        </section>
      ) : j ? (
        // Di komputer: jatah dan tombol di kartu kiri, catatan dan ringkasan di kanan.
        <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
          {/* Kartu sejajar dengan isi lain. Di layar 360px padding 12px dan label tombol kedua 15px supaya keduanya tetap satu baris. */}
          <div className="kartu mt-6 rounded-3xl px-3 pt-5 pb-5 min-[400px]:px-5 lg:sticky lg:top-10 lg:mt-0 lg:p-8">
            <section aria-labelledby="judul-jatah">
              {j.saldoHabis ? (
                <>
                  <h1 id="judul-jatah" className="text-[1.375rem] leading-tight font-bold">
                    Uang harian sudah habis untuk periode ini
                  </h1>
                  <p className="mt-3">
                    Belanja yang tetap perlu dicatat. Saat mencatat, uangnya bisa diambil dari amplop atau celengan.
                  </p>
                </>
              ) : (
                <>
                  <h1 id="judul-jatah" className="font-semibold text-redup">
                    Sisa jatah hari ini
                  </h1>
                  <p className="mt-2">
                    <AngkaRupiah nilai={sisaTampil} samar={samar} />
                  </p>
                  <div className="mt-4">
                    <MeterSisa sisa={sisaTampil} dari={j.jatah} tebal />
                  </div>
                  <KeteranganJatah j={j} rp={rp} />
                </>
              )}
            </section>

            <button type="button" className={`${TOMBOL_UTAMA} mt-6`} onClick={() => onBuka({ jenis: 'catat' })}>
              Catat belanja
            </button>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className={`${TOMBOL_KEDUA} text-[0.9375rem]`} onClick={() => onBuka({ jenis: 'uang-masuk' })}>
                Uang masuk lagi
              </button>
              {j.tutupHari && bukaHariIni ? (
                <button type="button" className={`${TOMBOL_KEDUA} text-[0.9375rem]`} onClick={() => setTanyaBuka(true)} aria-expanded={tanyaBuka}>
                  Buka lagi hari ini
                </button>
              ) : j.tutupHari ? (
                <p className="flex min-h-12 items-center justify-center rounded-full border border-dashed border-garis-kuat px-2 text-center text-sm text-redup">
                  Hari ini sudah ditutup
                </p>
              ) : (
                <button type="button" className={`${TOMBOL_KEDUA} text-[0.9375rem]`} onClick={() => onBuka({ jenis: 'tutup-hari', manual: true })}>
                  Tutup hari
                </button>
              )}
            </div>
            {bisaDibuka && !bukaHariIni && !tanyaBuka ? (
              <button type="button" className={`${TOMBOL_TEKS} mt-2`} onClick={() => setTanyaBuka(true)}>
                Buka lagi tutup hari kemarin
              </button>
            ) : null}
            {bisaDibuka && tanyaBuka ? (
              <div className="mt-3 rounded-xl border border-garis-kuat p-3">
                <p className="font-semibold">{bukaHariIni ? 'Buka lagi hari ini?' : 'Buka lagi tutup hari kemarin?'}</p>
                <p className={KETERANGAN}>
                  {bisaDibuka.nominalDicelengin > 0
                    ? `${rp(bisaDibuka.nominalDicelengin)} yang dicelengin kembali ke uang harian. `
                    : ''}
                  {bukaHariIni
                    ? 'Catat belanja yang terlupa, lalu tutup hari lagi.'
                    : 'Tekan Tutup hari untuk mencatat belanja kemarin yang terlupa dan menutupnya lagi.'}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaBuka(false)}>
                    Batal
                  </button>
                  <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={bukaLagi} disabled={membuka}>
                    {membuka ? 'Membuka…' : 'Ya, buka lagi'}
                  </button>
                </div>
              </div>
            ) : null}
            {galatBuka ? (
              <p role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
                {galatBuka}
              </p>
            ) : null}
          </div>

          <div>
            <section className="mt-10 lg:mt-0" aria-labelledby="judul-riwayat">
              <h2 id="judul-riwayat" className="text-[1.0625rem] font-bold">
                Catatan hari ini
              </h2>
              {riwayat.length === 0 ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-catatan px-4 py-3">
                  <Ilustrasi nama="keranjang" ukuran={40} />
                  <p className="text-redup">Belum ada catatan hari ini.</p>
                </div>
              ) : (
                <ul className="garis-nota mt-2">
                  {riwayat.map((t) =>
                    t.jenis === 'pengeluaran' ? (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => onBuka({ jenis: 'catat', ubahId: t.id })}
                          className="transisi-tekan -mx-2 flex min-h-14 w-[calc(100%_+_1rem)] items-center justify-between gap-3 rounded-lg px-2 py-2 text-left hover:bg-sorot"
                          aria-label={`Ubah catatan ${t.catatan ?? labelPos(periode, t.pos)} ${rp(t.nominal)}`}
                        >
                          <span className="min-w-0">
                            <span className="block break-words">{t.catatan ?? labelPos(periode, t.pos)}</span>
                            <span className="block text-sm text-redup">
                              {jamDari(t.dibuatPada)}
                              {t.catatan ? `, ${labelPos(periode, t.pos)}` : ''}
                            </span>
                          </span>
                          <span className="angka shrink-0 font-semibold">{rp(t.nominal)}</span>
                        </button>
                      </li>
                    ) : (
                      <li key={t.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                        <span className="min-w-0">
                          <span className="block break-words">{t.catatan ?? 'Uang masuk'}</span>
                          <span className="block text-sm text-redup">
                            {jamDari(t.dibuatPada)}, {t.tujuan === 'harian' ? 'ke uang harian' : 'ke celengan'}
                          </span>
                        </span>
                        <span className="angka shrink-0 font-semibold">+{rp(t.nominal)}</span>
                      </li>
                    ),
                  )}
                </ul>
              )}
              {riwayat.some((t) => t.jenis === 'pengeluaran') ? (
                <a
                  href={tautanWhatsApp(teksRingkasanHari(periode, d.data.transaksi, d.hariIni, d.hariIni))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${TOMBOL_KEDUA} mt-3 w-full gap-2`}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z" />
                    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" />
                  </svg>
                  Kirim catatan hari ini ke WhatsApp
                </a>
              ) : null}
            </section>

            <section className="mt-10" aria-labelledby="judul-sampai-gajian">
              <h2 id="judul-sampai-gajian" className="text-[1.0625rem] font-bold">
                Sampai gajian
              </h2>
              <dl className="garis-nota kartu mt-2 rounded-2xl px-4">
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="min-w-0">
                    <span className="block">Uang harian</span>
                    <span className="block text-sm text-redup">
                      Untuk {r.sisaHari} hari, termasuk hari ini
                    </span>
                  </dt>
                  <dd className="angka shrink-0 font-semibold">{rp(Math.max(r.saldoHarian, 0))}</dd>
                </div>
                {r.amplop.length > 0 ? (
                  <div className="flex items-baseline justify-between gap-3 py-3">
                    <dt className="min-w-0">
                      <a href={hashUntuk('amplop')} className="-my-2.5 inline-block py-2.5 underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta">
                        Amplop
                      </a>
                      <span className="block text-sm text-redup">
                        Sisa {r.amplop.length === 1 ? r.amplop[0].nama : `${r.amplop.length} amplop`}
                      </span>
                    </dt>
                    <dd className="angka shrink-0 font-semibold">
                      {rp(r.amplop.reduce((jumlah, a) => jumlah + Math.max(a.sisa, 0), 0))}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="min-w-0">
                    <span className="block">Disisihkan periode ini</span>
                    <span className="block text-sm text-redup">
                      {sisihan.perkiraanAkhir !== null && sisihan.perkiraanAkhir > sisihan.total
                        ? `Perkiraan sampai gajian ${rp(sisihan.perkiraanAkhir)}`
                        : 'Nabung di depan dan sisa yang dicelengin'}
                    </span>
                  </dt>
                  <dd className="angka inline-flex shrink-0 items-center gap-1.5 font-semibold text-sisih-kuat">
                    <IkonSisih className="size-4" />
                    {rp(sisihan.total)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="min-w-0">
                    <a href={hashUntuk('celengan')} className="-my-2.5 inline-block py-2.5 underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta">
                      Celengan
                    </a>
                    <span className="block text-sm text-redup">
                      {celengan.belumDitransfer > 0 ? `${rp(celengan.belumDitransfer)} masih di rumah` : 'Semua sudah di bank'}
                    </span>
                  </dt>
                  <dd className="angka shrink-0 font-semibold">{rp(celengan.total)}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>
      ) : null}
    </main>
  );
}
