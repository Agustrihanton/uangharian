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
