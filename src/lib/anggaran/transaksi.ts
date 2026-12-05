import { kekuranganCelengan, saldoCelengan } from './celengan';
import { METODE_TUNAI } from './metode-bayar';
import { berhasil, gagal, type Gagal, type Hasil } from './hasil';
import { apakahNominal, formatRupiah } from './nominal';
import type { DataAnggaran, Meta, Periode, Pos, Tanggal, TransaksiPengeluaran, TransaksiUangMasuk } from './tipe';
import { periodeUntukDicatat, rapikanCatatan } from './validasi';

export interface InputPengeluaran {
  periodeId: string;
  tanggal: Tanggal;
  nominal: number;
  pos: Pos;
  catatan?: string;
  /** Id metode bayar; kosong atau `METODE_TUNAI` disimpan tanpa kolom ini (berarti tunai). */
  metodeBayar?: string;
}

export type PerubahanPengeluaran = Omit<InputPengeluaran, 'periodeId'>;

export interface InputUangMasuk {
  periodeId: string;
  tanggal: Tanggal;
  nominal: number;
  tujuan: 'harian' | 'celengan';
  catatan?: string;
}

function rapikanMetode(metodeBayar: string | undefined): { metodeBayar?: string } {
  const id = metodeBayar?.trim();
  return id && id !== METODE_TUNAI ? { metodeBayar: id } : {};
}

function salinPos(pos: Pos): Pos {
  if (pos.jenis === 'amplop') return { jenis: 'amplop', amplopId: pos.amplopId };
  return pos.jenis === 'celengan' ? { jenis: 'celengan' } : { jenis: 'harian' };
}

function validasiPengeluaran(
  data: DataAnggaran,
  periode: Periode,
  nominal: number,
  pos: Pos,
  abaikanId?: string,
): Gagal | null {
  if (!apakahNominal(nominal)) {
    return gagal('NOMINAL_TIDAK_VALID', 'Nominal pengeluaran harus bilangan bulat rupiah lebih dari 0.');
  }
  if (pos.jenis === 'amplop') {
    if (!periode.amplop.some((a) => a.id === pos.amplopId)) {
      return gagal('AMPLOP_TIDAK_DITEMUKAN', 'Amplop tidak ditemukan di periode ini.');
    }
  } else if (pos.jenis === 'celengan') {
    const lain = data.transaksi.filter((t) => t.id !== abaikanId);
    const saldo = saldoCelengan(data.periode, lain);
    if (nominal > saldo.total) {
      return gagal('SALDO_CELENGAN_KURANG', `Saldo celengan hanya ${formatRupiah(Math.max(saldo.total, 0))}.`);
    }
  } else if (pos.jenis !== 'harian') {
    return gagal('PILIHAN_TIDAK_VALID', 'Pos pengeluaran tidak dikenal.');
  }
  return null;
}

/**
 * Pengeluaran dari celengan juga dicek di sepanjang linimasa: catatan bertanggal mundur tidak boleh
 * membuat celengan minus pada tanggal itu walau saldo akhirnya cukup.
 */
function cekLinimasaCelengan(data: DataAnggaran, baru: TransaksiPengeluaran): Hasil<TransaksiPengeluaran> {
  const lain = data.transaksi.filter((t) => t.id !== baru.id);
  if (kekuranganCelengan(data.periode, [...lain, baru]) > kekuranganCelengan(data.periode, data.transaksi)) {
    return gagal('SALDO_CELENGAN_KURANG', `Saldo celengan pada tanggal ${baru.tanggal} belum cukup untuk ${formatRupiah(baru.nominal)}.`);
  }
  return berhasil(baru);
}

