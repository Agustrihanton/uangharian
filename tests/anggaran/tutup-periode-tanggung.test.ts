// BRIEF P13 (kekurangan ditanggung hasil hemat) dan P14 (sisa amplop pindah ke amplop yang sama).
import { describe, expect, it } from 'vitest';
import {
  buatPeriode,
  catatPengeluaran,
  hitungJatahHari,
  kekuranganCelengan,
  ringkasanTutupPeriode,
  saldoAmplop,
  saldoCelengan,
  salinSusunan,
  tambahHari,
  tandaiTransfer,
  tutupHari,
  tutupPeriode,
  ubahPeriode,
  type DataAnggaran,
  type InputPeriode,
  type InputUbahPeriode,
  type Periode,
  type PilihanTutupPeriode,
  type Pos,
  type Tanggal,
  type Transaksi,
  type TransaksiBawaanPeriode,
  type TransaksiTutupHari,
  type TransaksiTutupPeriode,
  type TransaksiUangMasuk,
} from '@/lib/anggaran';
import { buatTeksBackup, parseBackup, PENGATURAN_BAWAAN } from '@/lib/db';
import { buatMeta, inputContoh, pastikan, simpan, skenarioContoh, WAKTU, type Skenario } from '../helpers/anggaran';

const GAJIAN = '2026-12-31';
const PENGATURAN = { jamPengingat: PENGATURAN_BAWAAN.jamPengingat, mulaiPakai: null };

function skenario(ubah: Partial<InputPeriode> = {}): Skenario {
  const meta = buatMeta();
  const { periode } = pastikan(buatPeriode(inputContoh(ubah), [], meta));
  return { data: { periode: [periode], transaksi: [] }, periode, meta };
}

function belanja(s: Skenario, tanggal: Tanggal, nominal: number, pos: Pos = { jenis: 'harian' }): void {
  simpan(s.data, catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos }, tanggal, s.meta));
}

/** Tutup hari dengan celengin sebesar yang diizinkan mesin; hari tanpa yang bisa dicelengin ditutup tanpa memindah uang. */
function tutupMaksimal(s: Skenario, tanggal: Tanggal): TransaksiTutupHari {
  for (const pilihan of ['celengin', 'tambahan', 'konfirmasi'] as const) {
    const hasil = tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, tanggal, s.meta);
    if (hasil.ok) return simpan(s.data, hasil);
  }
  throw new Error(`Hari ${tanggal} tidak bisa ditutup.`);
}

/** Periode baru 2026-12-31 sampai 2027-01-30 (31 hari, 22 hari sekolah), tanpa nabung supaya celengan mudah dicek. */
function inputBaru(s: Skenario, ubah: Partial<InputPeriode> = {}): InputPeriode {
  return { ...salinSusunan(s.periode), mulai: GAJIAN, gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000, nabungDiDepan: 0, ...ubah };
}

const TANPA_CELENGIN: PilihanTutupPeriode = { harianDicelengin: 0, amplopDicelengin: {} };

function tutup(s: Skenario, pilihan: PilihanTutupPeriode = TANPA_CELENGIN, ubah: Partial<InputPeriode> = {}) {
  const hasil = pastikan(tutupPeriode(s.data, s.periode.id, pilihan, inputBaru(s, ubah), GAJIAN, s.meta));
  const data: DataAnggaran = {
    periode: [hasil.periodeLama, hasil.periodeBaru],
    transaksi: [...s.data.transaksi, ...hasil.transaksi],
  };
  return { ...hasil, data };
}

function catatanTutup(transaksi: readonly Transaksi[]): TransaksiTutupPeriode | undefined {
  return transaksi.find((t): t is TransaksiTutupPeriode => t.jenis === 'tutup-periode');
}

function bawaan(transaksi: readonly Transaksi[]): TransaksiBawaanPeriode | undefined {
  return transaksi.find((t): t is TransaksiBawaanPeriode => t.jenis === 'bawaan-periode');
}

function sisaDibawa(transaksi: readonly Transaksi[]): TransaksiUangMasuk | undefined {
  return transaksi.find((t): t is TransaksiUangMasuk => t.jenis === 'uang-masuk');
}

function inputSama(p: Periode, ubah: Partial<InputUbahPeriode> = {}): InputUbahPeriode {
  return {
    mulai: p.mulai,
    gajianBerikutnya: p.gajianBerikutnya,
    uangMasuk: p.uangMasuk,
    tagihan: p.tagihan.map((t) => ({ id: t.id, nama: t.nama, nominal: t.nominal, sudahDibayar: t.sudahDibayar })),
    amplop: p.amplop.map((a) => ({ id: a.id, nama: a.nama, aturan: a.aturan })),
    nabungDiDepan: p.nabungDiDepan,
    ...ubah,
  };
}

