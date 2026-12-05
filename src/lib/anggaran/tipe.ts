/** Tanggal kalender lokal perangkat, format `YYYY-MM-DD`. */
export type Tanggal = string;

/** Hari dalam minggu memakai angka `Date#getDay`: 0 = Minggu, 1 = Senin, ..., 6 = Sabtu. */
export type AturanAmplop =
  | { jenis: 'per-periode'; nominal: number }
  | { jenis: 'per-hari'; nominalPerHari: number; hariBerlaku: number[] };

export interface Tagihan {
  id: string;
  nama: string;
  nominal: number;
  sudahDibayar: boolean;
}

export interface Amplop {
  id: string;
  nama: string;
  aturan: AturanAmplop;
}

export interface Periode {
  id: string;
  mulai: Tanggal;
  /** Periode berakhir sehari sebelum tanggal ini. */
  gajianBerikutnya: Tanggal;
  uangMasuk: number;
  tagihan: Tagihan[];
  amplop: Amplop[];
  nabungDiDepan: number;
  status: 'aktif' | 'ditutup';
  dibuatPada: string;
  ditutupPada?: string;
}

export type Pos = { jenis: 'harian' } | { jenis: 'amplop'; amplopId: string } | { jenis: 'celengan' };

export type PilihanTutupHari = 'celengin' | 'tambahan' | 'konfirmasi';

interface DasarTransaksi {
  id: string;
  periodeId: string;
  tanggal: Tanggal;
  /** Waktu ISO 8601 saat record dibuat; juga dipakai sebagai urutan dalam satu tanggal. */
  dibuatPada: string;
  diubahPada?: string;
  /** Soft delete: record tetap disimpan untuk audit, mesin hitung mengabaikannya. */
  dihapusPada?: string;
  catatan?: string;
}

export interface TransaksiPengeluaran extends DasarTransaksi {
  jenis: 'pengeluaran';
  nominal: number;
  pos: Pos;
  /** Id metode bayar dari daftar di pengaturan; tidak ada berarti tunai. Hanya label, tidak ikut hitungan. */
  metodeBayar?: string;
}

export interface TransaksiUangMasuk extends DasarTransaksi {
  jenis: 'uang-masuk';
  nominal: number;
  tujuan: 'harian' | 'celengan';
}

export interface TransaksiTutupHari extends DasarTransaksi {
  jenis: 'tutup-hari';
  pilihan: PilihanTutupHari;
  /** Nominal yang dipindah ke celengan saat hari ditutup; 0 untuk `tambahan` dan `konfirmasi`. */
  nominalDicelengin: number;
}

export interface TransaksiTransferBank extends DasarTransaksi {
  jenis: 'transfer-bank';
  nominal: number;
}

export interface PindahSisaAmplop {
  amplopId: string;
  dicelengin: number;
  /** Ke amplop bernama sama di periode baru, atau ke uang harian bila amplop itu tidak ada lagi (BRIEF P14). */
  dibawa: number;
}

export interface TransaksiTutupPeriode extends DasarTransaksi {
  jenis: 'tutup-periode';
  harianDicelengin: number;
  /** Sisa pos harian yang dibawa ke pos harian periode baru. */
  harianDibawa: number;
  amplop: PindahSisaAmplop[];
  /**
   * Bagian kekurangan pos harian dan amplop yang ditutup dari hasil hemat periode ini, sehingga celengan
   * turun (BRIEF P13). Tidak ada di record sebelum skema backup 2; dibaca sebagai 0.
   */
  diambil?: number;
  /** Sisa kekurangan yang mengurangi uang harian periode baru. Tidak ada sebelum skema backup 2. */
  kurangDibawa?: number;
}

/**
 * Yang dibawa dari periode lalu ke awal periode ini, ditulis `tutupPeriode` bertanggal mulai periode.
 * Satu record per periode dengan id tetap, supaya dua tab yang menutup periode yang sama saling menimpa.
 */
export interface TransaksiBawaanPeriode extends DasarTransaksi {
  jenis: 'bawaan-periode';
  /** Kekurangan periode lalu yang mengurangi pos harian awal; bukan belanja hari pertama. */
  kurangHarian: number;
  /** Sisa amplop periode lalu yang menambah isi amplop periode ini; `amplopId` milik periode ini. */
  amplop: { amplopId: string; nominal: number }[];
}

export type Transaksi =
  | TransaksiPengeluaran
  | TransaksiUangMasuk
  | TransaksiTutupHari
  | TransaksiTransferBank
  | TransaksiTutupPeriode
  | TransaksiBawaanPeriode;

export type JenisTransaksi = Transaksi['jenis'];

/** Seluruh data yang dibutuhkan mesin hitung, biasanya hasil `muatData()` dari lapisan DB. */
export interface DataAnggaran {
  periode: Periode[];
  transaksi: Transaksi[];
}

/** Sumber id dan waktu untuk record baru, disuntikkan supaya fungsi tetap deterministik. */
export interface Meta {
  buatId: () => string;
  /** Waktu ISO 8601, misalnya `new Date().toISOString()`. */
  waktu: string;
}
