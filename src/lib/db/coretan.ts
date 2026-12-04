// Penyimpanan coretan (BRIEF P25) di database IndexedDB sendiri, terpisah dari `jatah-harian`. Membuka,
// mengubah, atau menghapus coretan tidak pernah menyentuh periode, transaksi, atau pengaturan, dan versi
// database utama tidak perlu dinaikkan. Koneksinya sengaja tidak memakai `koneksi.ts` supaya gangguan di
// salah satu database tidak ikut menahan yang lain.
import { apakahCoretan, urutkanCoretan, type Coretan } from '@/lib/coretan';

export const NAMA_DB_CORETAN = 'jatah-harian-coretan';
const VERSI_DB_CORETAN = 1;
const STORE = 'coretan';

let koneksi: Promise<IDBDatabase> | null = null;

function bukaDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Browser ini tidak mendukung penyimpanan IndexedDB.'));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(NAMA_DB_CORETAN, VERSI_DB_CORETAN);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        koneksi = null;
      };
      db.onclose = () => {
        koneksi = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error ?? new Error('Penyimpanan coretan tidak bisa dibuka.'));
  });
}

function ambilDb(): Promise<IDBDatabase> {
  koneksi ??= bukaDb().catch((galat: unknown) => {
    koneksi = null;
    throw galat;
  });
  return koneksi;
}

/** Koneksi yang sudah ditutup browser (misalnya iOS saat aplikasi lama di latar belakang). */
function koneksiTertutup(galat: unknown): boolean {
  return galat instanceof DOMException && (galat.name === 'InvalidStateError' || galat.name === 'UnknownError');
}

async function jalankan<T>(mode: IDBTransactionMode, kerja: (store: IDBObjectStore) => () => T): Promise<T> {
  let db = await ambilDb();
  let tx: IDBTransaction;
  try {
    tx = db.transaction(STORE, mode);
  } catch (galat) {
    if (!koneksiTertutup(galat)) throw galat;
    koneksi = null;
    db = await ambilDb();
    tx = db.transaction(STORE, mode);
  }
  return new Promise<T>((resolve, reject) => {
    const baca = kerja(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(baca());
    tx.onerror = () => reject(tx.error ?? new Error('Coretan belum tersimpan.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan coretan dibatalkan.'));
  });
}

/** Semua coretan, terbaru diubah di atas. Record yang rusak dilewati. */
export async function semuaCoretan(): Promise<Coretan[]> {
  const semua = await jalankan('readonly', (store) => {
    const req = store.getAll() as IDBRequest<unknown[]>;
    return () => req.result;
  });
  return urutkanCoretan(semua.filter(apakahCoretan));
}

/** Insert atau timpa berdasarkan id. */
export async function simpanCoretan(c: Coretan): Promise<void> {
  await jalankan('readwrite', (store) => {
    store.put(c);
    return () => undefined;
  });
}

/** Id yang tidak ada diabaikan. */
export async function hapusCoretan(id: string): Promise<void> {
  await jalankan('readwrite', (store) => {
    store.delete(id);
    return () => undefined;
  });
}

/** Tutup koneksi; pemanggilan berikutnya membuka ulang (dipakai test). */
export async function tutupDbCoretan(): Promise<void> {
  if (!koneksi) return;
  const db = await koneksi.catch(() => null);
  db?.close();
  koneksi = null;
}