/** Pengeluaran baru ke pos harian, satu amplop, atau celengan. Saldo pos harian dan amplop boleh minus. */
export function catatPengeluaran(
  data: DataAnggaran,
  input: InputPengeluaran,
  hariIni: Tanggal,
  meta: Meta,
): Hasil<TransaksiPengeluaran> {
  const cek = periodeUntukDicatat(data, input.periodeId, input.tanggal, hariIni);
  if (!cek.ok) return cek;
  const galat = validasiPengeluaran(data, cek.nilai, input.nominal, input.pos);
  if (galat) return galat;
  return cekLinimasaCelengan(data, {
    id: meta.buatId(),
    jenis: 'pengeluaran',
    periodeId: input.periodeId,
    tanggal: input.tanggal,
    nominal: input.nominal,
    pos: salinPos(input.pos),
    dibuatPada: meta.waktu,
    ...rapikanCatatan(input.catatan),
    ...rapikanMetode(input.metodeBayar),
  });
}

function cariPengeluaran(data: DataAnggaran, id: string): Hasil<TransaksiPengeluaran> {
  const t = data.transaksi.find((x) => x.id === id);
  if (!t || t.jenis !== 'pengeluaran' || t.dihapusPada) {
    return gagal('TRANSAKSI_TIDAK_DITEMUKAN', 'Pengeluaran tidak ditemukan.');
  }
  return berhasil(t);
}

/** Mengembalikan record yang sama (id dan `dibuatPada` tetap) dengan isi baru dan `diubahPada`. */
export function ubahPengeluaran(
  data: DataAnggaran,
  id: string,
  perubahan: PerubahanPengeluaran,
  hariIni: Tanggal,
  waktu: string,
): Hasil<TransaksiPengeluaran> {
  const lama = cariPengeluaran(data, id);
  if (!lama.ok) return lama;
  const cek = periodeUntukDicatat(data, lama.nilai.periodeId, perubahan.tanggal, hariIni);
  if (!cek.ok) return cek;
  const galat = validasiPengeluaran(data, cek.nilai, perubahan.nominal, perubahan.pos, id);
  if (galat) return galat;
  const { catatan: _catatanLama, metodeBayar: _metodeLama, ...tanpaCatatan } = lama.nilai;
  return cekLinimasaCelengan(data, {
    ...tanpaCatatan,
    tanggal: perubahan.tanggal,
    nominal: perubahan.nominal,
    pos: salinPos(perubahan.pos),
    diubahPada: waktu,
    ...rapikanCatatan(perubahan.catatan),
    ...rapikanMetode(perubahan.metodeBayar),
  });
}

/** Soft delete: record dikembalikan dengan `dihapusPada`, simpan ulang lewat repository. */
export function hapusPengeluaran(data: DataAnggaran, id: string, waktu: string): Hasil<TransaksiPengeluaran> {
  const lama = cariPengeluaran(data, id);
  if (!lama.ok) return lama;
  const periode = data.periode.find((p) => p.id === lama.nilai.periodeId);
  if (periode?.status !== 'aktif') {
    return gagal('PERIODE_DITUTUP', 'Periode ini sudah ditutup dan tidak bisa diubah.');
  }
  return berhasil({ ...lama.nilai, dihapusPada: waktu });
}

/** Uang masuk tambahan (bonus, THR, kiriman) ke pos harian atau langsung ke celengan. */
export function catatUangMasuk(
  data: DataAnggaran,
  input: InputUangMasuk,
  hariIni: Tanggal,
  meta: Meta,
): Hasil<TransaksiUangMasuk> {
  const cek = periodeUntukDicatat(data, input.periodeId, input.tanggal, hariIni);
  if (!cek.ok) return cek;
  if (!apakahNominal(input.nominal)) {
    return gagal('NOMINAL_TIDAK_VALID', 'Nominal uang masuk harus bilangan bulat rupiah lebih dari 0.');
  }
  if (input.tujuan !== 'harian' && input.tujuan !== 'celengan') {
    return gagal('PILIHAN_TIDAK_VALID', 'Pilih tujuan uang masuk: pos harian atau celengan.');
  }
  return berhasil({
    id: meta.buatId(),
    jenis: 'uang-masuk',
    periodeId: input.periodeId,
    tanggal: input.tanggal,
    nominal: input.nominal,
    tujuan: input.tujuan,
    dibuatPada: meta.waktu,
    ...rapikanCatatan(input.catatan),
  });
}
