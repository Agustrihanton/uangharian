// Helper tampilan murni (tanpa DOM): teks tanggal, sisa hari, hari berlaku, dan peta hash ke layar.
// Tidak ada aturan hitung uang di sini; semua angka uang berasal dari `@/lib/anggaran`.
import { apakahTanggal, hariDalamMinggu, tambahHari, type Tanggal } from '@/lib/anggaran';

export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
export const NAMA_HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

/** Urutan chip hari di form: Senin dulu, Minggu terakhir, seperti kalender di dinding. */
export const URUTAN_HARI = [1, 2, 3, 4, 5, 6, 0] as const;
export const HARI_SEKOLAH = [1, 2, 3, 4, 5] as const;

function bagian(t: Tanggal): { tahun: number; bulan: number; hari: number } {
  const [tahun, bulan, hari] = t.split('-').map(Number) as [number, number, number];
  return { tahun, bulan, hari };
}

/** `2026-12-01` menjadi `Selasa, 1 Desember`; tahun ditambahkan bila beda dari tahun `acuan`. */
export function formatTanggal(t: Tanggal, acuan?: Tanggal): string {
  if (!apakahTanggal(t)) return t;
  const { tahun, bulan, hari } = bagian(t);
  const dasar = `${NAMA_HARI[hariDalamMinggu(t)]}, ${hari} ${NAMA_BULAN[bulan - 1]}`;
  return acuan && apakahTanggal(acuan) && bagian(acuan).tahun !== tahun ? `${dasar} ${tahun}` : dasar;
}

/** `2026-12-01` menjadi `1 Des`. */
export function formatTanggalPendek(t: Tanggal): string {
  if (!apakahTanggal(t)) return t;
  const { bulan, hari } = bagian(t);
  return `${hari} ${NAMA_BULAN[bulan - 1]!.slice(0, 3)}`;
}

/** Rentang periode `1 Des sampai 30 Des`; tahun ditulis di tanggal yang tahunnya beda dari `acuan`. */
export function formatRentang(mulai: Tanggal, akhir: Tanggal, acuan: Tanggal): string {
  const tulis = (t: Tanggal) =>
    apakahTanggal(t) && apakahTanggal(acuan) && bagian(t).tahun !== bagian(acuan).tahun
      ? `${formatTanggalPendek(t)} ${bagian(t).tahun}`
      : formatTanggalPendek(t);
  return `${tulis(mulai)} sampai ${tulis(akhir)}`;
}

/** Teks sisa hari di layar utama; `sisaHari` sudah termasuk hari ini. */
export function teksSisaHari(sisaHari: number): string {
  if (sisaHari <= 1) return 'Hari terakhir sebelum gajian';
  return `${sisaHari} hari lagi sampai gajian`;
}

/** Label chip tanggal di lembar catat: `Hari ini`, `Kemarin`, atau `Sab, 4 Des`. */
export function labelTanggalDekat(t: Tanggal, hariIni: Tanggal): string {
  if (t === hariIni) return 'Hari ini';
  if (apakahTanggal(t) && apakahTanggal(hariIni) && tambahHari(t, 1) === hariIni) return 'Kemarin';
  if (!apakahTanggal(t)) return t;
  return `${NAMA_HARI_PENDEK[hariDalamMinggu(t)]}, ${formatTanggalPendek(t)}`;
}

export interface PilihanTanggalCatat {
  /** Tanggal paling awal yang boleh dipilih: hari pertama periode. */
  min: Tanggal;
  /** Tanggal paling akhir: hari ini, atau akhir periode bila sudah lewat. */
  max: Tanggal;
  /** Chip cepat, terbaru dulu: hari ini dan kemarin yang ada di rentang `min..max`. */
  cepat: Tanggal[];
}

/**
 * Tanggal yang bisa dipilih saat mencatat atau mengubah belanja. Hari ini dan kemarin tampil sebagai
 * chip; tanggal lain di periode dipilih lewat kalender. Aturan sahnya tetap di `periodeUntukDicatat`.
 */
export function pilihanTanggalCatat(mulai: Tanggal, akhir: Tanggal, hariIni: Tanggal): PilihanTanggalCatat {
  const max = akhir < hariIni ? akhir : hariIni;
  if (!apakahTanggal(mulai) || !apakahTanggal(max) || !apakahTanggal(hariIni)) return { min: mulai, max, cepat: [] };
  const cepat = [hariIni, tambahHari(hariIni, -1)].filter((t) => t >= mulai && t <= max);
  return { min: mulai, max, cepat };
}

/** `[1,2,3,4,5]` menjadi `Senin sampai Jumat`; selain itu nama pendek urut Senin dulu. */
export function teksHariBerlaku(hari: readonly number[]): string {
  const ada = new Set(hari);
  if (ada.size === 7) return 'setiap hari';
  if (ada.size === 5 && HARI_SEKOLAH.every((h) => ada.has(h))) return 'Senin sampai Jumat';
  return URUTAN_HARI.filter((h) => ada.has(h))
    .map((h) => NAMA_HARI_PENDEK[h])
    .join(', ');
}

/**
 * Tanggal yang sama bulan depan, untuk nilai awal tanggal gajian di form. Tanggal 31 Januari
 * menjadi 28/29 Februari. Hanya saran isian; pengguna selalu bisa mengubahnya.
 */
export function bulanDepan(t: Tanggal): Tanggal {
  const { tahun, bulan, hari } = bagian(t);
  const tahunBaru = bulan === 12 ? tahun + 1 : tahun;
  const bulanBaru = bulan === 12 ? 1 : bulan + 1;
  const hariMaks = new Date(Date.UTC(tahunBaru, bulanBaru, 0)).getUTCDate();
  const hariBaru = Math.min(hari, hariMaks);
  return `${tahunBaru}-${String(bulanBaru).padStart(2, '0')}-${String(hariBaru).padStart(2, '0')}`;
}

export type Layar =
  | 'hari-ini'
  | 'catatan'
  | 'amplop'
  | 'celengan'
  | 'coretan'
  | 'penasihat'
  | 'atur'
  | 'periode-baru'
  | 'ubah-periode'
  | 'tutup-periode';

const SEMUA_LAYAR: readonly Layar[] = [
  'hari-ini',
  'catatan',
  'amplop',
  'celengan',
  'coretan',
  'penasihat',
  'atur',
  'periode-baru',
  'ubah-periode',
  'tutup-periode',
];

/** `#celengan` menjadi `celengan`; hash kosong atau tidak dikenal menjadi `hari-ini`. `#ubah-periode/cek` menjadi `ubah-periode`. */
export function layarDariHash(hash: string): Layar {
  const nama = hash.replace(/^#/, '').split('/')[0] ?? '';
  return (SEMUA_LAYAR as readonly string[]).includes(nama) ? (nama as Layar) : 'hari-ini';
}

/** Langkah wizard di belakang garis miring: `#tutup-periode/cek` menjadi `cek`, tanpa langkah menjadi `null`. */
export function langkahDariHash(hash: string): string | null {
  const bagian = hash.replace(/^#/, '').split('/');
  return bagian.length > 1 && bagian[1] ? bagian[1] : null;
}

export function hashUntuk(layar: Layar): string {
  return `#${layar}`;
}
