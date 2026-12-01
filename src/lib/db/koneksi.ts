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
    let selesai = false;
    const req = indexedDB.open(NAMA_DB, VERSI_DB);
    req.onupgradeneeded = (event) => {
      for (let v = event.oldVersion + 1; v <= VERSI_DB; v++) DB_UPGRADES[v]?.(req.result);
    };
    // Tab lain masih memegang versi lama dan belum melepaskannya.
    req.onblocked = () => {
      selesai = true;
      reject(new Error('Uang Harian masih terbuka di tab atau jendela lain. Tutup yang lain, lalu coba lagi.'));
    };
    req.onsuccess = () => {
      const db = req.result;
      if (selesai) {
        db.close();
        return;
      }
      selesai = true;
      // Versi baru dibuka di tab lain: lepaskan koneksi supaya upgrade skema tidak tertahan.
      db.onversionchange = () => {
        db.close();
        koneksi = null;
      };
      // Browser bisa menutup koneksi sendiri (misalnya iOS saat aplikasi lama di latar belakang).
      db.onclose = () => {
        koneksi = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      selesai = true;
      reject(req.error ?? new Error('Gagal membuka penyimpanan.'));
    };
  });
}

/** Koneksi yang sudah tertutup melempar InvalidStateError saat membuat transaksi. */
function koneksiTertutup(galat: unknown): boolean {
  return galat instanceof DOMException && (galat.name === 'InvalidStateError' || galat.name === 'UnknownError');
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
  let db = await ambilDb();
  let tx: IDBTransaction;
  try {
    tx = db.transaction(store, mode);
  } catch (galat) {
    if (!koneksiTertutup(galat)) throw galat;
    // Coba sekali lagi dengan koneksi baru.
    koneksi = null;
    db = await ambilDb();
    tx = db.transaction(store, mode);
  }
  return new Promise<T>((resolve, reject) => {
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
