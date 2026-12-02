import { berhasil, gagal, type Hasil } from './hasil';
import { apakahNominal, formatRupiah } from './nominal';
import { transaksiAktif } from './saldo';
import { apakahTanggal, selisihHari } from './tanggal';
import type { DataAnggaran, Meta, Periode, Tanggal, Transaksi, TransaksiTransferBank } from './tipe';
import { rapikanCatatan } from './validasi';

/** Pengingat transfer muncul bila transfer terakhir lebih dari sekian hari lalu. */
export const BATAS_HARI_TRANSFER = 7;

export interface SaldoCelengan {
  /** Uang yang sudah dicatat masuk celengan tapi masih dipegang tunai/di dompet. */
  belumDitransfer: number;
  sudahDitransfer: number;
  total: number;
  transferTerakhir: Tanggal | null;
  /** Tanggal setoran celengan paling awal; acuan pengingat bila belum pernah transfer. */
  setoranPertama: Tanggal | null;
}

interface Mutasi {
  tanggal: Tanggal;
  urutan: string;
  jenis: 'setor' | 'transfer' | 'ambil';
  nominal: number;
}

function daftarMutasi(periode: readonly Periode[], transaksi: readonly Transaksi[]): Mutasi[] {
  const mutasi: Mutasi[] = [];
  for (const p of periode) {
    if (p.nabungDiDepan > 0) {
      mutasi.push({ tanggal: p.mulai, urutan: p.dibuatPada, jenis: 'setor', nominal: p.nabungDiDepan });
    }
  }
  for (const t of transaksiAktif(transaksi)) {
    const dasar = { tanggal: t.tanggal, urutan: t.dibuatPada };
    if (t.jenis === 'uang-masuk' && t.tujuan === 'celengan') {
      mutasi.push({ ...dasar, jenis: 'setor', nominal: t.nominal });
    } else if (t.jenis === 'tutup-hari' && t.nominalDicelengin > 0) {
      mutasi.push({ ...dasar, jenis: 'setor', nominal: t.nominalDicelengin });
    } else if (t.jenis === 'tutup-periode') {
      // Pengambilan untuk menutup kekurangan dicatat sebelum setoran sisa dari record yang sama, jadi
      // besarnya tidak bergantung pada berapa sisa yang dicelengin saat periode ditutup.
      if ((t.diambil ?? 0) > 0) mutasi.push({ ...dasar, jenis: 'ambil', nominal: t.diambil ?? 0 });
      const nominal = t.harianDicelengin + t.amplop.reduce((jumlah, a) => jumlah + a.dicelengin, 0);
      if (nominal > 0) mutasi.push({ ...dasar, jenis: 'setor', nominal });
    } else if (t.jenis === 'transfer-bank') {
      mutasi.push({ ...dasar, jenis: 'transfer', nominal: t.nominal });
    } else if (t.jenis === 'pengeluaran' && t.pos.jenis === 'celengan') {
      mutasi.push({ ...dasar, jenis: 'ambil', nominal: t.nominal });
    }
  }
  return mutasi.sort((a, b) => bandingkan(a.tanggal, b.tanggal) || bandingkan(a.urutan, b.urutan));
}