describe('kekurangan ditanggung hasil hemat (P13)', () => {
  it('pola pasar dengan celengin maksimal: celengan kembali ke nabung di depan, periode baru tanpa pengurang', () => {
    const s = skenarioContoh();
    for (let ke = 1; ke <= 30; ke++) {
      const tanggal = tambahHari(s.periode.mulai, ke - 1);
      belanja(s, tanggal, [1, 8, 15, 22, 29].includes(ke) ? 200_000 : 19_200);
      tutupMaksimal(s, tanggal);
    }

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r.hasilHemat).toBeGreaterThan(0);
    // Belanja tepat sama dengan pos harian, jadi minusnya uang harian sama dengan yang dicelengin.
    expect(r.sisaHarian).toBe(-r.hasilHemat);
    expect(r).toMatchObject({ kekurangan: r.hasilHemat, diambil: r.hasilHemat, kurangDibawa: 0 });

    const hasil = tutup(s);
    expect(catatanTutup(hasil.transaksi)).toMatchObject({ diambil: r.hasilHemat, kurangDibawa: 0 });
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 0 });
    expect(saldoCelengan(hasil.data.periode, hasil.data.transaksi).total).toBe(200_000);
    expect(kekuranganCelengan(hasil.data.periode, hasil.data.transaksi)).toBe(0);

    const jatah = pastikan(hitungJatahHari(hasil.periodeBaru, hasil.data.transaksi, GAJIAN));
    expect(hasil.alokasiBaru.posHarian).toBe(1_680_000);
    expect(jatah.saldoAwalHari).toBe(1_680_000);
    expect(jatah.jatah).toBe(54_193);
  });

  it('kekurangan lebih besar dari hasil hemat: hasil hemat diambil semua, sisanya mengurangi uang harian periode baru', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 20_000);
    expect(tutupMaksimal(s, '2026-12-01').nominalDicelengin).toBe(29_333);
    belanja(s, '2026-12-02', 1_600_000);

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r).toMatchObject({ sisaHarian: -169_333, kekurangan: 169_333, hasilHemat: 29_333, diambil: 29_333, kurangDibawa: 140_000 });

    const hasil = tutup(s);
    expect(catatanTutup(hasil.transaksi)).toMatchObject({ harianDicelengin: 0, harianDibawa: 0, diambil: 29_333, kurangDibawa: 140_000 });
    expect(bawaan(hasil.transaksi)).toMatchObject({
      id: `bawaan-periode:${hasil.periodeBaru.id}`,
      periodeId: hasil.periodeBaru.id,
      tanggal: GAJIAN,
      kurangHarian: 140_000,
    });
    // Nabung lama 200.000 + 29.333 dicelengin - 29.333 diambil; nabung periode baru 0.
    expect(saldoCelengan(hasil.data.periode, hasil.data.transaksi).total).toBe(200_000);

    // (1.680.000 - 140.000) / 31 hari. Pengurang bukan belanja hari pertama.
    const jatah = pastikan(hitungJatahHari(hasil.periodeBaru, hasil.data.transaksi, GAJIAN));
    expect(jatah).toMatchObject({ saldoAwalHari: 1_540_000, jatah: 49_677, terpakai: 0, sisaJatah: 49_677 });
  });

  it('hasil hemat yang sudah dipakai dari celengan tidak diambil lagi, celengan tidak minus', () => {
    const s = skenario({ nabungDiDepan: 0 });
    belanja(s, '2026-12-01', 6_000);
    expect(tutupMaksimal(s, '2026-12-01').nominalDicelengin).toBe(50_000);
    belanja(s, '2026-12-02', 50_000, { jenis: 'celengan' });
    belanja(s, '2026-12-02', 1_800_000);

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r).toMatchObject({ kekurangan: 176_000, hasilHemat: 50_000, diambil: 0, kurangDibawa: 176_000 });

    const hasil = tutup(s);
    expect(kekuranganCelengan(hasil.data.periode, hasil.data.transaksi)).toBe(0);
    expect(saldoCelengan(hasil.data.periode, hasil.data.transaksi).total).toBe(0);
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 176_000 });
  });

  it('hasil hemat yang ditransfer di dalam periode tetap bisa diambil, celengan tidak minus', () => {
    const s = skenario({ nabungDiDepan: 0 });
    belanja(s, '2026-12-01', 6_000);
    tutupMaksimal(s, '2026-12-01');
    simpan(s.data, tandaiTransfer(s.data, { nominal: 50_000 }, '2026-12-02', s.meta));
    belanja(s, '2026-12-02', 1_800_000);

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r).toMatchObject({ diambil: 50_000, kurangDibawa: 126_000 });
    const hasil = tutup(s);
    expect(kekuranganCelengan(hasil.data.periode, hasil.data.transaksi)).toBe(0);
    expect(saldoCelengan(hasil.data.periode, hasil.data.transaksi)).toMatchObject({ belumDitransfer: 0, sudahDitransfer: 0 });
  });

  it('hasil hemat yang ditransfer di hari gajian tidak diambil, karena transfernya jadi melebihi uang di rumah', () => {
    const s = skenario({ nabungDiDepan: 0 });
    belanja(s, '2026-12-01', 6_000);
    tutupMaksimal(s, '2026-12-01');
    belanja(s, '2026-12-02', 1_800_000);
    simpan(s.data, tandaiTransfer(s.data, { nominal: 50_000 }, GAJIAN, s.meta));

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r).toMatchObject({ hasilHemat: 50_000, diambil: 0, kurangDibawa: 176_000 });
    const hasil = tutup(s);
    expect(kekuranganCelengan(hasil.data.periode, hasil.data.transaksi)).toBe(0);
  });

  it('amplop lebih ditutup dari hasil hemat, sisa uang harian dan sisa amplop lain tidak dipakai', () => {
    const s = skenarioContoh();
    const [anak] = s.periode.amplop;
    tutupMaksimal(s, '2026-12-01');
    tutupMaksimal(s, '2026-12-02');
    belanja(s, '2026-12-10', 270_000, { jenis: 'amplop', amplopId: anak!.id });

    const r = ringkasanTutupPeriode(s.data, s.periode, GAJIAN);
    expect(r.amplop.map((a) => a.sisa)).toEqual([-50_000, 300_000]);
    expect(r).toMatchObject({ sisaHarian: 1_381_334, kekurangan: 50_000, hasilHemat: 98_666, diambil: 50_000, kurangDibawa: 0 });

    // Seluruh sisa uang harian tetap boleh dicelengin: tidak ada yang dipotong untuk menutup amplop.
    const hasil = tutup(s, { harianDicelengin: 1_381_334, amplopDicelengin: {} });
    expect(catatanTutup(hasil.transaksi)).toMatchObject({
      harianDicelengin: 1_381_334,
      harianDibawa: 0,
      diambil: 50_000,
      amplop: [
        { amplopId: anak!.id, dicelengin: 0, dibawa: 0 },
        { amplopId: s.periode.amplop[1]!.id, dicelengin: 0, dibawa: 300_000 },
      ],
    });
    expect(sisaDibawa(hasil.transaksi)).toBeUndefined();
    // 200.000 nabung + 98.666 dicelengin + 1.381.334 sisa harian - 50.000 menutup amplop.
    expect(saldoCelengan(hasil.data.periode, hasil.data.transaksi).total).toBe(1_630_000);
  });
});

