export const NAMA_DB = 'jatah-harian';
export const VERSI_DB = 1;

export type NamaStore = 'periode' | 'transaksi' | 'pengaturan';

// Setiap versi menambah perubahan skema; jangan ubah langkah versi yang sudah dirilis.
const DB_UPGRADES: Record<number, (db: IDBDatabase) => void> = {
  1: (db) => {
    db.createObjectStore('periode', { keyPath: 'id' });
    const transaksi = db.createObjectStore('transaksi', { keyPath: 'id' });
    transaksi.createIndex('periodeId', 'periodeId');
    transaksi.createIndex('tanggal', 'tanggal');
    db.createObjectStore('pengaturan', { keyPath: 'kunci' });
  },
};

function bukaDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Browser ini tidak mendukung penyimpanan IndexedDB.'));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(NAMA_DB, VERSI_DB);
    req.onupgradeneeded = (event) => {
      for (let v = event.oldVersion + 1; v <= VERSI_DB; v++) DB_UPGRADES[v]?.(req.result);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan.'));
  });
}

let koneksi: Promise<IDBDatabase> | null = null;

export function ambilDb(): Promise<IDBDatabase> {
  koneksi ??= bukaDb().catch((galat: unknown) => {
    koneksi = null;
    throw galat;
  });
  return koneksi;
}

/** Tutup koneksi; pemanggilan `ambilDb` berikutnya membuka ulang. */
export async function tutupDb(): Promise<void> {
  if (!koneksi) return;
  const db = await koneksi.catch(() => null);
  db?.close();
  koneksi = null;
}

/**
 * Jalankan `kerja` dalam satu transaksi IndexedDB. `kerja` harus mengirim semua request secara sinkron
 * (tanpa await) dan mengembalikan fungsi pembaca hasil yang dipanggil setelah transaksi selesai.
 * Bila satu request gagal, seluruh transaksi dibatalkan.
 */
export async function jalankan<T>(
  store: NamaStore[],
  mode: IDBTransactionMode,
  kerja: (tx: IDBTransaction) => () => T,
): Promise<T> {
  const db = await ambilDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode);
    let baca: () => T;
    try {
      baca = kerja(tx);
    } catch (galat) {
      tx.abort();
      reject(galat);
      return;
    }
    tx.oncomplete = () => resolve(baca());
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan data.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan dibatalkan.'));
  });
}

/** Pembaca hasil request untuk dikembalikan dari `kerja` di `jalankan`. */
export function hasilDari<T>(req: IDBRequest<T>): () => T {
  return () => req.result;
}
