import type { DataAnggaran, Periode, Transaksi } from '@/lib/anggaran';
import { hasilDari, jalankan } from './koneksi';

export async function semuaPeriode(): Promise<Periode[]> {
  return jalankan(['periode'], 'readonly', (tx) => hasilDari(tx.objectStore('periode').getAll() as IDBRequest<Periode[]>));
}

export async function ambilPeriode(id: string): Promise<Periode | null> {
  const hasil = await jalankan(['periode'], 'readonly', (tx) =>
    hasilDari(tx.objectStore('periode').get(id) as IDBRequest<Periode | undefined>),
  );
  return hasil ?? null;
}

export async function periodeAktif(): Promise<Periode | null> {
  return (await semuaPeriode()).find((p) => p.status === 'aktif') ?? null;
}

export async function semuaTransaksi(): Promise<Transaksi[]> {
  return jalankan(['transaksi'], 'readonly', (tx) =>
    hasilDari(tx.objectStore('transaksi').getAll() as IDBRequest<Transaksi[]>),
  );
}

/** Semua transaksi satu periode, termasuk yang sudah di-soft delete. */
export async function transaksiUntukPeriode(periodeId: string): Promise<Transaksi[]> {
  return jalankan(['transaksi'], 'readonly', (tx) =>
    hasilDari(tx.objectStore('transaksi').index('periodeId').getAll(periodeId) as IDBRequest<Transaksi[]>),
  );
}

/** Seluruh periode dan transaksi, bentuk yang dipakai fungsi mesin hitung. */
export async function muatData(): Promise<DataAnggaran> {
  return jalankan(['periode', 'transaksi'], 'readonly', (tx) => {
    const periode = tx.objectStore('periode').getAll() as IDBRequest<Periode[]>;
    const transaksi = tx.objectStore('transaksi').getAll() as IDBRequest<Transaksi[]>;
    return () => ({ periode: periode.result, transaksi: transaksi.result });
  });
}

/**
 * Simpan (insert atau timpa berdasarkan id) periode dan transaksi dalam satu transaksi DB:
 * semuanya tersimpan atau tidak sama sekali. Dipakai juga untuk hasil `tutupPeriode`.
 */
export async function simpanData(perubahan: { periode?: Periode[]; transaksi?: Transaksi[] }): Promise<void> {
  await jalankan(['periode', 'transaksi'], 'readwrite', (tx) => {
    const storePeriode = tx.objectStore('periode');
    const storeTransaksi = tx.objectStore('transaksi');
    for (const p of perubahan.periode ?? []) storePeriode.put(p);
    for (const t of perubahan.transaksi ?? []) storeTransaksi.put(t);
    return () => undefined;
  });
}

/**
 * Kosongkan semua store (periode, transaksi, pengaturan) dalam satu transaksi DB. Dipakai tombol
 * "Hapus semua data" di pengaturan; UI wajib meminta konfirmasi lebih dulu.
 */
export async function hapusSemuaData(): Promise<void> {
  await jalankan(['periode', 'transaksi', 'pengaturan'], 'readwrite', (tx) => {
    tx.objectStore('periode').clear();
    tx.objectStore('transaksi').clear();
    tx.objectStore('pengaturan').clear();
    return () => undefined;
  });
}

export async function simpanPeriode(periode: Periode): Promise<void> {
  await simpanData({ periode: [periode] });
}

/** Untuk catat, ubah, dan hapus (soft delete) transaksi: simpan record hasil fungsi mesin hitung. */
export async function simpanTransaksi(transaksi: Transaksi): Promise<void> {
  await simpanData({ transaksi: [transaksi] });
}
