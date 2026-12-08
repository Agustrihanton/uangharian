import { describe, expect, it } from 'vitest';
import { catatPengeluaran, catatUangMasuk } from '@/lib/anggaran';
import { tautanWhatsApp, teksRekapPeriode, teksRingkasanHari } from '@/ui/bagikan';
import { simpan, skenarioContoh } from '../helpers/anggaran';

const nbsp = (s: string) => s.replace(/ /g, ' ');

describe('teksRingkasanHari', () => {
  it('berisi daftar belanja, total, sisa jatah, dan sisa uang harian', () => {
    const s = skenarioContoh();
    const anak = s.periode.amplop[0]!;
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 20_000, pos: { jenis: 'harian' }, catatan: 'Sayur dan tempe' },
        '2026-12-01',
        s.meta,
      ),
    );
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 10_000, pos: { jenis: 'amplop', amplopId: anak.id }, catatan: 'Uang saku' },
        '2026-12-01',
        s.meta,
      ),
    );
    const teks = nbsp(teksRingkasanHari(s.periode, s.data.transaksi, '2026-12-01', '2026-12-01'));
    expect(teks).toContain('*Belanja Selasa, 1 Desember*');
    expect(teks).toContain('• Sayur dan tempe: Rp 20.000');
    expect(teks).toContain('• Uang saku: Rp 10.000 (Jajan anak)');
    expect(teks).toContain('*Total: Rp 30.000*');
    expect(teks).toContain('Jatah hari ini: Rp 49.333');
    expect(teks).toContain('Sisa jatah: Rp 29.333');
    expect(teks).toContain('Uang harian tersisa Rp 1.460.000 untuk 30 hari sampai gajian');
    expect(teks).toContain('https://uangharian.vercel.app');
  });

  it('hari yang sudah lewat memakai jatah hari itu tanpa sisa uang sampai gajian', () => {
    const s = skenarioContoh();
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 20_000, pos: { jenis: 'harian' }, catatan: 'Sayur dan tempe' },
        '2026-12-01',
        s.meta,
      ),
    );
    const teks = nbsp(teksRingkasanHari(s.periode, s.data.transaksi, '2026-12-01', '2026-12-03'));
    expect(teks).toContain('*Belanja Selasa, 1 Desember*');
    expect(teks).toContain('*Total: Rp 20.000*');
    expect(teks).toContain('Jatah hari itu: Rp 49.333');
    expect(teks).toContain('Sisa jatah: Rp 29.333');
    expect(teks).not.toContain('sampai gajian');
  });

  it('memberi tahu bila belum ada belanja, dan tautan WhatsApp meng-encode teks', () => {
    const s = skenarioContoh();
    const teks = teksRingkasanHari(s.periode, s.data.transaksi, '2026-12-01', '2026-12-01');
    expect(teks).toContain('Belum ada belanja.');
    const tautan = tautanWhatsApp('Belanja & sisa\nbaris dua');
    expect(tautan).toBe('https://wa.me/?text=Belanja%20%26%20sisa%0Abaris%20dua');
  });
});

describe('teksRekapPeriode', () => {
  function skenarioRekap() {
    const s = skenarioContoh();
    const anak = s.periode.amplop[0]!;
    const belanja = (tanggal: string, nominal: number, catatan: string, amplop = false) =>
      simpan(
        s.data,
        catatPengeluaran(
          s.data,
          { periodeId: s.periode.id, tanggal, nominal, pos: amplop ? { jenis: 'amplop', amplopId: anak.id } : { jenis: 'harian' }, catatan },
          tanggal,
          s.meta,
        ),
      );
    belanja('2026-12-01', 20_000, 'Sayur dan tempe');
    belanja('2026-12-01', 10_000, 'Uang saku', true);
    belanja('2026-12-03', 15_000, 'Galon');
    simpan(s.data, catatUangMasuk(s.data, { periodeId: s.periode.id, tanggal: '2026-12-03', nominal: 50_000, tujuan: 'harian' }, '2026-12-03', s.meta));
    return s;
  }

  it('berisi total, rincian, dan belanja tiap hari yang ada catatannya, urut dari hari pertama', () => {
    const s = skenarioRekap();
    const teks = nbsp(teksRekapPeriode(s.periode, s.data.transaksi, '2026-12-04'));
    expect(teks).toContain('*Rekap belanja 1 Des sampai 30 Des*');
    expect(teks).toContain('*Total belanja: Rp 45.000*');
    expect(teks).toContain('Dari uang harian: Rp 35.000');
    expect(teks).toContain('Dari amplop: Rp 10.000');
    expect(teks).not.toContain('Dari celengan');
    expect(teks).toContain('Uang masuk tambahan: +Rp 50.000');
    expect(teks).toContain('*Selasa, 1 Desember: Rp 30.000*\n• Sayur dan tempe: Rp 20.000\n• Uang saku: Rp 10.000 (Jajan anak)');
    expect(teks).toContain('*Kamis, 3 Desember: Rp 15.000*\n• Galon: Rp 15.000\nUang masuk: +Rp 50.000');
    expect(teks.indexOf('1 Desember')).toBeLessThan(teks.indexOf('3 Desember'));
    expect(teks).not.toContain('2 Desember');
    expect(teks).toContain('Uang harian tersisa Rp 1.495.000 untuk 27 hari sampai gajian');
    expect(teks).toContain('https://uangharian.vercel.app');
  });

  it('periode yang sudah ditutup tidak menyebut sisa sampai gajian, dan periode kosong memberi tahu', () => {
    const s = skenarioRekap();
    const ditutup = { ...s.periode, status: 'ditutup' as const };
    expect(teksRekapPeriode(ditutup, s.data.transaksi, '2026-12-04')).not.toContain('sampai gajian');
    const kosong = skenarioContoh();
    expect(teksRekapPeriode(kosong.periode, kosong.data.transaksi, '2026-12-01')).toContain('Belum ada catatan.');
  });
});
