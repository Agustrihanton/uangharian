import { kekuranganCelengan } from './celengan';
import { berhasil, gagal, type Hasil } from './hasil';
import { apakahNominal, formatRupiah } from './nominal';
import { akhirPeriode, buatPeriode, type Alokasi, type InputPeriode } from './periode';
import { saldoAmplop, saldoHarian, type SaldoAmplop } from './saldo';
import { sisihanPeriode } from './sisihan';
import { apakahTanggal } from './tanggal';
import type {
  DataAnggaran,
  Meta,
  Periode,
  PindahSisaAmplop,
  Tanggal,
  Transaksi,
  TransaksiBawaanPeriode,
  TransaksiTutupPeriode,
  TransaksiUangMasuk,
} from './tipe';

export const CATATAN_SISA_PERIODE = 'Sisa periode lalu';

/** Hash 64-bit (dua FNV-1a 32-bit) untuk id yang pendek tapi tetap sama di setiap tab. */
function idTurunan(dasar: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ dasar.length;
  for (let i = 0; i < dasar.length; i++) {
    const c = dasar.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

/** Periode aktif yang tanggal gajiannya sudah tiba. */
export function perluTutupPeriode(periode: Periode, hariIni: Tanggal): boolean {
  return periode.status === 'aktif' && hariIni >= periode.gajianBerikutnya;
}

export interface RingkasanTutupPeriode {
  periodeId: string;
  akhir: Tanggal;
  bisaDitutup: boolean;
  /** Sisa pos harian; bila minus tidak ada yang bisa dicelengin atau dibawa, minusnya masuk `kekurangan`. */
  sisaHarian: number;
  amplop: SaldoAmplop[];
  /** Minus pos harian ditambah minus tiap amplop. Sisa yang positif tidak dipakai menutupnya (BRIEF P14). */
  kekurangan: number;
  /** Sisa jatah yang dicelengin saat tutup hari di periode ini, tanpa nabung di depan dan uang masuk ke celengan. */
  hasilHemat: number;
  /** Bagian kekurangan yang diambil dari celengan: paling besar hasil hemat, dan celengan tidak pernah minus. */
  diambil: number;
  /** `kekurangan - diambil`, mengurangi uang harian periode baru. */
  kurangDibawa: number;
}

/** `dibuatPada` record rekaan: diurutkan sesudah semua catatan bertanggal akhir periode. */
const URUTAN_TERAKHIR = '￿';

/**
 * Pengambilan terbesar (paling banyak `maks`) di akhir periode yang tidak membuat celengan minus atau
 * transfer sesudahnya melebihi uang yang masih di rumah. Makin besar pengambilan, linimasa tidak pernah
 * membaik, jadi batasnya dicari dengan pencarian biner.
 */
function batasDiambil(data: DataAnggaran, periode: Periode, akhir: Tanggal, maks: number): number {
  const dasar = kekuranganCelengan(data.periode, data.transaksi);
  const aman = (diambil: number): boolean => {
    const rekaan: TransaksiTutupPeriode = {
      id: `tutup-periode:${periode.id}`,
      jenis: 'tutup-periode',
      periodeId: periode.id,
      tanggal: akhir,
      harianDicelengin: 0,
      harianDibawa: 0,
      amplop: [],
      diambil,
      dibuatPada: URUTAN_TERAKHIR,
    };
    return kekuranganCelengan(data.periode, [...data.transaksi, rekaan]) <= dasar;
  };
  if (maks <= 0) return 0;
  if (aman(maks)) return maks;
  let bisa = 0;
  let tidak = maks;
  while (tidak - bisa > 1) {
    const tengah = bisa + Math.floor((tidak - bisa) / 2);
    if (aman(tengah)) bisa = tengah;
    else tidak = tengah;
  }
  return bisa;
}

/** Kekurangan, hasil hemat, dan pembagiannya dihitung dari semua periode karena celengan berlaku lintas periode. */
export function ringkasanTutupPeriode(data: DataAnggaran, periode: Periode, hariIni: Tanggal): RingkasanTutupPeriode {
  const akhir = akhirPeriode(periode);
  const sisaHarian = saldoHarian(periode, data.transaksi);
  const amplop = saldoAmplop(periode, data.transaksi);
  const kekurangan = Math.max(-sisaHarian, 0) + amplop.reduce((jumlah, a) => jumlah + Math.max(-a.sisa, 0), 0);
  const hasilHemat = sisihanPeriode(periode, data.transaksi, hariIni).dariSisaHarian;
  const diambil = batasDiambil(data, periode, akhir, Math.min(kekurangan, hasilHemat));
  return {
    periodeId: periode.id,
    akhir,
    bisaDitutup: perluTutupPeriode(periode, hariIni),
    sisaHarian,
    amplop,
    kekurangan,
    hasilHemat,
    diambil,
    kurangDibawa: kekurangan - diambil,
  };
}

/**
 * Amplop periode baru yang menerima sisa amplop lama (BRIEF P14). Id amplop selalu baru di setiap
 * periode, jadi pencocokannya lewat nama tanpa spasi tepi dan tanpa beda huruf besar kecil.
 */
export function cocokkanAmplop<T extends { nama: string }>(nama: string, amplopBaru: readonly T[]): T | undefined {
  const kunci = nama.trim().toLowerCase();
  return amplopBaru.find((a) => a.nama.trim().toLowerCase() === kunci);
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
  /**
   * Berurutan: `tutup-periode` di periode lama, `uang-masuk` "Sisa periode lalu" bila ada yang dibawa ke
   * uang harian, lalu `bawaan-periode` di periode baru.
   */
  transaksi: Transaksi[];
}

/**
 * Tutup periode lalu buat periode baru. Simpan semua hasilnya dalam satu transaksi DB.
 * - Kekurangan pos harian dan amplop ditutup dari hasil hemat (`diambil`); sisanya mengurangi pos harian
 *   awal periode baru lewat record `bawaan-periode` (BRIEF P13).
 * - Sisa uang harian yang tidak dicelengin dibawa sebagai uang masuk "Sisa periode lalu".
 * - Sisa amplop yang tidak dicelengin pindah ke amplop bernama sama; bila tidak ada, ke uang harian (BRIEF P14).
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

  const ringkasan = ringkasanTutupPeriode(data, periode, hariIni);
  const sisaHarian = Math.max(ringkasan.sisaHarian, 0);
  if (!apakahNominal(pilihan.harianDicelengin, true) || pilihan.harianDicelengin > sisaHarian) {
    return gagal('NOMINAL_TIDAK_VALID', `Sisa pos harian yang bisa dicelengin 0 sampai ${formatRupiah(sisaHarian)}.`);
  }
  const dicelenginAmplop = (amplopId: string): number =>
    Object.hasOwn(pilihan.amplopDicelengin, amplopId) ? (pilihan.amplopDicelengin[amplopId] as number) : 0;
  for (const amplopId of Object.keys(pilihan.amplopDicelengin)) {
    if (!ringkasan.amplop.some((a) => a.amplopId === amplopId)) {
      return gagal('AMPLOP_TIDAK_DITEMUKAN', 'Amplop tidak ditemukan di periode ini.');
    }
  }
  const amplop: PindahSisaAmplop[] = [];
  for (const a of ringkasan.amplop) {
    const sisa = Math.max(a.sisa, 0);
    const dicelengin = dicelenginAmplop(a.amplopId);
    if (!apakahNominal(dicelengin, true) || dicelengin > sisa) {
      return gagal('NOMINAL_TIDAK_VALID', `Sisa amplop "${a.nama}" yang bisa dicelengin 0 sampai ${formatRupiah(sisa)}.`);
    }
    amplop.push({ amplopId: a.amplopId, dicelengin, dibawa: sisa - dicelengin });
  }

  const periodeLama: Periode = { ...periode, status: 'ditutup', ditutupPada: meta.waktu };
  const lainnya = data.periode.map((p) => (p.id === periode.id ? periodeLama : p));
  const baru = buatPeriode(inputBaru, lainnya, meta);
  if (!baru.ok) return baru;
  // Id tetap turunan periode lama: bila dua tab menutup periode yang sama, keduanya menulis record
  // yang sama (yang terakhir menang), bukan dua periode aktif.
  const periodeBaru: Periode = { ...baru.nilai.periode, id: `periode-${idTurunan(periode.id)}` };

  const keAmplop = new Map<string, number>();
  let amplopKeHarian = 0;
  amplop.forEach((a, i) => {
    if (a.dibawa === 0) return;
    const tujuan = cocokkanAmplop(ringkasan.amplop[i]!.nama, periodeBaru.amplop);
    if (tujuan) keAmplop.set(tujuan.id, (keAmplop.get(tujuan.id) ?? 0) + a.dibawa);
    else amplopKeHarian += a.dibawa;
  });

  const harianDibawa = sisaHarian - pilihan.harianDicelengin;
  const catatTutup: TransaksiTutupPeriode = {
    id: `tutup-periode:${periode.id}`,
    jenis: 'tutup-periode',
    periodeId: periode.id,
    tanggal: ringkasan.akhir,
    harianDicelengin: pilihan.harianDicelengin,
    harianDibawa,
    amplop,
    diambil: ringkasan.diambil,
    kurangDibawa: ringkasan.kurangDibawa,
    dibuatPada: meta.waktu,
  };
  const transaksi: Transaksi[] = [catatTutup];
  const totalDibawa = harianDibawa + amplopKeHarian;
  if (totalDibawa > 0) {
    const sisaDibawa: TransaksiUangMasuk = {
      id: `sisa-periode:${periodeBaru.id}`,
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
  // Ditulis juga saat kosong: id amplop periode baru berbeda di tiap tab, jadi tab yang menyimpan terakhir
  // harus menimpa isi bawaan tab lain supaya tidak ada sisa amplop yang menunjuk amplop yang tidak ada.
  const bawaan: TransaksiBawaanPeriode = {
    id: `bawaan-periode:${periodeBaru.id}`,
    jenis: 'bawaan-periode',
    periodeId: periodeBaru.id,
    tanggal: periodeBaru.mulai,
    kurangHarian: ringkasan.kurangDibawa,
    amplop: [...keAmplop].map(([amplopId, nominal]) => ({ amplopId, nominal })),
    dibuatPada: meta.waktu,
  };
  transaksi.push(bawaan);
  return berhasil({ periodeLama, periodeBaru, alokasiBaru: baru.nilai.alokasi, transaksi });
}
