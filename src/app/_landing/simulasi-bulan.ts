// Contoh sebulan untuk landing page, dipakai cerita sehari (`cerita-sehari.tsx`). Murni tanpa DOM supaya
// bisa diuji terhadap mesin hitung asli (`tests/ui/simulasi-bulan.test.ts` memutar ulang belanja yang
// sama lewat `@/lib/anggaran`). Kalender simulasi 30 hari dihapus dari landing pada P21 (BRIEF.md);
// fungsi jalur tanpa patokan tetap diuji supaya angka contohnya tidak bergeser bila dipakai lagi.
// Di landing, nabung di depan disebut tabungan keluarga, dan sisa jatah yang dicicil ke celengan tiap
// malam disebut tabungan hasil hemat (milik pemegang uang belanja, BRIEF.md P9).

/**
 * Contoh landing: 1 Desember (Selasa) sampai 30 Desember.
 * Uang masuk 10.000.000, tagihan 3.700.000, jajan anak 25.000 x 22 hari, uang pribadi 750.000,
 * nabung di depan 1.000.000, uang harian 4.000.000. Test mesin hitung tetap memakai contoh BRIEF.md.
 */
export const CONTOH_BULAN = {
  uangHarian: 4_000_000,
  nabungDiDepan: 1_000_000,
  hari: 30,
  /** Hari dalam minggu untuk hari pertama, 0 = Senin. 1 Desember 2026 jatuh pada Selasa. */
  hariPertama: 1,
  tanggalPertama: 1,
  bulan: 'Desember',
} as const;

export const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;
export const NAMA_HARI_PENDEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export type GayaBelanja = 'hemat' | 'biasa' | 'kebablasan';

/**
 * Pola belanja per hari dalam minggu (Senin sampai Minggu), sebagai kelipatan jatah biasa
 * (uang harian / jumlah hari), supaya belanja tidak ikut menyusut saat jatah turun.
 * Sabtu pasar besar sehingga sering lebih dari jatah; Minggu masak sisa bahan.
 */
export const GAYA_BELANJA: Record<GayaBelanja, { label: string; pola: readonly number[] }> = {
  hemat: { label: 'Hemat', pola: [0.7, 0.8, 0.6, 0.75, 0.7, 1.15, 0.55] },
  biasa: { label: 'Biasa', pola: [0.9, 0.6, 0.85, 0.95, 0.85, 1.4, 0.7] },
  kebablasan: { label: 'Kadang kebablasan', pola: [1.1, 1.15, 0.8, 1.1, 0.9, 1.6, 0.7] },
};

export const URUTAN_GAYA: readonly GayaBelanja[] = ['hemat', 'biasa', 'kebablasan'];

/** Nama belanja contoh per hari dalam minggu, Senin sampai Minggu. */
export const BELANJA_HARIAN = [
  'Sayur dan lauk',
  'Sayur dan tempe',
  'Bumbu dan telur',
  'Sayur dan ikan',
  'Lauk dan buah',
  'Pasar besar',
  'Masak sisa bahan',
] as const;

/** Kelonggaran belanja tanpa patokan harian: minggu pertama, kedua, lalu sisanya. */
export const LONGGAR_TANPA_PATOKAN = [1.5, 1.25, 1.1] as const;

export interface HariSimulasi {
  /** Hari ke-berapa, mulai 1. */
  ke: number;
  /** 0 = Senin. */
  hariMinggu: number;
  jatah: number;
  belanja: number;
  /** `jatah - belanja`; minus berarti belanja lebih dari jatah. */
  sisaJatah: number;
  /** Bagian sisa jatah yang dicelengin saat tutup hari; sisanya menutup belanja lebih sebelumnya. */
  dicelengin: number;
  /** Saldo uang harian setelah tutup hari; minus berarti uang dapur kurang. */
  saldoAkhir: number;
  /** Tabungan hasil hemat: jumlah sisa jatah yang sudah dicelengin sampai hari ini. */
  hasilHemat: number;
  /** Isi celengan setelah tutup hari: tabungan keluarga (nabung di depan) ditambah hasil hemat. */
  celengan: number;
}

export interface OpsiSimulasi {
  uangHarian: number;
  nabungDiDepan: number;
  hari: number;
  hariPertama: number;
}

function bulatkan500(n: number): number {
  return Math.round(n / 500) * 500;
}

/** `ceil(a / b)` untuk bilangan bulat tanpa pembulatan float, sama dengan garis rencana aplikasi. */
function bagiAtas(a: number, b: number): number {
  const sisa = a % b;
  return (a - sisa) / b + (sisa > 0 ? 1 : 0);
}

/**
 * Rumus yang sama dengan aplikasi: jatah = floor(saldo awal hari / sisa hari termasuk hari itu).
 * Belanja mengikuti pola gaya belanja dikali jatah biasa, dibulatkan ke Rp 500. Setiap malam yang
 * dicelengin hanya surplus nyata (BRIEF P12): min(sisa jatah, saldo akhir hari - garis rencana), dengan
 * garis rencana = ceil(uang harian x hari sesudahnya / jumlah hari). Kelebihan belanja dibagi ke hari berikutnya.
 */
