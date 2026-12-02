import { describe, expect, it } from 'vitest';
import {
  buatPeriode,
  catatPengeluaran,
  hitungJatahHari,
  saldoCelengan,
  saldoHarian,
  salinSusunan,
  tambahHari,
  tutupHari,
  tutupPeriode,
  type PilihanTutupHari,
} from '@/lib/anggaran';
import {
  CONTOH_BULAN,
  ringkasSimulasi,
  simulasiBulan,
  simulasiTanpaPatokan,
  URUTAN_GAYA,
} from '@/app/_landing/simulasi-bulan';
import { buatMeta, inputContoh, pastikan, simpan, type Skenario } from '../helpers/anggaran';

/** Contoh di kartu "Contoh satu bulan" landing page: uang masuk 10.000.000, uang harian 4.000.000. */
function skenarioLanding(): Skenario & { posHarian: number } {
  const meta = buatMeta();
  const input = inputContoh({
    uangMasuk: 10_000_000,
    tagihan: [
      { nama: 'Cicilan', nominal: 2_500_000 },
      { nama: 'Listrik', nominal: 500_000 },
      { nama: 'SPP', nominal: 700_000 },
    ],
    amplop: [
      { nama: 'Jajan anak', aturan: { jenis: 'per-hari', nominalPerHari: 25_000, hariBerlaku: [1, 2, 3, 4, 5] } },
      { nama: 'Uang pribadi', aturan: { jenis: 'per-periode', nominal: 750_000 } },
    ],
    nabungDiDepan: 1_000_000,
  });
  const { periode, alokasi } = pastikan(buatPeriode(input, [], meta));
  return { data: { periode: [periode], transaksi: [] }, periode, meta, posHarian: alokasi.posHarian };
}