describe('garis rencana periode baru memakai pos harian awal yang sudah dikurangi (P12 + P13)', () => {
  it('hemat 10.000 di hari pertama periode yang membawa kekurangan tetap bisa dicelengin', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 1_700_000);
    const hasil = tutup(s);
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 220_000 });

    // Pos harian awal 1.680.000 - 220.000 = 1.460.000 untuk 31 hari: jatah 47.096, garis sesudah hari pertama 1.412.904.
    const baru: Skenario = { data: hasil.data, periode: hasil.periodeBaru, meta: s.meta };
    belanja(baru, GAJIAN, 37_096);
    expect(pastikan(hitungJatahHari(baru.periode, baru.data.transaksi, GAJIAN))).toMatchObject({
      jatah: 47_096,
      sisaJatah: 10_000,
      bisaDicelengin: 10_000,
    });
  });
});

describe('sisa amplop pindah ke amplop yang sama (P14)', () => {
  it('sisa amplop yang tidak dicelengin menambah amplop bernama sama, beda huruf besar kecil dan spasi diabaikan', () => {
    const s = skenarioContoh();
    const [anak, ibu] = s.periode.amplop;
    belanja(s, '2026-12-10', 270_000, { jenis: 'amplop', amplopId: ibu!.id });
    const susunan = salinSusunan(s.periode);
    const hasil = tutup(
      s,
      { harianDicelengin: 1_480_000, amplopDicelengin: { [anak!.id]: 220_000 } },
      { amplop: susunan.amplop.map((a) => (a.nama === 'Jajan ibu' ? { ...a, nama: '  JAJAN IBU ' } : a)) },
    );

    const ibuBaru = hasil.periodeBaru.amplop[1]!;
    expect(ibuBaru.nama).toBe('JAJAN IBU');
    expect(sisaDibawa(hasil.transaksi)).toBeUndefined();
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 0, amplop: [{ amplopId: ibuBaru.id, nominal: 30_000 }] });
    expect(saldoAmplop(hasil.periodeBaru, hasil.data.transaksi)[1]).toMatchObject({
      nominal: 300_000,
      sisaPeriodeLalu: 30_000,
      sisa: 330_000,
    });
    // Sisa amplop tidak menambah uang harian periode baru.
    expect(pastikan(hitungJatahHari(hasil.periodeBaru, hasil.data.transaksi, GAJIAN)).saldoAwalHari).toBe(1_680_000);
  });

  it('bila amplopnya tidak ada lagi di periode baru, sisanya masuk uang harian', () => {
    const s = skenarioContoh();
    const [anak, ibu] = s.periode.amplop;
    belanja(s, '2026-12-10', 270_000, { jenis: 'amplop', amplopId: ibu!.id });
    const hasil = tutup(
      s,
      { harianDicelengin: 1_480_000, amplopDicelengin: { [anak!.id]: 220_000 } },
      { amplop: salinSusunan(s.periode).amplop.slice(0, 1) },
    );

    expect(sisaDibawa(hasil.transaksi)).toMatchObject({ periodeId: hasil.periodeBaru.id, tanggal: GAJIAN, nominal: 30_000 });
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 0, amplop: [] });
    // 3.000.000 - 800.000 tagihan - 220.000 jajan anak = 1.980.000; sisa 30.000 masuk sebagai uang masuk hari pertama.
    expect(pastikan(hitungJatahHari(hasil.periodeBaru, hasil.data.transaksi, GAJIAN))).toMatchObject({
      saldoAwalHari: 1_980_000,
      uangMasukHariIni: 30_000,
    });
  });
});

