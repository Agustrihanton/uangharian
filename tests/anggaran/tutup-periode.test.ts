import { describe, expect, it } from 'vitest';
import {
  CATATAN_SISA_PERIODE,
  catatPengeluaran,
  hitungJatahHari,
  perluTutupPeriode,
  ringkasanTutupPeriode,
  saldoAmplop,
  saldoCelengan,
  saldoHarian,
  salinSusunan,
  tutupPeriode,
  type InputPeriode,
  type Pos,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

/** Pos harian sisa 480.000, jajan anak utuh 220.000, jajan ibu sisa 200.000. */
function skenarioAkhirBulan(): Skenario {
  const s = skenarioContoh();
  const catat = (nominal: number, pos: Pos) =>
    simpan(
      s.data,
      catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal: '2026-12-10', nominal, pos }, '2026-12-10', s.meta),
    );
  catat(1_000_000, { jenis: 'harian' });
  catat(100_000, { jenis: 'amplop', amplopId: s.periode.amplop[1]!.id });
  return s;
}

function inputBaru(s: Skenario, ubah: Partial<InputPeriode> = {}): InputPeriode {
  return {
    ...salinSusunan(s.periode),
    mulai: '2026-12-31',
    gajianBerikutnya: '2027-01-31',
    uangMasuk: 3_000_000,
    ...ubah,
  };
}

