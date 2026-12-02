// Isian form periode (periode baru, ubah periode, tutup periode) dan aturan langkah wizard-nya.
// Murni tanpa DOM: angka uang tetap dihitung `@/lib/anggaran`, di sini hanya memilah isian per langkah.
import {
  formatRupiah,
  hitungAlokasi,
  salinSusunan,
  type Alokasi,
  type InputUbahAmplop,
  type InputUbahPeriode,
  type KodeGalat,
  type Periode,
  type Tanggal,
} from '@/lib/anggaran';
import { buatId } from './data/waktu';
import { bulanDepan, HARI_SEKOLAH } from './format';
import type { Pratinjau } from './pratinjau';

export interface BarisTagihan {
  kunci: string;
  /** Terisi untuk tagihan yang sudah tersimpan (layar ubah periode). */
  id?: string;
  sudahDibayar?: boolean;
  nama: string;
  nominal: number | null;
}

export interface BarisAmplop {
  kunci: string;
  /** Terisi untuk amplop yang sudah tersimpan supaya catatan belanjanya tetap tersambung. */
  id?: string;
  nama: string;
  jenis: 'per-periode' | 'per-hari';
  nominal: number | null;
  hari: number[];
}

export interface IsiForm {
  mulai: Tanggal;
  gajian: Tanggal;
  uangMasuk: number | null;
  tagihan: BarisTagihan[];
  amplop: BarisAmplop[];
  nabung: number | null;
}

export const tagihanKosong = (): BarisTagihan => ({ kunci: buatId(), nama: '', nominal: null });
export const amplopKosong = (): BarisAmplop => ({
  kunci: buatId(),
  nama: '',
  jenis: 'per-periode',
  nominal: null,
  hari: [...HARI_SEKOLAH],
});

export function isiAwal(mulai: Tanggal, gajian: Tanggal = bulanDepan(mulai)): IsiForm {
  return { mulai, gajian, uangMasuk: null, tagihan: [tagihanKosong()], amplop: [amplopKosong()], nabung: null };
}

/** Isi form dari susunan periode lama (`salinSusunan`). Uang masuk dan tanggal tidak disalin. */
export function isiDariPeriode(isi: IsiForm, periode: Periode): IsiForm {
  const susunan = salinSusunan(periode);
  return {
    ...isi,
    tagihan: susunan.tagihan.map((t) => ({ kunci: buatId(), nama: t.nama, nominal: t.nominal })),
    amplop: susunan.amplop.map((a): BarisAmplop =>
      a.aturan.jenis === 'per-periode'
        ? { kunci: buatId(), nama: a.nama, jenis: 'per-periode', nominal: a.aturan.nominal, hari: [...HARI_SEKOLAH] }
        : { kunci: buatId(), nama: a.nama, jenis: 'per-hari', nominal: a.aturan.nominalPerHari, hari: [...a.aturan.hariBerlaku] },
    ),
    nabung: susunan.nabungDiDepan > 0 ? susunan.nabungDiDepan : null,
  };
}

/** Isi form dari periode yang sedang berjalan, lengkap dengan id supaya bisa diubah di tempat. */
export function isiUntukUbah(periode: Periode): IsiForm {
  return {
    mulai: periode.mulai,
    gajian: periode.gajianBerikutnya,
    uangMasuk: periode.uangMasuk,
    tagihan: periode.tagihan.map((t) => ({ kunci: t.id, id: t.id, sudahDibayar: t.sudahDibayar, nama: t.nama, nominal: t.nominal })),
    amplop: periode.amplop.map((a): BarisAmplop =>
      a.aturan.jenis === 'per-periode'
        ? { kunci: a.id, id: a.id, nama: a.nama, jenis: 'per-periode', nominal: a.aturan.nominal, hari: [...HARI_SEKOLAH] }
        : { kunci: a.id, id: a.id, nama: a.nama, jenis: 'per-hari', nominal: a.aturan.nominalPerHari, hari: [...a.aturan.hariBerlaku] },
    ),
    nabung: periode.nabungDiDepan > 0 ? periode.nabungDiDepan : null,
  };
}

const barisKosong = (b: { nama: string; nominal: number | null }) => b.nama.trim() === '' && b.nominal === null;

export type HasilKeInput = { ok: true; input: InputUbahPeriode; kunciAmplop: string[] } | { ok: false; pesan: string };

