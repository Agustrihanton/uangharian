// Batas pemakaian penasihat AI per HP per hari (BRIEF P34) dan tanda persetujuan kirim ringkasan.
// Disimpan di localStorage, bukan IndexedDB, supaya skema data dan file backup tidak berubah.
// Hitungan ini hanya rem di HP: orang yang paham teknis bisa menghapusnya, dan batas akhirnya kuota Groq.
import type { Tanggal } from '@/lib/anggaran';

export type JenisPenasihat = 'audit' | 'chat';

export const BATAS_HARIAN: Record<JenisPenasihat, number> = { audit: 6, chat: 15 };

export const KUNCI_KUOTA = 'uang-harian-penasihat-kuota';
export const KUNCI_SETUJU = 'uang-harian-penasihat-setuju';

/** Bagian localStorage yang dipakai di sini; diganti di test. */
export interface PenyimpananSederhana {
  getItem(kunci: string): string | null;
  setItem(kunci: string, nilai: string): void;
}

interface CatatanKuota {
  tanggal: Tanggal;
  audit: number;
  chat: number;
}

function penyimpanan(): PenyimpananSederhana | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function baca(s: PenyimpananSederhana | null, hariIni: Tanggal): CatatanKuota {
  const kosong = { tanggal: hariIni, audit: 0, chat: 0 };
  if (!s) return kosong;
  try {
    const x: unknown = JSON.parse(s.getItem(KUNCI_KUOTA) ?? 'null');
    if (!x || typeof x !== 'object') return kosong;
    const o = x as Record<string, unknown>;
    // Hari lain: hitungan mulai lagi dari 0 (berganti saat tanggal di HP berganti).
    if (o.tanggal !== hariIni) return kosong;
    const angka = (n: unknown) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0);
    return { tanggal: hariIni, audit: angka(o.audit), chat: angka(o.chat) };
  } catch {
    return kosong;
  }
}

/** Sisa pemakaian hari ini, tidak pernah di bawah 0. */
export function sisaKuota(jenis: JenisPenasihat, hariIni: Tanggal, s: PenyimpananSederhana | null = penyimpanan()): number {
  return Math.max(0, BATAS_HARIAN[jenis] - baca(s, hariIni)[jenis]);
}

/** Catat satu pemakaian yang berhasil. Mengembalikan sisa sesudahnya. */
export function pakaiKuota(jenis: JenisPenasihat, hariIni: Tanggal, s: PenyimpananSederhana | null = penyimpanan()): number {
  const c = baca(s, hariIni);
  c[jenis] += 1;
  try {
    s?.setItem(KUNCI_KUOTA, JSON.stringify(c));
  } catch {
    // Mode privat bisa menolak localStorage; batas tetap berlaku selama aplikasi terbuka lewat state layar.
  }
  return Math.max(0, BATAS_HARIAN[jenis] - c[jenis]);
}

export function sudahSetuju(s: PenyimpananSederhana | null = penyimpanan()): boolean {
  try {
    return s?.getItem(KUNCI_SETUJU) === '1';
  } catch {
    return false;
  }
}

export function simpanSetuju(s: PenyimpananSederhana | null = penyimpanan()): void {
  try {
    s?.setItem(KUNCI_SETUJU, '1');
  } catch {
    // Tanpa localStorage persetujuan ditanya lagi saat layar dibuka berikutnya.
  }
}
