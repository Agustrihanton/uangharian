import { METODE_BAYAR_BAWAAN, rapikanDaftarMetode, type MetodeBayar, type Tanggal } from '@/lib/anggaran';
import { hasilDari, jalankan } from './koneksi';

export interface Pengaturan {
  /** Jam acara kalender pengingat tutup hari, `HH:MM`. */
  jamPengingat: string;
  backupTerakhir: Tanggal | null;
  /** Tanggal pertama aplikasi dipakai; acuan pengingat backup sebelum backup pertama. */
  mulaiPakai: Tanggal | null;
  /** `navigator.storage.persist()` sudah pernah diminta, supaya tidak meminta berulang. */
  persistDiminta: boolean;
  /**
   * Angka saldo dan jatah disamarkan di layar harian (BRIEF P20). Pilihan per HP, tidak ikut file backup,
   * dan tetap berlaku saat aplikasi dibuka lagi.
   */
  sembunyikanNominal: boolean;
  /** Pesan traktir cendol sesudah tutup hari ke-3 sudah pernah tampil (BRIEF P23). Per HP, tidak ikut file backup. */
  sudahAjakDukungan: boolean;
  /** Daftar metode bayar yang diatur pengguna, Tunai selalu pertama. Ikut file backup (skema 3). */
  metodeBayar: MetodeBayar[];
}

export const PENGATURAN_BAWAAN: Readonly<Pengaturan> = {
  jamPengingat: '21:00',
  backupTerakhir: null,
  mulaiPakai: null,
  persistDiminta: false,
  sembunyikanNominal: false,
  sudahAjakDukungan: false,
  metodeBayar: METODE_BAYAR_BAWAAN.map((m) => ({ ...m })),
};

type KunciPengaturan = keyof Pengaturan;

interface RecordPengaturan {
  kunci: KunciPengaturan;
  nilai: unknown;
}

function apakahKunci(kunci: string): kunci is KunciPengaturan {
  return Object.prototype.hasOwnProperty.call(PENGATURAN_BAWAAN, kunci);
}

export async function ambilPengaturan(): Promise<Pengaturan> {
  const record = await jalankan(['pengaturan'], 'readonly', (tx) =>
    hasilDari(tx.objectStore('pengaturan').getAll() as IDBRequest<RecordPengaturan[]>),
  );
  const hasil: Record<string, unknown> = { ...PENGATURAN_BAWAAN };
  for (const r of record) {
    if (apakahKunci(r.kunci)) hasil[r.kunci] = r.nilai;
  }
  hasil.metodeBayar = rapikanDaftarMetode(hasil.metodeBayar);
  return hasil as unknown as Pengaturan;
}

export async function ubahPengaturan(perubahan: Partial<Pengaturan>): Promise<void> {
  await jalankan(['pengaturan'], 'readwrite', (tx) => {
    const store = tx.objectStore('pengaturan');
    for (const [kunci, nilai] of Object.entries(perubahan)) {
      if (apakahKunci(kunci) && nilai !== undefined) store.put({ kunci, nilai } satisfies RecordPengaturan);
    }
    return () => undefined;
  });
}
