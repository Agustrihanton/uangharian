import {
  akhirPeriode,
  apakahJam,
  apakahNominal,
  apakahTanggal,
  berhasil,
  gagal,
  hitungAlokasi,
  METODE_BAYAR_BAWAAN,
  METODE_TUNAI,
  rapikanDaftarMetode,
  type AturanAmplop,
  type MetodeBayar,
  type DataAnggaran,
  type Hasil,
  type Periode,
  type PindahSisaAmplop,
  type Pos,
  type Tanggal,
  type Transaksi,
} from '@/lib/anggaran';
import { jalankan } from './koneksi';
import { muatData } from './repo-anggaran';
import { PENGATURAN_BAWAAN, ambilPengaturan, ubahPengaturan, type Pengaturan } from './repo-pengaturan';

export const APP_BACKUP = 'jatah-harian';
/**
 * 2: record `bawaan-periode` dan kolom `diambil`/`kurangDibawa` di `tutup-periode` (BRIEF P13, P14).
 * 3: daftar `metodeBayar` di pengaturan dan kolom `metodeBayar` di pengeluaran.
 * File skema lama dibaca apa adanya karena kolom baru opsional (dibaca sebagai 0 atau tunai).
 */
export const VERSI_SKEMA = 3;

export type PengaturanBackup = Pick<Pengaturan, 'jamPengingat' | 'mulaiPakai'> & {
  /** Tidak ada di file skema 1 dan 2; daftar di HP tidak diganti saat memulihkan file seperti itu. */
  metodeBayar?: MetodeBayar[];
};

export interface FileBackup {
  app: typeof APP_BACKUP;
  versiSkema: number;
  /** Waktu ISO 8601 saat ekspor. */
  diekspor: string;
  periode: Periode[];
  transaksi: Transaksi[];
  pengaturan: PengaturanBackup;
}

export function buatTeksBackup(data: DataAnggaran, pengaturan: PengaturanBackup, waktu: string): string {
  const backup: FileBackup = {
    app: APP_BACKUP,
    versiSkema: VERSI_SKEMA,
    diekspor: waktu,
    periode: data.periode,
    transaksi: data.transaksi,
    pengaturan: {
      jamPengingat: pengaturan.jamPengingat,
      mulaiPakai: pengaturan.mulaiPakai,
      ...(pengaturan.metodeBayar ? { metodeBayar: pengaturan.metodeBayar } : {}),
    },
  };
  return JSON.stringify(backup, null, 2);
}

export function namaFileBackup(hariIni: Tanggal): string {
  return `uang-harian-backup-${hariIni}.json`;
}

class DataRusak extends Error {}

type Objek = Record<string, unknown>;

function apakahObjek(nilai: unknown): nilai is Objek {
  return typeof nilai === 'object' && nilai !== null && !Array.isArray(nilai);
}

function tolak(pesan: string): never {
  throw new DataRusak(pesan);
}

function objek(nilai: unknown, konteks: string): Objek {
  return apakahObjek(nilai) ? nilai : tolak(`${konteks} bukan objek.`);
}

/**
 * Batas panjang kolom teks (id, nama, catatan, waktu). Isian di aplikasi paling panjang 80 karakter, jadi
 * file yang lebih panjang pasti bukan buatan aplikasi dan bisa membuat layar berat.
 */
export const TEKS_MAKS_BACKUP = 200;

function teks(o: Objek, kunci: string, konteks: string): string {
  const v = o[kunci];
  if (typeof v !== 'string' || v.trim() === '') tolak(`${konteks}: kolom "${kunci}" harus teks.`);
  if (v.length > TEKS_MAKS_BACKUP) tolak(`${konteks}: kolom "${kunci}" terlalu panjang.`);
  return v;
}

/** Kolom teks opsional: `{}` bila tidak ada, `{ [kunci]: nilai }` bila ada dan valid. */
function teksOpsional<K extends string>(o: Objek, kunci: K, konteks: string): Partial<Record<K, string>> {
  if (o[kunci] === undefined) return {};
  return { [kunci]: teks(o, kunci, konteks) } as Record<K, string>;
}

function tanggal(o: Objek, kunci: string, konteks: string): Tanggal {
  const v = o[kunci];
  return apakahTanggal(v) ? v : tolak(`${konteks}: kolom "${kunci}" harus tanggal YYYY-MM-DD.`);
}

function nominal(o: Objek, kunci: string, konteks: string, bolehNol = false): number {
  const v = o[kunci];
  return apakahNominal(v, bolehNol) ? v : tolak(`${konteks}: kolom "${kunci}" harus bilangan bulat rupiah.`);
}

