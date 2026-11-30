import { describe, expect, it } from 'vitest';
import {
  akhirPeriode,
  buatPeriode,
  hariDalamMinggu,
  hitungAlokasi,
  hitungHariBerlaku,
  salinSusunan,
  selisihHari,
  tambahHari,
  tandaiTagihan,
  apakahTanggal,
  formatAngka,
  formatRupiah,
} from '@/lib/anggaran';
import { buatMeta, inputContoh, pastikan } from '../helpers/anggaran';

const SENIN_JUMAT = [1, 2, 3, 4, 5];

describe('tanggal', () => {
  it('menghitung hari tanpa terpengaruh pergantian bulan dan tahun', () => {
    expect(tambahHari('2026-12-31', 1)).toBe('2027-01-01');
    expect(tambahHari('2028-03-01', -1)).toBe('2028-02-29');
    expect(selisihHari('2026-12-01', '2026-12-31')).toBe(30);
    expect(hariDalamMinggu('2026-12-01')).toBe(2);
  });

  it('menolak tanggal yang tidak ada', () => {
    expect(apakahTanggal('2026-02-29')).toBe(false);
    expect(apakahTanggal('2026-13-01')).toBe(false);
    expect(apakahTanggal('1-12-2026')).toBe(false);
    expect(apakahTanggal('2028-02-29')).toBe(true);
  });

  it('menghitung Senin-Jumat yang melewati akhir bulan dan tahun', () => {
    // 25-31 Des 2026: 5 hari kerja, 1-24 Jan 2027: 16 hari kerja.
    expect(hitungHariBerlaku('2026-12-25', '2027-01-24', SENIN_JUMAT)).toBe(21);
    expect(hitungHariBerlaku('2026-12-01', '2026-12-30', SENIN_JUMAT)).toBe(22);
    expect(hitungHariBerlaku('2026-12-01', '2026-12-30', [0, 6])).toBe(8);
  });

  it('memformat rupiah dengan titik ribuan dan spasi tak-putus setelah Rp', () => {
    expect(formatRupiah(1_480_000)).toBe('Rp 1.480.000');
    expect(formatRupiah(49_333)).toBe('Rp 49.333');
    expect(formatRupiah(-20_667)).toBe('-Rp 20.667');
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatAngka(1_480_000)).toBe('1.480.000');
    expect(formatAngka(-500)).toBe('500');
  });
});

describe('hitungAlokasi', () => {
  it('contoh brief: pos harian 1.480.000 dari 3.000.000', () => {
    const alokasi = pastikan(hitungAlokasi(inputContoh()));
    expect(alokasi.akhir).toBe('2026-12-30');
    expect(alokasi.jumlahHari).toBe(30);
    expect(alokasi.totalTagihan).toBe(800_000);
    expect(alokasi.rincianAmplop).toEqual([
      { nama: 'Jajan anak', nominal: 220_000, jumlahHari: 22 },
      { nama: 'Jajan ibu', nominal: 300_000, jumlahHari: null },
    ]);
    expect(alokasi.totalAmplop).toBe(520_000);
    expect(alokasi.totalAlokasi).toBe(1_520_000);
    expect(alokasi.posHarian).toBe(1_480_000);
    expect(alokasi.cukup).toBe(true);
  });

  it('amplop per hari Senin-Jumat dihitung dari kalender periode lintas bulan', () => {
    const alokasi = pastikan(hitungAlokasi(inputContoh({ mulai: '2026-12-25', gajianBerikutnya: '2027-01-25' })));
    expect(alokasi.jumlahHari).toBe(31);
    expect(alokasi.rincianAmplop[0]).toEqual({ nama: 'Jajan anak', nominal: 210_000, jumlahHari: 21 });
    expect(alokasi.posHarian).toBe(3_000_000 - 800_000 - 210_000 - 300_000 - 200_000);
  });

  it('alokasi melebihi uang masuk tetap dihitung untuk pratinjau dengan cukup=false', () => {
    const alokasi = pastikan(hitungAlokasi(inputContoh({ uangMasuk: 1_500_000 })));
    expect(alokasi.posHarian).toBe(-20_000);
    expect(alokasi.cukup).toBe(false);
  });

  it('menolak nominal bukan bilangan bulat', () => {
    const hasil = hitungAlokasi(inputContoh({ uangMasuk: 3_000_000.5 }));
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.kode).toBe('NOMINAL_TIDAK_VALID');

    const tagihanFloat = hitungAlokasi(inputContoh({ tagihan: [{ nama: 'Listrik', nominal: 0.1 }] }));
    expect(tagihanFloat.ok).toBe(false);
  });

  it('menolak amplop per hari tanpa hari berlaku dan tanggal gajian sebelum mulai', () => {
    const tanpaHari = hitungAlokasi(
      inputContoh({ amplop: [{ nama: 'Jajan anak', aturan: { jenis: 'per-hari', nominalPerHari: 10_000, hariBerlaku: [] } }] }),
    );
    expect(tanpaHari.ok).toBe(false);
    if (!tanpaHari.ok) expect(tanpaHari.kode).toBe('HARI_BERLAKU_TIDAK_VALID');

    const terbalik = hitungAlokasi(inputContoh({ gajianBerikutnya: '2026-12-01' }));
    expect(terbalik.ok).toBe(false);
    if (!terbalik.ok) expect(terbalik.kode).toBe('TANGGAL_TIDAK_VALID');
  });
});

