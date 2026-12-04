import { berhasil, gagal, type Hasil } from './hasil';
import { akhirPeriode } from './periode';
import { garisRencana, saldoHarianSebelum, transaksiPeriode } from './saldo';
import { apakahTanggal, selisihHari } from './tanggal';
import type { Periode, Tanggal, Transaksi, TransaksiTutupHari } from './tipe';

export interface JatahHari {
  tanggal: Tanggal;
  /** Sisa hari periode termasuk `tanggal`. */
  sisaHari: number;
  saldoAwalHari: number;
  /** Uang masuk tambahan ke pos harian bertanggal hari ini; ikut menaikkan jatah hari ini. */
  uangMasukHariIni: number;
  /** Angka jatah yang dikunci untuk hari itu; tidak turun karena pengeluaran hari itu. */
  jatah: number;
  /** Pengeluaran pos harian bertanggal hari ini. */
  terpakai: number;
  /** `jatah - terpakai`; minus berarti hari ini melebihi jatah. */
  sisaJatah: number;
  /** Saldo pos harian setelah pengeluaran hari ini, sebelum sisa jatahnya dicelengin. */
  saldoAkhirHari: number;
  /**
   * Yang boleh dicelengin saat hari ini ditutup (BRIEF P12): `max(0, min(sisaJatah, saldoAkhirHari -
   * garisRencana))`. Lebih kecil dari `sisaJatah` bila sebagian sisa dipakai menutup belanja lebih sebelumnya.
   */
  bisaDicelengin: number;
  /** Saldo pos harian habis atau minus, jatah dipaksa 0. */
  saldoHabis: boolean;
  /** Record tutup hari untuk tanggal ini, atau `null` bila belum ditutup. */
  tutupHari: TransaksiTutupHari | null;
}

/**
 * Rumus jatah satu hari, satu-satunya tempat rumus ini ditulis: dipakai `hitungJatahHari` dan
 * `rekapPeriode` (yang menghitung saldo awal hari secara bertahap untuk banyak hari sekaligus).
 */
export function rumusJatah(
  saldoAwalHari: number,
  uangMasuk: number,
  terpakai: number,
  sisaHari: number,
): { jatah: number; saldoHabis: boolean; sisaJatah: number; saldoAkhirHari: number } {
  const dasar = saldoAwalHari + uangMasuk;
  const saldoHabis = dasar <= 0;
  const jatah = saldoHabis ? 0 : Math.floor(dasar / sisaHari);
  return { jatah, saldoHabis, sisaJatah: jatah - terpakai, saldoAkhirHari: dasar - terpakai };
}

/**
 * Jatah harian = floor((saldo awal hari + uang masuk pos harian hari itu) / sisa hari termasuk hari itu).
 * Pengeluaran hari itu hanya mengurangi `sisaJatah`.
 */
export function hitungJatahHari(periode: Periode, transaksi: readonly Transaksi[], tanggal: Tanggal): Hasil<JatahHari> {
  if (!apakahTanggal(tanggal)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal tidak valid.');
  const akhir = akhirPeriode(periode);
  if (tanggal < periode.mulai || tanggal > akhir) {
    return gagal('TANGGAL_DI_LUAR_PERIODE', `Tanggal ${tanggal} di luar periode ${periode.mulai} sampai ${akhir}.`);
  }

  const saldoAwalHari = saldoHarianSebelum(periode, transaksi, tanggal);
  let uangMasukHariIni = 0;
  let terpakai = 0;
  let tutupHari: TransaksiTutupHari | null = null;
  for (const t of transaksiPeriode(transaksi, periode.id)) {
    if (t.tanggal !== tanggal) continue;
    if (t.jenis === 'uang-masuk' && t.tujuan === 'harian') uangMasukHariIni += t.nominal;
    else if (t.jenis === 'pengeluaran' && t.pos.jenis === 'harian') terpakai += t.nominal;
    else if (t.jenis === 'tutup-hari') tutupHari = t;
  }

  const sisaHari = selisihHari(tanggal, akhir) + 1;
  const { jatah, saldoHabis, sisaJatah, saldoAkhirHari } = rumusJatah(saldoAwalHari, uangMasukHariIni, terpakai, sisaHari);
  return berhasil({
    tanggal,
    sisaHari,
    saldoAwalHari,
    uangMasukHariIni,
    jatah,
    terpakai,
    sisaJatah,
    saldoAkhirHari,
    bisaDicelengin: Math.max(0, Math.min(sisaJatah, saldoAkhirHari - garisRencana(periode, transaksi, tanggal))),
    saldoHabis,
    tutupHari,
  });
}