/**
 * Nominal turunan (sisa yang dibawa, dicelengin saat tutup) dihitung mesin, bukan diketik pengguna,
 * jadi boleh melebihi batas input selama masih bilangan bulat aman.
 */
function nominalTurunan(o: Objek, kunci: string, konteks: string): number {
  const v = o[kunci];
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
    ? v
    : tolak(`${konteks}: kolom "${kunci}" harus bilangan bulat rupiah.`);
}

/** Nominal turunan opsional: `{}` bila tidak ada (record skema lama), `{ [kunci]: nilai }` bila ada dan valid. */
function nominalTurunanOpsional<K extends string>(o: Objek, kunci: K, konteks: string): Partial<Record<K, number>> {
  if (o[kunci] === undefined) return {};
  return { [kunci]: nominalTurunan(o, kunci, konteks) } as Record<K, number>;
}

function daftar(o: Objek, kunci: string, konteks: string): unknown[] {
  const v = o[kunci];
  return Array.isArray(v) ? v : tolak(`${konteks}: kolom "${kunci}" harus daftar.`);
}

function pastikanUnik(id: readonly string[], konteks: string): void {
  const terlihat = new Set<string>();
  for (const x of id) {
    if (terlihat.has(x)) tolak(`${konteks}: id "${x}" dipakai lebih dari sekali.`);
    terlihat.add(x);
  }
}

function bacaAturan(nilai: unknown, konteks: string): AturanAmplop {
  const o = objek(nilai, konteks);
  if (o.jenis === 'per-periode') return { jenis: 'per-periode', nominal: nominal(o, 'nominal', konteks) };
  if (o.jenis === 'per-hari') {
    const hari = daftar(o, 'hariBerlaku', konteks);
    if (hari.length === 0 || !hari.every((h) => Number.isInteger(h) && (h as number) >= 0 && (h as number) <= 6)) {
      tolak(`${konteks}: hari berlaku harus angka 0 sampai 6.`);
    }
    return { jenis: 'per-hari', nominalPerHari: nominal(o, 'nominalPerHari', konteks), hariBerlaku: hari as number[] };
  }
  return tolak(`${konteks}: jenis aturan tidak dikenal.`);
}

function bacaPeriode(nilai: unknown, i: number): Periode {
  const konteks = `Periode ke-${i + 1}`;
  const o = objek(nilai, konteks);
  const status = o.status;
  if (status !== 'aktif' && status !== 'ditutup') tolak(`${konteks}: status tidak dikenal.`);

  const periode: Periode = {
    id: teks(o, 'id', konteks),
    mulai: tanggal(o, 'mulai', konteks),
    gajianBerikutnya: tanggal(o, 'gajianBerikutnya', konteks),
    uangMasuk: nominal(o, 'uangMasuk', konteks),
    tagihan: daftar(o, 'tagihan', konteks).map((t, j) => {
      const k = `${konteks}, tagihan ke-${j + 1}`;
      const ot = objek(t, k);
      const sudahDibayar = ot.sudahDibayar;
      if (typeof sudahDibayar !== 'boolean') tolak(`${k}: kolom "sudahDibayar" harus true/false.`);
      return { id: teks(ot, 'id', k), nama: teks(ot, 'nama', k), nominal: nominal(ot, 'nominal', k), sudahDibayar };
    }),
    amplop: daftar(o, 'amplop', konteks).map((a, j) => {
      const k = `${konteks}, amplop ke-${j + 1}`;
      const oa = objek(a, k);
      return { id: teks(oa, 'id', k), nama: teks(oa, 'nama', k), aturan: bacaAturan(oa.aturan, k) };
    }),
    nabungDiDepan: nominal(o, 'nabungDiDepan', konteks, true),
    status,
    dibuatPada: teks(o, 'dibuatPada', konteks),
    ...teksOpsional(o, 'ditutupPada', konteks),
  };
  pastikanUnik(periode.tagihan.map((t) => t.id), `${konteks}, tagihan`);
  pastikanUnik(periode.amplop.map((a) => a.id), `${konteks}, amplop`);

  const alokasi = hitungAlokasi(periode);
  if (!alokasi.ok) tolak(`${konteks}: ${alokasi.pesan}`);
  if (!alokasi.nilai.cukup) tolak(`${konteks}: alokasi melebihi uang masuk.`);
  return periode;
}

