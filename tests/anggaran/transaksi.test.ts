import { describe, expect, it } from 'vitest';
import {
  berhasil,
  catatPengeluaran,
  hapusPengeluaran,
  hitungJatahHari,
  saldoAmplop,
  saldoCelengan,
  ubahPengeluaran,
  type Pos,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

const HARIAN: Pos = { jenis: 'harian' };

function belanja(s: Skenario, nominal: number, pos: Pos = HARIAN, tanggal = '2026-12-01', hariIni = '2026-12-01') {
  return catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos }, hariIni, s.meta);
}

describe('catatPengeluaran', () => {
  it('menyimpan catatan yang dirapikan dan menolak nominal tidak valid', () => {
    const s = skenarioContoh();
    const t = pastikan(
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 25_000, pos: HARIAN, catatan: '  sayur  ' },
        '2026-12-01',
        s.meta,
      ),
    );
    expect(t.catatan).toBe('sayur');
    expect(t.dibuatPada).toBe(s.meta.waktu);

    for (const nominal of [0, -1, 1.5, Number.NaN]) {
      const hasil = belanja(s, nominal);
      expect(hasil.ok).toBe(false);
      if (!hasil.ok) expect(hasil.kode).toBe('NOMINAL_TIDAK_VALID');
    }
  });

  it('menolak tanggal di luar periode dan periode yang sudah ditutup', () => {
    const s = skenarioContoh();
    const luar = belanja(s, 10_000, HARIAN, '2026-11-30', '2026-12-01');
    expect(luar.ok).toBe(false);
    if (!luar.ok) expect(luar.kode).toBe('TANGGAL_DI_LUAR_PERIODE');

    s.data.periode[0] = { ...s.periode, status: 'ditutup' };
    const ditutup = belanja(s, 10_000);
    expect(ditutup.ok).toBe(false);
    if (!ditutup.ok) expect(ditutup.kode).toBe('PERIODE_DITUTUP');
  });

  it('pengeluaran amplop mengurangi amplop, bukan pos harian, dan boleh membuat amplop minus', () => {
    const s = skenarioContoh();
    const jajanIbu = s.periode.amplop[1]!.id;
    simpan(s.data, belanja(s, 50_000, { jenis: 'amplop', amplopId: jajanIbu }));
    expect(saldoAmplop(s.periode, s.data.transaksi)[1]).toMatchObject({ terpakai: 50_000, sisa: 250_000 });
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(51_034);

    simpan(s.data, belanja(s, 300_000, { jenis: 'amplop', amplopId: jajanIbu }));
    expect(saldoAmplop(s.periode, s.data.transaksi)[1]!.sisa).toBe(-50_000);

    const salah = belanja(s, 1_000, { jenis: 'amplop', amplopId: 'tidak-ada' });
    expect(salah.ok).toBe(false);
    if (!salah.ok) expect(salah.kode).toBe('AMPLOP_TIDAK_DITEMUKAN');
  });

  it('pengeluaran dari celengan ditolak bila melebihi saldo celengan', () => {
    const s = skenarioContoh();
    const kebanyakan = belanja(s, 250_000, { jenis: 'celengan' });
    expect(kebanyakan.ok).toBe(false);
    if (!kebanyakan.ok) expect(kebanyakan.kode).toBe('SALDO_CELENGAN_KURANG');

    simpan(s.data, belanja(s, 80_000, { jenis: 'celengan' }));
    expect(saldoCelengan(s.data.periode, s.data.transaksi).total).toBe(120_000);
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01')).terpakai).toBe(0);
  });
});

describe('metode bayar pada pengeluaran', () => {
  function catatDengan(s: Skenario, metodeBayar?: string) {
    return pastikan(
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 25_000, pos: HARIAN, metodeBayar },
        '2026-12-01',
        s.meta,
      ),
    );
  }

  it('menyimpan id metode bayar, dan tunai disimpan tanpa kolom metode', () => {
    const s = skenarioContoh();
    expect(catatDengan(s, 'dana').metodeBayar).toBe('dana');
    expect('metodeBayar' in catatDengan(s, 'tunai')).toBe(false);
    expect('metodeBayar' in catatDengan(s, undefined)).toBe(false);
  });

  it('mengubah catatan bisa mengganti metode atau mengembalikannya ke tunai, tanpa memengaruhi jatah', () => {
    const s = skenarioContoh();
    const t = simpan(s.data, berhasil(catatDengan(s, 'dana')));
    const jatahSebelum = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01'));
    const ovo = pastikan(
      ubahPengeluaran(s.data, t.id, { tanggal: '2026-12-01', nominal: 25_000, pos: HARIAN, metodeBayar: 'ovo' }, '2026-12-01', 'w'),
    );
    expect(ovo.metodeBayar).toBe('ovo');
    const tunai = pastikan(ubahPengeluaran(s.data, t.id, { tanggal: '2026-12-01', nominal: 25_000, pos: HARIAN }, '2026-12-01', 'w'));
    expect('metodeBayar' in tunai).toBe(false);
    simpan(s.data, berhasil(tunai));
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01'))).toEqual(jatahSebelum);
  });
});

describe('ubah dan hapus pengeluaran', () => {
  it('ubah nominal menghitung ulang jatah hari berikutnya dan menandai diubahPada', () => {
    const s = skenarioContoh();
    const t = simpan(s.data, belanja(s, 70_000));
    const diubah = simpan(
      s.data,
      ubahPengeluaran(s.data, t.id, { tanggal: '2026-12-01', nominal: 40_000, pos: HARIAN }, '2026-12-02', 'waktu-ubah'),
    );
    expect(diubah.id).toBe(t.id);
    expect(diubah.dibuatPada).toBe(t.dibuatPada);
    expect(diubah.diubahPada).toBe('waktu-ubah');
    expect(s.data.transaksi).toHaveLength(1);
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(49_655);
  });

  it('ubah ke celengan memperhitungkan saldo tanpa nominal lama', () => {
    const s = skenarioContoh();
    const t = simpan(s.data, belanja(s, 150_000, { jenis: 'celengan' }));
    const naik = ubahPengeluaran(s.data, t.id, { tanggal: '2026-12-01', nominal: 200_000, pos: { jenis: 'celengan' } }, '2026-12-01', 'w');
    expect(naik.ok).toBe(true);
    const lewat = ubahPengeluaran(s.data, t.id, { tanggal: '2026-12-01', nominal: 200_001, pos: { jenis: 'celengan' } }, '2026-12-01', 'w');
    expect(lewat.ok).toBe(false);
  });

  it('hapus adalah soft delete: record tetap ada, saldo kembali', () => {
    const s = skenarioContoh();
    const t = simpan(s.data, belanja(s, 70_000));
    const dihapus = simpan(s.data, hapusPengeluaran(s.data, t.id, 'waktu-hapus'));
    expect(dihapus.dihapusPada).toBe('waktu-hapus');
    expect(s.data.transaksi).toHaveLength(1);
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(51_034);

    const lagi = hapusPengeluaran(s.data, t.id, 'waktu-hapus');
    expect(lagi.ok).toBe(false);
    if (!lagi.ok) expect(lagi.kode).toBe('TRANSAKSI_TIDAK_DITEMUKAN');
  });
});
