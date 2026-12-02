// Tampilan nominal dengan mode sembunyikan angka (BRIEF P20). Murni (tanpa DOM) supaya bisa dites.
import { formatRupiah } from '@/lib/anggaran';

/** Pengganti digit saat disamarkan. Panjangnya tetap supaya jumlah digit (besar kecilnya uang) tidak terbaca. */
export const TITIK_SAMAR = '•••';

/** Spasi tak-putus, sama dengan `formatRupiah`, supaya "Rp" tidak terpisah dari samarannya. */
export const RUPIAH_SAMAR = `Rp ${TITIK_SAMAR}`;

/** Teks pembaca layar untuk angka besar yang disamarkan. */
export const LABEL_SAMAR = 'Nominal disembunyikan';

/**
 * `formatRupiah` biasa, atau `Rp •••` bila `samar`. Tanda minus ikut disembunyikan karena "lebih dari
 * jatah" sudah dibedakan lewat kotak lila dan kalimatnya.
 */
export function rupiahTampil(nilai: number, samar: boolean): string {
  return samar ? RUPIAH_SAMAR : formatRupiah(nilai);
}
