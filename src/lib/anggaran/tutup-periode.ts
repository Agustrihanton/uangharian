import { berhasil, gagal, type Hasil } from './hasil';
import { apakahNominal, formatRupiah } from './nominal';
import { akhirPeriode, buatPeriode, type Alokasi, type InputPeriode } from './periode';
import { saldoAmplop, saldoHarian, type SaldoAmplop } from './saldo';
import { apakahTanggal } from './tanggal';
import type {
  DataAnggaran,
  Meta,
  Periode,
  PindahSisaAmplop,
  Tanggal,
  Transaksi,
  TransaksiTutupPeriode,
  TransaksiUangMasuk,
} from './tipe';

export const CATATAN_SISA_PERIODE = 'Sisa periode lalu';

/** Periode aktif yang tanggal gajiannya sudah tiba. */
export function perluTutupPeriode(periode: Periode, hariIni: Tanggal): boolean {
  return periode.status === 'aktif' && hariIni >= periode.gajianBerikutnya;
}

export interface RingkasanTutupPeriode {
  periodeId: string;
  akhir: Tanggal;
  bisaDitutup: boolean;
  /** Sisa pos harian; bila minus tidak ada yang bisa dicelengin atau dibawa. */
  sisaHarian: number;
  amplop: SaldoAmplop[];
}

export function ringkasanTutupPeriode(
  periode: Periode,
  transaksi: readonly Transaksi[],
  hariIni: Tanggal,
): RingkasanTutupPeriode {
  return {
    periodeId: periode.id,
    akhir: akhirPeriode(periode),
    bisaDitutup: perluTutupPeriode(periode, hariIni),
    sisaHarian: saldoHarian(periode, transaksi),
    amplop: saldoAmplop(periode, transaksi),
  };
}

export interface PilihanTutupPeriode {
  /** Bagian sisa pos harian yang dicelengin, 0 sampai sisa. */
  harianDicelengin: number;
  /** amplopId ke nominal yang dicelengin; amplop yang tidak disebut dianggap 0. */
  amplopDicelengin: Record<string, number>;
}

export interface HasilTutupPeriode {
  /** Periode lama dengan status `ditutup`. */
  periodeLama: Periode;
  periodeBaru: Periode;
  alokasiBaru: Alokasi;
  /** Record `tutup-periode` di periode lama, plus `uang-masuk` sisa yang dibawa ke periode baru bila ada. */
  transaksi: Transaksi[];
}

/**
 * Tutup periode lalu buat periode baru. Sisa positif yang tidak dicelengin dibawa ke pos harian
 * periode baru sebagai uang masuk "Sisa periode lalu". Simpan semua hasilnya dalam satu transaksi DB.
 */
export function tutupPeriode(
  data: DataAnggaran,
  periodeId: string,
  pilihan: PilihanTutupPeriode,
  inputBaru: InputPeriode,
  hariIni: Tanggal,
  meta: Meta,
): Hasil<HasilTutupPeriode> {
  const periode = data.periode.find((p) => p.id === periodeId);
  if (!periode) return gagal('PERIODE_TIDAK_DITEMUKAN', 'Periode tidak ditemukan.');
  if (periode.status !== 'aktif') return gagal('PERIODE_DITUTUP', 'Periode ini sudah ditutup.');
  if (!apakahTanggal(hariIni)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal hari ini tidak valid.');
  if (!perluTutupPeriode(periode, hariIni)) {
    return gagal('PERIODE_BELUM_BERAKHIR', `Periode baru bisa ditutup mulai tanggal gajian ${periode.gajianBerikutnya}.`);
  }
  if (apakahTanggal(inputBaru.mulai) && inputBaru.mulai < periode.gajianBerikutnya) {
    return gagal('PERIODE_BERTUMPUK', `Periode baru paling cepat mulai ${periode.gajianBerikutnya}.`);
  }

  const ringkasan = ringkasanTutupPeriode(periode, data.transaksi, hariIni);
  const sisaHarian = Math.max(ringkasan.sisaHarian, 0);
  if (!apakahNominal(pilihan.harianDicelengin, true) || pilihan.harianDicelengin > sisaHarian) {
    return gagal('NOMINAL_TIDAK_VALID', `Sisa pos harian yang bisa dicelengin 0 sampai ${formatRupiah(sisaHarian)}.`);
  }
  for (const amplopId of Object.keys(pilihan.amplopDicelengin)) {
    if (!ringkasan.amplop.some((a) => a.amplopId === amplopId)) {
      return gagal('AMPLOP_TIDAK_DITEMUKAN', 'Amplop tidak ditemukan di periode ini.');
    }
  }
  const amplop: PindahSisaAmplop[] = [];
  for (const a of ringkasan.amplop) {
    const sisa = Math.max(a.sisa, 0);
    const dicelengin = pilihan.amplopDicelengin[a.amplopId] ?? 0;
    if (!apakahNominal(dicelengin, true) || dicelengin > sisa) {
      return gagal('NOMINAL_TIDAK_VALID', `Sisa amplop "${a.nama}" yang bisa dicelengin 0 sampai ${formatRupiah(sisa)}.`);
    }
    amplop.push({ amplopId: a.amplopId, dicelengin, dibawa: sisa - dicelengin });
  }

  const periodeLama: Periode = { ...periode, status: 'ditutup', ditutupPada: meta.waktu };
  const lainnya = data.periode.map((p) => (p.id === periode.id ? periodeLama : p));
  const baru = buatPeriode(inputBaru, lainnya, meta);
  if (!baru.ok) return baru;
  const periodeBaru = baru.nilai.periode;

  const harianDibawa = sisaHarian - pilihan.harianDicelengin;
  const catatTutup: TransaksiTutupPeriode = {
    id: meta.buatId(),
    jenis: 'tutup-periode',
    periodeId: periode.id,
    tanggal: ringkasan.akhir,
    harianDicelengin: pilihan.harianDicelengin,
    harianDibawa,
    amplop,
    dibuatPada: meta.waktu,
  };
  const transaksi: Transaksi[] = [catatTutup];
  const totalDibawa = harianDibawa + amplop.reduce((jumlah, a) => jumlah + a.dibawa, 0);
  if (totalDibawa > 0) {
    const sisaDibawa: TransaksiUangMasuk = {
      id: meta.buatId(),
      jenis: 'uang-masuk',
      periodeId: periodeBaru.id,
      tanggal: periodeBaru.mulai,
      nominal: totalDibawa,
      tujuan: 'harian',
      catatan: CATATAN_SISA_PERIODE,
      dibuatPada: meta.waktu,
    };
    transaksi.push(sisaDibawa);
  }
  return berhasil({ periodeLama, periodeBaru, alokasiBaru: baru.nilai.alokasi, transaksi });
}
