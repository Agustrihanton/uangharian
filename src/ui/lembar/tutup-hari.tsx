'use client';

import { useEffect, useState } from 'react';
import {
  hariBelumDitutup,
  hitungJatahHari,
  tutupHari,
  type JatahHari,
  type PilihanTutupHari,
  type Periode,
} from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { formatTanggal } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { KETERANGAN, KOTAK_GALAT, KOTAK_INFO, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { KotakStatus } from '../komponen/kotak-status';
import { Lembar } from '../komponen/lembar';
import { TombolSamar } from '../komponen/tombol-samar';

/** Jam tanya untuk tombol manual: hari ini ikut masuk antrean kapan pun, tidak menunggu jam pengingat. */
const JAM_TANYA_MANUAL = '00:00';

/**
 * Untuk hari ini yang ditampilkan jatah besok sesudah ditutup, memakai rumus yang sama dengan
 * `hitungJatahHari`: floor(saldo awal besok / sisa hari besok). Untuk hari yang terlewat jatah besoknya
 * sudah dipengaruhi catatan yang ada, jadi cukup penjelasan umum.
 */
function teksAkibat(j: JatahHari, hariIni: boolean, rp: (nilai: number) => string): string {
  if (!hariIni) {
    return j.bisaDicelengin > 0
      ? 'Celengin: uangnya disisihkan ke celengan. Tambahan: jatah hari-hari berikutnya ikut naik sedikit.'
      : 'Sisanya tetap di uang harian untuk hari-hari berikutnya.';
  }
  const sisaHariBesok = j.sisaHari - 1;
  if (sisaHariBesok < 1) return 'Ini hari terakhir sebelum gajian.';
  const besok = Math.floor((j.saldoAkhirHari - j.bisaDicelengin) / sisaHariBesok);
  return `Jatah besok kira-kira ${rp(besok)}.`;
}

/** Alasan bila tidak semua sisa jatah dicelengin (BRIEF P12), dalam bahasa sehari-hari. */
function teksAlasan(j: JatahHari, rp: (nilai: number) => string): string | null {
  const tertahan = j.sisaJatah - j.bisaDicelengin;
  if (tertahan <= 0) return null;
  return `${rp(tertahan)} dipakai menutup belanja lebih di hari sebelumnya, jadi jatahmu pulih ke angka biasa.`;
}

/**
 * Tutup hari satu per satu dari tanggal terlama. Antrean dihitung ulang dari data setelah setiap
 * hari ditutup, jadi urutan selalu sama dengan aturan `tutupHari`.
 */
export function LembarTutupHari({
  periode,
  manual,
  onCatat,
  onSelesai,
  onTunda,
}: {
  periode: Periode;
  /** Dibuka dari tombol "Tutup hari": hari ini ikut ditanyakan kapan pun. */
  manual: boolean;
  /** Buka lembar catat untuk hari lalu yang sedang ditanyakan (belanja yang terlupa). */
  onCatat: (tanggal: string) => void;
  onSelesai: () => void;
  /** "Nanti saja": tidak ditanya lagi sampai aplikasi dibuka besok atau dimuat ulang. */
  onTunda: () => void;
}) {
  const { samar, rp } = useSamar();
  const d = useData();
  const antrean = hariBelumDitutup(
    periode,
    d.data.transaksi,
    d.hariIni,
    d.jam,
    manual ? JAM_TANYA_MANUAL : d.pengaturan.jamPengingat,
  );
  const [jumlahAwal] = useState(() => Math.max(antrean.length, 1));
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const tanggal = antrean[0] ?? null;

  useEffect(() => {
    if (!tanggal) onSelesai();
  }, [tanggal, onSelesai]);

  if (!tanggal) return null;

  const jatah = hitungJatahHari(periode, d.data.transaksi, tanggal);
  const ke = Math.max(jumlahAwal - antrean.length + 1, 1);
  const hariIni = tanggal === d.hariIni;

  async function pilih(pilihan: PilihanTutupHari) {
    if (!tanggal || menyimpan) return;
    const hasil = tutupHari(d.data, { periodeId: periode.id, tanggal, pilihan }, d.hariIni, d.meta());
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    setGalat(null);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      // Hari berikutnya di antrean muncul dengan tombol di posisi yang sama: tahan sebentar supaya
      // ketukan ganda tidak ikut menutup hari berikutnya (yang bisa dibuka lagi hanya tutup hari terakhir).
      await new Promise((selesai) => window.setTimeout(selesai, 700));
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
    } finally {
      setMenyimpan(false);
    }
  }

  const judul = hariIni ? 'Tutup hari ini' : `Tutup ${formatTanggal(tanggal, d.hariIni)}`;
  const hariItu = hariIni ? 'hari ini' : 'hari itu';
  const urutan = jumlahAwal > 1 ? `Hari ${ke} dari ${jumlahAwal}. ` : '';
  const alasan = jatah.ok ? teksAlasan(jatah.nilai, rp) : null;
  const bisa = jatah.ok ? jatah.nilai.bisaDicelengin : 0;
  // Hari lalu bisa dibuka dari beranda lewat "Buka lagi" justru untuk mencatat belanja yang terlupa.
  const catatLupa = hariIni ? null : (
    <div className={`mt-4 ${KOTAK_INFO}`}>
      <p className="text-sm leading-snug">Ada belanja hari itu yang belum dicatat? Catat dulu sebelum menutupnya.</p>
      <button type="button" className={TOMBOL_TEKS} onClick={() => onCatat(tanggal)} disabled={menyimpan}>
        Catat belanja {formatTanggal(tanggal, d.hariIni)}
      </button>
    </div>
  );

  return (
    <Lembar
      judul={judul}
      keterangan={`${urutan}${hariIni ? formatTanggal(tanggal, d.hariIni) : 'Hari itu belum sempat ditutup.'}`}
      aksi={<TombolSamar ringkas />}
      onTutup={onTunda}
    >
      {!jatah.ok ? (
        <p role="alert" className={KOTAK_GALAT}>
          {jatah.pesan}
        </p>
      ) : jatah.nilai.sisaJatah > 0 ? (
        <div>
          <p className="text-redup">Sisa jatah</p>
          <p className="mt-1">
            <AngkaRupiah nilai={jatah.nilai.sisaJatah} ukuran="keypad" samar={samar} />
          </p>
          <p className={`mt-2 ${KETERANGAN}`}>
            Terpakai {rp(jatah.nilai.terpakai)} dari jatah {rp(jatah.nilai.jatah)}.
          </p>
          {catatLupa}
          {alasan ? <p className="mt-4 text-sm leading-snug">{alasan}</p> : null}
          {hariIni && bisa > 0 ? (
            <>
              {/* Surplus hari ini selalu dicelengin: terkumpul terpisah, jatah besok tidak ikut "naik". */}
              <KotakStatus jenis="sisih" className="mt-5">
                <p className="font-semibold">{alasan ? 'Lebihnya masuk celengan' : 'Sisanya masuk celengan'}</p>
                <p className="mt-0.5 text-sm text-redup">
                  Yang dicelengin dikumpulkan terpisah dari jatah. Bisa jadi tabungan atau uang untuk keperluan sendiri.
                  Masih mau belanja hari ini? Pilih Nanti saja.
                </p>
              </KotakStatus>
              <div className="mt-3 grid gap-2">
                <button type="button" className={TOMBOL_UTAMA} onClick={() => pilih('celengin')} disabled={menyimpan}>
                  Celengin {rp(bisa)}
                </button>
              </div>
            </>
          ) : bisa > 0 ? (
            <>
              <p className="mt-5 font-semibold">{alasan ? 'Lebihnya mau diapakan?' : 'Sisanya mau diapakan?'}</p>
              <p className={KETERANGAN}>Yang dicelengin bisa jadi tabungan atau uang untuk keperluan sendiri.</p>
              {/* Untuk hari lalu, "tambahan" jadi pilihan utama: belanja yang terlupa masih bisa tertutup sisanya. */}
              <div className="mt-3 grid gap-2">
                <button type="button" className={TOMBOL_UTAMA} onClick={() => pilih('tambahan')} disabled={menyimpan}>
                  Jadi tambahan hari berikutnya
                </button>
                <button type="button" className={TOMBOL_KEDUA} onClick={() => pilih('celengin')} disabled={menyimpan}>
                  Celengin {rp(bisa)}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Tanpa surplus tidak ada yang dicelengin; hari ditutup sebagai tambahan dengan nominal 0. */}
              {hariIni ? <p className={`mt-5 ${KETERANGAN}`}>Masih mau belanja hari ini? Pilih Nanti saja.</p> : null}
              <div className="mt-3 grid gap-2">
                <button type="button" className={TOMBOL_UTAMA} onClick={() => pilih('tambahan')} disabled={menyimpan}>
                  Tutup hari
                </button>
              </div>
            </>
          )}
          <p className={`mt-2 ${KETERANGAN}`}>{teksAkibat(jatah.nilai, hariIni, rp)}</p>
        </div>
      ) : (
        <div>
          <p className="text-redup">Belanja {hariItu}</p>
          <p className="mt-1">
            <AngkaRupiah nilai={jatah.nilai.terpakai} ukuran="keypad" samar={samar} />
          </p>
          {jatah.nilai.sisaJatah < 0 ? (
            <KotakStatus jenis="lebih" className="mt-3">
              Lebih <strong className="angka">{rp(-jatah.nilai.sisaJatah)}</strong> dari jatah{' '}
              {rp(jatah.nilai.jatah)}. Jatah hari berikutnya menyesuaikan sendiri.
            </KotakStatus>
          ) : (
            <p className="mt-3">
              {jatah.nilai.saldoHabis ? 'Uang harian sudah habis, jadi tidak ada sisa untuk dicelengin.' : `Jatah ${hariItu} pas terpakai semua.`}
            </p>
          )}
          {catatLupa}
          <div className="mt-5">
            <button type="button" className={TOMBOL_UTAMA} onClick={() => pilih('konfirmasi')} disabled={menyimpan}>
              Tutup hari
            </button>
          </div>
        </div>
      )}

      {galat ? (
        <p role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
          {galat}
        </p>
      ) : null}

      <div className="mt-3 flex justify-center">
        <button type="button" className={TOMBOL_TEKS} onClick={onTunda}>
          Nanti saja
        </button>
      </div>
    </Lembar>
  );
}
