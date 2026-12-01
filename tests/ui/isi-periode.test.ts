import { describe, expect, it } from 'vitest';
import { formatRupiah } from '@/lib/anggaran';
import {
  alokasiSampai,
  batasLangkah,
  galatLangkah,
  galatSemuaLangkah,
  keInput,
  keInputSampai,
  type IsiForm,
} from '@/ui/isi-periode';
import { pratinjauPeriode, type Pratinjau } from '@/ui/pratinjau';

const LANGKAH = ['uang', 'tagihan', 'amplop', 'nabung', 'cek'] as const;

function isi(ubah: Partial<IsiForm> = {}): IsiForm {
  return {
    mulai: '2026-12-01',
    gajian: '2027-01-01',
    uangMasuk: 3_100_000,
    tagihan: [{ kunci: 't1', nama: '', nominal: null }],
    amplop: [{ kunci: 'a1', nama: '', jenis: 'per-periode', nominal: null, hari: [1, 2, 3, 4, 5] }],
    nabung: null,
    ...ubah,
  };
}

function pratinjau(x: IsiForm): Pratinjau {
  const hasil = keInput(x);
  return hasil.ok ? pratinjauPeriode(hasil.input) : { ok: false, pesan: hasil.pesan, alokasi: null };
}

function galat(x: IsiForm) {
  return galatSemuaLangkah(x, pratinjau(x));
}

describe('langkah uang masuk', () => {
  it('belum bisa lanjut sebelum uang masuk diisi', () => {
    const x = isi({ uangMasuk: null });
    expect(galat(x).uang).toBe('Isi dulu uang yang masuk.');
    expect(batasLangkah(LANGKAH, galat(x))).toBe(0);
  });

  it('menolak tanggal gajian yang tidak setelah tanggal mulai', () => {
    const x = isi({ gajian: '2026-11-30' });
    expect(galat(x).uang).toMatch(/gajian berikutnya harus setelah tanggal mulai/);
  });

  it('menampilkan galat tanggal khusus layar di langkah uang, bukan di langkah lain', () => {
    const x = isi();
    const p: Pratinjau = { ok: false, pesan: 'Periode baru paling cepat mulai 2026-12-05.', kode: 'PERIODE_BERTUMPUK', alokasi: null };
    expect(galatLangkah(x, 'uang', p)).toBe('Periode baru paling cepat mulai 2026-12-05.');
    expect(galatLangkah(x, 'tagihan', p)).toBeNull();
  });
});

describe('langkah tagihan dan amplop', () => {
  it('baris kosong boleh dilewati, jadi semua langkah sampai cek terbuka', () => {
    const x = isi();
    expect(galat(x)).toEqual({ uang: null, tagihan: null, amplop: null, nabung: null });
    expect(batasLangkah(LANGKAH, galat(x))).toBe(LANGKAH.length - 1);
  });

  it('tagihan setengah terisi menahan di langkah tagihan', () => {
    const x = isi({ tagihan: [{ kunci: 't1', nama: 'Listrik', nominal: null }] });
    const g = galat(x);
    expect(g.uang).toBeNull();
    expect(g.tagihan).toMatch(/Nominal tagihan "Listrik"/);
    expect(batasLangkah(LANGKAH, g)).toBe(1);
  });

  it('tagihan yang melebihi uang masuk menyebut kekurangannya', () => {
    const x = isi({ tagihan: [{ kunci: 't1', nama: 'Cicilan', nominal: 3_500_000 }] });
    expect(galat(x).tagihan).toBe(`Total tagihan melebihi uang masuk. Kurang ${formatRupiah(400_000)}.`);
  });

  it('amplop per hari tanpa hari berlaku menahan di langkah amplop', () => {
    const x = isi({ amplop: [{ kunci: 'a1', nama: 'Jajan', jenis: 'per-hari', nominal: 10_000, hari: [] }] });
    const g = galat(x);
    expect(g.tagihan).toBeNull();
    expect(g.amplop).toMatch(/minimal satu hari berlaku/);
    expect(batasLangkah(LANGKAH, g)).toBe(2);
  });
});

describe('langkah nabung', () => {
  it('memakai pratinjau penuh dan menyebut kekurangan', () => {
    const x = isi({ nabung: 3_200_000 });
    expect(galat(x).nabung).toBe(`Kurang ${formatRupiah(100_000)}. Kurangi tagihan, amplop, atau tabungan dulu.`);
    expect(batasLangkah(LANGKAH, galat(x))).toBe(3);
  });
});

describe('isian sampai langkah tertentu', () => {
  it('mengabaikan isian langkah berikutnya', () => {
    const x = isi({
      tagihan: [{ kunci: 't1', nama: 'Listrik', nominal: 200_000 }],
      amplop: [{ kunci: 'a1', nama: 'Jajan', jenis: 'per-periode', nominal: 300_000, hari: [] }],
      nabung: 100_000,
    });
    const uang = keInputSampai(x, 'uang');
    expect(uang.ok && uang.input.tagihan).toEqual([]);
    const amplop = keInputSampai(x, 'amplop');
    expect(amplop.ok && amplop.input.amplop).toHaveLength(1);
    expect(amplop.ok && amplop.input.nabungDiDepan).toBe(0);
    expect(alokasiSampai(x, 'amplop')?.alokasi.posHarian).toBe(2_600_000);
  });

  it('langkah tanpa entri galat (misalnya sisa) dianggap lengkap', () => {
    expect(batasLangkah(['sisa', 'uang', 'cek'], { sisa: null, uang: null })).toBe(2);
    expect(batasLangkah(['sisa', 'uang', 'cek'], { sisa: 'lebih' })).toBe(0);
  });
});