function bandingkan(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Celengan berlaku lintas periode. Pengeluaran dari celengan diambil dari saldo belum ditransfer
 * lebih dulu, sisanya dari saldo yang sudah ditransfer.
 */
export function saldoCelengan(periode: readonly Periode[], transaksi: readonly Transaksi[]): SaldoCelengan {
  let belum = 0;
  let sudah = 0;
  let transferTerakhir: Tanggal | null = null;
  let setoranPertama: Tanggal | null = null;
  for (const m of daftarMutasi(periode, transaksi)) {
    if (m.jenis === 'setor') {
      belum += m.nominal;
      setoranPertama ??= m.tanggal;
    } else if (m.jenis === 'transfer') {
      belum -= m.nominal;
      sudah += m.nominal;
      if (!transferTerakhir || m.tanggal > transferTerakhir) transferTerakhir = m.tanggal;
    } else {
      const dariBelum = Math.min(Math.max(belum, 0), m.nominal);
      belum -= dariBelum;
      sudah -= m.nominal - dariBelum;
    }
  }
  return { belumDitransfer: belum, sudahDitransfer: sudah, total: belum + sudah, transferTerakhir, setoranPertama };
}

/**
 * Kekurangan terbesar celengan sepanjang linimasa, 0 bila selalu cukup. Celengan tidak boleh minus di
 * titik mana pun (bukan hanya di saldo akhir), dan transfer tidak boleh melebihi uang yang masih di
 * rumah pada tanggal transfer. Pengecekan saldo akhir saja membiarkan pengambilan bertanggal mundur
 * menciptakan saldo "belum ditransfer" palsu.
 */
export function kekuranganCelengan(periode: readonly Periode[], transaksi: readonly Transaksi[]): number {
  let belum = 0;
  let sudah = 0;
  let kurang = 0;
  for (const m of daftarMutasi(periode, transaksi)) {
    if (m.jenis === 'setor') {
      belum += m.nominal;
    } else if (m.jenis === 'transfer') {
      belum -= m.nominal;
      sudah += m.nominal;
      kurang = Math.max(kurang, -belum);
    } else {
      const dariBelum = Math.min(Math.max(belum, 0), m.nominal);
      belum -= dariBelum;
      sudah -= m.nominal - dariBelum;
    }
    kurang = Math.max(kurang, -(belum + sudah));
  }
  return kurang;
}

/** Saldo belum ditransfer > 0 dan transfer terakhir (atau setoran pertama bila belum pernah transfer) > 7 hari lalu. */
export function perluPengingatTransfer(saldo: SaldoCelengan, hariIni: Tanggal): boolean {
  if (saldo.belumDitransfer <= 0) return false;
  const acuan = saldo.transferTerakhir ?? saldo.setoranPertama;
  return acuan !== null && selisihHari(acuan, hariIni) > BATAS_HARI_TRANSFER;
}

export interface InputTransfer {
  nominal: number;
  catatan?: string;
}

/** Catat "Sudah ditransfer ke bank Rp X" bertanggal hari ini, menempel ke periode terbaru. */
export function tandaiTransfer(
  data: DataAnggaran,
  input: InputTransfer,
  hariIni: Tanggal,
  meta: Meta,
): Hasil<TransaksiTransferBank> {
  if (!apakahTanggal(hariIni)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal hari ini tidak valid.');
  if (!apakahNominal(input.nominal)) {
    return gagal('NOMINAL_TIDAK_VALID', 'Nominal transfer harus bilangan bulat rupiah lebih dari 0.');
  }
  const saldo = saldoCelengan(data.periode, data.transaksi);
  const pesanKurang = gagal(
    'SALDO_CELENGAN_KURANG',
    `Saldo celengan yang belum ditransfer hanya ${formatRupiah(Math.max(saldo.belumDitransfer, 0))}.`,
  );
  if (input.nominal > saldo.belumDitransfer) return pesanKurang;
  const periode =
    data.periode.find((p) => p.status === 'aktif') ??
    [...data.periode].sort((a, b) => bandingkan(b.mulai, a.mulai))[0];
  if (!periode) return gagal('PERIODE_TIDAK_DITEMUKAN', 'Belum ada periode.');

  const transfer: TransaksiTransferBank = {
    id: meta.buatId(),
    jenis: 'transfer-bank',
    periodeId: periode.id,
    tanggal: hariIni,
    nominal: input.nominal,
    dibuatPada: meta.waktu,
    ...rapikanCatatan(input.catatan),
  };
  if (kekuranganCelengan(data.periode, [...data.transaksi, transfer]) > kekuranganCelengan(data.periode, data.transaksi)) {
    return pesanKurang;
  }
  return berhasil(transfer);
}