function bacaPos(nilai: unknown, periode: Periode, konteks: string, dihapus: boolean): Pos {
  const o = objek(nilai, `${konteks}, pos`);
  if (o.jenis === 'harian') return { jenis: 'harian' };
  if (o.jenis === 'celengan') return { jenis: 'celengan' };
  if (o.jenis === 'amplop') {
    const amplopId = teks(o, 'amplopId', konteks);
    // Catatan yang sudah dihapus diabaikan mesin hitung; amplopnya boleh sudah dihapus dari periode.
    if (!dihapus && !periode.amplop.some((a) => a.id === amplopId)) {
      tolak(`${konteks}: amplop "${amplopId}" tidak ada di periodenya.`);
    }
    return { jenis: 'amplop', amplopId };
  }
  return tolak(`${konteks}: pos tidak dikenal.`);
}

function bacaTransaksi(
  nilai: unknown,
  i: number,
  periodeById: ReadonlyMap<string, Periode>,
  versi: number,
  metodeDikenal: ReadonlySet<string>,
): Transaksi {
  const konteks = `Transaksi ke-${i + 1}`;
  const o = objek(nilai, konteks);
  const periodeId = teks(o, 'periodeId', konteks);
  const periode = periodeById.get(periodeId) ?? tolak(`${konteks}: periode "${periodeId}" tidak ada di file backup.`);
  const dasar = {
    id: teks(o, 'id', konteks),
    periodeId,
    tanggal: tanggal(o, 'tanggal', konteks),
    dibuatPada: teks(o, 'dibuatPada', konteks),
    ...teksOpsional(o, 'diubahPada', konteks),
    ...teksOpsional(o, 'dihapusPada', konteks),
    ...teksOpsional(o, 'catatan', konteks),
  };
  const dihapus = dasar.dihapusPada !== undefined;
  if (
    !dihapus &&
    o.jenis !== 'transfer-bank' &&
    (dasar.tanggal < periode.mulai || dasar.tanggal > akhirPeriode(periode))
  ) {
    tolak(`${konteks}: tanggal ${dasar.tanggal} di luar periodenya.`);
  }

  switch (o.jenis) {
    case 'pengeluaran': {
      const metode = teksOpsional(o, 'metodeBayar', konteks);
      // Catatan yang sudah dihapus diabaikan; metodenya boleh sudah tidak ada di daftar.
      if (!dihapus && metode.metodeBayar !== undefined && !metodeDikenal.has(metode.metodeBayar)) {
        tolak(`${konteks}: metode bayar "${metode.metodeBayar}" tidak ada di daftar.`);
      }
      return {
        ...dasar,
        jenis: 'pengeluaran',
        nominal: nominal(o, 'nominal', konteks),
        pos: bacaPos(o.pos, periode, konteks, dihapus),
        ...metode,
      };
    }
    case 'uang-masuk': {
      const tujuan = o.tujuan;
      if (tujuan !== 'harian' && tujuan !== 'celengan') tolak(`${konteks}: tujuan uang masuk tidak dikenal.`);
      const n = nominalTurunan(o, 'nominal', konteks);
      if (n === 0) tolak(`${konteks}: kolom "nominal" harus lebih dari 0.`);
      return { ...dasar, jenis: 'uang-masuk', nominal: n, tujuan };
    }
    case 'tutup-hari': {
      const pilihan = o.pilihan;
      if (pilihan !== 'celengin' && pilihan !== 'tambahan' && pilihan !== 'konfirmasi') {
        tolak(`${konteks}: pilihan tutup hari tidak dikenal.`);
      }
      const nominalDicelengin = nominalTurunan(o, 'nominalDicelengin', konteks);
      if (pilihan !== 'celengin' && nominalDicelengin !== 0) tolak(`${konteks}: hanya pilihan celengin yang memindah uang.`);
      return { ...dasar, jenis: 'tutup-hari', pilihan, nominalDicelengin };
    }
    case 'transfer-bank':
      return { ...dasar, jenis: 'transfer-bank', nominal: nominal(o, 'nominal', konteks) };
    case 'tutup-periode': {
      const amplop: PindahSisaAmplop[] = daftar(o, 'amplop', konteks).map((a, j) => {
        const k = `${konteks}, amplop ke-${j + 1}`;
        const oa = objek(a, k);
        const amplopId = teks(oa, 'amplopId', k);
        if (!periode.amplop.some((x) => x.id === amplopId)) tolak(`${k}: amplop "${amplopId}" tidak ada di periodenya.`);
        return { amplopId, dicelengin: nominalTurunan(oa, 'dicelengin', k), dibawa: nominalTurunan(oa, 'dibawa', k) };
      });
      return {
        ...dasar,
        jenis: 'tutup-periode',
        harianDicelengin: nominalTurunan(o, 'harianDicelengin', konteks),
        harianDibawa: nominalTurunan(o, 'harianDibawa', konteks),
        amplop,
        ...nominalTurunanOpsional(o, 'diambil', konteks),
        ...nominalTurunanOpsional(o, 'kurangDibawa', konteks),
      };
    }
    case 'bawaan-periode': {
      if (versi < 2) return tolak(`${konteks}: jenis transaksi tidak dikenal.`);
      const amplop = daftar(o, 'amplop', konteks).map((a, j) => {
        const k = `${konteks}, amplop ke-${j + 1}`;
        const oa = objek(a, k);
        const amplopId = teks(oa, 'amplopId', k);
        if (!dihapus && !periode.amplop.some((x) => x.id === amplopId)) tolak(`${k}: amplop "${amplopId}" tidak ada di periodenya.`);
        return { amplopId, nominal: nominalTurunan(oa, 'nominal', k) };
      });
      return { ...dasar, jenis: 'bawaan-periode', kurangHarian: nominalTurunan(o, 'kurangHarian', konteks), amplop };
    }
    default:
      return tolak(`${konteks}: jenis transaksi tidak dikenal.`);
  }
}

