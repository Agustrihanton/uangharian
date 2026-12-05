import { rumusJatah } from './jatah';
import { akhirPeriode } from './periode';
import { belanjaPerMetode, type TotalMetode } from './metode-bayar';
import { efekPosHarian, posHarianAwal, transaksiPeriode } from './saldo';
import { daftarTanggal, selisihHari } from './tanggal';
import type { DataAnggaran, Periode, Tanggal, Transaksi, TransaksiPengeluaran, TransaksiUangMasuk } from './tipe';

export type CatatanRekap = TransaksiPengeluaran | TransaksiUangMasuk;

/** Keadaan jatah satu hari untuk rekap; angkanya sama dengan `hitungJatahHari` untuk tanggal itu. */
export interface JatahRekap {
  jatah: number;
  /** `jatah - belanja uang harian hari itu`; minus berarti lebih dari jatah. */
  sisaJatah: number;
  saldoHabis: boolean;
  ditutup: boolean;
  /** Yang dicelengin saat hari itu ditutup; 0 bila belum ditutup atau tidak dicelengin. */
  dicelengin: number;
}

export interface RekapHari {
  tanggal: Tanggal;
  /** Hari ke berapa di periode, mulai 1. */
  hariKe: number;
  /** Pengeluaran dan uang masuk tambahan hari itu, terbaru di atas. */
  catatan: CatatanRekap[];
  /** Semua pengeluaran hari itu, dari pos mana pun. */
  belanja: number;
  uangMasuk: number;
  jatah: JatahRekap;
}

export interface RekapPeriode {
  /** Setiap hari dari hari pertama sampai hari ini (atau akhir periode), terbaru di atas. Hari tanpa catatan ikut. */
  hari: RekapHari[];
  belanja: { total: number; harian: number; amplop: number; celengan: number };
  /** Belanja periode per metode bayar, terbesar dulu; catatan tanpa metode masuk tunai. */
  perMetode: TotalMetode[];
  uangMasuk: number;
}

interface IsiHari {
  catatan: CatatanRekap[];
  /** Jumlah `efekPosHarian` semua transaksi bertanggal hari itu. */
  efek: number;
  uangMasukHarian: number;
  belanjaHarian: number;
  ditutup: boolean;
  dicelengin: number;
}

/**
 * Rekap catatan satu periode per hari, untuk melihat kembali belanja hari-hari sebelumnya. Rentangnya dari
 * `periode.mulai` sampai hari ini, dibatasi akhir periode; catatan bertanggal sesudah hari ini tetap ikut.
 *
 * Periode boleh sampai 366 hari, jadi saldo awal tiap hari dihitung bertahap dalam satu putaran, bukan lewat
 * `hitungJatahHari` per hari (yang menyapu semua transaksi setiap kali). Rumus jatahnya sama (`rumusJatah`).
 */
