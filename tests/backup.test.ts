import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  catatPengeluaran,
  hitungJatahHari,
  saldoAmplop,
  saldoCelengan,
  saldoHarian,
  salinSusunan,
  tutupHari,
  tutupPeriode,
  type DataAnggaran,
  type Pos,
} from '@/lib/anggaran';
import {
  ambilPengaturan,
  buatTeksBackup,
  eksporBackup,
  tandaiBackupSelesai,
  imporBackup,
  muatData,
  parseBackup,
  simpanData,
  TEKS_MAKS_BACKUP,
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
    expect(hasil.nilai.versiSkema).toBe(3);
    expect(hasil.nilai.periode).toEqual(data.periode);
    expect(hasil.nilai.transaksi).toEqual(data.transaksi);
    expect(hasil.nilai.pengaturan).toEqual(PENGATURAN);
  });

  it('membaca daftar metode bayar dan metode di pengeluaran', () => {
    const metodeBayar = [
      { id: 'tunai', nama: 'Tunai' },
      { id: 'dana', nama: 'DANA' },
      { id: 'lama', nama: 'Jenius', dihapus: true },
    ];
    const teks = backupDiubah((j) => {
      j.pengaturan.metodeBayar = metodeBayar;
      j.transaksi[0].metodeBayar = 'dana';
      j.transaksi[1].metodeBayar = 'lama';
    });
    const hasil = parseBackup(teks);
    if (!hasil.ok) throw new Error(hasil.pesan);
    expect(hasil.nilai.pengaturan.metodeBayar).toEqual(metodeBayar);
    expect(hasil.nilai.transaksi.filter((t) => t.jenis === 'pengeluaran').map((t) => t.metodeBayar)).toEqual(['dana', 'lama']);
  });

  it('menolak metode bayar yang tidak ada di daftar dan daftar metode yang rusak', () => {
    expect(
      pesanGagal(
        backupDiubah((j) => {
          j.pengaturan.metodeBayar = [{ id: 'tunai', nama: 'Tunai' }];
          j.transaksi[0].metodeBayar = 'dana';
        }),
      ),
    ).toContain('metode bayar "dana" tidak ada di daftar');
    // File tanpa daftar (skema lama) hanya boleh merujuk metode bawaan.
    expect(parseBackup(backupDiubah((j) => (j.transaksi[0].metodeBayar = 'dana'))).ok).toBe(true);
    expect(pesanGagal(backupDiubah((j) => (j.transaksi[0].metodeBayar = 'jenius')))).toContain('tidak ada di daftar');
    expect(pesanGagal(backupDiubah((j) => (j.pengaturan.metodeBayar = 'dana')))).toContain('harus daftar');
    expect(
      pesanGagal(
        backupDiubah((j) => (j.pengaturan.metodeBayar = [{ id: 'dana', nama: 'DANA' }, { id: 'dana', nama: 'DANA 2' }])),
      ),
    ).toContain('dipakai lebih dari sekali');
  });

  it('menolak file kosong, bukan JSON, dan bukan backup Uang Harian', () => {
    expect(pesanGagal('')).toBe('File backup kosong.');
    expect(pesanGagal('bukan json')).toContain('bukan JSON');
    expect(pesanGagal(JSON.stringify({ app: 'aplikasi-lain', versiSkema: 1 }))).toContain('bukan backup dari Uang Harian');
    expect(pesanGagal('[]')).toContain('bukan backup dari Uang Harian');
  });

  it('menolak versi skema yang lebih baru', () => {
    expect(pesanGagal(backupDiubah((j) => (j.versiSkema = 4)))).toContain('versi aplikasi yang lebih baru');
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

  it('menolak kolom teks yang lebih panjang dari batas', () => {
    expect(parseBackup(backupDiubah((j) => (j.transaksi[0].catatan = 'a'.repeat(TEKS_MAKS_BACKUP)))).ok).toBe(true);
    const pesan = pesanGagal(backupDiubah((j) => (j.transaksi[0].catatan = 'a'.repeat(TEKS_MAKS_BACKUP + 1))));
    expect(pesan).toContain('Transaksi ke-1');
    expect(pesan).toContain('terlalu panjang');
    expect(pesanGagal(backupDiubah((j) => (j.periode[0].amplop[0].nama = 'x'.repeat(5_000))))).toContain('terlalu panjang');
  });

  it('memakai jam bawaan bila pengaturan di file tidak valid', () => {
    const hasil = parseBackup(backupDiubah((j) => (j.pengaturan = { jamPengingat: '25:00' })));
    expect(hasil.ok && hasil.nilai.pengaturan).toEqual({ jamPengingat: '21:00', mulaiPakai: null });
  });
});

