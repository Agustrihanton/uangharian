import type { Transaksi } from '@/lib/anggaran';

// Tautan traktir cendol lewat Trakteer (BRIEF P23). Murni tanpa DOM supaya bisa diuji.

/** Halaman Trakteer pembuat, sama dengan Lociverse dan Cilomatika. */
export const URL_DUKUNGAN = 'https://teer.id/lintangmap';

/** Pesan terima kasih dengan tautan Trakteer muncul sekali, setelah tutup hari ke-3 (dihitung lintas periode). */
export const TUTUP_HARI_SEBELUM_AJAKAN = 3;

/** Banyaknya hari yang sudah ditutup dan belum dibuka lagi, di semua periode. */
export function jumlahTutupHari(transaksi: readonly Transaksi[]): number {
  return transaksi.filter((t) => t.jenis === 'tutup-hari' && !t.dihapusPada).length;
}

export function perluAjakanDukungan(transaksi: readonly Transaksi[], sudahAjak: boolean): boolean {
  return !sudahAjak && jumlahTutupHari(transaksi) >= TUTUP_HARI_SEBELUM_AJAKAN;
}
