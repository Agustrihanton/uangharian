import { describe, expect, it } from 'vitest';
import {
  catatPengeluaran,
  catatUangMasuk,
  hapusPengeluaran,
  hitungJatahHari,
  rekapPeriode,
  tutupHari,
  type Pos,
} from '@/lib/anggaran';
import { buatMeta, pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

const HARIAN: Pos = { jenis: 'harian' };
let nomor = 0;

function belanja(s: Skenario, tanggal: string, nominal: number, pos: Pos = HARIAN, waktu = `${tanggal}T01:00:00.000Z`) {
  return simpan(
    s.data,
    catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos }, '2026-12-07', buatMeta(waktu, `b${++nomor}`)),
  );
}

describe('rekapPeriode', () => {
  it('memuat setiap hari dari hari pertama sampai hari ini, terbaru di atas, termasuk hari tanpa catatan', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 70_000);
    belanja(s, '2026-12-03', 20_000);

    const r = rekapPeriode(s.periode, s.data.transaksi, '2026-12-07');
    expect(r.hari.map((h) => h.tanggal)).toEqual([
      '2026-12-07',
      '2026-12-06',
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ]);
    const pertama = r.hari.at(-1)!;
    expect(pertama.hariKe).toBe(1);
    expect(pertama.belanja).toBe(70_000);
    expect(pertama.catatan).toHaveLength(1);
    // Jatah hari pertama tetap angka yang dikunci saat itu (contoh brief).
    expect(pertama.jatah.jatah).toBe(49_333);
    expect(pertama.jatah.sisaJatah).toBe(-20_667);
    expect(r.hari.find((h) => h.tanggal === '2026-12-02')!.catatan).toEqual([]);
  });

  it('menjumlah belanja per pos dan uang masuk, tanpa catatan yang dihapus', () => {
    const s = skenarioContoh();
    const amplop: Pos = { jenis: 'amplop', amplopId: s.periode.amplop[0]!.id };
    belanja(s, '2026-12-01', 30_000);
    belanja(s, '2026-12-02', 10_000, amplop);
    belanja(s, '2026-12-02', 5_000, { jenis: 'celengan' });
    const salah = belanja(s, '2026-12-02', 99_000);
    simpan(s.data, hapusPengeluaran(s.data, salah.id, '2026-12-02T09:00:00.000Z'));
    simpan(
      s.data,
      catatUangMasuk(s.data, { periodeId: s.periode.id, tanggal: '2026-12-02', nominal: 50_000, tujuan: 'harian' }, '2026-12-02', s.meta),
    );

    const r = rekapPeriode(s.periode, s.data.transaksi, '2026-12-02');
    expect(r.belanja).toEqual({ total: 45_000, harian: 30_000, amplop: 10_000, celengan: 5_000 });
    expect(r.uangMasuk).toBe(50_000);
    const hari2 = r.hari[0]!;
    expect(hari2.belanja).toBe(15_000);
    expect(hari2.uangMasuk).toBe(50_000);
    expect(hari2.catatan.map((t) => t.id)).not.toContain(salah.id);
  });

  it('mengurutkan catatan satu hari dari yang terbaru', () => {
    const s = skenarioContoh();
    const pagi = belanja(s, '2026-12-01', 10_000, HARIAN, '2026-12-01T01:00:00.000Z');
    const sore = belanja(s, '2026-12-01', 15_000, HARIAN, '2026-12-01T09:00:00.000Z');
    const r = rekapPeriode(s.periode, s.data.transaksi, '2026-12-01');
    expect(r.hari[0]!.catatan.map((t) => t.id)).toEqual([sore.id, pagi.id]);
  });

  it('berhenti di akhir periode, dan kosong bila periode belum mulai', () => {
    const s = skenarioContoh();
    expect(rekapPeriode(s.periode, s.data.transaksi, '2027-01-05').hari).toHaveLength(30);
    expect(rekapPeriode(s.periode, s.data.transaksi, '2026-12-30').hari[0]!.tanggal).toBe('2026-12-30');
    expect(rekapPeriode(s.periode, s.data.transaksi, '2026-11-28').hari).toEqual([]);
  });

  it('jatah tiap hari sama dengan hitungJatahHari', () => {
    const s = skenarioContoh();
    const amplop: Pos = { jenis: 'amplop', amplopId: s.periode.amplop[0]!.id };
    // Kekurangan periode lalu mengurangi pos harian awal (BRIEF P13).
    s.data.transaksi.push({
      id: 'bawaan',
      jenis: 'bawaan-periode',
      periodeId: s.periode.id,
      tanggal: s.periode.mulai,
      dibuatPada: '2026-12-01T00:00:00.000Z',
      kurangHarian: 40_000,
      amplop: [],
    });
    belanja(s, '2026-12-01', 20_000);
    simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'celengin' }, '2026-12-01', s.meta));
    belanja(s, '2026-12-02', 90_000);
    belanja(s, '2026-12-02', 15_000, amplop);
    simpan(
      s.data,
      catatUangMasuk(s.data, { periodeId: s.periode.id, tanggal: '2026-12-03', nominal: 75_000, tujuan: 'harian' }, '2026-12-03', s.meta),
    );
    belanja(s, '2026-12-03', 30_000, { jenis: 'celengan' });
    belanja(s, '2026-12-05', 1_500_000);
    belanja(s, '2026-12-06', 5_000);

    const r = rekapPeriode(s.periode, s.data.transaksi, '2026-12-06');
    expect(r.hari).toHaveLength(6);
    for (const h of r.hari) {
      const j = pastikan(hitungJatahHari(s.periode, s.data.transaksi, h.tanggal));
      expect(h.jatah, h.tanggal).toEqual({
        jatah: j.jatah,
        sisaJatah: j.sisaJatah,
        saldoHabis: j.saldoHabis,
        ditutup: j.tutupHari !== null,
        dicelengin: j.tutupHari?.nominalDicelengin ?? 0,
      });
    }
    expect(r.hari[0]!.jatah.saldoHabis).toBe(true);
    expect(r.hari.at(-1)!.jatah.dicelengin).toBeGreaterThan(0);
  });

  it('hanya memuat catatan periode itu', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 10_000);
    s.data.transaksi.push({ ...s.data.transaksi[0]!, id: 'lain', periodeId: 'periode-lain' });
    const r = rekapPeriode(s.periode, s.data.transaksi, '2026-12-01');
    expect(r.belanja.total).toBe(10_000);
    expect(r.hari[0]!.catatan).toHaveLength(1);
  });
});
