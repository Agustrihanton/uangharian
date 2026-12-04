// Teks dan ambang ruang penyimpanan untuk layar Atur dan pengingat di Hari ini. Murni supaya bisa dites.
import type { PerkiraanPenyimpanan } from '@/lib/db';

/** Bagian kuota terpakai yang dianggap hampir penuh. */
export const BATAS_TERPAKAI = 0.8;
/** Sisa ruang di bawah ini juga dianggap hampir penuh, berapa pun kuotanya. */
export const SISA_MINIMUM = 50 * 1024 * 1024;

/**
 * Ruang browser hampir habis. Kuota situs mengecil saat memori HP hampir penuh, jadi ini juga tanda
 * memori HP hampir penuh: catatan baru bisa gagal tersimpan dan browser bisa membersihkan data situs.
 */
export function hampirPenuh(p: PerkiraanPenyimpanan | null): boolean {
  if (!p) return false;
  return p.dipakai / p.kuota >= BATAS_TERPAKAI || p.kuota - p.dipakai < SISA_MINIMUM;
}

const SATUAN = ['byte', 'KB', 'MB', 'GB', 'TB'] as const;

/** `1536` menjadi `1,5 KB`. Kelipatan 1024 seperti pengelola file di HP, koma sebagai pemisah desimal. */
export function formatUkuran(byte: number): string {
  let nilai = Math.max(0, byte);
  let i = 0;
  while (nilai >= 1024 && i < SATUAN.length - 1) {
    nilai /= 1024;
    i++;
  }
  if (i === 0) return `${Math.round(nilai)} byte`;
  const teks = nilai >= 100 ? String(Math.round(nilai)) : nilai.toFixed(1).replace(/\.0$/, '').replace('.', ',');
  return `${teks} ${SATUAN[i]}`;
}
