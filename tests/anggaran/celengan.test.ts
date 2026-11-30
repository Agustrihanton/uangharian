import { describe, expect, it } from 'vitest';
import {
  catatPengeluaran,
  perluPengingatBackup,
  perluPengingatTransfer,
  saldoCelengan,
  tandaiTransfer,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh } from '../helpers/anggaran';

describe('celengan', () => {
  it('nabung di depan langsung masuk saldo belum ditransfer', () => {
    const { data } = skenarioContoh();
    expect(saldoCelengan(data.periode, data.transaksi)).toEqual({
      belumDitransfer: 200_000,
      sudahDitransfer: 0,
      total: 200_000,
      transferTerakhir: null,
      setoranPertama: '2026-12-01',
    });
  });

  it('tandai transfer memindah saldo ke sudah ditransfer dan menolak melebihi saldo', () => {
    const s = skenarioContoh();
    const lebih = tandaiTransfer(s.data, { nominal: 200_001 }, '2026-12-02', s.meta);
    expect(lebih.ok).toBe(false);
    if (!lebih.ok) expect(lebih.kode).toBe('SALDO_CELENGAN_KURANG');

    const t = simpan(s.data, tandaiTransfer(s.data, { nominal: 150_000 }, '2026-12-02', s.meta));
    expect(t.periodeId).toBe(s.periode.id);
    expect(t.tanggal).toBe('2026-12-02');
    expect(saldoCelengan(s.data.periode, s.data.transaksi)).toMatchObject({
      belumDitransfer: 50_000,
      sudahDitransfer: 150_000,
      total: 200_000,
      transferTerakhir: '2026-12-02',
    });
  });

  it('pengeluaran dari celengan memakai saldo belum ditransfer lebih dulu', () => {
    const s = skenarioContoh();
    simpan(s.data, tandaiTransfer(s.data, { nominal: 150_000 }, '2026-12-02', s.meta));
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-03', nominal: 80_000, pos: { jenis: 'celengan' } },
        '2026-12-03',
        s.meta,
      ),
    );
    expect(saldoCelengan(s.data.periode, s.data.transaksi)).toMatchObject({
      belumDitransfer: 0,
      sudahDitransfer: 120_000,
      total: 120_000,
    });
  });

  it('pengingat transfer: belum ditransfer > 0 dan transfer terakhir lebih dari 7 hari', () => {
    const s = skenarioContoh();
    let saldo = saldoCelengan(s.data.periode, s.data.transaksi);
    // Belum pernah transfer: acuan setoran pertama 2026-12-01.
    expect(perluPengingatTransfer(saldo, '2026-12-08')).toBe(false);
    expect(perluPengingatTransfer(saldo, '2026-12-09')).toBe(true);

    simpan(s.data, tandaiTransfer(s.data, { nominal: 150_000 }, '2026-12-02', s.meta));
    saldo = saldoCelengan(s.data.periode, s.data.transaksi);
    expect(perluPengingatTransfer(saldo, '2026-12-09')).toBe(false);
    expect(perluPengingatTransfer(saldo, '2026-12-10')).toBe(true);

    simpan(s.data, tandaiTransfer(s.data, { nominal: 50_000 }, '2026-12-20', s.meta));
    saldo = saldoCelengan(s.data.periode, s.data.transaksi);
    expect(saldo.belumDitransfer).toBe(0);
    expect(perluPengingatTransfer(saldo, '2027-01-30')).toBe(false);
  });
});

describe('perluPengingatBackup', () => {
  it('muncul bila backup terakhir lebih dari 14 hari lalu', () => {
    expect(perluPengingatBackup('2026-12-01', '2026-11-01', '2026-12-15')).toBe(false);
    expect(perluPengingatBackup('2026-12-01', '2026-11-01', '2026-12-16')).toBe(true);
  });

  it('memakai tanggal mulai pakai bila belum pernah backup', () => {
    expect(perluPengingatBackup(null, '2026-12-01', '2026-12-15')).toBe(false);
    expect(perluPengingatBackup(null, '2026-12-01', '2026-12-16')).toBe(true);
    expect(perluPengingatBackup(null, null, '2026-12-16')).toBe(false);
  });
});
