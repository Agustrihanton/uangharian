import { akhirPeriode, alokasiPeriode } from './periode';
import { selisihHari } from './tanggal';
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
    case 'bawaan-periode':
      // Kekurangan periode lalu sudah dipotong dari pos harian awal (`posHarianAwal`), bukan dari saldo hari pertama.
      return 0;
  }
}

/**
 * Pos harian di awal periode: alokasi dikurangi kekurangan periode lalu yang dibawa (BRIEF P13).
 * Saldo awal, jatah, dan garis rencana memakai angka ini, jadi pengurangnya tidak terhitung sebagai belanja.
 */
export function posHarianAwal(periode: Periode, transaksi: readonly Transaksi[]): number {
  let kurang = 0;
  for (const t of transaksiPeriode(transaksi, periode.id)) {
    if (t.jenis === 'bawaan-periode') kurang += t.kurangHarian;
  }
  return alokasiPeriode(periode).posHarian - kurang;
}

/** Saldo pos harian di awal `tanggal`: pos harian awal + semua transaksi bertanggal sebelum `tanggal`. */
export function saldoHarianSebelum(periode: Periode, transaksi: readonly Transaksi[], tanggal: Tanggal): number {
  return transaksiPeriode(transaksi, periode.id)
    .filter((t) => t.tanggal < tanggal)
    .reduce((saldo, t) => saldo + efekPosHarian(t), posHarianAwal(periode, transaksi));
}

/** `ceil(pembilang / penyebut)` yang eksak untuk bilangan bulat; sisa bagi menghindari pembulatan float. */
function bagiAtas(pembilang: number, penyebut: number): number {
  const sisa = pembilang % penyebut;
  return (pembilang - sisa) / penyebut + (sisa > 0 ? 1 : 0);
}

/**
 * Garis rencana sesudah `tanggal` (BRIEF P12): uang harian yang seharusnya masih ada bila belanja tepat
 * rencana. Pos harian awal x s / N, ditambah tiap uang masuk pos harian bertanggal k <= `tanggal`
 * x s / (hari dari k sampai akhir), dengan s = hari sesudah `tanggal` dan N = jumlah hari periode.
 * Tiap komponen dibulatkan ke atas supaya celengin tidak mengambil uang yang masih direncanakan.
 * Hasil kali paling besar 1 triliun x 366, masih di bawah 2^53.
 */
export function garisRencana(periode: Periode, transaksi: readonly Transaksi[], tanggal: Tanggal): number {
  const akhir = akhirPeriode(periode);
  const sesudah = selisihHari(tanggal, akhir);
  // Pos harian awal sudah dikurangi kekurangan periode lalu (BRIEF P13), supaya garis dan saldo memakai dasar yang sama.
  let garis = bagiAtas(posHarianAwal(periode, transaksi) * sesudah, selisihHari(periode.mulai, akhir) + 1);
  for (const t of transaksiPeriode(transaksi, periode.id)) {
    if (t.jenis === 'uang-masuk' && t.tujuan === 'harian' && t.tanggal <= tanggal) {
      garis += bagiAtas(t.nominal * sesudah, selisihHari(t.tanggal, akhir) + 1);
    }
  }
  return garis;
}

/** Saldo pos harian setelah semua transaksi periode, termasuk hari ini. */
export function saldoHarian(periode: Periode, transaksi: readonly Transaksi[]): number {
  return transaksiPeriode(transaksi, periode.id).reduce(
    (saldo, t) => saldo + efekPosHarian(t),
    posHarianAwal(periode, transaksi),
  );
}

export interface SaldoAmplop {
  amplopId: string;
  nama: string;
  /** Jatah amplop untuk periode ini sesuai aturannya. */
  nominal: number;
  /** Sisa amplop yang sama dari periode lalu (BRIEF P14). */
  sisaPeriodeLalu: number;
  terpakai: number;
  /** Sisa yang dicelengin atau dibawa ke periode baru saat periode ditutup. */
  dipindah: number;
  /** `nominal + sisaPeriodeLalu - terpakai - dipindah`. Boleh minus bila pengeluaran amplop melebihi isinya. */
  sisa: number;
}

export function saldoAmplop(periode: Periode, transaksi: readonly Transaksi[]): SaldoAmplop[] {
  const alokasi = alokasiPeriode(periode);
  const milik = transaksiPeriode(transaksi, periode.id);
  return periode.amplop.map((amplop, i) => {
    let sisaPeriodeLalu = 0;
    let terpakai = 0;
    let dipindah = 0;
    for (const t of milik) {
      if (t.jenis === 'pengeluaran' && t.pos.jenis === 'amplop' && t.pos.amplopId === amplop.id) {
        terpakai += t.nominal;
      } else if (t.jenis === 'tutup-periode') {
        const pindah = t.amplop.find((a) => a.amplopId === amplop.id);
        if (pindah) dipindah += pindah.dicelengin + pindah.dibawa;
      } else if (t.jenis === 'bawaan-periode') {
        for (const a of t.amplop) if (a.amplopId === amplop.id) sisaPeriodeLalu += a.nominal;
      }
    }
    const nominal = alokasi.rincianAmplop[i]?.nominal ?? 0;
    return {
      amplopId: amplop.id,
      nama: amplop.nama,
      nominal,
      sisaPeriodeLalu,
      terpakai,
      dipindah,
      sisa: nominal + sisaPeriodeLalu - terpakai - dipindah,
    };
  });
}