describe('tutup periode tanggung tetap aman', () => {
  it('dua tab menutup periode yang sama tanpa menggandakan record', () => {
    const s = skenarioContoh();
    const [anak, ibu] = s.periode.amplop;
    // Tab A membawa sisa amplop, tab B mencelengin semuanya. Tab B menyimpan paling akhir.
    const tabA = pastikan(tutupPeriode(s.data, s.periode.id, { harianDicelengin: 1_480_000, amplopDicelengin: {} }, inputBaru(s), GAJIAN, buatMeta(WAKTU, 'tab-a')));
    const tabB = pastikan(
      tutupPeriode(
        s.data,
        s.periode.id,
        { harianDicelengin: 1_480_000, amplopDicelengin: { [anak!.id]: 220_000, [ibu!.id]: 300_000 } },
        inputBaru(s),
        GAJIAN,
        buatMeta(WAKTU, 'tab-b'),
      ),
    );
    expect(tabA.transaksi.map((t) => t.id)).toEqual(tabB.transaksi.map((t) => t.id));

    const periode = new Map<string, Periode>();
    const transaksi = new Map<string, Transaksi>();
    for (const tab of [tabA, tabB]) {
      for (const p of [tab.periodeLama, tab.periodeBaru]) periode.set(p.id, p);
      for (const t of tab.transaksi) transaksi.set(t.id, t);
    }
    const data: DataAnggaran = { periode: [...periode.values()], transaksi: [...transaksi.values()] };
    expect(data.periode).toHaveLength(2);
    expect(data.transaksi.filter((t) => t.jenis === 'tutup-periode')).toHaveLength(1);
    expect(data.transaksi.filter((t) => t.jenis === 'bawaan-periode')).toHaveLength(1);

    // Record bawaan tab A (berisi id amplop tab A) tertimpa milik tab B, jadi tidak ada sisa amplop yang menggantung.
    expect(saldoAmplop(tabB.periodeBaru, data.transaksi).map((a) => a.sisa)).toEqual([220_000, 300_000]);
    const backup = parseBackup(buatTeksBackup(data, PENGATURAN, WAKTU));
    expect(backup.ok ? '' : backup.pesan).toBe('');
  });

  it('ubah periode baru memindah record bawaan ke tanggal mulai baru dan menolak menghapus amplop yang menerima sisa', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-02', 1_600_000);
    const hasil = tutup(s);
    const baru = hasil.periodeBaru;
    expect(bawaan(hasil.transaksi)).toMatchObject({ kurangHarian: 120_000 });

    const geser = pastikan(ubahPeriode(hasil.data, baru.id, inputSama(baru, { mulai: '2027-01-02' }), s.meta));
    expect(geser.transaksi).toHaveLength(1);
    expect(geser.transaksi[0]).toMatchObject({ jenis: 'bawaan-periode', tanggal: '2027-01-02', kurangHarian: 120_000 });
    const transaksi = hasil.data.transaksi.map((t) => geser.transaksi.find((x) => x.id === t.id) ?? t);
    expect(pastikan(hitungJatahHari(geser.periode, transaksi, '2027-01-02')).saldoAwalHari).toBe(geser.alokasi.posHarian - 120_000);

    const input = inputSama(baru);
    const hapus = ubahPeriode(hasil.data, baru.id, { ...input, amplop: input.amplop.slice(1) }, s.meta);
    expect(hapus.ok ? null : hapus.kode).toBe('AMPLOP_SUDAH_DIPAKAI');
  });
});