describe('simulasiBulan di landing page', () => {
  it('kartu contoh landing menghasilkan uang harian yang sama dengan CONTOH_BULAN', () => {
    expect(skenarioLanding().posHarian).toBe(CONTOH_BULAN.uangHarian);
  });

  it.each(URUTAN_GAYA)('angkanya sama dengan mesin hitung aplikasi (gaya %s)', (gaya) => {
    const hari = simulasiBulan(gaya);
    const s = skenarioLanding();
    expect(hari).toHaveLength(CONTOH_BULAN.hari);

    for (const h of hari) {
      const tanggal = tambahHari(s.periode.mulai, h.ke - 1);
      simpan(
        s.data,
        catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal: h.belanja, pos: { jenis: 'harian' } }, tanggal, s.meta),
      );
      const jatah = pastikan(hitungJatahHari(s.periode, s.data.transaksi, tanggal));
      expect(jatah.jatah, `jatah hari ke-${h.ke}`).toBe(h.jatah);
      expect(jatah.sisaJatah, `sisa jatah hari ke-${h.ke}`).toBe(h.sisaJatah);
      expect(jatah.bisaDicelengin, `bisa dicelengin hari ke-${h.ke}`).toBe(h.dicelengin);
      // Setiap malam hari ditutup dengan satu-satunya pilihan yang sah untuk hari ini.
      const pilihan: PilihanTutupHari = jatah.sisaJatah <= 0 ? 'konfirmasi' : jatah.bisaDicelengin > 0 ? 'celengin' : 'tambahan';
      const t = simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, tanggal, s.meta));
      expect(t.nominalDicelengin).toBe(h.dicelengin);
      expect(saldoHarian(s.periode, s.data.transaksi), `saldo akhir hari ke-${h.ke}`).toBe(h.saldoAkhir);
    }

    const ringkasan = ringkasSimulasi(hari);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(ringkasan.terkumpul);
    expect(hari.at(-1)?.celengan).toBe(ringkasan.terkumpul);
    expect(hari.at(-1)?.hasilHemat).toBe(ringkasan.sisaDicelengin);
    expect(ringkasan.terkumpul - ringkasan.sisaDicelengin).toBe(CONTOH_BULAN.nabungDiDepan);
    expect(ringkasan.kurangAkhir).toBe(Math.max(-saldoHarian(s.periode, s.data.transaksi), 0));

    // BRIEF P13: kekurangan uang harian di akhir bulan ditutup dari hasil hemat bulan itu lebih dulu.
    const diambil = Math.min(ringkasan.kurangAkhir, ringkasan.sisaDicelengin);
    const tutup = pastikan(
      tutupPeriode(
        s.data,
        s.periode.id,
        { harianDicelengin: 0, amplopDicelengin: {} },
        { ...salinSusunan(s.periode), mulai: '2026-12-31', gajianBerikutnya: '2027-01-31', uangMasuk: 10_000_000, nabungDiDepan: 0 },
        '2026-12-31',
        s.meta,
      ),
    );
    const transaksi = [...s.data.transaksi, ...tutup.transaksi];
    expect(tutup.transaksi[0]).toMatchObject({ diambil, kurangDibawa: ringkasan.kurangAkhir - diambil });
    expect(saldoCelengan([tutup.periodeLama, tutup.periodeBaru], transaksi).total).toBe(ringkasan.terkumpul - diambil);
  });

  it('hari pertama gaya biasa sama dengan contoh di landing: belanja Rp 80.000, sisa Rp 53.333', () => {
    const [pertama, kedua] = simulasiBulan('biasa');
    expect(pertama).toMatchObject({ jatah: 133_333, belanja: 80_000, dicelengin: 53_333, hasilHemat: 53_333, celengan: 1_053_333 });
    expect(kedua?.jatah).toBe(133_333);
  });

  it('belanja mengikuti jatah biasa, bukan jatah hari itu', () => {
    const jatahBiasa = Math.floor(CONTOH_BULAN.uangHarian / CONTOH_BULAN.hari);
    const kebablasan = simulasiBulan('kebablasan');
    // Sabtu pasar besar 1,6 x 133.333, termasuk di hari ke-26 saat jatahnya sudah jauh di bawah jatah biasa.
    expect(kebablasan[25]).toMatchObject({ ke: 26, belanja: 213_500 });
    expect(kebablasan[25]!.jatah).toBeLessThan(jatahBiasa);
  });

  it('hasil sebulan per gaya: hemat dan biasa cukup sampai gajian, kadang kebablasan kurang', () => {
    expect(ringkasSimulasi(simulasiBulan('hemat'))).toMatchObject({
      totalBelanja: 2_988_500,
      sisaDicelengin: 1_011_500,
      kurangAkhir: 0,
      habisHariKe: null,
    });
    expect(ringkasSimulasi(simulasiBulan('biasa'))).toMatchObject({
      totalBelanja: 3_527_500,
      sisaDicelengin: 472_500,
      kurangAkhir: 0,
      habisHariKe: null,
    });
    // Belanja 4.180.000 melebihi uang harian 4.000.000: hanya hari ke-2 dan ke-4 sempat di atas garis rencana.
    expect(ringkasSimulasi(simulasiBulan('kebablasan'))).toMatchObject({
      totalBelanja: 4_180_000,
      sisaDicelengin: 6_833,
      kurangAkhir: 186_833,
      habisHariKe: 29,
    });
  });

  it('pembanding tanpa patokan: makin longgar gaya belanjanya, makin cepat habis', () => {
    expect(simulasiTanpaPatokan('hemat').habisHariKe).toBeNull();
    const biasa = simulasiTanpaPatokan('biasa').habisHariKe;
    const kebablasan = simulasiTanpaPatokan('kebablasan').habisHariKe;
    expect(biasa).not.toBeNull();
    expect(kebablasan).not.toBeNull();
    expect(kebablasan!).toBeLessThan(biasa!);
    expect(biasa!).toBeLessThan(CONTOH_BULAN.hari);
  });
});
