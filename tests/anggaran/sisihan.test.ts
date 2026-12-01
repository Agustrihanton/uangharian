import { describe, expect, it } from 'vitest';
import { catatUangMasuk, sisihanPeriode, tutupHari } from '@/lib/anggaran';
import { simpan, skenarioContoh } from '../helpers/anggaran';

describe('sisihanPeriode', () => {
  it('menjumlah nabung di depan, sisa harian yang dicelengin, dan uang masuk ke celengan', () => {
    const s = skenarioContoh();
    for (const tanggal of ['2026-12-01', '2026-12-02', '2026-12-03']) {
      simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan: 'celengin' }, '2026-12-04', s.meta));
    }
    simpan(
      s.data,
      catatUangMasuk(s.data, { periodeId: s.periode.id, tanggal: '2026-12-04', nominal: 50_000, tujuan: 'celengan' }, '2026-12-04', s.meta),
    );
    const hasil = sisihanPeriode(s.periode, s.data.transaksi, '2026-12-04');
    // Jatah 49.333 tiap hari tanpa belanja: dicelengin utuh tiga hari.
    expect(hasil.dariSisaHarian).toBe(49_333 * 3);
    expect(hasil.total).toBe(200_000 + 49_333 * 3 + 50_000);
    expect(hasil.hariDihitung).toBe(3);
    expect(hasil.rataPerHari).toBe(49_333);
    // Sisa 27 hari (4 sampai 30 Desember) dengan rata-rata yang sama.
    expect(hasil.perkiraanAkhir).toBe(hasil.total + 49_333 * 27);
  });

  it('belum memberi perkiraan sebelum tiga hari', () => {
    const s = skenarioContoh();
    const hasil = sisihanPeriode(s.periode, s.data.transaksi, '2026-12-02');
    expect(hasil.total).toBe(200_000);
    expect(hasil.hariDihitung).toBe(1);
    expect(hasil.perkiraanAkhir).toBeNull();
  });
});