/**
 * Dua periode: periode lama ditutup dengan belanja lebih 140.000 yang tidak tertutup hasil hemat,
 * dan sisa jajan ibu 30.000 yang pindah ke amplop yang sama di periode baru.
 */
function dataTutupTanggung(): DataAnggaran {
  const s = skenarioContoh();
  const [anak, ibu] = s.periode.amplop;
  const catat = (tanggal: string, nominal: number, pos: Pos) =>
    simpan(s.data, catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos }, tanggal, s.meta));
  catat('2026-12-01', 20_000, { jenis: 'harian' });
  simpan(s.data, tutupHari(s.data, { periodeId: s.periode.id, tanggal: '2026-12-01', pilihan: 'celengin' }, '2026-12-01', s.meta));
  catat('2026-12-02', 1_600_000, { jenis: 'harian' });
  catat('2026-12-03', 270_000, { jenis: 'amplop', amplopId: ibu!.id });
  const hasil = tutupPeriode(
    s.data,
    s.periode.id,
    { harianDicelengin: 0, amplopDicelengin: { [anak!.id]: 220_000 } },
    { ...salinSusunan(s.periode), mulai: '2026-12-31', gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000 },
    '2026-12-31',
    s.meta,
  );
  if (!hasil.ok) throw new Error(hasil.pesan);
  return {
    periode: [hasil.nilai.periodeLama, hasil.nilai.periodeBaru],
    transaksi: [...s.data.transaksi, ...hasil.nilai.transaksi],
  };
}

/** Semua angka yang dihitung dari data, untuk membandingkan sebelum dan sesudah backup. */
function saldoSemua(data: DataAnggaran) {
  const baru = data.periode.find((p) => p.status === 'aktif')!;
  return {
    harian: data.periode.map((p) => saldoHarian(p, data.transaksi)),
    amplop: data.periode.map((p) => saldoAmplop(p, data.transaksi)),
    celengan: saldoCelengan(data.periode, data.transaksi),
    jatah: hitungJatahHari(baru, data.transaksi, baru.mulai),
  };
}

