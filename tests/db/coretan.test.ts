import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { coretanBaru, type Coretan } from '@/lib/coretan';
import {
  hapusCoretan,
  muatData,
  semuaCoretan,
  simpanCoretan,
  simpanPeriode,
  tutupDb,
  tutupDbCoretan,
} from '@/lib/db';
import { skenarioContoh } from '../helpers/anggaran';
import { buatFakeIndexedDb } from '../helpers/fake-indexeddb';

beforeEach(async () => {
  await tutupDb();
  await tutupDbCoretan();
  vi.stubGlobal('indexedDB', buatFakeIndexedDb());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function coretan(id: string, diubahPada: string): Coretan {
  let n = 0;
  return {
    ...coretanBaru({ buatId: () => `${id}-${++n}`, waktu: diubahPada }, '2026-12-04'),
    id,
    judul: `Coretan ${id}`,
    baris: [{ id: `${id}-b`, nama: 'Telur', harga: 28_000, jumlah: 2 }],
  };
}

describe('repository coretan', () => {
  it('menyimpan, menimpa, dan menghapus coretan', async () => {
    const a = coretan('a', '2026-12-04T09:00:00.000Z');
    const b = coretan('b', '2026-12-04T10:00:00.000Z');
    await simpanCoretan(a);
    await simpanCoretan(b);
    expect(await semuaCoretan()).toEqual([b, a]);

    const aBaru = { ...a, judul: 'Pasar pagi', diubahPada: '2026-12-04T11:00:00.000Z' };
    await simpanCoretan(aBaru);
    expect(await semuaCoretan()).toEqual([aBaru, b]);

    await hapusCoretan('b');
    await hapusCoretan('tidak-ada');
    expect(await semuaCoretan()).toEqual([aBaru]);
  });

  it('terpisah dari data utama', async () => {
    const { periode } = skenarioContoh();
    await simpanPeriode(periode);
    await simpanCoretan(coretan('a', '2026-12-04T09:00:00.000Z'));

    expect(await muatData()).toEqual({ periode: [periode], transaksi: [] });
    expect(await semuaCoretan()).toHaveLength(1);
  });

  it('melewati record yang rusak', async () => {
    const baik = coretan('a', '2026-12-04T09:00:00.000Z');
    await simpanCoretan(baik);
    await simpanCoretan({ ...baik, id: 'rusak', tanggal: 'kemarin' } as Coretan);
    expect(await semuaCoretan()).toEqual([baik]);
  });
});
