import { selisihHari } from './tanggal';
import type { Tanggal } from './tipe';

/** Pengingat backup muncul bila backup terakhir lebih dari sekian hari lalu. */
export const BATAS_HARI_BACKUP = 14;

/** Acuan: tanggal backup terakhir, atau tanggal mulai pakai bila belum pernah backup. */
export function perluPengingatBackup(
  backupTerakhir: Tanggal | null,
  mulaiPakai: Tanggal | null,
  hariIni: Tanggal,
): boolean {
  const acuan = backupTerakhir ?? mulaiPakai;
  return acuan !== null && selisihHari(acuan, hariIni) > BATAS_HARI_BACKUP;
}
