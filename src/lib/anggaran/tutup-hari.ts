import { kekuranganCelengan } from './celengan';
import { berhasil, gagal, type Hasil } from './hasil';
import { hitungJatahHari } from './jatah';
import { formatRupiah } from './nominal';
import { akhirPeriode } from './periode';
import { transaksiPeriode } from './saldo';
import { apakahJam, apakahTanggal, daftarTanggal, selisihHari, tambahHari } from './tanggal';
import type {
  DataAnggaran,
  Meta,
  Periode,
  PilihanTutupHari,
  Tanggal,
  Transaksi,
  TransaksiPengeluaran,
  TransaksiTutupHari,
} from './tipe';
import { periodeUntukDicatat } from './validasi';

/** Hari yang lebih lama dari ini tidak ditanyakan lagi, otomatis dianggap "jadi tambahan", dan tidak bisa dibuka lagi. */
export const BATAS_HARI_KE_BELAKANG = 7;

function tanggalSudahDitutup(periode: Periode, transaksi: readonly Transaksi[]): Set<Tanggal> {
  return new Set(
    transaksiPeriode(transaksi, periode.id)
      .filter((t) => t.jenis === 'tutup-hari')
      .map((t) => t.tanggal),
  );
}

/** Record tutup hari aktif dengan tanggal paling akhir di periode ini, atau `null` bila belum ada. */
export function tutupHariTerakhir(periode: Periode, transaksi: readonly Transaksi[]): TransaksiTutupHari | null {
  let hasil: TransaksiTutupHari | null = null;
  for (const t of transaksiPeriode(transaksi, periode.id)) {
    if (t.jenis === 'tutup-hari' && (hasil === null || t.tanggal > hasil.tanggal)) hasil = t;
  }
  return hasil;
}

/**
 * Id tetap per hari: dua tab (atau aplikasi terpasang dan tab browser) yang menutup hari yang sama
 * menulis record yang sama, bukan dua record dengan celengin ganda.
 */
export function idTutupHari(periodeId: string, tanggal: Tanggal): string {
  return `tutup-hari:${periodeId}:${tanggal}`;
}

function terakhirDitutup(tertutup: ReadonlySet<Tanggal>): Tanggal | null {
  let hasil: Tanggal | null = null;
  for (const t of tertutup) if (hasil === null || t > hasil) hasil = t;
  return hasil;
}

/**
 * Hari kemarin sampai 7 hari ke belakang (di dalam periode) yang belum ditutup, urut dari yang terlama.
 * Hari sebelum hari terakhir yang sudah ditutup tidak ditanyakan lagi (otomatis jadi tambahan), supaya
 * jatah hari yang sudah ditutup tidak berubah, misalnya setelah tanggal mulai periode dimundurkan.
 */
function hariLaluBelumDitutup(periode: Periode, transaksi: readonly Transaksi[], hariIni: Tanggal): Tanggal[] {
  const tertutup = tanggalSudahDitutup(periode, transaksi);
  const terakhir = terakhirDitutup(tertutup);
  const batasLama = tambahHari(hariIni, -BATAS_HARI_KE_BELAKANG);
  const kemarin = tambahHari(hariIni, -1);
  const akhir = akhirPeriode(periode);
  let dari = periode.mulai > batasLama ? periode.mulai : batasLama;
  if (terakhir !== null && tambahHari(terakhir, 1) > dari) dari = tambahHari(terakhir, 1);
  const sampai = akhir < kemarin ? akhir : kemarin;
  if (dari > sampai) return [];
  return daftarTanggal(dari, sampai).filter((t) => !tertutup.has(t));
}

/**
 * Hari yang perlu ditanyakan untuk ditutup saat aplikasi dibuka: hari-hari lalu (maksimal 7 ke belakang)
 * yang belum ditutup, ditambah hari ini bila `jam >= jamTanya`. `jamTanya` adalah jam pengingat dari
 * pengaturan (BRIEF P15); jam yang tidak valid menghasilkan daftar kosong. Urut dari yang terlama.
 */
export function hariBelumDitutup(
  periode: Periode,
  transaksi: readonly Transaksi[],
  hariIni: Tanggal,
  jam: string,
  jamTanya: string,
): Tanggal[] {
  if (periode.status !== 'aktif' || !apakahTanggal(hariIni) || !apakahJam(jam) || !apakahJam(jamTanya)) return [];
  const hasil = hariLaluBelumDitutup(periode, transaksi, hariIni);
  const hariIniDalamPeriode = hariIni >= periode.mulai && hariIni <= akhirPeriode(periode);
  if (jam >= jamTanya && hariIniDalamPeriode && !tanggalSudahDitutup(periode, transaksi).has(hariIni)) {
    hasil.push(hariIni);
  }
  return hasil;
}

export function harusTanyaTutupHari(
  periode: Periode,
  transaksi: readonly Transaksi[],
  hariIni: Tanggal,
  jam: string,
  jamTanya: string,
): boolean {
  return hariBelumDitutup(periode, transaksi, hariIni, jam, jamTanya).length > 0;
}

