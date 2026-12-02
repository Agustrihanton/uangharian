import { describe, expect, it } from 'vitest';
import { formatRupiah } from '@/lib/anggaran';
import { RUPIAH_SAMAR, rupiahTampil } from '@/ui/rupiah';

describe('rupiahTampil', () => {
  it('sama dengan formatRupiah bila tidak disamarkan', () => {
    expect(rupiahTampil(1_480_000, false)).toBe(formatRupiah(1_480_000));
    expect(rupiahTampil(-20_667, false)).toBe(formatRupiah(-20_667));
  });

  it('samaran sama panjang untuk semua nominal dan tanpa tanda minus', () => {
    expect(rupiahTampil(5_000, true)).toBe(RUPIAH_SAMAR);
    expect(rupiahTampil(12_500_000, true)).toBe(RUPIAH_SAMAR);
    expect(rupiahTampil(-20_667, true)).toBe(RUPIAH_SAMAR);
    expect(RUPIAH_SAMAR).toBe('Rp •••');
    expect(RUPIAH_SAMAR).not.toMatch(/\d/);
  });
});
