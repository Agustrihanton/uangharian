import { describe, expect, it } from 'vitest';
import { catatPengeluaran } from '@/lib/anggaran';
import { tautanWhatsApp, teksRingkasanHari } from '@/ui/bagikan';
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
