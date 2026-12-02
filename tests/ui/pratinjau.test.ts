import { describe, expect, it } from 'vitest';
import {
  catatPengeluaran,
  formatRupiah,
  ringkasanTutupPeriode,
  salinSusunan,
  tandaiTransfer,
  tutupHari,
  tutupPeriode,
  type InputPeriode,
  type Pos,
  type Tanggal,
} from '@/lib/anggaran';
import { riwayatCelengan } from '@/ui/label';
import { pratinjauTutupPeriode, pratinjauUbahPeriode, teksKekurangan } from '@/ui/pratinjau';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

const GAJIAN = '2026-12-31';

function belanja(s: Skenario, tanggal: Tanggal, nominal: number, pos: Pos = { jenis: 'harian' }): void {
  simpan(s.data, catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos }, tanggal, s.meta));
}

function inputBaru(s: Skenario, ubah: Partial<InputPeriode> = {}): InputPeriode {
  return { ...salinSusunan(s.periode), mulai: GAJIAN, gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000, ...ubah };
}

/** Uang harian lebih 169.333 dengan hasil hemat 29.333, jajan ibu sisa 30.000, jajan anak utuh 220.000. */
function skenarioTanggung(): Skenario {
  const s = skenarioContoh();
  belanja(s, '2026-12-01', 20_000);
  simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'celengin' }, '2026-12-01', s.meta));
  belanja(s, '2026-12-02', 1_600_000);
  belanja(s, '2026-12-03', 270_000, { jenis: 'amplop', amplopId: s.periode.amplop[1]!.id });
  return s;
}

describe('pratinjau tutup periode', () => {
  it('menyebut kekurangan, jatah tanpa kekurangan, dan tujuan tiap sisa amplop', () => {
    const s = skenarioTanggung();
    // Jajan ibu tidak ada lagi di periode baru, jadi sisanya masuk uang harian.
    const input = inputBaru(s, { amplop: salinSusunan(s.periode).amplop.slice(0, 1) });
    const p = pratinjauTutupPeriode(s.data, s.periode.id, { harianDicelengin: 0, amplopDicelengin: {} }, input, GAJIAN);
    if (!p.ok) throw new Error(p.pesan);
    // 3.000.000 - 800.000 - 220.000 - 200.000 = 1.780.000, + 30.000 sisa jajan ibu - 140.000 kekurangan.
    expect(p).toMatchObject({ sisaDibawa: 30_000, kurangDibawa: 140_000, jatahAwal: 53_870 });
    expect(p.tutup).toEqual({
      kekurangan: 169_333,
      diambil: 29_333,
      kurangDibawa: 140_000,
      jatahTanpaKurang: 58_387,
      amplop: [
        { nama: 'Jajan anak', dibawa: 220_000, keAmplop: 'Jajan anak' },
        { nama: 'Jajan ibu', dibawa: 30_000, keAmplop: null },
      ],
    });
  });

  it('pratinjau ubah periode baru ikut mengurangi uang harian dengan kekurangan yang dibawa', () => {
    const s = skenarioTanggung();
    const hasil = pastikan(tutupPeriode(s.data, s.periode.id, { harianDicelengin: 0, amplopDicelengin: {} }, inputBaru(s), GAJIAN, s.meta));
    const data = { periode: [hasil.periodeLama, hasil.periodeBaru], transaksi: [...s.data.transaksi, ...hasil.transaksi] };
    const baru = hasil.periodeBaru;
    const p = pratinjauUbahPeriode(
      data,
      baru.id,
      {
        mulai: baru.mulai,
        gajianBerikutnya: baru.gajianBerikutnya,
        uangMasuk: baru.uangMasuk,
        tagihan: baru.tagihan.map((t) => ({ ...t })),
        amplop: baru.amplop.map((a) => ({ ...a })),
        nabungDiDepan: baru.nabungDiDepan,
      },
      GAJIAN,
    );
    expect(p).toMatchObject({ ok: true, kurangDibawa: 140_000 });
  });
});

describe('kalimat kekurangan di layar tutup periode', () => {
  it('kosong bila tidak ada kekurangan', () => {
    const s = skenarioContoh();
    expect(teksKekurangan(ringkasanTutupPeriode(s.data, s.periode, GAJIAN))).toEqual([]);
  });

  it('hasil hemat cukup: diambil dari hasil hemat dan celengan berkurang', () => {
    const s = skenarioContoh();
    // Dua hari tanpa belanja: 49.333 dicelengin tiap malam.
    for (const tanggal of ['2026-12-01', '2026-12-02']) {
      simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan: 'celengin' }, tanggal, s.meta));
    }
    belanja(s, '2026-12-10', 270_000, { jenis: 'amplop', amplopId: s.periode.amplop[0]!.id });
    expect(teksKekurangan(ringkasanTutupPeriode(s.data, s.periode, GAJIAN))).toEqual([
      `Amplop Jajan anak lebih ${formatRupiah(50_000)} dari isinya.`,
      `Diambil dari hasil hemat periode ini, jadi celengan berkurang ${formatRupiah(50_000)}.`,
    ]);
  });

  it('hasil hemat kurang: sisanya mengurangi uang harian periode baru', () => {
    const s = skenarioTanggung();
    expect(teksKekurangan(ringkasanTutupPeriode(s.data, s.periode, GAJIAN))).toEqual([
      `Belanja dapur periode ini lebih ${formatRupiah(169_333)}.`,
      `Hasil hemat periode ini, ${formatRupiah(29_333)}, diambil semua untuk menutupnya. Sisanya ${formatRupiah(140_000)} mengurangi uang harian periode baru.`,
    ]);
  });

  it('tanpa hasil hemat, atau hasil hemat sudah ditransfer sesudah periode berakhir', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-02', 1_600_000);
    expect(teksKekurangan(ringkasanTutupPeriode(s.data, s.periode, GAJIAN)).at(-1)).toBe(
      `Periode ini belum ada hasil hemat, jadi ${formatRupiah(120_000)} mengurangi uang harian periode baru.`,
    );

    const t = skenarioTanggung();
    simpan(t.data, tandaiTransfer(t.data, { nominal: 229_333 }, GAJIAN, t.meta));
    expect(teksKekurangan(ringkasanTutupPeriode(t.data, t.periode, GAJIAN)).at(-1)).toBe(
      `Hasil hemat periode ini sudah ditransfer ke bank atau dipakai, jadi ${formatRupiah(169_333)} mengurangi uang harian periode baru.`,
    );
  });
});

describe('riwayat celengan', () => {
  it('pengambilan untuk menutup belanja lebih tampil sebagai baris negatif', () => {
    const s = skenarioTanggung();
    const hasil = pastikan(tutupPeriode(s.data, s.periode.id, { harianDicelengin: 0, amplopDicelengin: {} }, inputBaru(s), GAJIAN, s.meta));
    const baris = riwayatCelengan({ periode: [hasil.periodeLama, hasil.periodeBaru], transaksi: [...s.data.transaksi, ...hasil.transaksi] });
    expect(baris.find((b) => b.id === `tutup-periode:${s.periode.id}:diambil`)).toMatchObject({
      label: 'Menutup belanja lebih akhir periode',
      nominal: -29_333,
      tanggal: '2026-12-30',
    });
  });
});
