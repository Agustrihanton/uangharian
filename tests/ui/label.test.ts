import { describe, expect, it } from 'vitest';
import type { Transaksi } from '@/lib/anggaran';
import { CATATAN_BAWAAN, ilustrasiCatatan, saranCatatan } from '@/ui/label';

let n = 0;
function belanja(catatan: string | undefined, dibuatPada: string, ubah: Partial<Transaksi> = {}): Transaksi {
  n += 1;
  return {
    id: `t-${n}`,
    periodeId: 'p-1',
    tanggal: dibuatPada.slice(0, 10),
    dibuatPada,
    jenis: 'pengeluaran',
    nominal: 10_000,
    pos: { jenis: 'harian' },
    ...(catatan === undefined ? {} : { catatan }),
    ...ubah,
  } as Transaksi;
}

describe('saran catatan belanja', () => {
  it('memakai pilihan bawaan bila belum ada catatan', () => {
    expect(saranCatatan([])).toEqual([...CATATAN_BAWAAN]);
  });

  it('menaruh catatan terbaru di depan tanpa dobel, paling banyak tiga', () => {
    const transaksi = [
      belanja('Susu', '2026-12-01T08:00:00.000Z'),
      belanja('Bakso', '2026-12-02T08:00:00.000Z'),
      belanja('jajan', '2026-12-03T08:00:00.000Z'),
      belanja('bakso', '2026-12-04T08:00:00.000Z'),
      belanja('Roti', '2026-12-05T08:00:00.000Z'),
      belanja(undefined, '2026-12-06T08:00:00.000Z'),
    ];
    const saran = saranCatatan(transaksi);
    expect(saran.slice(0, 3)).toEqual(['Roti', 'bakso', 'jajan']);
    // "Jajan" bawaan tidak muncul lagi karena sudah ada "jajan".
    expect(saran.filter((s) => s.toLowerCase() === 'jajan')).toHaveLength(1);
    expect(saran).toHaveLength(7);
  });

  it('mengabaikan catatan yang sudah dihapus', () => {
    const saran = saranCatatan([belanja('Martabak', '2026-12-01T08:00:00.000Z', { dihapusPada: '2026-12-01T09:00:00.000Z' })]);
    expect(saran).not.toContain('Martabak');
  });
});

describe('ilustrasiCatatan', () => {
  it('memberi ilustrasi untuk setiap pilihan cepat bawaan, tanpa peduli huruf besar dan spasi', () => {
    for (const teks of CATATAN_BAWAAN) expect(ilustrasiCatatan(teks)).not.toBeNull();
    expect(ilustrasiCatatan('  sayur DAN lauk ')).toBe('sayur');
  });

  it('tidak memberi ilustrasi untuk catatan buatan pengguna', () => {
    expect(ilustrasiCatatan('Martabak')).toBeNull();
  });
});
