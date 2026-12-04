import { afterEach, describe, expect, it, vi } from 'vitest';
import { perkiraanPenyimpanan } from '@/lib/db';
import { formatUkuran, hampirPenuh } from '@/ui/penyimpanan';

const MB = 1024 * 1024;
const GB = 1024 * MB;

describe('formatUkuran', () => {
  it('memakai satuan yang pas dan koma desimal', () => {
    expect(formatUkuran(0)).toBe('0 byte');
    expect(formatUkuran(900)).toBe('900 byte');
    expect(formatUkuran(1536)).toBe('1,5 KB');
    expect(formatUkuran(2 * MB)).toBe('2 MB');
    expect(formatUkuran(250 * MB)).toBe('250 MB');
    expect(formatUkuran(1.94 * GB)).toBe('1,9 GB');
  });
});

describe('hampirPenuh', () => {
  it('menandai pemakaian 80% kuota atau sisa di bawah 50 MB', () => {
    expect(hampirPenuh(null)).toBe(false);
    expect(hampirPenuh({ dipakai: 3 * MB, kuota: 2 * GB })).toBe(false);
    expect(hampirPenuh({ dipakai: 820 * MB, kuota: 1 * GB })).toBe(true);
    expect(hampirPenuh({ dipakai: 3 * MB, kuota: 40 * MB })).toBe(true);
  });
});

describe('perkiraanPenyimpanan', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('membaca estimate dari browser', async () => {
    vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage: 3 * MB, quota: 2 * GB }) } });
    expect(await perkiraanPenyimpanan()).toEqual({ dipakai: 3 * MB, kuota: 2 * GB });
  });

  it('null bila tidak didukung, ditolak, atau kuota kosong', async () => {
    vi.stubGlobal('navigator', {});
    expect(await perkiraanPenyimpanan()).toBeNull();
    vi.stubGlobal('navigator', { storage: { estimate: async () => Promise.reject(new Error('privat')) } });
    expect(await perkiraanPenyimpanan()).toBeNull();
    vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage: 0, quota: 0 }) } });
    expect(await perkiraanPenyimpanan()).toBeNull();
  });
});
