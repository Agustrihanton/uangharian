import { describe, expect, it } from 'vitest';
import {
  bulanDepan,
  formatRentang,
  formatTanggal,
  formatTanggalPendek,
  hashUntuk,
  layarDariHash,
  teksHariBerlaku,
  teksSisaHari,
} from '@/ui/format';

describe('format tanggal', () => {
  it('menulis nama hari dan bulan Indonesia', () => {
    expect(formatTanggal('2026-12-01')).toBe('Selasa, 1 Desember');
    expect(formatTanggal('2026-12-31', '2026-12-01')).toBe('Kamis, 31 Desember');
    expect(formatTanggalPendek('2026-12-01')).toBe('1 Des');
  });

  it('menambahkan tahun hanya bila beda dari tahun acuan', () => {
    expect(formatTanggal('2027-01-04', '2026-12-30')).toBe('Senin, 4 Januari 2027');
  });

  it('rentang periode menulis tahun hanya bila beda dari tahun acuan', () => {
    expect(formatRentang('2026-12-01', '2026-12-30', '2026-12-07')).toBe('1 Des sampai 30 Des');
    expect(formatRentang('2026-12-15', '2027-01-14', '2027-01-03')).toBe('15 Des 2026 sampai 14 Jan');
  });

  it('mengembalikan teks apa adanya bila bukan tanggal', () => {
    expect(formatTanggal('bukan')).toBe('bukan');
  });
});

describe('teks sisa hari', () => {
  it('menyebut jumlah hari sampai gajian', () => {
    expect(teksSisaHari(30)).toBe('30 hari lagi sampai gajian');
    expect(teksSisaHari(1)).toBe('Hari terakhir sebelum gajian');
  });
});

describe('teks hari berlaku', () => {
  it('meringkas hari sekolah dan setiap hari', () => {
    expect(teksHariBerlaku([1, 2, 3, 4, 5])).toBe('Senin sampai Jumat');
    expect(teksHariBerlaku([0, 1, 2, 3, 4, 5, 6])).toBe('setiap hari');
    expect(teksHariBerlaku([0, 6])).toBe('Sab, Min');
  });
});

describe('bulanDepan', () => {
  it('memakai tanggal yang sama bulan depan dan menjepit akhir bulan', () => {
    expect(bulanDepan('2026-12-01')).toBe('2027-01-01');
    expect(bulanDepan('2027-01-31')).toBe('2027-02-28');
    expect(bulanDepan('2028-01-31')).toBe('2028-02-29');
  });
});

describe('hash layar', () => {
  it('memetakan hash ke layar dan sebaliknya', () => {
    expect(layarDariHash('')).toBe('hari-ini');
    expect(layarDariHash('#celengan')).toBe('celengan');
    expect(layarDariHash('#tidak-ada')).toBe('hari-ini');
    expect(layarDariHash('#hari-ini')).toBe('hari-ini');
    expect(hashUntuk('hari-ini')).toBe('#hari-ini');
    expect(hashUntuk('tutup-periode')).toBe('#tutup-periode');
  });
});
