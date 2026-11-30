import { describe, expect, it } from 'vitest';
import { catatPengeluaran, catatUangMasuk, hitungJatahHari, ringkasanPeriode, saldoCelengan } from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh } from '../helpers/anggaran';

describe('hitungJatahHari', () => {
  it('contoh brief: jatah hari 1 = 49.333, setelah belanja 70.000 jatah hari 2 = 48.620', () => {
    const { data, periode, meta } = skenarioContoh();
    const hari1 = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-01'));
    expect(hari1.saldoAwalHari).toBe(1_480_000);
    expect(hari1.sisaHari).toBe(30);
    expect(hari1.jatah).toBe(49_333);

    simpan(
      data,
      catatPengeluaran(
        data,
        { periodeId: periode.id, tanggal: '2026-12-01', nominal: 70_000, pos: { jenis: 'harian' } },
        '2026-12-01',
        meta,
      ),
    );

    const hari1Setelah = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-01'));
    expect(hari1Setelah.jatah).toBe(49_333);
    expect(hari1Setelah.terpakai).toBe(70_000);
    expect(hari1Setelah.sisaJatah).toBe(-20_667);

    const hari2 = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-02'));
    expect(hari2.saldoAwalHari).toBe(1_410_000);
    expect(hari2.sisaHari).toBe(29);
    expect(hari2.jatah).toBe(48_620);
  });

  it('saldo habis atau minus membuat jatah 0, bukan angka minus', () => {
    const { data, periode, meta } = skenarioContoh();
    simpan(
      data,
      catatPengeluaran(
        data,
        { periodeId: periode.id, tanggal: '2026-12-01', nominal: 1_500_000, pos: { jenis: 'harian' } },
        '2026-12-02',
        meta,
      ),
    );
    const hari2 = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-02'));
    expect(hari2.saldoAwalHari).toBe(-20_000);
    expect(hari2.jatah).toBe(0);
    expect(hari2.saldoHabis).toBe(true);
    expect(hari2.sisaJatah).toBe(0);

    simpan(
      data,
      catatPengeluaran(
        data,
        { periodeId: periode.id, tanggal: '2026-12-02', nominal: 5_000, pos: { jenis: 'harian' } },
        '2026-12-02',
        meta,
      ),
    );
    const hari2Setelah = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-02'));
    expect(hari2Setelah.jatah).toBe(0);
    expect(hari2Setelah.sisaJatah).toBe(-5_000);
    expect(hari2Setelah.saldoAkhirHari).toBe(-25_000);
  });

  it('pos harian 0 sejak awal (alokasi tepat) langsung jatah 0', () => {
    const { data, periode } = skenarioContoh();
    const tepat = { ...periode, uangMasuk: 1_520_000 };
    const hari1 = pastikan(hitungJatahHari(tepat, data.transaksi, '2026-12-01'));
    expect(hari1.jatah).toBe(0);
    expect(hari1.saldoHabis).toBe(true);
  });

  it('menolak tanggal di luar periode', () => {
    const { data, periode } = skenarioContoh();
    const hasil = hitungJatahHari(periode, data.transaksi, '2026-12-31');
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.kode).toBe('TANGGAL_DI_LUAR_PERIODE');
  });

  it('hari terakhir menerima seluruh sisa saldo termasuk sisa pembulatan', () => {
    const { data, periode } = skenarioContoh();
    const hariTerakhir = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-30'));
    expect(hariTerakhir.sisaHari).toBe(1);
    expect(hariTerakhir.jatah).toBe(1_480_000);
  });
});

describe('uang masuk tambahan', () => {
  it('ke pos harian langsung menaikkan jatah hari itu', () => {
    const { data, periode, meta } = skenarioContoh();
    simpan(
      data,
      catatUangMasuk(
        data,
        { periodeId: periode.id, tanggal: '2026-12-01', nominal: 300_000, tujuan: 'harian', catatan: 'Bonus' },
        '2026-12-01',
        meta,
      ),
    );
    const hari1 = pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-01'));
    expect(hari1.uangMasukHariIni).toBe(300_000);
    expect(hari1.jatah).toBe(59_333);
    expect(saldoCelengan(data.periode, data.transaksi).belumDitransfer).toBe(200_000);
  });

  it('ke celengan tidak mengubah jatah', () => {
    const { data, periode, meta } = skenarioContoh();
    simpan(
      data,
      catatUangMasuk(
        data,
        { periodeId: periode.id, tanggal: '2026-12-01', nominal: 500_000, tujuan: 'celengan' },
        '2026-12-01',
        meta,
      ),
    );
    expect(pastikan(hitungJatahHari(periode, data.transaksi, '2026-12-01')).jatah).toBe(49_333);
    expect(saldoCelengan(data.periode, data.transaksi).belumDitransfer).toBe(700_000);
  });

  it('menolak nominal tidak valid dan tanggal di masa depan', () => {
    const { data, periode, meta } = skenarioContoh();
    const float = catatUangMasuk(
      data,
      { periodeId: periode.id, tanggal: '2026-12-01', nominal: 100.5, tujuan: 'harian' },
      '2026-12-01',
      meta,
    );
    expect(float.ok).toBe(false);
    const besok = catatUangMasuk(
      data,
      { periodeId: periode.id, tanggal: '2026-12-02', nominal: 100_000, tujuan: 'harian' },
      '2026-12-01',
      meta,
    );
    expect(besok.ok).toBe(false);
    if (!besok.ok) expect(besok.kode).toBe('TANGGAL_DI_MASA_DEPAN');
  });
});

describe('ringkasanPeriode', () => {
  it('memberi status, sisa hari, saldo, dan tagihan belum dibayar', () => {
    const { data, periode } = skenarioContoh();
    const belumMulai = ringkasanPeriode(periode, data.transaksi, '2026-11-30');
    expect(belumMulai.status).toBe('belum-mulai');
    expect(belumMulai.sisaHari).toBe(30);
    expect(belumMulai.jatahHariIni).toBeNull();

    const berjalan = ringkasanPeriode(periode, data.transaksi, '2026-12-10');
    expect(berjalan.status).toBe('berjalan');
    expect(berjalan.sisaHari).toBe(21);
    expect(berjalan.saldoHarian).toBe(1_480_000);
    expect(berjalan.tagihanBelumDibayar).toBe(800_000);
    expect(berjalan.jatahHariIni?.jatah).toBe(Math.floor(1_480_000 / 21));
    expect(berjalan.amplop.map((a) => a.sisa)).toEqual([220_000, 300_000]);

    const berakhir = ringkasanPeriode(periode, data.transaksi, '2026-12-31');
    expect(berakhir.status).toBe('berakhir');
    expect(berakhir.sisaHari).toBe(0);
  });
});
