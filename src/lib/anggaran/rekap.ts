import { hitungJatahHari, type JatahHari } from './jatah';
import { akhirPeriode } from './periode';
import { transaksiPeriode } from './saldo';
import { daftarTanggal, selisihHari } from './tanggal';
import type { Periode, Tanggal, Transaksi, TransaksiPengeluaran, TransaksiUangMasuk } from './tipe';

export type CatatanRekap = TransaksiPengeluaran | TransaksiUangMasuk;

export interface RekapHari {
  tanggal: Tanggal;
  /** Hari ke berapa di periode, mulai 1. */
  hariKe: number;
  /** Pengeluaran dan uang masuk tambahan hari itu, terbaru di atas. */
  catatan: CatatanRekap[];
  /** Semua pengeluaran hari itu, dari pos mana pun. */
  belanja: number;
  uangMasuk: number;
  /** Jatah hari itu dan keadaan tutup harinya. */
  jatah: JatahHari | null;
}

export interface RekapPeriode {
  /** Setiap hari dari hari pertama sampai hari ini (atau akhir periode), terbaru di atas. Hari tanpa catatan ikut. */
  hari: RekapHari[];
  belanja: { total: number; harian: number; amplop: number; celengan: number };
  uangMasuk: number;
}

/**
 * Rekap catatan satu periode per hari, untuk melihat kembali belanja hari-hari sebelumnya. Rentangnya dari
 * `periode.mulai` sampai hari ini, dibatasi akhir periode; catatan bertanggal sesudah hari ini tetap ikut.
 */
export function rekapPeriode(periode: Periode, transaksi: readonly Transaksi[], hariIni: Tanggal): RekapPeriode {
  const milik = transaksiPeriode(transaksi, periode.id);
  const akhir = akhirPeriode(periode);
  const terakhir = milik.reduce((maks, t) => (t.tanggal > maks ? t.tanggal : maks), hariIni);
  const sampai = terakhir < akhir ? terakhir : akhir;

  const belanja = { total: 0, harian: 0, amplop: 0, celengan: 0 };
  let uangMasuk = 0;
  const perTanggal = new Map<Tanggal, CatatanRekap[]>();
  for (const t of milik) {
    if (t.jenis !== 'pengeluaran' && t.jenis !== 'uang-masuk') continue;
    if (t.jenis === 'pengeluaran') {
      belanja.total += t.nominal;
      belanja[t.pos.jenis] += t.nominal;
    } else {
      uangMasuk += t.nominal;
    }
    const daftar = perTanggal.get(t.tanggal);
    if (daftar) daftar.push(t);
    else perTanggal.set(t.tanggal, [t]);
  }

  const hari: RekapHari[] = [];
  if (sampai >= periode.mulai) {
    for (const tanggal of daftarTanggal(periode.mulai, sampai)) {
      const catatan = (perTanggal.get(tanggal) ?? []).sort((a, b) => (a.dibuatPada < b.dibuatPada ? 1 : a.dibuatPada > b.dibuatPada ? -1 : 0));
      let belanjaHari = 0;
      let masukHari = 0;
      for (const t of catatan) {
        if (t.jenis === 'pengeluaran') belanjaHari += t.nominal;
        else masukHari += t.nominal;
      }
      const jatah = hitungJatahHari(periode, transaksi, tanggal);
      hari.push({
        tanggal,
        hariKe: selisihHari(periode.mulai, tanggal) + 1,
        catatan,
        belanja: belanjaHari,
        uangMasuk: masukHari,
        jatah: jatah.ok ? jatah.nilai : null,
      });
    }
  }
  hari.reverse();
  return { hari, belanja, uangMasuk };
}
