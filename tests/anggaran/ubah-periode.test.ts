import { describe, expect, it } from 'vitest';
import {
  CATATAN_SISA_PERIODE,
  catatPengeluaran,
  hitungJatahHari,
  saldoCelengan,
  salinSusunan,
  tandaiTagihan,
  tandaiTransfer,
  tutupPeriode,
  ubahPeriode,
  type InputUbahPeriode,
  type Periode,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

/** Susunan periode yang sama persis, lengkap dengan id, untuk diubah sebagian di tiap test. */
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

function ganti(s: Skenario, periode: Periode): void {
  s.data.periode = s.data.periode.map((p) => (p.id === periode.id ? periode : p));
  s.periode = periode;
}

describe('ubahPeriode', () => {
  it('menambah uang masuk menaikkan jatah hari ini tanpa mengubah id dan tanda sudah dibayar', () => {
    const s = skenarioContoh();
    ganti(s, pastikan(tandaiTagihan(s.periode, s.periode.tagihan[0]!.id, true)));
    simpan(
      s.data,
      catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 70_000, pos: { jenis: 'harian' } }, '2026-12-02', s.meta),
    );

    const hasil = pastikan(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { uangMasuk: 3_290_000 }), s.meta));

    expect(hasil.periode.id).toBe(s.periode.id);
    expect(hasil.periode.tagihan.map((t) => t.id)).toEqual(s.periode.tagihan.map((t) => t.id));
    expect(hasil.periode.amplop.map((a) => a.id)).toEqual(s.periode.amplop.map((a) => a.id));
    expect(hasil.periode.tagihan[0]!.sudahDibayar).toBe(true);
    expect(hasil.alokasi.posHarian).toBe(1_770_000);
    // Hari kedua: (1.770.000 - 70.000) / 29 hari.
    expect(pastikan(hitungJatahHari(hasil.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(58_620);
  });

  it('menggeser tanggal mulai bila belum ada catatan sebelum tanggal itu', () => {
    const s = skenarioContoh();
    const hasil = pastikan(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { mulai: '2026-12-05' }), s.meta));
    expect(hasil.periode.mulai).toBe('2026-12-05');
    expect(hasil.alokasi.jumlahHari).toBe(26);
  });

  it('menolak tanggal mulai setelah catatan pertama dan gajian sebelum catatan terakhir', () => {
    const s = skenarioContoh();
    simpan(
      s.data,
      catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal: '2026-12-03', nominal: 10_000, pos: { jenis: 'harian' } }, '2026-12-03', s.meta),
    );
    const mulai = ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { mulai: '2026-12-04' }), s.meta);
    expect(mulai.ok ? null : mulai.kode).toBe('TANGGAL_DI_LUAR_PERIODE');
    const gajian = ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { gajianBerikutnya: '2026-12-03' }), s.meta);
    expect(gajian.ok ? null : gajian.kode).toBe('TANGGAL_DI_LUAR_PERIODE');
  });

  it('menolak menghapus amplop yang sudah dipakai, membolehkan yang belum', () => {
    const s = skenarioContoh();
    const [anak, ibu] = s.periode.amplop;
    simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 10_000, pos: { jenis: 'amplop', amplopId: anak!.id } },
        '2026-12-01',
        s.meta,
      ),
    );
    const input = inputSama(s.periode);
    const hapusAnak = ubahPeriode(s.data, s.periode.id, { ...input, amplop: input.amplop.filter((a) => a.id !== anak!.id) }, s.meta);
    expect(hapusAnak.ok ? null : hapusAnak.kode).toBe('AMPLOP_SUDAH_DIPAKAI');
    const hapusIbu = pastikan(
      ubahPeriode(s.data, s.periode.id, { ...input, amplop: input.amplop.filter((a) => a.id !== ibu!.id) }, s.meta),
    );
    expect(hapusIbu.periode.amplop.map((a) => a.id)).toEqual([anak!.id]);
  });

  it('memberi id baru untuk tagihan dan amplop tambahan', () => {
    const s = skenarioContoh();
    const input = inputSama(s.periode);
    const hasil = pastikan(
      ubahPeriode(s.data, s.periode.id, { ...input, tagihan: [...input.tagihan, { nama: 'Pulsa', nominal: 50_000 }] }, s.meta),
    );
    const baru = hasil.periode.tagihan[2]!;
    expect(baru.nama).toBe('Pulsa');
    expect(s.periode.tagihan.some((t) => t.id === baru.id)).toBe(false);
    expect(baru.sudahDibayar).toBe(false);
  });

  it('menolak alokasi yang melebihi uang masuk dan periode yang sudah ditutup', () => {
    const s = skenarioContoh();
    const lebih = ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { uangMasuk: 1_000_000 }), s.meta);
    expect(lebih.ok ? null : lebih.kode).toBe('ALOKASI_MELEBIHI');

    const ditutup = { ...s.periode, status: 'ditutup' as const };
    const data = { ...s.data, periode: [ditutup] };
    const hasil = ubahPeriode(data, ditutup.id, inputSama(ditutup), s.meta);
    expect(hasil.ok ? null : hasil.kode).toBe('PERIODE_DITUTUP');
  });

  it('memindah sisa periode lalu ke tanggal mulai baru dan menolak tumpukan dengan periode lama', () => {
    const s = skenarioContoh();
    const tutup = pastikan(
      tutupPeriode(
        s.data,
        s.periode.id,
        { harianDicelengin: 0, amplopDicelengin: {} },
        { ...salinSusunan(s.periode), mulai: '2026-12-31', gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000 },
        '2026-12-31',
        s.meta,
      ),
    );
    const data = { periode: [tutup.periodeLama, tutup.periodeBaru], transaksi: [...tutup.transaksi] };
    const baru = tutup.periodeBaru;

    const hasil = pastikan(ubahPeriode(data, baru.id, inputSama(baru, { mulai: '2027-01-02' }), s.meta));
    expect(hasil.transaksi).toHaveLength(2);
    expect(hasil.transaksi[0]).toMatchObject({ catatan: CATATAN_SISA_PERIODE, tanggal: '2027-01-02' });
    expect(hasil.transaksi[1]).toMatchObject({ jenis: 'bawaan-periode', tanggal: '2027-01-02' });

    const tumpuk = ubahPeriode(data, baru.id, inputSama(baru, { mulai: '2026-12-30' }), s.meta);
    expect(tumpuk.ok ? null : tumpuk.kode).toBe('PERIODE_BERTUMPUK');
  });

  it('menolak mengurangi nabung di depan yang sudah ditransfer ke bank', () => {
    const s = skenarioContoh();
    simpan(s.data, tandaiTransfer(s.data, { nominal: 150_000 }, '2026-12-02', s.meta));
    const hasil = ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { nabungDiDepan: 100_000 }), s.meta);
    expect(hasil.ok ? null : hasil.pesan).toContain('Rp 150.000');
    const boleh = pastikan(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { nabungDiDepan: 150_000 }), s.meta));
    expect(saldoCelengan([boleh.periode], s.data.transaksi).belumDitransfer).toBe(0);
  });
});
