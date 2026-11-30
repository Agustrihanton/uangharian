import { hitungJatahHari, type JatahHari } from './jatah';
import { akhirPeriode, alokasiPeriode } from './periode';
import { saldoAmplop, saldoHarian, type SaldoAmplop } from './saldo';
import { selisihHari } from './tanggal';
import type { Periode, Tanggal, Transaksi } from './tipe';

export interface RingkasanPeriode {
  status: 'belum-mulai' | 'berjalan' | 'berakhir';
  akhir: Tanggal;
  /** Sisa hari termasuk hari ini; seluruh hari bila belum mulai, 0 bila sudah berakhir. */
  sisaHari: number;
  /** Saldo pos harian saat ini, setelah semua transaksi tercatat. */
  saldoHarian: number;
  amplop: SaldoAmplop[];
  tagihanBelumDibayar: number;
  /** Hanya terisi saat periode berjalan. */
  jatahHariIni: JatahHari | null;
}

/** Data utama layar beranda untuk satu periode. */
export function ringkasanPeriode(periode: Periode, transaksi: readonly Transaksi[], hariIni: Tanggal): RingkasanPeriode {
  const akhir = akhirPeriode(periode);
  const status = hariIni < periode.mulai ? 'belum-mulai' : hariIni > akhir ? 'berakhir' : 'berjalan';
  const jatah = status === 'berjalan' ? hitungJatahHari(periode, transaksi, hariIni) : null;
  return {
    status,
    akhir,
    sisaHari:
      status === 'berjalan'
        ? selisihHari(hariIni, akhir) + 1
        : status === 'belum-mulai'
          ? alokasiPeriode(periode).jumlahHari
          : 0,
    saldoHarian: saldoHarian(periode, transaksi),
    amplop: saldoAmplop(periode, transaksi),
    tagihanBelumDibayar: periode.tagihan.filter((t) => !t.sudahDibayar).reduce((jumlah, t) => jumlah + t.nominal, 0),
    jatahHariIni: jatah?.ok ? jatah.nilai : null,
  };
}