/** Form menjadi `InputPeriode`. Baris yang sama sekali kosong diabaikan; sisanya divalidasi mesin hitung. */
export function keInput(isi: IsiForm): HasilKeInput {
  if (isi.uangMasuk === null) return { ok: false, pesan: 'Isi dulu uang yang masuk.' };
  const amplop = isi.amplop.filter((a) => !barisKosong(a));
  return {
    ok: true,
    kunciAmplop: amplop.map((a) => a.kunci),
    input: {
      mulai: isi.mulai,
      gajianBerikutnya: isi.gajian,
      uangMasuk: isi.uangMasuk,
      tagihan: isi.tagihan
        .filter((t) => !barisKosong(t))
        .map((t) => ({ id: t.id, sudahDibayar: t.sudahDibayar, nama: t.nama, nominal: t.nominal ?? 0 })),
      amplop: amplop.map((a): InputUbahAmplop => ({
        id: a.id,
        nama: a.nama,
        aturan:
          a.jenis === 'per-periode'
            ? { jenis: 'per-periode', nominal: a.nominal ?? 0 }
            : { jenis: 'per-hari', nominalPerHari: a.nominal ?? 0, hariBerlaku: [...a.hari].sort((x, y) => x - y) },
      })),
      nabungDiDepan: isi.nabung ?? 0,
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Langkah wizard

/** Langkah pengisian form periode, berurutan. Layar menambah langkah sendiri di depan (`sisa`) dan `cek` di akhir. */
export const LANGKAH_ISI = ['uang', 'tagihan', 'amplop', 'nabung'] as const;
export type LangkahIsi = (typeof LANGKAH_ISI)[number];

export function apakahLangkahIsi(langkah: string): langkah is LangkahIsi {
  return (LANGKAH_ISI as readonly string[]).includes(langkah);
}

/** Label pendek di stepper. */
export const LABEL_LANGKAH: Readonly<Record<string, string>> = {
  sisa: 'Sisa uang',
  uang: 'Uang masuk',
  tagihan: 'Tagihan',
  amplop: 'Amplop',
  nabung: 'Nabung',
  cek: 'Cek dan simpan',
};

/** Isian sampai `langkah` saja; bagian langkah berikutnya dianggap belum diisi. */
export function keInputSampai(isi: IsiForm, langkah: LangkahIsi): HasilKeInput {
  const ke = LANGKAH_ISI.indexOf(langkah);
  return keInput({
    ...isi,
    tagihan: ke >= 1 ? isi.tagihan : [],
    amplop: ke >= 2 ? isi.amplop : [],
    nabung: ke >= 3 ? isi.nabung : null,
  });
}

/** Alokasi dari isian sampai `langkah`, atau `null` bila isian sampai langkah itu belum valid. */
export function alokasiSampai(isi: IsiForm, langkah: LangkahIsi): { alokasi: Alokasi; kunciAmplop: string[] } | null {
  const sampai = keInputSampai(isi, langkah);
  if (!sampai.ok) return null;
  const hasil = hitungAlokasi(sampai.input);
  return hasil.ok ? { alokasi: hasil.nilai, kunciAmplop: sampai.kunciAmplop } : null;
}

/**
 * Galat mesin hitung yang bukan validasi isian dasar (aturan khusus layar ubah atau tutup periode)
 * ditampilkan di langkah tempat isiannya berada, supaya pengguna tahu harus mengubah apa.
 */
const LANGKAH_UNTUK_KODE: Partial<Record<KodeGalat, LangkahIsi>> = {
  TANGGAL_TIDAK_VALID: 'uang',
  TANGGAL_DI_LUAR_PERIODE: 'uang',
  PERIODE_BERTUMPUK: 'uang',
  TAGIHAN_TIDAK_DITEMUKAN: 'tagihan',
  AMPLOP_TIDAK_DITEMUKAN: 'amplop',
  AMPLOP_SUDAH_DIPAKAI: 'amplop',
};

/** Kalimat untuk pratinjau yang gagal; kekurangan uang ditulis sebagai selisihnya. */
export function pesanPratinjau(pratinjau: Extract<Pratinjau, { ok: false }>): string {
  if (pratinjau.alokasi && !pratinjau.alokasi.cukup) {
    return `Kurang ${formatRupiah(-pratinjau.alokasi.posHarian)}. Kurangi tagihan, amplop, atau tabungan dulu.`;
  }
  return pratinjau.pesan;
}

/**
 * Alasan langkah ini belum bisa dilewati, atau `null` bila sudah lengkap. Langkah awal hanya memeriksa
 * isiannya sendiri; langkah terakhir (`nabung`) memakai pratinjau penuh layar, sama dengan saat menyimpan.
 */
export function galatLangkah(isi: IsiForm, langkah: LangkahIsi, pratinjau: Pratinjau): string | null {
  if (langkah === 'nabung') return pratinjau.ok ? null : pesanPratinjau(pratinjau);
  const sampai = keInputSampai(isi, langkah);
  if (!sampai.ok) return sampai.pesan;
  const alokasi = hitungAlokasi(sampai.input);
  if (!alokasi.ok) return alokasi.pesan;
  if (!alokasi.nilai.cukup) {
    const apa = langkah === 'tagihan' ? 'Total tagihan' : 'Total tagihan dan amplop';
    return `${apa} melebihi uang masuk. Kurang ${formatRupiah(-alokasi.nilai.posHarian)}.`;
  }
  if (!pratinjau.ok && pratinjau.kode && LANGKAH_UNTUK_KODE[pratinjau.kode] === langkah) return pratinjau.pesan;
  return null;
}

export function galatSemuaLangkah(isi: IsiForm, pratinjau: Pratinjau): Record<LangkahIsi, string | null> {
  return {
    uang: galatLangkah(isi, 'uang', pratinjau),
    tagihan: galatLangkah(isi, 'tagihan', pratinjau),
    amplop: galatLangkah(isi, 'amplop', pratinjau),
    nabung: galatLangkah(isi, 'nabung', pratinjau),
  };
}

/**
 * Indeks langkah terjauh yang boleh dibuka: langkah pertama yang masih bermasalah, atau langkah terakhir
 * bila semua lengkap. Langkah tanpa entri di `galat` (misalnya `cek`) dianggap lengkap.
 */
export function batasLangkah(urutan: readonly string[], galat: Readonly<Partial<Record<string, string | null>>>): number {
  const i = urutan.findIndex((l) => (galat[l] ?? null) !== null);
  return i === -1 ? urutan.length - 1 : i;
}
