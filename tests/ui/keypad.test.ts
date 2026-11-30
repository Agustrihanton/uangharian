import { describe, expect, it } from 'vitest';
import {
  DIGIT_MAKS,
  nominalDariKetikan,
  nominalDariTeks,
  tekanKeypad,
  teksDariNominal,
  tombolDariKey,
} from '@/ui/keypad-nilai';

describe('tekanKeypad', () => {
  it('Catat 7, 0, 000 menjadi 70.000', () => {
    let teks = '';
    for (const t of ['7', '0', '000'] as const) teks = tekanKeypad(teks, t);
    expect(nominalDariTeks(teks)).toBe(70_000);
  });

  it('tidak menerima nol di depan', () => {
    expect(tekanKeypad('', '0')).toBe('');
    expect(tekanKeypad('', '000')).toBe('');
  });

  it('hapus membuang satu digit terakhir', () => {
    expect(tekanKeypad('700', 'hapus')).toBe('70');
    expect(tekanKeypad('', 'hapus')).toBe('');
  });

  it('mengabaikan tombol yang melewati batas digit', () => {
    const penuh = '9'.repeat(DIGIT_MAKS);
    expect(tekanKeypad(penuh, '1')).toBe(penuh);
    expect(tekanKeypad('9'.repeat(DIGIT_MAKS - 2), '000')).toBe('9'.repeat(DIGIT_MAKS - 2));
  });
});

describe('konversi', () => {
  it('memetakan tombol keyboard fisik', () => {
    expect(tombolDariKey('5')).toBe('5');
    expect(tombolDariKey('Backspace')).toBe('hapus');
    expect(tombolDariKey('a')).toBeNull();
  });

  it('teks kosong berarti 0 dan sebaliknya', () => {
    expect(nominalDariTeks('')).toBe(0);
    expect(teksDariNominal(0)).toBe('');
    expect(teksDariNominal(120_000)).toBe('120000');
  });

  it('membaca ketikan rupiah bebas', () => {
    expect(nominalDariKetikan('Rp 3.000.000')).toBe(3_000_000);
    expect(nominalDariKetikan('007')).toBe(7);
    expect(nominalDariKetikan('')).toBeNull();
    expect(nominalDariKetikan('abc')).toBeNull();
  });
});
