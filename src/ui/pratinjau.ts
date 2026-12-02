// Pratinjau angka sebelum menyimpan. Memanggil fungsi mesin hitung yang sama dengan saat menyimpan,
// dengan meta sementara, supaya angka di layar ringkasan persis sama dengan yang nanti tersimpan.
import {
  akhirPeriode,
  buatPeriode,
  CATATAN_SISA_PERIODE,
  cocokkanAmplop,
  formatRupiah,
  hitungAlokasi,
  hitungJatahHari,
  posHarianAwal,
  tutupPeriode,
  ubahPeriode,
  type Alokasi,
  type DataAnggaran,
  type InputPeriode,
  type InputUbahPeriode,
  type KodeGalat,
  type PilihanTutupPeriode,
  type RingkasanTutupPeriode,
  type Tanggal,
  type Transaksi,
} from '@/lib/anggaran';
import { META_PRATINJAU } from './data/waktu';

/** Rincian tutup periode untuk langkah cek: kekurangan yang ditanggung dan ke mana sisa amplop pindah. */
export interface RincianTutup {
  kekurangan: number;
  diambil: number;
  kurangDibawa: number;
  /** Jatah hari pertama periode baru bila kekurangan tidak dibawa. */
  jatahTanpaKurang: number;
  /** Sisa amplop yang tidak dicelengin. `keAmplop` nama amplop di periode baru, `null` bila masuk uang harian. */
  amplop: { nama: string; dibawa: number; keAmplop: string | null }[];
}

export type Pratinjau =
  | {
      ok: true;
      alokasi: Alokasi;
      jatahAwal: number;
      sisaDibawa: number;
      /** Kekurangan periode lalu yang mengurangi uang harian (BRIEF P13). */
      kurangDibawa: number;
      tutup?: RincianTutup;
    }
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
    kurangDibawa: 0,
  };
}

/**
 * Pratinjau periode baru lewat `tutupPeriode`, termasuk sisa periode lama yang dibawa ke uang harian,
 * kekurangan yang mengurangi uang harian, dan tujuan tiap sisa amplop.
 */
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
  const { periodeLama, periodeBaru, transaksi, alokasiBaru } = hasil.nilai;
  const milikBaru: Transaksi[] = transaksi.filter((t) => t.periodeId === periodeBaru.id);
  const jatah = hitungJatahHari(periodeBaru, milikBaru, periodeBaru.mulai);
  const tanpaKurang = hitungJatahHari(
    periodeBaru,
    milikBaru.filter((t) => t.jenis !== 'bawaan-periode'),
    periodeBaru.mulai,
  );
  let sisaDibawa = 0;
  let kurangDibawa = 0;
  let diambil = 0;
  const amplop: RincianTutup['amplop'] = [];
  for (const t of transaksi) {
    if (t.jenis === 'uang-masuk') sisaDibawa += t.nominal;
    else if (t.jenis === 'bawaan-periode') kurangDibawa += t.kurangHarian;
    else if (t.jenis === 'tutup-periode') {
      diambil = t.diambil ?? 0;
      for (const a of t.amplop) {
        const nama = periodeLama.amplop.find((x) => x.id === a.amplopId)?.nama;
        if (a.dibawa > 0 && nama !== undefined) {
          // Id amplop periode baru di pratinjau semuanya sama, jadi tujuannya dicari lewat nama.
          amplop.push({ nama, dibawa: a.dibawa, keAmplop: cocokkanAmplop(nama, periodeBaru.amplop)?.nama ?? null });
        }
      }
    }
  }
  return {
    ok: true,
    alokasi: alokasiBaru,
    jatahAwal: jatah.ok ? jatah.nilai.jatah : 0,
    sisaDibawa,
    kurangDibawa,
    tutup: {
      kekurangan: diambil + kurangDibawa,
      diambil,
      kurangDibawa,
      jatahTanpaKurang: tanpaKurang.ok ? tanpaKurang.nilai.jatah : 0,
      amplop,
    },
  };
}

/**
 * Kalimat kekurangan untuk layar tutup periode (BRIEF P13), atau daftar kosong bila tidak ada.
 * Kalimat pertama menyebut sumbernya, kalimat terakhir menyebut siapa yang menanggung.
 */
export function teksKekurangan(r: RingkasanTutupPeriode): string[] {
  if (r.kekurangan === 0) return [];
  const teks: string[] = [];
  if (r.sisaHarian < 0) teks.push(`Belanja dapur periode ini lebih ${formatRupiah(-r.sisaHarian)}.`);
  for (const a of r.amplop) {
    if (a.sisa < 0) teks.push(`Amplop ${a.nama} lebih ${formatRupiah(-a.sisa)} dari isinya.`);
  }
  const sisa = formatRupiah(r.kurangDibawa);
  if (r.kurangDibawa === 0) {
    teks.push(`Diambil dari hasil hemat periode ini, jadi celengan berkurang ${formatRupiah(r.diambil)}.`);
  } else if (r.hasilHemat === 0) {
    teks.push(`Periode ini belum ada hasil hemat, jadi ${sisa} mengurangi uang harian periode baru.`);
  } else if (r.diambil === r.hasilHemat) {
    teks.push(
      `Hasil hemat periode ini, ${formatRupiah(r.diambil)}, diambil semua untuk menutupnya. Sisanya ${sisa} mengurangi uang harian periode baru.`,
    );
  } else if (r.diambil > 0) {
    teks.push(
      `Sebagian hasil hemat sudah ditransfer ke bank atau dipakai, jadi yang bisa diambil ${formatRupiah(r.diambil)}. Sisanya ${sisa} mengurangi uang harian periode baru.`,
    );
  } else {
    teks.push(`Hasil hemat periode ini sudah ditransfer ke bank atau dipakai, jadi ${sisa} mengurangi uang harian periode baru.`);
  }
  return teks;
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
  return {
    ok: true,
    alokasi: hasil.nilai.alokasi,
    jatahAwal: jatah.ok ? jatah.nilai.jatah : 0,
    sisaDibawa,
    kurangDibawa: hasil.nilai.alokasi.posHarian - posHarianAwal(periode, semua),
    tanggalJatah,
  };
}
