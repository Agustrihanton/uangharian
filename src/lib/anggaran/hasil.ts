export type KodeGalat =
  | 'NOMINAL_TIDAK_VALID'
  | 'NAMA_KOSONG'
  | 'TANGGAL_TIDAK_VALID'
  | 'JAM_TIDAK_VALID'
  | 'HARI_BERLAKU_TIDAK_VALID'
  | 'ALOKASI_MELEBIHI'
  | 'PERIODE_TIDAK_DITEMUKAN'
  | 'PERIODE_DITUTUP'
  | 'PERIODE_AKTIF_ADA'
  | 'PERIODE_BERTUMPUK'
  | 'PERIODE_BELUM_BERAKHIR'
  | 'TANGGAL_DI_LUAR_PERIODE'
  | 'TANGGAL_DI_MASA_DEPAN'
  | 'TAGIHAN_TIDAK_DITEMUKAN'
  | 'AMPLOP_TIDAK_DITEMUKAN'
  | 'AMPLOP_SUDAH_DIPAKAI'
  | 'TRANSAKSI_TIDAK_DITEMUKAN'
  | 'SALDO_CELENGAN_KURANG'
  | 'HARI_SUDAH_DITUTUP'
  | 'HARI_SEBELUMNYA_BELUM_DITUTUP'
  | 'HARI_TERLALU_LAMA'
  | 'PILIHAN_TIDAK_VALID'
  | 'BACKUP_TIDAK_VALID';

export interface Berhasil<T> {
  ok: true;
  nilai: T;
}

/** `pesan` berbahasa Indonesia dan siap ditampilkan ke pengguna. */
export interface Gagal {
  ok: false;
  kode: KodeGalat;
  pesan: string;
}

export type Hasil<T> = Berhasil<T> | Gagal;

export function berhasil<T>(nilai: T): Berhasil<T> {
  return { ok: true, nilai };
}

export function gagal(kode: KodeGalat, pesan: string): Gagal {
  return { ok: false, kode, pesan };
}