export interface InputTutupHari {
  periodeId: string;
  tanggal: Tanggal;
  /**
   * Sisa jatah positif: hari ini `celengin` bila `bisaDicelengin > 0`, selain itu `tambahan`. Hari yang
   * sudah lewat boleh `tambahan`, atau `celengin` bila `bisaDicelengin > 0`. Sisa nol atau minus: `konfirmasi`.
   */
  pilihan: PilihanTutupHari;
}

const PESAN_MENUTUP_KEKURANGAN = 'dipakai menutup belanja lebih di hari sebelumnya, jadi tidak ada yang dicelengin';

/**
 * Tutup satu hari. Hari harus ditutup berurutan dari yang terlama supaya jatah hari yang sudah
 * ditutup tidak berubah. Tombol manual boleh menutup hari ini sebelum jam pengingat.
 *
 * Yang dicelengin hanya `bisaDicelengin` (BRIEF P12); sisa jatah lainnya tetap di uang harian supaya
 * jatah pulih ke angka biasa. Hari ini dengan surplus hanya bisa dicelengin (P10), dan tanpa surplus
 * ditutup sebagai `tambahan`. `tambahan` selalu boleh untuk hari yang sudah lewat, karena belanja hari
 * itu mungkin ada yang lupa dicatat.
 */
export function tutupHari(
  data: DataAnggaran,
  input: InputTutupHari,
  hariIni: Tanggal,
  meta: Meta,
): Hasil<TransaksiTutupHari> {
  const cek = periodeUntukDicatat(data, input.periodeId, input.tanggal, hariIni);
  if (!cek.ok) return cek;
  const periode = cek.nilai;
  if (selisihHari(input.tanggal, hariIni) > BATAS_HARI_KE_BELAKANG) {
    return gagal(
      'HARI_TERLALU_LAMA',
      `Hari lebih dari ${BATAS_HARI_KE_BELAKANG} hari lalu otomatis dianggap jadi tambahan dan tidak perlu ditutup.`,
    );
  }
  const tertutup = tanggalSudahDitutup(periode, data.transaksi);
  if (tertutup.has(input.tanggal)) {
    return gagal('HARI_SUDAH_DITUTUP', 'Hari ini sudah ditutup.');
  }
  const terakhir = terakhirDitutup(tertutup);
  if (terakhir !== null && input.tanggal < terakhir) {
    return gagal('HARI_SUDAH_DITUTUP', `Hari sesudahnya (${terakhir}) sudah ditutup, jadi hari ini otomatis jadi tambahan.`);
  }
  const sebelumnya = hariLaluBelumDitutup(periode, data.transaksi, hariIni).filter((t) => t < input.tanggal);
  if (sebelumnya.length > 0) {
    return gagal('HARI_SEBELUMNYA_BELUM_DITUTUP', `Tutup dulu tanggal ${sebelumnya[0]}.`);
  }

  const jatah = hitungJatahHari(periode, data.transaksi, input.tanggal);
  if (!jatah.ok) return jatah;
  const { sisaJatah: sisa, bisaDicelengin: bisa } = jatah.nilai;
  if (sisa <= 0) {
    if (input.pilihan !== 'konfirmasi') return gagal('PILIHAN_TIDAK_VALID', 'Sisa jatah hari ini kosong, cukup konfirmasi.');
  } else if (input.tanggal === hariIni) {
    if (bisa > 0 && input.pilihan !== 'celengin') {
      return gagal('PILIHAN_TIDAK_VALID', `Sisa jatah hari ini dicelengin ${formatRupiah(bisa)}, supaya jatah besok tetap seperti biasa.`);
    }
    if (bisa === 0 && input.pilihan !== 'tambahan') {
      return gagal('PILIHAN_TIDAK_VALID', `Sisa jatah hari ini ${PESAN_MENUTUP_KEKURANGAN}.`);
    }
  } else if (input.pilihan === 'celengin' ? bisa === 0 : input.pilihan !== 'tambahan') {
    return gagal(
      'PILIHAN_TIDAK_VALID',
      bisa > 0 ? 'Pilih celengin atau jadi tambahan hari berikutnya.' : `Sisa jatah hari itu ${PESAN_MENUTUP_KEKURANGAN}.`,
    );
  }

  // bisaDicelengin <= saldoAkhirHari - garis rencana, jadi celengin tidak pernah membuat pos harian minus.
  return berhasil({
    id: idTutupHari(periode.id, input.tanggal),
    jenis: 'tutup-hari',
    periodeId: periode.id,
    tanggal: input.tanggal,
    pilihan: input.pilihan,
    nominalDicelengin: input.pilihan === 'celengin' ? bisa : 0,
    dibuatPada: meta.waktu,
  });
}

export interface InputBatalTutupHari {
  periodeId: string;
  tanggal: Tanggal;
}

