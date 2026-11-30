// Teks tampilan untuk record mesin hitung. Hanya memberi nama; tidak menghitung saldo.
import { jamLokal, transaksiAktif, type DataAnggaran, type Periode, type Pos, type Tanggal } from '@/lib/anggaran';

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
