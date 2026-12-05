import { describe, expect, it } from 'vitest';
import {
  bulanDepan,
  formatRentang,
  formatTanggal,
  formatTanggalPendek,
  hashUntuk,
  labelTanggalDekat,
  layarDariHash,
  pilihanTanggalCatat,
  teksHariBerlaku,
  teksSisaHari,
} from '@/ui/format';

describe('pilihan tanggal di lembar catat', () => {
  it('memberi label hari ini, kemarin, lalu nama hari pendek', () => {
    expect(labelTanggalDekat('2026-12-07', '2026-12-07')).toBe('Hari ini');
    expect(labelTanggalDekat('2026-12-06', '2026-12-07')).toBe('Kemarin');
    expect(labelTanggalDekat('2026-12-05', '2026-12-07')).toBe('Sab, 5 Des');
    expect(labelTanggalDekat('2026-12-31', '2027-01-01')).toBe('Kemarin');
  });

  it('menawarkan hari ini sampai batas hari ke belakang, terbaru dulu', () => {
    expect(pilihanTanggalCatat('2026-11-25', '2026-12-24', '2026-12-07', 3)).toEqual([
      '2026-12-07',
      '2026-12-06',
      '2026-12-05',
      '2026-12-04',
    ]);
  });

  it('tidak menawarkan tanggal sebelum periode dimulai', () => {
    expect(pilihanTanggalCatat('2026-12-06', '2027-01-05', '2026-12-07', 7)).toEqual(['2026-12-07', '2026-12-06']);
    expect(pilihanTanggalCatat('2026-12-07', '2027-01-06', '2026-12-07', 7)).toEqual(['2026-12-07']);
  });

  it('tidak menawarkan tanggal sesudah akhir periode', () => {
    expect(pilihanTanggalCatat('2026-11-01', '2026-12-05', '2026-12-07', 3)).toEqual(['2026-12-05', '2026-12-04']);
  });

  it('selalu menyertakan tanggal catatan yang sedang diubah walau di luar jangkauan', () => {
    expect(pilihanTanggalCatat('2026-11-25', '2026-12-24', '2026-12-07', 1, '2026-11-28')).toEqual([
      '2026-12-07',
      '2026-12-06',
      '2026-11-28',
    ]);
    expect(pilihanTanggalCatat('2026-11-25', '2026-12-24', '2026-12-07', 1, '2026-12-06')).toEqual([
      '2026-12-07',
      '2026-12-06',
    ]);
  });
});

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