function pastikanSatuPerKunci(transaksi: readonly Transaksi[], jenis: Transaksi['jenis'], kunci: (t: Transaksi) => string, pesan: string) {
  const terlihat = new Set<string>();
  for (const t of transaksi) {
    if (t.jenis !== jenis || t.dihapusPada) continue;
    const k = kunci(t);
    if (terlihat.has(k)) tolak(pesan);
    terlihat.add(k);
  }
}

function bacaMetodeBayar(nilai: unknown): MetodeBayar[] {
  const daftarMetode = Array.isArray(nilai) ? nilai : tolak('Pengaturan: kolom "metodeBayar" harus daftar.');
  const hasil = daftarMetode.map((m, i) => {
    const k = `Metode bayar ke-${i + 1}`;
    const om = objek(m, k);
    if (om.dihapus !== undefined && typeof om.dihapus !== 'boolean') tolak(`${k}: kolom "dihapus" harus true/false.`);
    return { id: teks(om, 'id', k), nama: teks(om, 'nama', k), ...(om.dihapus === true ? { dihapus: true } : {}) };
  });
  pastikanUnik(hasil.map((m) => m.id), 'Metode bayar');
  return rapikanDaftarMetode(hasil);
}

function bacaPengaturan(nilai: unknown): PengaturanBackup {
  const o: Objek = apakahObjek(nilai) ? nilai : {};
  const jam = o.jamPengingat;
  const mulaiPakai = o.mulaiPakai;
  return {
    jamPengingat: apakahJam(jam) ? jam : PENGATURAN_BAWAAN.jamPengingat,
    mulaiPakai: apakahTanggal(mulaiPakai) ? mulaiPakai : null,
    ...(o.metodeBayar === undefined ? {} : { metodeBayar: bacaMetodeBayar(o.metodeBayar) }),
  };
}

