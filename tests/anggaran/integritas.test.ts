// Regresi dari audit pra-rilis: data yang dibuat aplikasi harus tetap konsisten dan bisa dipulihkan.
import { describe, expect, it } from 'vitest';
import {
  buatPeriode,
  catatPengeluaran,
  hapusPengeluaran,
  hariBelumDitutup,
  hitungAlokasi,
  idTutupHari,
  kekuranganCelengan,
  salinSusunan,
  tandaiTransfer,
  tutupHari,
  tutupPeriode,
  ubahPeriode,
  type InputUbahPeriode,
  type Periode,
} from '@/lib/anggaran';
import { buatTeksBackup, parseBackup, PENGATURAN_BAWAAN } from '@/lib/db';
import { buatMeta, inputContoh, pastikan, simpan, skenarioContoh } from '../helpers/anggaran';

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

const pengaturan = { jamPengingat: PENGATURAN_BAWAAN.jamPengingat, mulaiPakai: null };

describe('celengan dicek sepanjang linimasa', () => {
  it('menolak pengambilan bertanggal mundur sebelum uangnya masuk celengan', () => {
    const s = skenarioContoh();
    ganti(s, { ...s.periode, nabungDiDepan: 0 });
    for (const [tanggal, pilihan] of [['2026-12-01', 'tambahan'], ['2026-12-02', 'tambahan'], ['2026-12-03', 'celengin']] as const) {
      simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, '2026-12-04', s.meta));
    }
    const mundur = catatPengeluaran(
      s.data,
      { periodeId: s.periode.id, tanggal: '2026-12-02', nominal: 10_000, pos: { jenis: 'celengan' } },
      '2026-12-04',
      s.meta,
    );
    expect(mundur.ok ? null : mundur.kode).toBe('SALDO_CELENGAN_KURANG');
    const sesudah = catatPengeluaran(
      s.data,
      { periodeId: s.periode.id, tanggal: '2026-12-04', nominal: 10_000, pos: { jenis: 'celengan' } },
      '2026-12-04',
      s.meta,
    );
    expect(sesudah.ok).toBe(true);
  });

  it('menolak menurunkan nabung di depan yang sudah dipakai lewat linimasa', () => {
    const s = skenarioContoh();
    simpan(
      s.data,
      catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal: '2026-12-02', nominal: 200_000, pos: { jenis: 'celengan' } }, '2026-12-02', s.meta),
    );
    simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'celengin' }, '2026-12-05', s.meta));
    const hasil = ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { nabungDiDepan: 150_000 }), s.meta);
    expect(hasil.ok ? null : hasil.kode).toBe('SALDO_CELENGAN_KURANG');
    expect(kekuranganCelengan(s.data.periode, s.data.transaksi)).toBe(0);
  });
});

describe('urutan tutup hari', () => {
  it('memakai id tetap per hari supaya dua tab tidak mencelengin dua kali', () => {
    const s = skenarioContoh();
    const a = pastikan(tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'tambahan' }, '2026-12-02', s.meta));
    expect(a.id).toBe(idTutupHari(s.periode.id, '2026-12-01'));
  });

  it('tidak menanyakan hari sebelum hari terakhir yang sudah ditutup setelah tanggal mulai dimundurkan', () => {
    const s = skenarioContoh();
    ganti(s, pastikan(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { mulai: '2026-12-05' }), s.meta)).periode);
    for (const tanggal of ['2026-12-05', '2026-12-06', '2026-12-07']) {
      simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan: 'celengin' }, '2026-12-08', s.meta));
    }
    ganti(s, pastikan(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { mulai: '2026-12-02' }), s.meta)).periode);
    expect(hariBelumDitutup(s.periode, s.data.transaksi, '2026-12-08', '10:00', PENGATURAN_BAWAAN.jamPengingat)).toEqual([]);
    const lama = tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-02', pilihan: 'tambahan' }, '2026-12-08', s.meta);
    expect(lama.ok ? null : lama.kode).toBe('HARI_SUDAH_DITUTUP');
  });
});

