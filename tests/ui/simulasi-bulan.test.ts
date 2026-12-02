import { describe, expect, it } from 'vitest';
import {
  buatPeriode,
  catatPengeluaran,
  hitungJatahHari,
  saldoCelengan,
  salinSusunan,
  tambahHari,
  tutupHari,
  tutupPeriode,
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
      // Setiap malam hari ditutup: sisa dicelengin, hari yang lebih belanja cukup dikonfirmasi.
      const pilihan = jatah.sisaJatah > 0 ? 'celengin' : 'konfirmasi';
      const t = simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, tanggal, s.meta));
      expect(t.nominalDicelengin).toBe(h.dicelengin);
    }

    const ringkasan = ringkasSimulasi(hari);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(ringkasan.terkumpul);
    expect(hari.at(-1)?.celengan).toBe(ringkasan.terkumpul);
    expect(hari.at(-1)?.hasilHemat).toBe(ringkasan.sisaDicelengin);
    expect(ringkasan.terkumpul - ringkasan.sisaDicelengin).toBe(CONTOH_BULAN.nabungDiDepan);

    // BRIEF P13: uang harian simulasi tidak pernah minus, jadi tutup periode tidak mengambil apa pun dari
    // hasil hemat dan angka yang tampil di landing sudah angka bersih.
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
    expect(tutup.transaksi[0]).toMatchObject({ diambil: 0, kurangDibawa: 0 });
    expect(saldoCelengan([tutup.periodeLama, tutup.periodeBaru], transaksi).total).toBe(ringkasan.terkumpul);
  });

  it('hari pertama gaya biasa sama dengan contoh di landing: belanja Rp 80.000, sisa Rp 53.333', () => {
    const [pertama] = simulasiBulan('biasa');
    expect(pertama).toMatchObject({ jatah: 133_333, belanja: 80_000, dicelengin: 53_333, hasilHemat: 53_333, celengan: 1_053_333 });
  });

  it('uang harian selalu habis tepat di hari terakhir: cukup sampai gajian', () => {
    for (const gaya of URUTAN_GAYA) expect(simulasiBulan(gaya).at(-1)?.saldoAkhir).toBe(0);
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
