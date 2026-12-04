import { describe, expect, it } from 'vitest';
import { NOMINAL_MAKS } from '@/lib/anggaran';
import {
  JUMLAH_MAKS,
  apakahCoretan,
  barisBaru,
  coretanBaru,
  coretanKosong,
  hitungCoretan,
  jumlahMaks,
  subtotalBaris,
  ubahHarga,
  ubahJumlah,
  urutkanCoretan,
  type BarisCoretan,
  type Coretan,
} from '@/lib/coretan';
import { teksCoretan } from '@/ui/bagikan';

const nbsp = (s: string) => s.replace(/ /g, ' ');

function metaUrut(waktu = '2026-12-04T10:00:00.000Z') {
  let n = 0;
  return { buatId: () => `id-${++n}`, waktu };
}

function baris(nama: string, harga: number | null, jumlah = 1): BarisCoretan {
  return { id: `b-${nama}`, nama, harga, jumlah };
}

function contoh(isi: Partial<Coretan> = {}): Coretan {
  return {
    ...coretanBaru(metaUrut(), '2026-12-04'),
    judul: 'Belanja pasar',
    baris: [baris('Telur', 28_000, 2), baris('Bawang', 15_000), baris('Cabai', null)],
    ...isi,
  };
}

describe('hitungCoretan', () => {
  it('menjumlahkan harga kali jumlah dan melewati baris tanpa harga', () => {
    expect(hitungCoretan(contoh())).toEqual({ total: 71_000, banyakBarang: 3 });
  });

  it('coretan baru bernilai nol', () => {
    expect(hitungCoretan(coretanBaru(metaUrut(), '2026-12-04'))).toEqual({ total: 0, banyakBarang: 0 });
  });

  it('harga nol tidak dihitung sebagai barang', () => {
    expect(hitungCoretan(contoh({ baris: [baris('Gratis', 0, 3)] }))).toEqual({ total: 0, banyakBarang: 0 });
  });
});

describe('jumlah dan harga', () => {
  it('subtotal satu baris', () => {
    expect(subtotalBaris(baris('Telur', 28_000, 3))).toBe(84_000);
    expect(subtotalBaris(baris('Cabai', null, 3))).toBe(0);
  });

  it('jumlah dibatasi 1 sampai 999 dan dibulatkan ke bawah', () => {
    const b = baris('Telur', 1_000);
    expect(ubahJumlah(b, 0).jumlah).toBe(1);
    expect(ubahJumlah(b, -4).jumlah).toBe(1);
    expect(ubahJumlah(b, 2.7).jumlah).toBe(2);
    expect(ubahJumlah(b, Number.NaN).jumlah).toBe(1);
    expect(ubahJumlah(b, 5_000).jumlah).toBe(JUMLAH_MAKS);
  });

  it('subtotal tidak pernah melewati batas nominal', () => {
    const mahal = NOMINAL_MAKS / 4;
    expect(jumlahMaks(mahal)).toBe(4);
    expect(ubahJumlah(baris('Rumah', mahal), 10).jumlah).toBe(4);
    expect(ubahHarga(baris('Rumah', 1_000, 900), NOMINAL_MAKS).jumlah).toBe(1);
    expect(ubahHarga(baris('Telur', 1_000, 5), 2_000).jumlah).toBe(5);
    expect(ubahHarga(baris('Telur', 1_000, 5), null)).toMatchObject({ harga: null, jumlah: 5 });
  });
});

describe('coretanKosong', () => {
  it('coretan baru kosong, isian apa pun membuatnya tidak kosong', () => {
    const c = coretanBaru(metaUrut(), '2026-12-04');
    expect(coretanKosong(c)).toBe(true);
    expect(coretanKosong({ ...c, judul: '   ' })).toBe(true);
    expect(coretanKosong({ ...c, judul: 'Pasar' })).toBe(false);
    expect(coretanKosong({ ...c, baris: [{ ...barisBaru('x'), nama: 'Telur' }] })).toBe(false);
    expect(coretanKosong({ ...c, baris: [{ ...barisBaru('x'), harga: 5_000 }] })).toBe(false);
  });
});

describe('urutkanCoretan', () => {
  it('yang terakhir diubah di atas', () => {
    const lama = contoh({ id: 'lama', diubahPada: '2026-12-01T00:00:00.000Z' });
    const baru = contoh({ id: 'baru', diubahPada: '2026-12-04T00:00:00.000Z' });
    expect(urutkanCoretan([lama, baru]).map((c) => c.id)).toEqual(['baru', 'lama']);
  });
});

describe('apakahCoretan', () => {
  it('menerima coretan yang valid', () => {
    expect(apakahCoretan(contoh())).toBe(true);
    expect(apakahCoretan(coretanBaru(metaUrut(), '2026-12-04'))).toBe(true);
  });

  it('menolak record rusak', () => {
    expect(apakahCoretan(null)).toBe(false);
    expect(apakahCoretan({ ...contoh(), tanggal: '4 Des' })).toBe(false);
    expect(apakahCoretan({ ...contoh(), baris: [baris('Telur', 1.5)] })).toBe(false);
    expect(apakahCoretan({ ...contoh(), baris: [baris('Telur', 1_000, 0)] })).toBe(false);
    expect(apakahCoretan({ ...contoh(), baris: [baris('Rumah', NOMINAL_MAKS, 2)] })).toBe(false);
    expect(apakahCoretan({ ...contoh(), baris: 'telur' })).toBe(false);
  });
});

describe('teksCoretan', () => {
  it('berisi judul, tanggal, rincian dengan jumlah, dan total', () => {
    const teks = nbsp(teksCoretan(contoh(), '2026-12-04'));
    expect(teks).toContain('*Belanja pasar*\nJumat, 4 Desember');
    expect(teks).toContain('• Telur (2 × Rp 28.000): Rp 56.000');
    expect(teks).toContain('• Bawang: Rp 15.000');
    expect(teks).not.toContain('Cabai');
    expect(teks).toContain('*Total: Rp 71.000*');
    expect(teks).toContain('https://uangharian.vercel.app');
  });

  it('memakai judul dan nama cadangan bila kosong', () => {
    const teks = nbsp(teksCoretan(contoh({ judul: ' ', baris: [baris('', 71_000)] }), '2026-12-04'));
    expect(teks).toContain('*Coretan belanja*');
    expect(teks).toContain('• Tanpa nama: Rp 71.000');
  });

  it('tanpa barang berharga menulis belum ada rincian', () => {
    const teks = teksCoretan(contoh({ baris: [baris('Cabai', null)] }), '2026-12-04');
    expect(teks).toContain('Belum ada rincian.');
    expect(teks).not.toContain('Total');
  });
});