/**
 * Buka lagi tutup hari (BRIEF P15) lewat soft delete. Hanya tutup hari terakhir di periode aktif, paling
 * lama 7 hari lalu, dan hanya bila celengan tidak jadi minus di titik mana pun (misalnya celengin hari itu
 * sudah ditransfer). Menutup ulang tanggal itu menulis record ber-id sama tanpa `dihapusPada`.
 */
export function batalTutupHari(
  data: DataAnggaran,
  input: InputBatalTutupHari,
  hariIni: Tanggal,
  waktu: string,
): Hasil<TransaksiTutupHari> {
  const periode = data.periode.find((p) => p.id === input.periodeId);
  if (!periode) return gagal('PERIODE_TIDAK_DITEMUKAN', 'Periode tidak ditemukan.');
  if (periode.status !== 'aktif') return gagal('PERIODE_DITUTUP', 'Periode ini sudah ditutup dan tidak bisa diubah.');
  if (!apakahTanggal(input.tanggal) || !apakahTanggal(hariIni)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal tidak valid.');
  const terakhir = tutupHariTerakhir(periode, data.transaksi);
  if (!terakhir || input.tanggal > terakhir.tanggal) {
    return gagal('TRANSAKSI_TIDAK_DITEMUKAN', 'Hari itu belum ditutup.');
  }
  if (input.tanggal < terakhir.tanggal) {
    return gagal('HARI_SUDAH_DITUTUP', 'Hanya tutup hari terakhir yang bisa dibuka lagi.');
  }
  if (selisihHari(terakhir.tanggal, hariIni) > BATAS_HARI_KE_BELAKANG) {
    return gagal('HARI_TERLALU_LAMA', `Tutup hari lebih dari ${BATAS_HARI_KE_BELAKANG} hari lalu tidak bisa dibuka lagi.`);
  }
  const tanpa = data.transaksi.filter((t) => t.id !== terakhir.id);
  if (kekuranganCelengan(data.periode, tanpa) > kekuranganCelengan(data.periode, data.transaksi)) {
    return gagal(
      'SALDO_CELENGAN_KURANG',
      `${formatRupiah(terakhir.nominalDicelengin)} yang dicelengin hari itu sudah terpakai atau ditransfer, jadi harinya tidak bisa dibuka lagi.`,
    );
  }
  return berhasil({ ...terakhir, dihapusPada: waktu });
}

/** Pengaruh catatan pada belanja uang harian `tanggal`; catatan terhapus atau di pos lain bernilai 0. */
function belanjaHarianPada(t: TransaksiPengeluaran | undefined, tanggal: Tanggal): number {
  return t && !t.dihapusPada && t.pos.jenis === 'harian' && t.tanggal === tanggal ? t.nominal : 0;
}

/**
 * Belanja uang harian yang dicatat atau dinaikkan untuk tanggal tutup hari terakhir lebih dulu mengurangi
 * celengin hari itu (BRIEF P15). Celengin baru = `bisaDicelengin` sesudah belanja itu, tidak pernah lebih
 * besar dari nilai lama. Mengembalikan record tutup hari yang diperbarui untuk disimpan bersama `pengeluaran`
 * (atomik), atau `null` bila tidak ada yang berubah: belanja tidak naik, tanggalnya bukan tutup hari
 * terakhir, celengin sudah 0, atau pengurangannya membuat celengan minus (kelebihan lalu tersebar seperti biasa).
 */
export function sesuaikanTutupHari(
  data: DataAnggaran,
  pengeluaran: TransaksiPengeluaran,
  waktu: string,
): TransaksiTutupHari | null {
  const periode = data.periode.find((p) => p.id === pengeluaran.periodeId);
  if (periode?.status !== 'aktif') return null;
  const lama = tutupHariTerakhir(periode, data.transaksi);
  if (!lama || lama.nominalDicelengin <= 0) return null;

  const sebelumnya = data.transaksi.find((t): t is TransaksiPengeluaran => t.id === pengeluaran.id && t.jenis === 'pengeluaran');
  if (belanjaHarianPada(pengeluaran, lama.tanggal) <= belanjaHarianPada(sebelumnya, lama.tanggal)) return null;

  const denganBelanja = [...data.transaksi.filter((t) => t.id !== pengeluaran.id), pengeluaran];
  const jatah = hitungJatahHari(periode, denganBelanja, lama.tanggal);
  if (!jatah.ok) return null;
  const nominal = Math.min(lama.nominalDicelengin, jatah.nilai.bisaDicelengin);
  if (nominal >= lama.nominalDicelengin) return null;

  const baru: TransaksiTutupHari = {
    ...lama,
    pilihan: nominal > 0 ? 'celengin' : jatah.nilai.sisaJatah > 0 ? 'tambahan' : 'konfirmasi',
    nominalDicelengin: nominal,
    diubahPada: waktu,
  };
  const sesudah = denganBelanja.map((t) => (t.id === baru.id ? baru : t));
  if (kekuranganCelengan(data.periode, sesudah) > kekuranganCelengan(data.periode, data.transaksi)) return null;
  return baru;
}
