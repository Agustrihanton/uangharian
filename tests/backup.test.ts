import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { catatPengeluaran, tutupHari, type DataAnggaran } from '@/lib/anggaran';
import {
  ambilPengaturan,
  buatTeksBackup,
  eksporBackup,
  tandaiBackupSelesai,
  imporBackup,
  muatData,
  parseBackup,
  simpanData,
  tutupDb,
  ubahPengaturan,
} from '@/lib/db';
import { simpan, skenarioContoh } from './helpers/anggaran';
import { buatFakeIndexedDb } from './helpers/fake-indexeddb';

const PENGATURAN = { jamPengingat: '21:00', mulaiPakai: '2026-12-01' };

function dataContoh(): DataAnggaran {
  const s = skenarioContoh();
  const jajanIbu = s.periode.amplop[1]!.id;
  simpan(
    s.data,
    catatPengeluaran(
      s.data,
      { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 70_000, pos: { jenis: 'harian' }, catatan: 'Pasar' },
      '2026-12-01',
      s.meta,
    ),
  );
  simpan(
    s.data,
    catatPengeluaran(
      s.data,
      { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 20_000, pos: { jenis: 'amplop', amplopId: jajanIbu } },
      '2026-12-01',
      s.meta,
    ),
  );
  simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'konfirmasi' }, '2026-12-01', s.meta));
  return s.data;
}

/** Ubah satu bagian JSON backup yang valid untuk membuat kasus rusak. */
function backupDiubah(ubah: (json: Record<string, any>) => void): string {
  const json = JSON.parse(buatTeksBackup(dataContoh(), PENGATURAN, '2026-12-01T10:00:00.000Z'));
  ubah(json);
  return JSON.stringify(json);
}

function pesanGagal(teks: string): string {
  const hasil = parseBackup(teks);
  expect(hasil.ok).toBe(false);
  return hasil.ok ? '' : hasil.pesan;
}

describe('parseBackup', () => {
  it('membaca kembali hasil ekspor tanpa perubahan', () => {
    const data = dataContoh();
    const hasil = parseBackup(buatTeksBackup(data, PENGATURAN, '2026-12-01T10:00:00.000Z'));
    expect(hasil.ok).toBe(true);
    if (!hasil.ok) return;
    expect(hasil.nilai.versiSkema).toBe(1);
    expect(hasil.nilai.periode).toEqual(data.periode);
    expect(hasil.nilai.transaksi).toEqual(data.transaksi);
    expect(hasil.nilai.pengaturan).toEqual(PENGATURAN);
  });

  it('menolak file kosong, bukan JSON, dan bukan backup Uang Harian', () => {
    expect(pesanGagal('')).toBe('File backup kosong.');
    expect(pesanGagal('bukan json')).toContain('bukan JSON');
    expect(pesanGagal(JSON.stringify({ app: 'aplikasi-lain', versiSkema: 1 }))).toContain('bukan backup dari Uang Harian');
    expect(pesanGagal('[]')).toContain('bukan backup dari Uang Harian');
  });

  it('menolak versi skema yang lebih baru', () => {
    expect(pesanGagal(backupDiubah((j) => (j.versiSkema = 2)))).toContain('versi aplikasi yang lebih baru');
  });

  it('menolak nominal pecahan', () => {
    const pesan = pesanGagal(backupDiubah((j) => (j.transaksi[0].nominal = 70_000.5)));
    expect(pesan).toContain('Transaksi ke-1');
    expect(pesan).toContain('bilangan bulat');
  });

  it('menolak id duplikat dan periode yang tidak ada', () => {
    expect(pesanGagal(backupDiubah((j) => (j.transaksi[1].id = j.transaksi[0].id)))).toContain('lebih dari sekali');
    expect(pesanGagal(backupDiubah((j) => (j.transaksi[0].periodeId = 'yatim')))).toContain('tidak ada di file backup');
  });

  it('menolak jenis transaksi asing, amplop yang tidak ada, dan hari ditutup dua kali', () => {
    expect(pesanGagal(backupDiubah((j) => (j.transaksi[0].jenis = 'hadiah')))).toContain('jenis transaksi tidak dikenal');
    expect(pesanGagal(backupDiubah((j) => (j.transaksi[1].pos.amplopId = 'hilang')))).toContain('amplop "hilang"');
    expect(
      pesanGagal(backupDiubah((j) => j.transaksi.push({ ...j.transaksi[2], id: 'tutup-ganda' }))),
    ).toContain('ditutup dua kali');
  });

  it('menolak periode yang alokasinya melebihi uang masuk', () => {
    expect(pesanGagal(backupDiubah((j) => (j.periode[0].uangMasuk = 1_000_000)))).toContain('alokasi melebihi');
  });

  it('memakai jam bawaan bila pengaturan di file tidak valid', () => {
    const hasil = parseBackup(backupDiubah((j) => (j.pengaturan = { jamPengingat: '25:00' })));
    expect(hasil.ok && hasil.nilai.pengaturan).toEqual({ jamPengingat: '21:00', mulaiPakai: null });
  });
});

describe('ekspor dan impor', () => {
  beforeEach(async () => {
    await tutupDb();
    vi.stubGlobal('indexedDB', buatFakeIndexedDb());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ekspor lalu impor menghasilkan data yang sama dan mencatat tanggal backup', async () => {
    const data = dataContoh();
    await simpanData(data);
    await ubahPengaturan({ jamPengingat: '20:00', mulaiPakai: '2026-12-01' });

    const { teks, namaFile } = await eksporBackup('2026-12-02T10:00:00.000Z', '2026-12-02');
    expect((await ambilPengaturan()).backupTerakhir).toBeNull();
    await tandaiBackupSelesai('2026-12-02');
    expect(namaFile).toBe('uang-harian-backup-2026-12-02.json');
    expect((await ambilPengaturan()).backupTerakhir).toBe('2026-12-02');

    await simpanData({ periode: [{ ...data.periode[0]!, status: 'ditutup' }] });
    const hasil = await imporBackup(teks);
    expect(hasil).toEqual({ ok: true, nilai: { jumlahPeriode: 1, jumlahTransaksi: 3 } });
    expect(await muatData()).toEqual(data);
    expect((await ambilPengaturan()).jamPengingat).toBe('20:00');
  });

  it('impor yang gagal tidak menyentuh data lama', async () => {
    const data = dataContoh();
    await simpanData(data);
    const hasil = await imporBackup(backupDiubah((j) => (j.transaksi[0].nominal = -5)));
    expect(hasil.ok).toBe(false);
    expect(await muatData()).toEqual(data);
  });
});