describe('tutupPeriode', () => {
  it('ringkasan menampilkan sisa pos harian dan sisa tiap amplop', () => {
    const s = skenarioAkhirBulan();
    const ringkasan = ringkasanTutupPeriode(s.data, s.periode, '2026-12-31');
    expect(ringkasan.bisaDitutup).toBe(true);
    expect(ringkasan.sisaHarian).toBe(480_000);
    expect(ringkasan.amplop.map((a) => a.sisa)).toEqual([220_000, 200_000]);
    expect(ringkasan).toMatchObject({ kekurangan: 0, hasilHemat: 0, diambil: 0, kurangDibawa: 0 });
    expect(perluTutupPeriode(s.periode, '2026-12-30')).toBe(false);
  });

  it('celengin sebagian: sisa uang harian ke uang harian baru, sisa amplop ke amplop yang sama', () => {
    const s = skenarioAkhirBulan();
    const [jajanAnak, jajanIbu] = s.periode.amplop;
    const hasil = pastikan(
      tutupPeriode(
        s.data,
        s.periode.id,
        { harianDicelengin: 200_000, amplopDicelengin: { [jajanIbu!.id]: 200_000 } },
        inputBaru(s),
        '2026-12-31',
        s.meta,
      ),
    );

    expect(hasil.periodeLama.status).toBe('ditutup');
    expect(hasil.periodeLama.ditutupPada).toBe(s.meta.waktu);
    expect(hasil.periodeBaru.status).toBe('aktif');
    expect(hasil.alokasiBaru.jumlahHari).toBe(31);
    expect(hasil.alokasiBaru.rincianAmplop[0]!.jumlahHari).toBe(22);
    expect(hasil.alokasiBaru.posHarian).toBe(1_480_000);

    const [catatTutup, sisaDibawa, bawaan] = hasil.transaksi;
    expect(catatTutup).toMatchObject({
      jenis: 'tutup-periode',
      periodeId: s.periode.id,
      tanggal: '2026-12-30',
      harianDicelengin: 200_000,
      harianDibawa: 280_000,
      amplop: [
        { amplopId: jajanAnak!.id, dicelengin: 0, dibawa: 220_000 },
        { amplopId: jajanIbu!.id, dicelengin: 200_000, dibawa: 0 },
      ],
      diambil: 0,
      kurangDibawa: 0,
    });
    expect(sisaDibawa).toMatchObject({
      jenis: 'uang-masuk',
      periodeId: hasil.periodeBaru.id,
      tanggal: '2026-12-31',
      nominal: 280_000,
      tujuan: 'harian',
      catatan: CATATAN_SISA_PERIODE,
    });
    expect(bawaan).toMatchObject({
      jenis: 'bawaan-periode',
      periodeId: hasil.periodeBaru.id,
      tanggal: '2026-12-31',
      kurangHarian: 0,
      amplop: [{ amplopId: hasil.periodeBaru.amplop[0]!.id, nominal: 220_000 }],
    });

    const periode = [hasil.periodeLama, hasil.periodeBaru];
    const transaksi = [...s.data.transaksi, ...hasil.transaksi];
    expect(saldoHarian(hasil.periodeLama, transaksi)).toBe(0);
    expect(saldoAmplop(hasil.periodeLama, transaksi).map((a) => a.sisa)).toEqual([0, 0]);
    expect(saldoAmplop(hasil.periodeBaru, transaksi).map((a) => a.sisa)).toEqual([440_000, 300_000]);
    // 200.000 nabung lama + 200.000 harian + 200.000 amplop + 200.000 nabung periode baru.
    expect(saldoCelengan(periode, transaksi).belumDitransfer).toBe(800_000);
    // (1.480.000 + 280.000) / 31 hari.
    expect(pastikan(hitungJatahHari(hasil.periodeBaru, transaksi, '2026-12-31')).jatah).toBe(56_774);
  });

  it('tanpa sisa tidak membuat uang masuk di periode baru', () => {
    const s = skenarioAkhirBulan();
    const [jajanAnak, jajanIbu] = s.periode.amplop;
    const hasil = pastikan(
      tutupPeriode(
        s.data,
        s.periode.id,
        { harianDicelengin: 480_000, amplopDicelengin: { [jajanAnak!.id]: 220_000, [jajanIbu!.id]: 200_000 } },
        inputBaru(s),
        '2026-12-31',
        s.meta,
      ),
    );
    expect(hasil.transaksi.map((t) => t.jenis)).toEqual(['tutup-periode', 'bawaan-periode']);
    expect(hasil.transaksi[1]).toMatchObject({ kurangHarian: 0, amplop: [] });
  });

  it('menolak sebelum tanggal gajian, celengin melebihi sisa, dan periode baru yang bertumpuk', () => {
    const s = skenarioAkhirBulan();
    const pilihan = { harianDicelengin: 0, amplopDicelengin: {} };

    const terlaluCepat = tutupPeriode(s.data, s.periode.id, pilihan, inputBaru(s), '2026-12-30', s.meta);
    expect(terlaluCepat.ok).toBe(false);
    if (!terlaluCepat.ok) expect(terlaluCepat.kode).toBe('PERIODE_BELUM_BERAKHIR');

    const kebanyakan = tutupPeriode(
      s.data,
      s.periode.id,
      { harianDicelengin: 480_001, amplopDicelengin: {} },
      inputBaru(s),
      '2026-12-31',
      s.meta,
    );
    expect(kebanyakan.ok).toBe(false);
    if (!kebanyakan.ok) expect(kebanyakan.kode).toBe('NOMINAL_TIDAK_VALID');

    const bertumpuk = tutupPeriode(s.data, s.periode.id, pilihan, inputBaru(s, { mulai: '2026-12-30' }), '2026-12-31', s.meta);
    expect(bertumpuk.ok).toBe(false);
    if (!bertumpuk.ok) expect(bertumpuk.kode).toBe('PERIODE_BERTUMPUK');

    const alokasiLebih = tutupPeriode(s.data, s.periode.id, pilihan, inputBaru(s, { uangMasuk: 1_000_000 }), '2026-12-31', s.meta);
    expect(alokasiLebih.ok).toBe(false);
    if (!alokasiLebih.ok) expect(alokasiLebih.kode).toBe('ALOKASI_MELEBIHI');
  });

  it('sisa pos harian minus tidak bisa dicelengin dan dibawa sebagai pengurang uang harian baru', () => {
    const s = skenarioContoh();
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-10', nominal: 1_600_000, pos: { jenis: 'harian' } },
        '2026-12-10',
        s.meta,
      ),
    );
    const hasil = pastikan(
      tutupPeriode(s.data, s.periode.id, { harianDicelengin: 0, amplopDicelengin: {} }, inputBaru(s), '2026-12-31', s.meta),
    );
    // Belum ada hasil hemat, jadi kekurangan 120.000 dibawa utuh. Amplop yang utuh pindah ke amplopnya.
    expect(hasil.transaksi.map((t) => t.jenis)).toEqual(['tutup-periode', 'bawaan-periode']);
    expect(hasil.transaksi[0]).toMatchObject({ harianDicelengin: 0, harianDibawa: 0, diambil: 0, kurangDibawa: 120_000 });
    expect(hasil.transaksi[1]).toMatchObject({ kurangHarian: 120_000 });
    const melebihi = tutupPeriode(
      s.data,
      s.periode.id,
      { harianDicelengin: 1, amplopDicelengin: {} },
      inputBaru(s),
      '2026-12-31',
      s.meta,
    );
    expect(melebihi.ok ? null : melebihi.kode).toBe('NOMINAL_TIDAK_VALID');
  });
});