/** Validasi isi file backup. Tidak pernah throw; data rusak menghasilkan `ok: false` dengan pesan jelas. */
export function parseBackup(teksFile: string): Hasil<FileBackup> {
  if (teksFile.length > UKURAN_MAKS_BACKUP) return gagal('BACKUP_TIDAK_VALID', 'File terlalu besar untuk file backup.');
  if (!teksFile.trim()) return gagal('BACKUP_TIDAK_VALID', 'File backup kosong.');
  let mentah: unknown;
  try {
    mentah = JSON.parse(teksFile);
  } catch {
    return gagal('BACKUP_TIDAK_VALID', 'File ini bukan JSON yang valid, jadi bukan file backup Uang Harian.');
  }
  if (!apakahObjek(mentah) || mentah.app !== APP_BACKUP) {
    return gagal('BACKUP_TIDAK_VALID', 'File ini bukan backup dari Uang Harian.');
  }
  const versi = mentah.versiSkema;
  if (typeof versi !== 'number' || !Number.isInteger(versi) || versi < 1) {
    return gagal('BACKUP_TIDAK_VALID', 'Versi file backup tidak dikenali.');
  }
  if (versi > VERSI_SKEMA) {
    return gagal(
      'BACKUP_TIDAK_VALID',
      `File backup dibuat oleh versi aplikasi yang lebih baru (skema ${versi}). Perbarui aplikasi dulu.`,
    );
  }

  try {
    const periode = daftar(mentah, 'periode', 'File backup').map(bacaPeriode);
    pastikanUnik(periode.map((p) => p.id), 'Periode');
    if (periode.filter((p) => p.status === 'aktif').length > 1) tolak('Ada lebih dari satu periode aktif.');
    const urut = [...periode].sort((a, b) => (a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : 0));
    for (let i = 1; i < urut.length; i++) {
      if (urut[i]!.mulai <= akhirPeriode(urut[i - 1]!)) tolak('Ada periode yang tanggalnya bertumpuk.');
    }

    const pengaturan = bacaPengaturan(mentah.pengaturan);
    // File tanpa daftar metode (skema 1 dan 2) hanya bisa merujuk metode bawaan.
    const metodeDikenal = new Set([METODE_TUNAI, ...(pengaturan.metodeBayar ?? METODE_BAYAR_BAWAAN).map((m) => m.id)]);
    const periodeById = new Map(periode.map((p) => [p.id, p]));
    const transaksi = daftar(mentah, 'transaksi', 'File backup').map((t, i) =>
      bacaTransaksi(t, i, periodeById, versi, metodeDikenal),
    );
    pastikanUnik(transaksi.map((t) => t.id), 'Transaksi');
    pastikanSatuPerKunci(transaksi, 'tutup-hari', (t) => `${t.periodeId}|${t.tanggal}`, 'Ada hari yang ditutup dua kali.');
    pastikanSatuPerKunci(transaksi, 'tutup-periode', (t) => t.periodeId, 'Ada periode yang ditutup dua kali.');
    pastikanSatuPerKunci(transaksi, 'bawaan-periode', (t) => t.periodeId, 'Ada periode yang sisanya dibawa dua kali.');

    return berhasil({
      app: APP_BACKUP,
      versiSkema: VERSI_SKEMA,
      diekspor: typeof mentah.diekspor === 'string' ? mentah.diekspor : '',
      periode,
      transaksi,
      pengaturan,
    });
  } catch (galat) {
    if (galat instanceof DataRusak) return gagal('BACKUP_TIDAK_VALID', `File backup rusak. ${galat.message}`);
    return gagal('BACKUP_TIDAK_VALID', 'File backup tidak bisa dibaca.');
  }
}

/**
 * Ekspor seluruh data menjadi teks JSON siap diunduh. Tanggal backup terakhir tidak dicatat di sini:
 * UI memanggil `tandaiBackupSelesai` setelah file benar-benar dibagikan atau diunduh, supaya pengingat
 * backup tidak diam padahal file gagal tersimpan.
 */
export async function eksporBackup(waktu: string, hariIni: Tanggal): Promise<{ teks: string; namaFile: string }> {
  const [data, pengaturan] = await Promise.all([muatData(), ambilPengaturan()]);
  return { teks: buatTeksBackup(data, pengaturan, waktu), namaFile: namaFileBackup(hariIni) };
}

export async function tandaiBackupSelesai(hariIni: Tanggal): Promise<void> {
  await ubahPengaturan({ backupTerakhir: hariIni });
}

/** Batas ukuran file backup yang dibaca. Backup bertahun-tahun pun jauh di bawah ini. */
export const UKURAN_MAKS_BACKUP = 20 * 1024 * 1024;

/**
 * Ganti seluruh data dengan isi file backup. Validasi dilakukan penuh sebelum DB disentuh, dan
 * penggantian berjalan dalam satu transaksi, jadi file rusak tidak pernah menimpa data lama.
 */
export async function imporBackup(teksFile: string): Promise<Hasil<{ jumlahPeriode: number; jumlahTransaksi: number }>> {
  const hasil = parseBackup(teksFile);
  if (!hasil.ok) return hasil;
  const { periode, transaksi, pengaturan } = hasil.nilai;
  await jalankan(['periode', 'transaksi', 'pengaturan'], 'readwrite', (tx) => {
    const storePeriode = tx.objectStore('periode');
    const storeTransaksi = tx.objectStore('transaksi');
    const storePengaturan = tx.objectStore('pengaturan');
    storePeriode.clear();
    storeTransaksi.clear();
    for (const p of periode) storePeriode.put(p);
    for (const t of transaksi) storeTransaksi.put(t);
    storePengaturan.put({ kunci: 'jamPengingat', nilai: pengaturan.jamPengingat });
    if (pengaturan.mulaiPakai) storePengaturan.put({ kunci: 'mulaiPakai', nilai: pengaturan.mulaiPakai });
    if (pengaturan.metodeBayar) storePengaturan.put({ kunci: 'metodeBayar', nilai: pengaturan.metodeBayar });
    return () => undefined;
  });
  return berhasil({ jumlahPeriode: periode.length, jumlahTransaksi: transaksi.length });
}
