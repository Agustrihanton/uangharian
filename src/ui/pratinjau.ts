// Pratinjau angka sebelum menyimpan. Memanggil fungsi mesin hitung yang sama dengan saat menyimpan,
// dengan meta sementara, supaya angka di layar ringkasan persis sama dengan yang nanti tersimpan.
import {
  akhirPeriode,
  buatPeriode,
  CATATAN_SISA_PERIODE,
  hitungAlokasi,
  hitungJatahHari,
  tutupPeriode,
  ubahPeriode,
  type Alokasi,
  type DataAnggaran,
  type InputPeriode,
  type InputUbahPeriode,
  type KodeGalat,
  type PilihanTutupPeriode,
  type Tanggal,
  type Transaksi,
} from '@/lib/anggaran';
import { META_PRATINJAU } from './data/waktu';

export type Pratinjau =
  | { ok: true; alokasi: Alokasi; jatahAwal: number; sisaDibawa: number }
  /**
   * `alokasi` terisi bila input lengkap tapi alokasinya melebihi uang masuk. `kode` dari mesin hitung
   * dipakai wizard untuk menampilkan galat di langkah tempat isiannya.
   */
  | { ok: false; pesan: string; alokasi: Alokasi | null; kode?: KodeGalat };

/** Pratinjau periode pertama (atau periode baru tanpa tutup periode). */
export function pratinjauPeriode(input: InputPeriode): Pratinjau {
  const alokasi = hitungAlokasi(input);
  if (!alokasi.ok) return { ok: false, pesan: alokasi.pesan, kode: alokasi.kode, alokasi: null };
  const hasil = buatPeriode(input, [], META_PRATINJAU);
  if (!hasil.ok) return { ok: false, pesan: hasil.pesan, kode: hasil.kode, alokasi: alokasi.nilai };
  const jatah = hitungJatahHari(hasil.nilai.periode, [], hasil.nilai.periode.mulai);
  return {
    ok: true,
    alokasi: hasil.nilai.alokasi,
    jatahAwal: jatah.ok ? jatah.nilai.jatah : 0,
    sisaDibawa: 0,
  };
}

/** Pratinjau periode baru lewat `tutupPeriode`, termasuk sisa periode lama yang dibawa ke uang harian. */
export function pratinjauTutupPeriode(
  data: DataAnggaran,
  periodeId: string,
  pilihan: PilihanTutupPeriode,
  input: InputPeriode,
  hariIni: Tanggal,
): Pratinjau {
  const alokasi = hitungAlokasi(input);
  if (!alokasi.ok) return { ok: false, pesan: alokasi.pesan, kode: alokasi.kode, alokasi: null };
  const hasil = tutupPeriode(data, periodeId, pilihan, input, hariIni, META_PRATINJAU);
  if (!hasil.ok) return { ok: false, pesan: hasil.pesan, kode: hasil.kode, alokasi: alokasi.nilai };
  const { periodeBaru, transaksi, alokasiBaru } = hasil.nilai;
  const milikBaru: Transaksi[] = transaksi.filter((t) => t.periodeId === periodeBaru.id);
  const jatah = hitungJatahHari(periodeBaru, milikBaru, periodeBaru.mulai);
  const sisa = milikBaru.find((t) => t.jenis === 'uang-masuk');
  return {
    ok: true,
    alokasi: alokasiBaru,
    jatahAwal: jatah.ok ? jatah.nilai.jatah : 0,
    sisaDibawa: sisa && sisa.jenis === 'uang-masuk' ? sisa.nominal : 0,
  };
}

/**
 * Pratinjau ubah periode berjalan. `jatahAwal` adalah jatah pada `tanggalJatah`: hari ini bila masih
 * di dalam periode baru, atau tanggal mulai bila periode baru belum mulai.
 */
export function pratinjauUbahPeriode(
  data: DataAnggaran,
  periodeId: string,
  input: InputUbahPeriode,
  hariIni: Tanggal,
): Pratinjau & { tanggalJatah?: Tanggal } {
  const alokasi = hitungAlokasi(input);
  if (!alokasi.ok) return { ok: false, pesan: alokasi.pesan, kode: alokasi.kode, alokasi: null };
  const hasil = ubahPeriode(data, periodeId, input, META_PRATINJAU);
  if (!hasil.ok) return { ok: false, pesan: hasil.pesan, kode: hasil.kode, alokasi: alokasi.nilai };
  const { periode, transaksi } = hasil.nilai;
  const semua = data.transaksi.map((t) => transaksi.find((x) => x.id === t.id) ?? t);
  const akhir = akhirPeriode(periode);
  const tanggalJatah = hariIni < periode.mulai ? periode.mulai : hariIni > akhir ? akhir : hariIni;
  const jatah = hitungJatahHari(periode, semua, tanggalJatah);
  const sisaDibawa = semua
    .filter((t) => t.periodeId === periode.id && !t.dihapusPada && t.jenis === 'uang-masuk' && t.catatan === CATATAN_SISA_PERIODE)
    .reduce((jumlah, t) => jumlah + (t.jenis === 'uang-masuk' ? t.nominal : 0), 0);
  return { ok: true, alokasi: hasil.nilai.alokasi, jatahAwal: jatah.ok ? jatah.nilai.jatah : 0, sisaDibawa, tanggalJatah };
}
