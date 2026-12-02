import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { batalTutupHari, catatPengeluaran, tutupHari, type Transaksi } from '@/lib/anggaran';
import {
  PENGATURAN_BAWAAN,
  ambilPengaturan,
  ambilPeriode,
  hapusSemuaData,
  muatData,
  periodeAktif,
  semuaPeriode,
  simpanData,
  simpanPeriode,
  simpanTransaksi,
  siapkanPenyimpanan,
  transaksiUntukPeriode,
  tutupDb,
  ubahPengaturan,
} from '@/lib/db';
import { pastikan, skenarioContoh } from '../helpers/anggaran';
import { buatFakeIndexedDb } from '../helpers/fake-indexeddb';

beforeEach(async () => {
  await tutupDb();
  vi.stubGlobal('indexedDB', buatFakeIndexedDb());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('repository periode dan transaksi', () => {
  it('menyimpan lalu memuat periode dan transaksi', async () => {
    const { data, periode, meta } = skenarioContoh();
    await simpanPeriode(periode);
    const t = pastikan(
      catatPengeluaran(
        data,
        { periodeId: periode.id, tanggal: '2026-12-01', nominal: 70_000, pos: { jenis: 'harian' } },
        '2026-12-01',
        meta,
      ),
    );
    await simpanTransaksi(t);

    expect(await ambilPeriode(periode.id)).toEqual(periode);
    expect(await ambilPeriode('tidak-ada')).toBeNull();
    expect(await periodeAktif()).toEqual(periode);
    expect(await muatData()).toEqual({ periode: [periode], transaksi: [t] });
  });

  it('mengambil transaksi per periode lewat index, termasuk yang di-soft delete', async () => {
    const { periode } = skenarioContoh();
    const dasar = { tanggal: '2026-12-01', dibuatPada: 'w', jenis: 'transfer-bank', nominal: 1 } as const;
    const milik: Transaksi = { ...dasar, id: 't1', periodeId: periode.id };
    const dihapus: Transaksi = { ...dasar, id: 't2', periodeId: periode.id, dihapusPada: 'w2' };
    const lain: Transaksi = { ...dasar, id: 't3', periodeId: 'periode-lain' };
    await simpanData({ periode: [periode], transaksi: [milik, dihapus, lain] });

    expect(await transaksiUntukPeriode(periode.id)).toEqual([milik, dihapus]);
  });

  it('simpanData atomik: bila satu record gagal, tidak ada yang tersimpan', async () => {
    const { periode } = skenarioContoh();
    const rusak = { jenis: 'pengeluaran' } as unknown as Transaksi;
    await expect(simpanData({ periode: [periode], transaksi: [rusak] })).rejects.toThrow();
    expect(await semuaPeriode()).toEqual([]);
  });

  it('hapusSemuaData mengosongkan periode, transaksi, dan pengaturan', async () => {
    const { periode } = skenarioContoh();
    const t: Transaksi = {
      id: 't1',
      periodeId: periode.id,
      tanggal: '2026-12-01',
      dibuatPada: 'w',
      jenis: 'transfer-bank',
      nominal: 1,
    };
    await simpanData({ periode: [periode], transaksi: [t] });
    await ubahPengaturan({ jamPengingat: '20:00', backupTerakhir: '2026-12-01' });

    await hapusSemuaData();

    expect(await muatData()).toEqual({ periode: [], transaksi: [] });
    expect(await ambilPengaturan()).toEqual(PENGATURAN_BAWAAN);
  });

  it('tutup hari yang dibuka lagi lalu ditutup ulang tersimpan sebagai satu record aktif', async () => {
    const { periode, meta } = skenarioContoh();
    await simpanPeriode(periode);
    const input = { periodeId: periode.id, tanggal: '2026-12-01', pilihan: 'celengin' } as const;
    const awal = pastikan(tutupHari({ periode: [periode], transaksi: [] }, input, '2026-12-01', meta));
    await simpanTransaksi(awal);

    const batal = pastikan(batalTutupHari(await muatData(), { periodeId: periode.id, tanggal: '2026-12-01' }, '2026-12-01', 'w-batal'));
    await simpanTransaksi(batal);
    const sesudahBatal = await muatData();
    expect(sesudahBatal.transaksi).toEqual([{ ...awal, dihapusPada: 'w-batal' }]);

    const ulang = pastikan(tutupHari(sesudahBatal, input, '2026-12-01', meta));
    expect(ulang.id).toBe(awal.id);
    await simpanTransaksi(ulang);
    const akhir = await muatData();
    expect(akhir.transaksi).toHaveLength(1);
    expect(akhir.transaksi[0]).toEqual(ulang);
    expect('dihapusPada' in akhir.transaksi[0]!).toBe(false);
  });

  it('simpan ulang dengan id sama menimpa record', async () => {
    const { periode } = skenarioContoh();
    await simpanPeriode(periode);
    await simpanPeriode({ ...periode, status: 'ditutup' });
    const semua = await semuaPeriode();
    expect(semua).toHaveLength(1);
    expect(semua[0]!.status).toBe('ditutup');
    expect(await periodeAktif()).toBeNull();
  });
});

describe('pengaturan', () => {
  it('memberi nilai bawaan lalu menyimpan perubahan', async () => {
    expect(await ambilPengaturan()).toEqual(PENGATURAN_BAWAAN);
    await ubahPengaturan({ jamPengingat: '20:30', backupTerakhir: '2026-12-01' });
    expect(await ambilPengaturan()).toEqual({
      ...PENGATURAN_BAWAAN,
      jamPengingat: '20:30',
      backupTerakhir: '2026-12-01',
    });
  });
});

describe('siapkanPenyimpanan', () => {
  it('aman bila navigator.storage tidak ada dan tetap mencatat mulai pakai', async () => {
    vi.stubGlobal('navigator', {});
    expect(await siapkanPenyimpanan('2026-12-01')).toBe(false);
    expect((await ambilPengaturan()).mulaiPakai).toBe('2026-12-01');

    await siapkanPenyimpanan('2026-12-05');
    expect((await ambilPengaturan()).mulaiPakai).toBe('2026-12-01');
  });

  it('meminta persist hanya sekali', async () => {
    const persist = vi.fn().mockResolvedValue(false);
    const persisted = vi.fn().mockResolvedValue(false);
    vi.stubGlobal('navigator', { storage: { persist, persisted } });

    expect(await siapkanPenyimpanan('2026-12-01')).toBe(false);
    expect(await siapkanPenyimpanan('2026-12-02')).toBe(false);
    expect(persist).toHaveBeenCalledTimes(1);
    expect((await ambilPengaturan()).persistDiminta).toBe(true);
  });

  it('tidak meminta lagi bila sudah persisten', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('navigator', { storage: { persist, persisted: vi.fn().mockResolvedValue(true) } });
    expect(await siapkanPenyimpanan('2026-12-01')).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });
});
