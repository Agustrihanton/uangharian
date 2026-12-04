// Coretan (beta, BRIEF P25): hitung-hitungan belanja di luar uang rumah, misalnya merinci belanja pasar
// barusan. Modelnya terpisah dari periode dan transaksi: tidak mengubah jatah, amplop, atau celengan,
// disimpan di database IndexedDB sendiri, dan tidak ikut file backup. Fungsi murni, tanpa DOM.
import { NOMINAL_MAKS, apakahNominal, apakahTanggal, type Meta, type Tanggal } from '@/lib/anggaran';

export interface BarisCoretan {
  id: string;
  /** Nama barang; boleh kosong selama masih diketik. */
  nama: string;
  /** Harga satuan; `null` bila belum diisi. */
  harga: number | null;
  /** Banyaknya, bilangan bulat 1 sampai `jumlahMaks(harga)`. */
  jumlah: number;
}

export interface Coretan {
  id: string;
  /** Judul bebas, boleh kosong. */
  judul: string;
  /** Tanggal lokal saat coretan dibuat. */
  tanggal: Tanggal;
  baris: BarisCoretan[];
  dibuatPada: string;
  diubahPada: string;
}

export interface HitunganCoretan {
  /** Jumlah subtotal semua baris yang harganya sudah diisi. */
  total: number;
  /** Banyak barang: jumlah dari semua baris yang ikut dihitung. */
  banyakBarang: number;
}

/** Panjang maksimal judul dan nama barang, sama dengan isian lain di aplikasi. */
export const TEKS_MAKS_CORETAN = 80;
export const BARIS_MAKS_CORETAN = 100;
export const JUMLAH_MAKS = 999;

/**
 * Jumlah terbesar untuk harga ini: 999, atau kurang bila subtotal satu baris akan melewati `NOMINAL_MAKS`.
 * Dengan batas ini dan `BARIS_MAKS_CORETAN`, total selalu bilangan bulat yang aman.
 */
export function jumlahMaks(harga: number | null): number {
  if (harga === null || harga <= 0) return JUMLAH_MAKS;
  return Math.max(1, Math.min(JUMLAH_MAKS, Math.floor(NOMINAL_MAKS / harga)));
}

export function subtotalBaris(b: BarisCoretan): number {
  return b.harga === null ? 0 : b.harga * b.jumlah;
}

/** Baris yang ikut dihitung dan dikirim: harganya sudah diisi dan lebih dari nol. */
export function barisTerhitung(c: Coretan): BarisCoretan[] {
  return c.baris.filter((b) => b.harga !== null && b.harga > 0);
}

export function hitungCoretan(c: Coretan): HitunganCoretan {
  const terhitung = barisTerhitung(c);
  const total = terhitung.reduce((jumlah, b) => jumlah + subtotalBaris(b), 0);
  const banyakBarang = terhitung.reduce((jumlah, b) => jumlah + b.jumlah, 0);
  return { total, banyakBarang };
}

/** Ganti harga; jumlah ikut diturunkan bila subtotal akan melewati batas. */
export function ubahHarga(b: BarisCoretan, harga: number | null): BarisCoretan {
  return { ...b, harga, jumlah: Math.min(b.jumlah, jumlahMaks(harga)) };
}

/** Ganti jumlah, dibatasi 1 sampai `jumlahMaks(harga)`. Pecahan dibulatkan ke bawah. */
export function ubahJumlah(b: BarisCoretan, jumlah: number): BarisCoretan {
  const bulat = Number.isFinite(jumlah) ? Math.floor(jumlah) : 1;
  return { ...b, jumlah: Math.min(Math.max(bulat, 1), jumlahMaks(b.harga)) };
}

export function barisBaru(id: string): BarisCoretan {
  return { id, nama: '', harga: null, jumlah: 1 };
}

/** Coretan baru dengan satu baris kosong, siap diisi. */
export function coretanBaru(meta: Meta, tanggal: Tanggal): Coretan {
  return {
    id: meta.buatId(),
    judul: '',
    tanggal,
    baris: [barisBaru(meta.buatId())],
    dibuatPada: meta.waktu,
    diubahPada: meta.waktu,
  };
}

function barisKosong(b: BarisCoretan): boolean {
  return b.nama.trim() === '' && b.harga === null;
}

/** Belum ada isian apa pun. Coretan kosong tidak disimpan, supaya coretan yang ditinggal tidak menumpuk. */
export function coretanKosong(c: Coretan): boolean {
  return c.judul.trim() === '' && c.baris.every(barisKosong);
}

/** Terbaru diubah di atas. */
export function urutkanCoretan(daftar: readonly Coretan[]): Coretan[] {
  return [...daftar].sort((a, b) => (a.diubahPada < b.diubahPada ? 1 : a.diubahPada > b.diubahPada ? -1 : 0));
}

/** Batas longgar kolom teks saat membaca record (id, waktu, isian), sama dengan `TEKS_MAKS_BACKUP`. */
const TEKS_MAKS_REKAM = 200;

function apakahTeks(nilai: unknown, bolehKosong: boolean): nilai is string {
  return typeof nilai === 'string' && nilai.length <= TEKS_MAKS_REKAM && (bolehKosong || nilai.length > 0);
}

function apakahBaris(nilai: unknown): nilai is BarisCoretan {
  if (!nilai || typeof nilai !== 'object') return false;
  const b = nilai as Record<string, unknown>;
  return (
    apakahTeks(b.id, false) &&
    apakahTeks(b.nama, true) &&
    (b.harga === null || apakahNominal(b.harga, true)) &&
    typeof b.jumlah === 'number' &&
    Number.isInteger(b.jumlah) &&
    b.jumlah >= 1 &&
    b.jumlah <= jumlahMaks(b.harga as number | null)
  );
}

/** Record dari penyimpanan masih berbentuk `Coretan`; record rusak dilewati saat dimuat. */
export function apakahCoretan(nilai: unknown): nilai is Coretan {
  if (!nilai || typeof nilai !== 'object') return false;
  const c = nilai as Record<string, unknown>;
  return (
    apakahTeks(c.id, false) &&
    apakahTeks(c.judul, true) &&
    apakahTanggal(c.tanggal) &&
    Array.isArray(c.baris) &&
    c.baris.length <= BARIS_MAKS_CORETAN &&
    c.baris.every(apakahBaris) &&
    apakahTeks(c.dibuatPada, false) &&
    apakahTeks(c.diubahPada, false)
  );
}