export function simulasiBulan(gaya: GayaBelanja, opsi: OpsiSimulasi = CONTOH_BULAN): HariSimulasi[] {
  const pola = GAYA_BELANJA[gaya].pola;
  const jatahBiasa = Math.floor(opsi.uangHarian / opsi.hari);
  const hasil: HariSimulasi[] = [];
  let saldo = opsi.uangHarian;
  let hasilHemat = 0;
  for (let i = 0; i < opsi.hari; i++) {
    const hariMinggu = (opsi.hariPertama + i) % 7;
    const sisaHari = opsi.hari - i;
    const jatah = saldo <= 0 ? 0 : Math.floor(saldo / sisaHari);
    const belanja = bulatkan500(jatahBiasa * pola[hariMinggu]!);
    const sisaJatah = jatah - belanja;
    saldo -= belanja;
    const garis = bagiAtas(opsi.uangHarian * (sisaHari - 1), opsi.hari);
    const dicelengin = Math.max(0, Math.min(sisaJatah, saldo - garis));
    saldo -= dicelengin;
    hasilHemat += dicelengin;
    hasil.push({
      ke: i + 1,
      hariMinggu,
      jatah,
      belanja,
      sisaJatah,
      dicelengin,
      saldoAkhir: saldo,
      hasilHemat,
      celengan: opsi.nabungDiDepan + hasilHemat,
    });
  }
  return hasil;
}

export interface HasilTanpaPatokan {
  /** Saldo uang belanja di akhir tiap hari. */
  saldoAkhir: number[];
  /** Hari saat uang belanja habis, atau `null` bila cukup sampai gajian. */
  habisHariKe: number | null;
}

/**
 * Ilustrasi pembanding (bukan rumus aplikasi): tanpa satu angka per hari, belanja ikut isi dompet.
 * Polanya sama, tetapi dikali rata-rata harian dan kelonggaran `LONGGAR_TANPA_PATOKAN`, karena di
 * awal bulan uang terasa masih banyak. Asumsi ini ditulis apa adanya di landing page.
 */
export function simulasiTanpaPatokan(gaya: GayaBelanja, opsi: OpsiSimulasi = CONTOH_BULAN): HasilTanpaPatokan {
  const pola = GAYA_BELANJA[gaya].pola;
  const rataRata = opsi.uangHarian / opsi.hari;
  const saldoAkhir: number[] = [];
  let saldo = opsi.uangHarian;
  let habisHariKe: number | null = null;
  for (let i = 0; i < opsi.hari; i++) {
    const hariMinggu = (opsi.hariPertama + i) % 7;
    const longgar = LONGGAR_TANPA_PATOKAN[Math.min(Math.floor(i / 7), LONGGAR_TANPA_PATOKAN.length - 1)]!;
    const belanja = Math.min(saldo, bulatkan500(rataRata * longgar * pola[hariMinggu]!));
    saldo -= belanja;
    saldoAkhir.push(saldo);
    if (saldo <= 0 && habisHariKe === null) habisHariKe = i + 1;
  }
  return { saldoAkhir, habisHariKe };
}

export interface RingkasanSimulasi {
  /** Tabungan hasil hemat sebulan: sisa jatah yang dicelengin, tanpa nabung di depan. */
  sisaDicelengin: number;
  /** Isi celengan di akhir bulan: tabungan keluarga ditambah hasil hemat. */
  terkumpul: number;
  totalBelanja: number;
  hariDicelengin: number;
  hariLebih: number;
  jatahTerkecil: number;
  /** Kekurangan uang dapur di akhir bulan (saldo uang harian minus), 0 bila cukup. */
  kurangAkhir: number;
  /** Hari saat uang harian habis sebelum hari terakhir, atau `null` bila bertahan sampai hari terakhir. */
  habisHariKe: number | null;
}

export function ringkasSimulasi(hari: readonly HariSimulasi[], opsi: OpsiSimulasi = CONTOH_BULAN): RingkasanSimulasi {
  const sisaDicelengin = hari.reduce((n, h) => n + h.dicelengin, 0);
  const habis = hari.find((h) => h.ke < hari.length && h.saldoAkhir <= 0);
  return {
    sisaDicelengin,
    terkumpul: opsi.nabungDiDepan + sisaDicelengin,
    totalBelanja: hari.reduce((n, h) => n + h.belanja, 0),
    hariDicelengin: hari.filter((h) => h.dicelengin > 0).length,
    hariLebih: hari.filter((h) => h.sisaJatah < 0).length,
    jatahTerkecil: Math.min(...hari.map((h) => h.jatah)),
    kurangAkhir: Math.max(-(hari.at(-1)?.saldoAkhir ?? 0), 0),
    habisHariKe: habis ? habis.ke : null,
  };
}
