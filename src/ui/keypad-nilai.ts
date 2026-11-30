// Logika keypad angka: nilai disimpan sebagai teks digit supaya "000" dan hapus satu digit mudah.

export type TombolKeypad = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '000' | 'hapus';

/** 12 digit = paling besar Rp 999.999.999.999, masih di bawah batas nominal mesin hitung (Rp 1 triliun). */
export const DIGIT_MAKS = 12;

/** Hasil menekan satu tombol. Tidak ada nol di depan; tombol yang melewati batas digit diabaikan. */
export function tekanKeypad(teks: string, tombol: TombolKeypad): string {
  if (tombol === 'hapus') return teks.slice(0, -1);
  if (teks === '' && tombol.startsWith('0')) return '';
  const baru = teks + tombol;
  return baru.length > DIGIT_MAKS ? teks : baru;
}

/** Tombol keyboard fisik ke tombol keypad, atau `null` bila bukan tombol keypad. */
export function tombolDariKey(key: string): TombolKeypad | null {
  if (/^[0-9]$/.test(key)) return key as TombolKeypad;
  if (key === 'Backspace' || key === 'Delete') return 'hapus';
  return null;
}

export function nominalDariTeks(teks: string): number {
  return teks === '' ? 0 : Number(teks);
}

export function teksDariNominal(nominal: number): string {
  return nominal > 0 && Number.isSafeInteger(nominal) ? String(nominal).slice(0, DIGIT_MAKS) : '';
}

/** Isi kolom rupiah yang diketik bebas (titik, spasi, "Rp") menjadi angka, atau `null` bila kosong. */
export function nominalDariKetikan(teks: string): number | null {
  const digit = teks.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, DIGIT_MAKS);
  return digit === '' ? null : Number(digit);
}
