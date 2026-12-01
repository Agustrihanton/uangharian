import { describe, expect, it } from 'vitest';
import {
  catatPengeluaran,
  hariBelumDitutup,
  harusTanyaTutupHari,
  hitungJatahHari,
  saldoCelengan,
  tutupHari,
  type PilihanTutupHari,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

function belanjaHari1(s: Skenario, nominal: number) {
  simpan(
    s.data,
    catatPengeluaran(
      s.data,
      { periodeId: s.periode.id, tanggal: '2026-12-01', nominal, pos: { jenis: 'harian' } },
      '2026-12-01',
      s.meta,
    ),
  );
}

function tutup(s: Skenario, tanggal: string, pilihan: PilihanTutupHari, hariIni = tanggal) {
  return tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, hariIni, s.meta);
}

describe('tutupHari: celengin vs jadi tambahan', () => {
  it('celengin memindah sisa jatah ke celengan dan jatah besok tetap', () => {
    const s = skenarioContoh();
    belanjaHari1(s, 30_000);
    const t = simpan(s.data, tutup(s, '2026-12-01', 'celengin'));
    expect(t.nominalDicelengin).toBe(19_333);

    const hari2 = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02'));
    expect(hari2.saldoAwalHari).toBe(1_430_667);
    expect(hari2.jatah).toBe(49_333);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(219_333);
  });

  it('sisa positif hari ini hanya bisa dicelengin', () => {
    const s = skenarioContoh();
    belanjaHari1(s, 30_000);
    const hasil = tutup(s, '2026-12-01', 'tambahan');
    expect(hasil.ok ? null : hasil.kode).toBe('PILIHAN_TIDAK_VALID');
  });

  it('jadi tambahan untuk hari lewat membiarkan sisa di pos harian, jatah besok naik sedikit', () => {
    const s = skenarioContoh();
    belanjaHari1(s, 30_000);
    const t = simpan(s.data, tutup(s, '2026-12-01', 'tambahan', '2026-12-02'));
    expect(t.nominalDicelengin).toBe(0);

    const hari2 = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02'));
    expect(hari2.saldoAwalHari).toBe(1_450_000);
    expect(hari2.jatah).toBe(50_000);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(200_000);
  });

  it('sisa nol atau minus hanya bisa dikonfirmasi', () => {
    const s = skenarioContoh();
    belanjaHari1(s, 70_000);
    const celengin = tutup(s, '2026-12-01', 'celengin');
    expect(celengin.ok).toBe(false);
    if (!celengin.ok) expect(celengin.kode).toBe('PILIHAN_TIDAK_VALID');

    const t = pastikan(tutup(s, '2026-12-01', 'konfirmasi'));
    expect(t.nominalDicelengin).toBe(0);
  });

  it('sisa positif tidak boleh sekadar dikonfirmasi', () => {
    const s = skenarioContoh();
    const hasil = tutup(s, '2026-12-01', 'konfirmasi');
    expect(hasil.ok).toBe(false);
  });

  it('hari yang sudah ditutup tidak bisa ditutup lagi', () => {
    const s = skenarioContoh();
    simpan(s.data, tutup(s, '2026-12-01', 'celengin'));
    const lagi = tutup(s, '2026-12-01', 'celengin');
    expect(lagi.ok).toBe(false);
    if (!lagi.ok) expect(lagi.kode).toBe('HARI_SUDAH_DITUTUP');

    const jatah = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01'));
    expect(jatah.tutupHari?.pilihan).toBe('celengin');
  });

  it('hari esok tidak bisa ditutup', () => {
    const s = skenarioContoh();
    const hasil = tutup(s, '2026-12-02', 'tambahan', '2026-12-01');
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.kode).toBe('TANGGAL_DI_MASA_DEPAN');
  });
});

describe('hari yang belum ditutup', () => {
  it('hari ini baru ditanyakan mulai pukul 19.00', () => {
    const s = skenarioContoh();
    expect(hariBelumDitutup(s.periode, s.data.transaksi, '2026-12-01', '18:59')).toEqual([]);
    expect(harusTanyaTutupHari(s.periode, s.data.transaksi, '2026-12-01', '18:59')).toBe(false);
    expect(hariBelumDitutup(s.periode, s.data.transaksi, '2026-12-01', '19:00')).toEqual(['2026-12-01']);
    expect(harusTanyaTutupHari(s.periode, s.data.transaksi, '2026-12-01', '19:00')).toBe(true);
  });

  it('tutup manual hari ini boleh sebelum pukul 19.00', () => {
    const s = skenarioContoh();
    expect(tutup(s, '2026-12-01', 'celengin').ok).toBe(true);
  });

  it('hari terlewat lebih dari 7 tidak ditanyakan dan otomatis jadi tambahan', () => {
    const s = skenarioContoh();
    const hariIni = '2026-12-12';
    expect(hariBelumDitutup(s.periode, s.data.transaksi, hariIni, '10:00')).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ]);
    expect(hariBelumDitutup(s.periode, s.data.transaksi, hariIni, '19:30')).toHaveLength(8);

    const terlaluLama = tutup(s, '2026-12-04', 'tambahan', hariIni);
    expect(terlaluLama.ok).toBe(false);
    if (!terlaluLama.ok) expect(terlaluLama.kode).toBe('HARI_TERLALU_LAMA');

    // Sisa 1-11 Desember tetap di pos harian tanpa record apa pun.
    const jatah = pastikan(hitungJatahHari(s.periode, s.data.transaksi, hariIni));
    expect(jatah.saldoAwalHari).toBe(1_480_000);
    expect(jatah.sisaHari).toBe(19);
    expect(jatah.jatah).toBe(77_894);
  });

  it('hari harus ditutup berurutan dari yang terlama', () => {
    const s = skenarioContoh();
    const hariIni = '2026-12-12';
    const loncat = tutup(s, '2026-12-06', 'tambahan', hariIni);
    expect(loncat.ok).toBe(false);
    if (!loncat.ok) expect(loncat.kode).toBe('HARI_SEBELUMNYA_BELUM_DITUTUP');

    simpan(s.data, tutup(s, '2026-12-05', 'tambahan', hariIni));
    simpan(s.data, tutup(s, '2026-12-06', 'celengin', hariIni));
    expect(hariBelumDitutup(s.periode, s.data.transaksi, hariIni, '10:00')[0]).toBe('2026-12-07');
  });

  it('periode yang sudah ditutup tidak menanyakan apa pun', () => {
    const s = skenarioContoh();
    const ditutup = { ...s.periode, status: 'ditutup' as const };
    expect(hariBelumDitutup(ditutup, s.data.transaksi, '2026-12-05', '20:00')).toEqual([]);
  });
});