export function rekapPeriode(periode: Periode, transaksi: readonly Transaksi[], hariIni: Tanggal): RekapPeriode {
  const milik = transaksiPeriode(transaksi, periode.id);
  const akhir = akhirPeriode(periode);
  const terakhir = milik.reduce((maks, t) => (t.tanggal > maks ? t.tanggal : maks), hariIni);
  const sampai = terakhir < akhir ? terakhir : akhir;

  const belanja = { total: 0, harian: 0, amplop: 0, celengan: 0 };
  let uangMasuk = 0;
  // Saldo awal hari pertama: pos harian awal + transaksi bertanggal sebelum mulai (sama dengan `saldoHarianSebelum`).
  let saldo = posHarianAwal(periode, milik);
  const perTanggal = new Map<Tanggal, IsiHari>();
  for (const t of milik) {
    if (t.tanggal < periode.mulai) {
      saldo += efekPosHarian(t);
      continue;
    }
    let isi = perTanggal.get(t.tanggal);
    if (!isi) {
      isi = { catatan: [], efek: 0, uangMasukHarian: 0, belanjaHarian: 0, ditutup: false, dicelengin: 0 };
      perTanggal.set(t.tanggal, isi);
    }
    isi.efek += efekPosHarian(t);
    if (t.jenis === 'pengeluaran') {
      belanja.total += t.nominal;
      belanja[t.pos.jenis] += t.nominal;
      if (t.pos.jenis === 'harian') isi.belanjaHarian += t.nominal;
      isi.catatan.push(t);
    } else if (t.jenis === 'uang-masuk') {
      uangMasuk += t.nominal;
      if (t.tujuan === 'harian') isi.uangMasukHarian += t.nominal;
      isi.catatan.push(t);
    } else if (t.jenis === 'tutup-hari') {
      isi.ditutup = true;
      isi.dicelengin = t.nominalDicelengin;
    }
  }

  const hari: RekapHari[] = [];
  if (sampai >= periode.mulai) {
    for (const tanggal of daftarTanggal(periode.mulai, sampai)) {
      const isi = perTanggal.get(tanggal);
      const sisaHari = selisihHari(tanggal, akhir) + 1;
      const j = rumusJatah(saldo, isi?.uangMasukHarian ?? 0, isi?.belanjaHarian ?? 0, sisaHari);
      const catatan = (isi?.catatan ?? []).sort((a, b) => (a.dibuatPada < b.dibuatPada ? 1 : a.dibuatPada > b.dibuatPada ? -1 : 0));
      let belanjaHari = 0;
      let masukHari = 0;
      for (const t of catatan) {
        if (t.jenis === 'pengeluaran') belanjaHari += t.nominal;
        else masukHari += t.nominal;
      }
      hari.push({
        tanggal,
        hariKe: selisihHari(periode.mulai, tanggal) + 1,
        catatan,
        belanja: belanjaHari,
        uangMasuk: masukHari,
        jatah: {
          jatah: j.jatah,
          sisaJatah: j.sisaJatah,
          saldoHabis: j.saldoHabis,
          ditutup: isi?.ditutup ?? false,
          dicelengin: isi?.dicelengin ?? 0,
        },
      });
      saldo += isi?.efek ?? 0;
    }
  }
  hari.reverse();
  // Sama dengan `belanja.total`: catatan bertanggal sebelum mulai periode tidak ikut.
  const perMetode = belanjaPerMetode(milik.filter((t) => t.tanggal >= periode.mulai));
  return { hari, belanja, perMetode, uangMasuk };
}

export interface ArsipPeriode {
  periode: Periode;
  /** Semua pengeluaran periode itu, dari pos mana pun. */
  belanja: number;
  /** Jumlah pengeluaran dan uang masuk tambahan yang tidak dihapus. */
  jumlahCatatan: number;
}

/**
 * Periode yang sudah ditutup, terbaru di atas. Catatannya tidak pernah dihapus saat periode ditutup,
 * jadi tetap bisa dilihat lewat `rekapPeriode`.
 */
export function arsipPeriode(data: DataAnggaran): ArsipPeriode[] {
  const per = new Map<string, { belanja: number; jumlahCatatan: number }>();
  for (const t of data.transaksi) {
    if (t.dihapusPada || (t.jenis !== 'pengeluaran' && t.jenis !== 'uang-masuk')) continue;
    const isi = per.get(t.periodeId) ?? { belanja: 0, jumlahCatatan: 0 };
    if (t.jenis === 'pengeluaran') isi.belanja += t.nominal;
    isi.jumlahCatatan += 1;
    per.set(t.periodeId, isi);
  }
  return data.periode
    .filter((p) => p.status === 'ditutup')
    .sort((a, b) => (a.mulai < b.mulai ? 1 : a.mulai > b.mulai ? -1 : 0))
    .map((periode) => ({ periode, belanja: per.get(periode.id)?.belanja ?? 0, jumlahCatatan: per.get(periode.id)?.jumlahCatatan ?? 0 }));
}
