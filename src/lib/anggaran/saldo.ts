import { alokasiPeriode } from './periode';
import type { Periode, Tanggal, Transaksi } from './tipe';

// Saldo tidak pernah disimpan. Semua angka di file ini dihitung ulang dari alokasi periode + daftar transaksi.

export function transaksiAktif(transaksi: readonly Transaksi[]): Transaksi[] {
  return transaksi.filter((t) => !t.dihapusPada);
}

/** Transaksi aktif (tidak terhapus) milik satu periode. */
export function transaksiPeriode(transaksi: readonly Transaksi[], periodeId: string): Transaksi[] {
  return transaksi.filter((t) => !t.dihapusPada && t.periodeId === periodeId);
}

/** Pengaruh satu transaksi terhadap saldo pos harian (positif menambah, negatif mengurangi). */
export function efekPosHarian(t: Transaksi): number {
  switch (t.jenis) {
    case 'pengeluaran':
      return t.pos.jenis === 'harian' ? -t.nominal : 0;
    case 'uang-masuk':
      return t.tujuan === 'harian' ? t.nominal : 0;
    case 'tutup-hari':
      return -t.nominalDicelengin;
    case 'tutup-periode':
      return -(t.harianDicelengin + t.harianDibawa);
    case 'transfer-bank':
      return 0;
  }
}

/** Saldo pos harian di awal `tanggal`: alokasi awal + semua transaksi bertanggal sebelum `tanggal`. */
export function saldoHarianSebelum(periode: Periode, transaksi: readonly Transaksi[], tanggal: Tanggal): number {
  return transaksiPeriode(transaksi, periode.id)
    .filter((t) => t.tanggal < tanggal)
    .reduce((saldo, t) => saldo + efekPosHarian(t), alokasiPeriode(periode).posHarian);
}

/** Saldo pos harian setelah semua transaksi periode, termasuk hari ini. */
export function saldoHarian(periode: Periode, transaksi: readonly Transaksi[]): number {
  return transaksiPeriode(transaksi, periode.id).reduce(
    (saldo, t) => saldo + efekPosHarian(t),
    alokasiPeriode(periode).posHarian,
  );
}

export interface SaldoAmplop {
  amplopId: string;
  nama: string;
  /** Jatah amplop untuk periode ini sesuai aturannya. */
  nominal: number;
  terpakai: number;
  /** Sisa yang dicelengin atau dibawa ke periode baru saat periode ditutup. */
  dipindah: number;
  /** Boleh minus bila pengeluaran amplop melebihi jatahnya. */
  sisa: number;
}

export function saldoAmplop(periode: Periode, transaksi: readonly Transaksi[]): SaldoAmplop[] {
  const alokasi = alokasiPeriode(periode);
  const milik = transaksiPeriode(transaksi, periode.id);
  return periode.amplop.map((amplop, i) => {
    let terpakai = 0;
    let dipindah = 0;
    for (const t of milik) {
      if (t.jenis === 'pengeluaran' && t.pos.jenis === 'amplop' && t.pos.amplopId === amplop.id) {
        terpakai += t.nominal;
      } else if (t.jenis === 'tutup-periode') {
        const pindah = t.amplop.find((a) => a.amplopId === amplop.id);
        if (pindah) dipindah += pindah.dicelengin + pindah.dibawa;
      }
    }
    const nominal = alokasi.rincianAmplop[i]?.nominal ?? 0;
    return { amplopId: amplop.id, nama: amplop.nama, nominal, terpakai, dipindah, sisa: nominal - terpakai - dipindah };
  });
}
