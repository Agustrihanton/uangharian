// Teks tampilan untuk record mesin hitung. Hanya memberi nama; tidak menghitung saldo.
import { jamLokal, transaksiAktif, type DataAnggaran, type Periode, type Pos, type Tanggal, type Transaksi } from '@/lib/anggaran';
import type { NamaIlustrasi } from './komponen/ilustrasi';

export function labelPos(periode: Periode, pos: Pos): string {
  if (pos.jenis === 'harian') return 'Uang harian';
  if (pos.jenis === 'celengan') return 'Celengan';
  return periode.amplop.find((a) => a.id === pos.amplopId)?.nama ?? 'Amplop';
}

/** Kunci string untuk pilihan pos di chip: `harian`, `celengan`, atau `amplop:<id>`. */
export function kunciPos(pos: Pos): string {
  return pos.jenis === 'amplop' ? `amplop:${pos.amplopId}` : pos.jenis;
}

export function posDariKunci(kunci: string): Pos {
  if (kunci === 'celengan') return { jenis: 'celengan' };
  if (kunci.startsWith('amplop:')) return { jenis: 'amplop', amplopId: kunci.slice('amplop:'.length) };
  return { jenis: 'harian' };
}

/** Pilihan cepat "Belanja apa?" untuk catatan yang belum pernah diisi. */
export const CATATAN_BAWAAN = ['Sayur dan lauk', 'Beras dan sembako', 'Jajan', 'Bensin dan ongkos', 'Gas dan galon', 'Pulsa dan data'] as const;

const ILUSTRASI_CATATAN: Record<string, NamaIlustrasi> = {
  'sayur dan lauk': 'sayur',
  'beras dan sembako': 'nasi',
  jajan: 'boba',
  'bensin dan ongkos': 'bensin',
  'gas dan galon': 'tetes',
  'pulsa dan data': 'hp',
};

/** Ilustrasi kecil untuk pilihan cepat bawaan; catatan buatan pengguna tidak punya ilustrasi. */
export function ilustrasiCatatan(teks: string): NamaIlustrasi | null {
  return ILUSTRASI_CATATAN[teks.trim().toLocaleLowerCase('id-ID')] ?? null;
}

/**
 * Pilihan cepat "Belanja apa?": catatan belanja yang terakhir dipakai lebih dulu (paling banyak 3),
 * lalu pilihan bawaan, tanpa dobel (huruf besar kecil diabaikan).
 */
export function saranCatatan(transaksi: readonly Transaksi[], batas = 7): string[] {
  const terbaru = transaksiAktif(transaksi)
    .filter((t): t is Extract<Transaksi, { jenis: 'pengeluaran' }> => t.jenis === 'pengeluaran' && Boolean(t.catatan?.trim()))
    .sort((a, b) => (a.dibuatPada < b.dibuatPada ? 1 : -1))
    .map((t) => t.catatan!.trim());
  const hasil: string[] = [];
  const sudah = new Set<string>();
  const tambah = (teks: string) => {
    const kunci = teks.toLocaleLowerCase('id-ID');
    if (sudah.has(kunci) || hasil.length >= batas) return;
    sudah.add(kunci);
    hasil.push(teks);
  };
  for (const teks of terbaru) {
    if (hasil.length >= 3) break;
    tambah(teks);
  }
  for (const teks of CATATAN_BAWAAN) tambah(teks);
  return hasil;
}

/** Jam lokal `HH:MM` dari waktu ISO record, atau teks kosong bila tidak valid. */
export function jamDari(iso: string): string {
  const waktu = new Date(iso);
  return Number.isNaN(waktu.getTime()) ? '' : jamLokal(waktu);
}

export interface BarisCelengan {
  id: string;
  tanggal: Tanggal;
  urutan: string;
  label: string;
  /** Positif = masuk celengan, negatif = diambil. Transfer bernilai positif dengan `transfer: true`. */
  nominal: number;
  transfer: boolean;
}

/**
 * Riwayat gerak celengan untuk ditampilkan, terbaru di atas. Saldo tetap dari `saldoCelengan`;
 * daftar ini hanya memberi nama tiap record.
 */
export function riwayatCelengan(data: DataAnggaran): BarisCelengan[] {
  const baris: BarisCelengan[] = [];
  for (const p of data.periode) {
    if (p.nabungDiDepan > 0) {
      baris.push({ id: `nabung-${p.id}`, tanggal: p.mulai, urutan: p.dibuatPada, label: 'Nabung di depan', nominal: p.nabungDiDepan, transfer: false });
    }
  }
  for (const t of transaksiAktif(data.transaksi)) {
    const dasar = { id: t.id, tanggal: t.tanggal, urutan: t.dibuatPada };
    if (t.jenis === 'tutup-hari' && t.nominalDicelengin > 0) {
      baris.push({ ...dasar, label: 'Sisa jatah dicelengin', nominal: t.nominalDicelengin, transfer: false });
    } else if (t.jenis === 'uang-masuk' && t.tujuan === 'celengan') {
      baris.push({ ...dasar, label: t.catatan ?? 'Uang masuk', nominal: t.nominal, transfer: false });
    } else if (t.jenis === 'tutup-periode') {
      const amplop = t.amplop.map((a) => a.dicelengin);
      const nominal = [t.harianDicelengin, ...amplop].reduce((a, b) => a + b, 0);
      if (nominal > 0) baris.push({ ...dasar, label: 'Sisa akhir periode', nominal, transfer: false });
      const diambil = t.diambil ?? 0;
      if (diambil > 0) {
        baris.push({ ...dasar, id: `${t.id}:diambil`, label: 'Menutup belanja lebih akhir periode', nominal: -diambil, transfer: false });
      }
    } else if (t.jenis === 'transfer-bank') {
      baris.push({ ...dasar, label: 'Ditransfer ke bank', nominal: t.nominal, transfer: true });
    } else if (t.jenis === 'pengeluaran' && t.pos.jenis === 'celengan') {
      baris.push({ ...dasar, label: t.catatan ?? 'Dipakai untuk keperluan darurat', nominal: -t.nominal, transfer: false });
    }
  }
  return baris.sort((a, b) =>
    a.tanggal !== b.tanggal ? (a.tanggal < b.tanggal ? 1 : -1) : a.urutan < b.urutan ? 1 : a.urutan > b.urutan ? -1 : 0,
  );
}
