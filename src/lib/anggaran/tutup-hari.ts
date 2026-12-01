import { berhasil, gagal, type Hasil } from './hasil';
import { hitungJatahHari } from './jatah';
import { akhirPeriode } from './periode';
import { transaksiPeriode } from './saldo';
import { apakahJam, apakahTanggal, daftarTanggal, selisihHari, tambahHari } from './tanggal';
import type { DataAnggaran, Meta, Periode, PilihanTutupHari, Tanggal, Transaksi, TransaksiTutupHari } from './tipe';
import { periodeUntukDicatat } from './validasi';

/** Mulai jam ini, hari ini ikut ditanyakan untuk ditutup. */
export const JAM_TANYA_TUTUP_HARI = '19:00';
/** Hari yang lebih lama dari ini tidak ditanyakan lagi dan otomatis dianggap "jadi tambahan". */
export const BATAS_HARI_KE_BELAKANG = 7;

function tanggalSudahDitutup(periode: Periode, transaksi: readonly Transaksi[]): Set<Tanggal> {
  return new Set(
    transaksiPeriode(transaksi, periode.id)
      .filter((t) => t.jenis === 'tutup-hari')
      .map((t) => t.tanggal),
  );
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
 * yang belum ditutup, ditambah hari ini bila `jam` sudah >= 19:00. Urut dari yang terlama.
 */
export function hariBelumDitutup(
  periode: Periode,
  transaksi: readonly Transaksi[],
  hariIni: Tanggal,
  jam: string,
): Tanggal[] {
  if (periode.status !== 'aktif' || !apakahTanggal(hariIni) || !apakahJam(jam)) return [];
  const hasil = hariLaluBelumDitutup(periode, transaksi, hariIni);
  const hariIniDalamPeriode = hariIni >= periode.mulai && hariIni <= akhirPeriode(periode);
  if (jam >= JAM_TANYA_TUTUP_HARI && hariIniDalamPeriode && !tanggalSudahDitutup(periode, transaksi).has(hariIni)) {
    hasil.push(hariIni);
  }
  return hasil;
}

export function harusTanyaTutupHari(
  periode: Periode,
  transaksi: readonly Transaksi[],
  hariIni: Tanggal,
  jam: string,
): boolean {
  return hariBelumDitutup(periode, transaksi, hariIni, jam).length > 0;
}

export interface InputTutupHari {
  periodeId: string;
  tanggal: Tanggal;
  /**
   * Sisa jatah positif: `celengin` untuk hari ini, `celengin` atau `tambahan` untuk hari yang sudah lewat.
   * Sisa nol atau minus: `konfirmasi`.
   */
  pilihan: PilihanTutupHari;
}

/**
 * Tutup satu hari. Hari harus ditutup berurutan dari yang terlama supaya jatah hari yang sudah
 * ditutup tidak berubah. Tombol manual boleh menutup hari ini sebelum jam 19:00.
 *
 * Sisa positif hari ini hanya bisa dicelengin, supaya sisa dikumpulkan terpisah dan jatah besok
 * tetap angka biasa. `tambahan` hanya untuk hari yang sudah lewat, karena belanja hari itu
 * mungkin ada yang lupa dicatat.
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
  const sisa = jatah.nilai.sisaJatah;
  if (sisa > 0 && input.tanggal === hariIni && input.pilihan !== 'celengin') {
    return gagal('PILIHAN_TIDAK_VALID', 'Sisa jatah hari ini dicelengin, supaya jatah besok tetap seperti biasa.');
  }
  if (sisa > 0 && input.pilihan !== 'celengin' && input.pilihan !== 'tambahan') {
    return gagal('PILIHAN_TIDAK_VALID', 'Pilih celengin atau jadi tambahan hari berikutnya.');
  }
  if (sisa <= 0 && input.pilihan !== 'konfirmasi') {
    return gagal('PILIHAN_TIDAK_VALID', 'Sisa jatah hari ini kosong, cukup konfirmasi.');
  }

  // sisaJatah <= saldoAkhirHari karena jatah = floor(saldo / sisa hari), jadi celengin tidak pernah membuat pos harian minus.
  return berhasil({
    id: idTutupHari(periode.id, input.tanggal),
    jenis: 'tutup-hari',
    periodeId: periode.id,
    tanggal: input.tanggal,
    pilihan: input.pilihan,
    nominalDicelengin: input.pilihan === 'celengin' ? sisa : 0,
    dibuatPada: meta.waktu,
  });
}
