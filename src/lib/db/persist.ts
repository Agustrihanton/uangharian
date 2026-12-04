import type { Tanggal } from '@/lib/anggaran';
import { ambilPengaturan, ubahPengaturan } from './repo-pengaturan';

/**
 * Panggil sekali saat aplikasi dibuka. Mencatat tanggal mulai pakai bila belum ada dan meminta
 * penyimpanan persisten satu kali (Firefox menampilkan prompt setiap kali diminta).
 * Mengembalikan `true` bila browser menyatakan penyimpanan sudah persisten.
 */
export async function siapkanPenyimpanan(hariIni: Tanggal): Promise<boolean> {
  const pengaturan = await ambilPengaturan();
  if (!pengaturan.mulaiPakai) await ubahPengaturan({ mulaiPakai: hariIni });
  return mintaPenyimpananPersisten(pengaturan.persistDiminta);
}

async function mintaPenyimpananPersisten(sudahDiminta: boolean): Promise<boolean> {
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
  if (!storage || typeof storage.persisted !== 'function' || typeof storage.persist !== 'function') return false;
  try {
    if (await storage.persisted()) return true;
    if (sudahDiminta) return false;
    const hasil = await storage.persist();
    await ubahPengaturan({ persistDiminta: true });
    return hasil;
  } catch {
    // Beberapa browser menolak permintaan di mode privat; aplikasi tetap jalan tanpa jaminan persisten.
    return false;
  }
}

export interface PerkiraanPenyimpanan {
  /** Byte yang dipakai situs ini (database, file offline service worker, dan lainnya). */
  dipakai: number;
  /** Batas byte untuk situs ini menurut browser; mengecil saat memori HP hampir penuh. */
  kuota: number;
}

/**
 * Perkiraan ruang penyimpanan dari `navigator.storage.estimate()`, atau `null` bila browser tidak
 * mendukungnya atau menolak (misalnya mode privat). Angkanya perkiraan, bukan ukuran pasti.
 */
export async function perkiraanPenyimpanan(): Promise<PerkiraanPenyimpanan | null> {
  const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
  if (!storage || typeof storage.estimate !== 'function') return null;
  try {
    const { usage, quota } = await storage.estimate();
    if (typeof usage !== 'number' || typeof quota !== 'number' || !(quota > 0)) return null;
    return { dipakai: usage, kuota: quota };
  } catch {
    return null;
  }
}
