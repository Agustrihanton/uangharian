// Fake IndexedDB secukupnya untuk src/lib/db: object store dengan keyPath, index sederhana,
// transaksi yang commit saat selesai dan rollback saat dibatalkan. Bukan implementasi lengkap.

type Rekaman = Record<string, unknown>;

interface DefStore {
  keyPath: string;
  index: Map<string, string>;
  data: Map<string, Rekaman>;
}

class FakeRequest<T = unknown> {
  result!: T;
  error: Error | null = null;
  onsuccess: ((ev: { target: FakeRequest<T> }) => void) | null = null;
  onerror: ((ev: { target: FakeRequest<T> }) => void) | null = null;
}

class FakeOpenRequest extends FakeRequest<FakeDb> {
  onupgradeneeded: ((ev: { oldVersion: number; newVersion: number; target: FakeOpenRequest }) => void) | null = null;
}

class FakeObjectStore {
  constructor(
    private readonly tx: FakeTransaction,
    private readonly def: DefStore,
    private readonly data: Map<string, Rekaman>,
  ) {}

  private kunciDari(nilai: Rekaman): string {
    const kunci = nilai[this.def.keyPath];
    if (typeof kunci !== 'string') throw new Error('DataError: key path tidak ditemukan');
    return kunci;
  }

  private urut(): Rekaman[] {
    return [...this.data.keys()].sort().map((k) => structuredClone(this.data.get(k)!));
  }

  put(nilai: Rekaman) {
    this.tx.pastikanBisaTulis();
    const salinan = structuredClone(nilai);
    const kunci = this.kunciDari(salinan);
    return this.tx.minta(() => {
      this.data.set(kunci, salinan);
      return kunci;
    });
  }

  get(kunci: string) {
    return this.tx.minta(() => {
      const nilai = this.data.get(kunci);
      return nilai === undefined ? undefined : structuredClone(nilai);
    });
  }

  getAll() {
    return this.tx.minta(() => this.urut());
  }

  delete(kunci: string) {
    this.tx.pastikanBisaTulis();
    return this.tx.minta(() => {
      this.data.delete(kunci);
      return undefined;
    });
  }

  clear() {
    this.tx.pastikanBisaTulis();
    return this.tx.minta(() => {
      this.data.clear();
      return undefined;
    });
  }

  index(nama: string) {
    const keyPath = this.def.index.get(nama);
    if (!keyPath) throw new Error(`NotFoundError: index ${nama}`);
    return {
      getAll: (nilai: unknown) => this.tx.minta(() => this.urut().filter((r) => r[keyPath] === nilai)),
    };
  }
}

class FakeTransaction {
  oncomplete: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  error: Error | null = null;
  private readonly salinan = new Map<string, Map<string, Rekaman>>();
  private tertunda = 0;
  private selesai = false;

  constructor(
    private readonly db: FakeDb,
    nama: string[],
    private readonly mode: string,
  ) {
    for (const n of nama) {
      const def = db.stores.get(n);
      if (!def) throw new Error(`NotFoundError: store ${n}`);
      this.salinan.set(n, new Map(def.data));
    }
    setTimeout(() => this.cobaSelesai(), 0);
  }

  objectStore(nama: string): FakeObjectStore {
    const data = this.salinan.get(nama);
    const def = this.db.stores.get(nama);
    if (!data || !def) throw new Error(`NotFoundError: store ${nama} tidak ada di transaksi`);
    return new FakeObjectStore(this, def, data);
  }

  pastikanBisaTulis(): void {
    if (this.mode !== 'readwrite') throw new Error('ReadOnlyError');
  }

  minta<T>(kerja: () => T): FakeRequest<T> {
    const req = new FakeRequest<T>();
    this.tertunda++;
    queueMicrotask(() => {
      this.tertunda--;
      if (this.selesai) return;
      try {
        req.result = kerja();
      } catch (galat) {
        req.error = galat as Error;
        req.onerror?.({ target: req });
        this.batal(galat as Error);
        return;
      }
      req.onsuccess?.({ target: req });
      this.cobaSelesai();
    });
    return req;
  }

  abort(): void {
    this.batal(new Error('AbortError'));
  }

  private batal(galat: Error): void {
    if (this.selesai) return;
    this.selesai = true;
    this.error = galat;
    this.onabort?.();
  }

  private cobaSelesai(): void {
    if (this.tertunda > 0 || this.selesai) return;
    setTimeout(() => {
      if (this.tertunda > 0 || this.selesai) return;
      this.selesai = true;
      if (this.mode === 'readwrite') {
        for (const [nama, data] of this.salinan) this.db.stores.get(nama)!.data = data;
      }
      this.oncomplete?.();
    }, 0);
  }
}

class FakeDb {
  version = 0;
  readonly stores = new Map<string, DefStore>();

  get objectStoreNames() {
    return { contains: (nama: string) => this.stores.has(nama) };
  }

  createObjectStore(nama: string, opsi: { keyPath: string }) {
    const def: DefStore = { keyPath: opsi.keyPath, index: new Map(), data: new Map() };
    this.stores.set(nama, def);
    return {
      createIndex: (namaIndex: string, keyPath: string) => {
        def.index.set(namaIndex, keyPath);
      },
    };
  }

  transaction(nama: string | string[], mode = 'readonly'): FakeTransaction {
    return new FakeTransaction(this, Array.isArray(nama) ? nama : [nama], mode);
  }

  close(): void {}
}

/** Pasang dengan `vi.stubGlobal('indexedDB', buatFakeIndexedDb())`. Setiap pemanggilan = database kosong baru. */
export function buatFakeIndexedDb() {
  const semua = new Map<string, FakeDb>();
  return {
    open(nama: string, versi?: number): FakeOpenRequest {
      const req = new FakeOpenRequest();
      setTimeout(() => {
        let db = semua.get(nama);
        if (!db) {
          db = new FakeDb();
          semua.set(nama, db);
        }
        const target = versi ?? Math.max(db.version, 1);
        if (target < db.version) {
          req.error = new Error('VersionError');
          req.onerror?.({ target: req });
          return;
        }
        req.result = db;
        if (target > db.version) {
          const lama = db.version;
          db.version = target;
          req.onupgradeneeded?.({ oldVersion: lama, newVersion: target, target: req });
        }
        req.onsuccess?.({ target: req });
      }, 0);
      return req;
    },
  };
}
