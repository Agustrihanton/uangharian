import { berhasil, gagal, type Hasil } from './hasil';
import type { Transaksi } from './tipe';

/**
 * Cara membayar belanja (tunai, dompet digital, transfer). Hanya label: tidak memengaruhi jatah, saldo,
 * atau celengan. Daftarnya diatur sendiri oleh pengguna di layar Atur.
 */
export interface MetodeBayar {
  id: string;
  nama: string;
  /**
   * Tidak ditawarkan lagi saat mencatat. Record tetap disimpan supaya catatan lama masih menampilkan
   * namanya; menambah lagi nama yang sama memunculkannya kembali.
   */
  dihapus?: boolean;
}

/** Catatan belanja tanpa `metodeBayar` (termasuk semua catatan lama) dianggap dibayar tunai. */
export const METODE_TUNAI = 'tunai';

export const NAMA_METODE_MAKS = 30;

export const METODE_BAYAR_BAWAAN: readonly MetodeBayar[] = [
  { id: METODE_TUNAI, nama: 'Tunai' },
  { id: 'transfer', nama: 'Transfer bank' },
  { id: 'dana', nama: 'DANA' },
  { id: 'shopeepay', nama: 'ShopeePay' },
  { id: 'gopay', nama: 'GoPay' },
  { id: 'ovo', nama: 'OVO' },
];

const NAMA_METODE_TIDAK_DIKENAL = 'Metode lain';

function kunciNama(nama: string): string {
  return nama.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
}

/** Tunai selalu ada dan selalu pertama; sisanya urut seperti disimpan. */
function denganTunai(daftar: readonly MetodeBayar[]): MetodeBayar[] {
  const tunai = daftar.find((m) => m.id === METODE_TUNAI) ?? METODE_BAYAR_BAWAAN[0]!;
  return [{ id: METODE_TUNAI, nama: tunai.nama }, ...daftar.filter((m) => m.id !== METODE_TUNAI)];
}

/**
 * Daftar dari penyimpanan atau file backup, dirapikan: entri rusak dan id ganda dibuang, Tunai dipastikan
 * ada di depan. Nilai yang bukan daftar menghasilkan daftar bawaan.
 */
export function rapikanDaftarMetode(nilai: unknown): MetodeBayar[] {
  if (!Array.isArray(nilai)) return denganTunai(METODE_BAYAR_BAWAAN);
  const terlihat = new Set<string>();
  const hasil: MetodeBayar[] = [];
  for (const m of nilai) {
    if (typeof m !== 'object' || m === null) continue;
    const { id, nama, dihapus } = m as Record<string, unknown>;
    if (typeof id !== 'string' || !id || typeof nama !== 'string' || !nama.trim() || terlihat.has(id)) continue;
    terlihat.add(id);
    hasil.push(dihapus === true && id !== METODE_TUNAI ? { id, nama: nama.trim(), dihapus: true } : { id, nama: nama.trim() });
  }
  return denganTunai(hasil);
}

/** Metode yang ditawarkan saat mencatat belanja, Tunai pertama. */
export function metodeAktif(daftar: readonly MetodeBayar[]): MetodeBayar[] {
  return denganTunai(daftar).filter((m) => !m.dihapus);
}

/** Nama untuk ditampilkan; tanpa id berarti tunai. Id yang tidak ada di daftar ditulis "Metode lain". */
export function namaMetode(daftar: readonly MetodeBayar[], id: string | undefined): string {
  const cari = id ?? METODE_TUNAI;
  return denganTunai(daftar).find((m) => m.id === cari)?.nama ?? NAMA_METODE_TIDAK_DIKENAL;
}

function cekNama(nama: string): Hasil<string> {
  const rapi = nama.trim().replace(/\s+/g, ' ');
  if (!rapi) return gagal('NAMA_KOSONG', 'Tulis nama metode bayarnya dulu.');
  if (rapi.length > NAMA_METODE_MAKS) return gagal('PILIHAN_TIDAK_VALID', `Nama metode bayar paling panjang ${NAMA_METODE_MAKS} huruf.`);
  return berhasil(rapi);
}

/**
 * Tambah metode bayar di akhir daftar. Nama yang sama dengan metode aktif ditolak; nama yang sama dengan
 * metode yang pernah dihapus memunculkannya kembali (id lama tetap, jadi totalnya tidak terpecah).
 */
export function tambahMetodeBayar(daftar: readonly MetodeBayar[], nama: string, buatId: () => string): Hasil<MetodeBayar[]> {
  const cek = cekNama(nama);
  if (!cek.ok) return cek;
  const semua = denganTunai(daftar);
  const sama = semua.find((m) => kunciNama(m.nama) === kunciNama(cek.nilai));
  if (sama && !sama.dihapus) return gagal('PILIHAN_TIDAK_VALID', `${sama.nama} sudah ada di daftar.`);
  if (sama) return berhasil(semua.map((m) => (m.id === sama.id ? { id: m.id, nama: cek.nilai } : m)));
  return berhasil([...semua, { id: buatId(), nama: cek.nilai }]);
}

export function ubahNamaMetodeBayar(daftar: readonly MetodeBayar[], id: string, nama: string): Hasil<MetodeBayar[]> {
  const cek = cekNama(nama);
  if (!cek.ok) return cek;
  const semua = denganTunai(daftar);
  if (!semua.some((m) => m.id === id && !m.dihapus)) return gagal('PILIHAN_TIDAK_VALID', 'Metode bayar tidak ditemukan.');
  const sama = semua.find((m) => m.id !== id && !m.dihapus && kunciNama(m.nama) === kunciNama(cek.nilai));
  if (sama) return gagal('PILIHAN_TIDAK_VALID', `${sama.nama} sudah ada di daftar.`);
  return berhasil(semua.map((m) => (m.id === id ? { ...m, nama: cek.nilai } : m)));
}

/** Tunai tidak bisa dihapus karena menjadi pilihan bawaan dan arti catatan tanpa metode. */
export function hapusMetodeBayar(daftar: readonly MetodeBayar[], id: string): Hasil<MetodeBayar[]> {
  if (id === METODE_TUNAI) return gagal('PILIHAN_TIDAK_VALID', 'Tunai selalu ada dan tidak bisa dihapus.');
  const semua = denganTunai(daftar);
  if (!semua.some((m) => m.id === id && !m.dihapus)) return gagal('PILIHAN_TIDAK_VALID', 'Metode bayar tidak ditemukan.');
  return berhasil(semua.map((m) => (m.id === id ? { id: m.id, nama: m.nama, dihapus: true } : m)));
}

export interface TotalMetode {
  metodeBayar: string;
  total: number;
}

/** Total belanja per metode bayar (yang tidak dihapus), terbesar dulu. Catatan tanpa metode masuk Tunai. */
export function belanjaPerMetode(transaksi: readonly Transaksi[]): TotalMetode[] {
  const per = new Map<string, number>();
  for (const t of transaksi) {
    if (t.jenis !== 'pengeluaran' || t.dihapusPada) continue;
    const id = t.metodeBayar ?? METODE_TUNAI;
    per.set(id, (per.get(id) ?? 0) + t.nominal);
  }
  return [...per]
    .map(([metodeBayar, total]) => ({ metodeBayar, total }))
    .sort((a, b) => b.total - a.total || (a.metodeBayar < b.metodeBayar ? -1 : 1));
}
