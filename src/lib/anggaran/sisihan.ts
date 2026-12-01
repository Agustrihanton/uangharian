import { akhirPeriode } from './periode';
import { transaksiPeriode } from './saldo';
import { selisihHari, tambahHari } from './tanggal';
import type { Periode, Tanggal, Transaksi } from './tipe';

/** Perkiraan baru ditampilkan setelah sekian hari, supaya satu hari hemat tidak menghasilkan angka berlebihan. */
export const MIN_HARI_PERKIRAAN = 3;

export interface SisihanPeriode {
  /** Semua uang yang masuk celengan dari periode ini. Pengambilan dari celengan tidak dikurangkan. */
  total: number;
  nabungDiDepan: number;
  /** Sisa jatah harian yang dicelengin saat tutup hari. */
  dariSisaHarian: number;
  /** Uang masuk tambahan yang langsung ke celengan. */
  uangMasukCelengan: number;
  /** Sisa pos harian dan amplop yang dicelengin saat periode ditutup. */
  dariTutupPeriode: number;
  /** Hari yang sudah lewat (atau hari ini bila sudah ditutup) dan dipakai menghitung rata-rata. */
  hariDihitung: number;
  /** Rata-rata sisa harian yang dicelengin per hari; `null` bila belum cukup hari. */
  rataPerHari: number | null;
  /** Total sampai akhir periode bila rata-rata itu berlanjut; `null` bila belum cukup hari. */
  perkiraanAkhir: number | null;
}

/**
 * Berapa yang sudah disisihkan dalam satu periode, dan perkiraan sampai gajian bila kebiasaan
 * mencelengin sisa harian berlanjut. Perkiraan hanya memakai sisa harian, bukan uang masuk tambahan.
 */
export function sisihanPeriode(periode: Periode, transaksi: readonly Transaksi[], hariIni: Tanggal): SisihanPeriode {
  let dariSisaHarian = 0;
  let uangMasukCelengan = 0;
  let dariTutupPeriode = 0;
  let hariIniDitutup = false;
  for (const t of transaksiPeriode(transaksi, periode.id)) {
    if (t.jenis === 'tutup-hari') {
      dariSisaHarian += t.nominalDicelengin;
      if (t.tanggal === hariIni) hariIniDitutup = true;
    } else if (t.jenis === 'uang-masuk' && t.tujuan === 'celengan') {
      uangMasukCelengan += t.nominal;
    } else if (t.jenis === 'tutup-periode') {
      dariTutupPeriode += t.harianDicelengin + t.amplop.reduce((jumlah, a) => jumlah + a.dicelengin, 0);
    }
  }
  const total = periode.nabungDiDepan + dariSisaHarian + uangMasukCelengan + dariTutupPeriode;

  const akhir = akhirPeriode(periode);
  const batasHitung = hariIniDitutup ? hariIni : tambahHari(hariIni, -1);
  const sampai = batasHitung < akhir ? batasHitung : akhir;
  const hariDihitung = sampai < periode.mulai ? 0 : selisihHari(periode.mulai, sampai) + 1;
  const cukup = hariDihitung >= MIN_HARI_PERKIRAAN && periode.status === 'aktif';
  const rataPerHari = cukup ? Math.floor(dariSisaHarian / hariDihitung) : null;
  const sisaHariSesudah = sampai < akhir ? selisihHari(sampai, akhir) : 0;
  const perkiraanAkhir = rataPerHari !== null ? total + rataPerHari * sisaHariSesudah : null;

  return {
    total,
    nabungDiDepan: periode.nabungDiDepan,
    dariSisaHarian,
    uangMasukCelengan,
    dariTutupPeriode,
    hariDihitung,
    rataPerHari,
    perkiraanAkhir,
  };
}
