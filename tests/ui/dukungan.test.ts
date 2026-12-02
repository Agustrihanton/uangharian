import { describe, expect, it } from 'vitest';
import type { Transaksi } from '@/lib/anggaran';
import { jumlahTutupHari, perluAjakanDukungan, TUTUP_HARI_SEBELUM_AJAKAN, URL_DUKUNGAN } from '@/ui/dukungan';

function tutup(tanggal: string, dihapusPada?: string): Transaksi {
  return {
    id: `t-${tanggal}`,
    periodeId: 'p1',
    tanggal,
    dibuatPada: `${tanggal}T21:00:00.000Z`,
    jenis: 'tutup-hari',
    pilihan: 'celengin',
    nominalDicelengin: 10_000,
    ...(dihapusPada ? { dihapusPada } : {}),
  };
}

const belanja: Transaksi = {
  id: 'b1',
  periodeId: 'p1',
  tanggal: '2026-12-01',
  dibuatPada: '2026-12-01T10:00:00.000Z',
  jenis: 'pengeluaran',
  nominal: 50_000,
  pos: { jenis: 'harian' },
};

describe('tautan traktir cendol', () => {
  it('memakai halaman Trakteer yang sama dengan Lociverse dan Cilomatika', () => {
    expect(URL_DUKUNGAN).toBe('https://teer.id/lintangmap');
  });

  it('hanya menghitung tutup hari yang belum dibuka lagi', () => {
    const t = [tutup('2026-12-01'), tutup('2026-12-02', '2026-12-02T22:00:00.000Z'), belanja, tutup('2026-12-03')];
    expect(jumlahTutupHari(t)).toBe(2);
  });

  it('pesan terima kasih muncul mulai tutup hari ke-3 dan hanya sekali', () => {
    expect(TUTUP_HARI_SEBELUM_AJAKAN).toBe(3);
    const dua = [tutup('2026-12-01'), tutup('2026-12-02')];
    const tiga = [...dua, tutup('2026-12-03')];
    expect(perluAjakanDukungan(dua, false)).toBe(false);
    expect(perluAjakanDukungan(tiga, false)).toBe(true);
    expect(perluAjakanDukungan(tiga, true)).toBe(false);
  });
});