describe('backup sesudah tutup periode tanggung (skema 2)', () => {
  it('ekspor lalu baca ulang menghasilkan record dan saldo yang sama', () => {
    const data = dataTutupTanggung();
    expect(data.transaksi.some((t) => t.jenis === 'bawaan-periode')).toBe(true);
    const hasil = parseBackup(buatTeksBackup(data, PENGATURAN, '2026-12-31T10:00:00.000Z'));
    if (!hasil.ok) throw new Error(hasil.pesan);
    expect(hasil.nilai.periode).toEqual(data.periode);
    expect(hasil.nilai.transaksi).toEqual(data.transaksi);
    expect(saldoSemua(hasil.nilai)).toEqual(saldoSemua(data));
    expect(saldoSemua(data).jatah).toMatchObject({ ok: true, nilai: { saldoAwalHari: 1_340_000 } });
  });

  it('file versi 1 berisi tutup periode lama tetap bisa dibaca tanpa perubahan', () => {
    const json = JSON.parse(buatTeksBackup(dataTutupTanggung(), PENGATURAN, '2026-12-31T10:00:00.000Z'));
    json.versiSkema = 1;
    json.transaksi = json.transaksi.filter((t: { jenis: string }) => t.jenis !== 'bawaan-periode');
    for (const t of json.transaksi) {
      if (t.jenis !== 'tutup-periode') continue;
      delete t.diambil;
      delete t.kurangDibawa;
    }
    const hasil = parseBackup(JSON.stringify(json));
    if (!hasil.ok) throw new Error(hasil.pesan);
    expect(hasil.nilai.versiSkema).toBe(3);
    expect(hasil.nilai.transaksi).toEqual(json.transaksi);
    const tutup = hasil.nilai.transaksi.find((t) => t.jenis === 'tutup-periode');
    expect(tutup && 'diambil' in tutup).toBe(false);
  });

  it('menolak record bawaan di file versi 1, amplop tujuan yang tidak ada, dan bawaan ganda', () => {
    const teks = buatTeksBackup(dataTutupTanggung(), PENGATURAN, '2026-12-31T10:00:00.000Z');
    const ubah = (fungsi: (json: Record<string, any>) => void): string => {
      const json = JSON.parse(teks);
      fungsi(json);
      return JSON.stringify(json);
    };
    const indeks = (json: Record<string, any>) => json.transaksi.findIndex((t: { jenis: string }) => t.jenis === 'bawaan-periode');
    expect(pesanGagal(ubah((j) => (j.versiSkema = 1)))).toContain('jenis transaksi tidak dikenal');
    expect(pesanGagal(ubah((j) => (j.transaksi[indeks(j)].amplop[0].amplopId = 'hilang')))).toContain('amplop "hilang"');
    expect(pesanGagal(ubah((j) => j.transaksi.push({ ...j.transaksi[indeks(j)], id: 'bawaan-ganda' })))).toContain(
      'dibawa dua kali',
    );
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

  it('daftar metode bayar ikut file backup; file tanpa daftar tidak mengganti daftar di HP', async () => {
    expect((await ambilPengaturan()).metodeBayar.map((m) => m.id)).toEqual(['tunai', 'transfer', 'dana', 'shopeepay', 'gopay', 'ovo']);
    const daftarFile = [
      { id: 'tunai', nama: 'Tunai' },
      { id: 'jago', nama: 'Jago' },
    ];
    await ubahPengaturan({ metodeBayar: daftarFile });
    await simpanData(dataContoh());
    const { teks } = await eksporBackup('2026-12-02T10:00:00.000Z', '2026-12-02');

    await ubahPengaturan({ metodeBayar: [{ id: 'tunai', nama: 'Cash' }] });
    expect((await imporBackup(teks)).ok).toBe(true);
    expect((await ambilPengaturan()).metodeBayar).toEqual(daftarFile);

    const tanpaDaftar = JSON.parse(teks);
    delete tanpaDaftar.pengaturan.metodeBayar;
    await ubahPengaturan({ metodeBayar: [{ id: 'tunai', nama: 'Cash' }] });
    expect((await imporBackup(JSON.stringify(tanpaDaftar))).ok).toBe(true);
    expect((await ambilPengaturan()).metodeBayar).toEqual([{ id: 'tunai', nama: 'Cash' }]);
  });

  it('mode sembunyikan angka mati di awal, tersimpan, dan tidak ikut file backup', async () => {
    expect((await ambilPengaturan()).sembunyikanNominal).toBe(false);
    await ubahPengaturan({ sembunyikanNominal: true });
    expect((await ambilPengaturan()).sembunyikanNominal).toBe(true);

    await simpanData(dataContoh());
    const { teks } = await eksporBackup('2026-12-02T10:00:00.000Z', '2026-12-02');
    expect(teks).not.toContain('sembunyikanNominal');
    await imporBackup(teks);
    expect((await ambilPengaturan()).sembunyikanNominal).toBe(true);
  });

  it('tanda pesan traktir cendol mati di awal, tersimpan, dan tidak ikut file backup', async () => {
    expect((await ambilPengaturan()).sudahAjakDukungan).toBe(false);
    await ubahPengaturan({ sudahAjakDukungan: true });

    await simpanData(dataContoh());
    const { teks } = await eksporBackup('2026-12-02T10:00:00.000Z', '2026-12-02');
    expect(teks).not.toContain('sudahAjakDukungan');
    await imporBackup(teks);
    expect((await ambilPengaturan()).sudahAjakDukungan).toBe(true);
  });

  it('ekspor lalu impor data tutup periode tanggung menghasilkan saldo yang sama', async () => {
    const data = dataTutupTanggung();
    await simpanData(data);
    const { teks } = await eksporBackup('2026-12-31T10:00:00.000Z', '2026-12-31');
    await simpanData({ transaksi: data.transaksi.map((t) => ({ ...t, dihapusPada: '2026-12-31T11:00:00.000Z' })) });
    const hasil = await imporBackup(teks);
    expect(hasil.ok).toBe(true);
    const dimuat = await muatData();
    expect(saldoSemua(dimuat)).toEqual(saldoSemua(data));
  });

  it('impor yang gagal tidak menyentuh data lama', async () => {
    const data = dataContoh();
    await simpanData(data);
    const hasil = await imporBackup(backupDiubah((j) => (j.transaksi[0].nominal = -5)));
    expect(hasil.ok).toBe(false);
    expect(await muatData()).toEqual(data);
  });
});