describe('ubahPeriode menjaga urutan dan keunikan', () => {
  it('menolak tanggal mulai sebelum gajian periode sebelumnya', () => {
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
    const hasil = ubahPeriode(
      data,
      tutup.periodeBaru.id,
      inputSama(tutup.periodeBaru, { mulai: '2026-11-01', gajianBerikutnya: '2026-12-01' }),
      s.meta,
    );
    expect(hasil.ok ? null : hasil.kode).toBe('PERIODE_BERTUMPUK');
  });

  it('menolak amplop yang tercantum dua kali', () => {
    const s = skenarioContoh();
    const input = inputSama(s.periode);
    const hasil = ubahPeriode(s.data, s.periode.id, { ...input, amplop: [...input.amplop, input.amplop[0]!] }, s.meta);
    expect(hasil.ok).toBe(false);
  });

  it('tidak terhalang transfer bank yang dicatat di hari gajian', () => {
    const s = skenarioContoh();
    simpan(s.data, tandaiTransfer(s.data, { nominal: 100_000 }, '2026-12-31', s.meta));
    expect(ubahPeriode(s.data, s.periode.id, inputSama(s.periode, { uangMasuk: 3_100_000 }), s.meta).ok).toBe(true);
  });
});

describe('batas panjang periode', () => {
  it('menolak periode lebih dari 366 hari, misalnya salah ketik tahun', () => {
    const hasil = hitungAlokasi(inputContoh({ gajianBerikutnya: '2027-12-31' }));
    expect(hasil.ok ? null : hasil.kode).toBe('TANGGAL_TIDAK_VALID');
  });
});

describe('tutup periode', () => {
  it('tidak tersandung amplop ber-id nama properti bawaan objek', () => {
    const meta = buatMeta();
    const { periode } = pastikan(buatPeriode(inputContoh(), [], meta));
    const p: Periode = { ...periode, amplop: periode.amplop.map((a, i) => (i === 0 ? { ...a, id: 'constructor' } : a)) };
    const hasil = tutupPeriode(
      { periode: [p], transaksi: [] },
      p.id,
      { harianDicelengin: 0, amplopDicelengin: {} },
      { ...salinSusunan(p), mulai: '2026-12-31', gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000 },
      '2026-12-31',
      meta,
    );
    expect(hasil.ok).toBe(true);
  });
});

describe('backup dari data yang dibuat aplikasi selalu bisa dipulihkan', () => {
  it('menerima catatan terhapus yang amplopnya sudah dihapus atau tanggalnya di luar periode baru', () => {
    const s = skenarioContoh();
    const anak = s.periode.amplop[0]!;
    const satu = simpan(
      s.data,
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 10_000, pos: { jenis: 'amplop', amplopId: anak.id } },
        '2026-12-01',
        s.meta,
      ),
    );
    simpan(s.data, hapusPengeluaran(s.data, satu.id, s.meta.waktu));
    const input = inputSama(s.periode, { mulai: '2026-12-05' });
    ganti(s, pastikan(ubahPeriode(s.data, s.periode.id, { ...input, amplop: input.amplop.slice(1) }, s.meta)).periode);
    const hasil = parseBackup(buatTeksBackup(s.data, pengaturan, s.meta.waktu));
    expect(hasil.ok ? '' : hasil.pesan).toBe('');
  });

  it('menolak tutup hari bukan celengin yang memindah uang dan periode yang bertumpuk', () => {
    const s = skenarioContoh();
    const th = simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'tambahan' }, '2026-12-02', s.meta));
    th.nominalDicelengin = 5_000;
    expect(parseBackup(buatTeksBackup(s.data, pengaturan, s.meta.waktu)).ok).toBe(false);

    const kedua = { ...s.periode, id: 'lain', status: 'ditutup' as const, mulai: '2026-12-15', gajianBerikutnya: '2027-01-15' };
    const data = { periode: [s.periode, kedua], transaksi: [] };
    const hasil = parseBackup(buatTeksBackup(data, pengaturan, s.meta.waktu));
    expect(hasil.ok ? '' : hasil.pesan).toContain('bertumpuk');
  });
});

function ganti(s: { data: { periode: Periode[] }; periode: Periode }, periode: Periode): void {
  s.data.periode = s.data.periode.map((p) => (p.id === periode.id ? periode : p));
  s.periode = periode;
}