describe('buatPeriode', () => {
  it('menyusun periode aktif dengan id baru untuk tagihan dan amplop', () => {
    const { periode, alokasi } = pastikan(buatPeriode(inputContoh(), [], buatMeta()));
    expect(periode.status).toBe('aktif');
    expect(periode.id).toBe('id-1');
    expect(periode.tagihan.map((t) => t.id)).toEqual(['id-2', 'id-3']);
    expect(periode.amplop.map((a) => a.id)).toEqual(['id-4', 'id-5']);
    expect(periode.tagihan.every((t) => !t.sudahDibayar)).toBe(true);
    expect(akhirPeriode(periode)).toBe('2026-12-30');
    expect(alokasi.posHarian).toBe(1_480_000);
  });

  it('menolak periode bila alokasi melebihi uang masuk', () => {
    const hasil = buatPeriode(inputContoh({ uangMasuk: 1_500_000 }), [], buatMeta());
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.kode).toBe('ALOKASI_MELEBIHI');
      expect(hasil.pesan).toContain('Rp 20.000');
    }
  });

  it('menerima alokasi yang tepat sama dengan uang masuk (pos harian 0)', () => {
    const { alokasi } = pastikan(buatPeriode(inputContoh({ uangMasuk: 1_520_000 }), [], buatMeta()));
    expect(alokasi.posHarian).toBe(0);
  });

  it('menolak bila masih ada periode aktif atau tanggal bertumpuk', () => {
    const { periode } = pastikan(buatPeriode(inputContoh(), [], buatMeta()));
    const masihAktif = buatPeriode(inputContoh({ mulai: '2026-12-31', gajianBerikutnya: '2027-01-31' }), [periode], buatMeta());
    expect(masihAktif.ok).toBe(false);
    if (!masihAktif.ok) expect(masihAktif.kode).toBe('PERIODE_AKTIF_ADA');

    const ditutup = { ...periode, status: 'ditutup' as const };
    const bertumpuk = buatPeriode(inputContoh({ mulai: '2026-12-30', gajianBerikutnya: '2027-01-31' }), [ditutup], buatMeta());
    expect(bertumpuk.ok).toBe(false);
    if (!bertumpuk.ok) expect(bertumpuk.kode).toBe('PERIODE_BERTUMPUK');

    const berurutan = buatPeriode(inputContoh({ mulai: '2026-12-31', gajianBerikutnya: '2027-01-31' }), [ditutup], buatMeta());
    expect(berurutan.ok).toBe(true);
  });
});

describe('salinSusunan dan tandaiTagihan', () => {
  it('menyalin tagihan dan amplop tanpa status dibayar', () => {
    const { periode } = pastikan(buatPeriode(inputContoh(), [], buatMeta()));
    const dibayar = pastikan(tandaiTagihan(periode, periode.tagihan[0]!.id, true));
    expect(dibayar.tagihan[0]!.sudahDibayar).toBe(true);
    expect(periode.tagihan[0]!.sudahDibayar).toBe(false);

    const susunan = salinSusunan(dibayar);
    expect(susunan.tagihan).toEqual([
      { nama: 'Listrik', nominal: 300_000, sudahDibayar: false },
      { nama: 'SPP', nominal: 500_000, sudahDibayar: false },
    ]);
    expect(susunan.amplop).toEqual(inputContoh().amplop);
    expect(susunan.nabungDiDepan).toBe(200_000);
  });

  it('menolak tagihan yang tidak ada', () => {
    const { periode } = pastikan(buatPeriode(inputContoh(), [], buatMeta()));
    const hasil = tandaiTagihan(periode, 'tidak-ada', true);
    expect(hasil.ok).toBe(false);
  });
});
