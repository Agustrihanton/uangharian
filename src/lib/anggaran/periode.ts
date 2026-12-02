import { berhasil, gagal, type Gagal, type Hasil } from './hasil';
import { apakahNominal, formatRupiah } from './nominal';
import { apakahTanggal, hitungHariBerlaku, selisihHari, tambahHari } from './tanggal';
import type { AturanAmplop, Meta, Periode, Tanggal } from './tipe';

/** Batas panjang periode. Menangkap salah ketik tahun dan menjaga hitungan per hari tetap ringan. */
export const MAKS_HARI_PERIODE = 366;

export interface InputTagihan {
  nama: string;
  nominal: number;
  sudahDibayar?: boolean;
}

export interface InputAmplop {
  nama: string;
  aturan: AturanAmplop;
}

export interface InputPeriode {
  mulai: Tanggal;
  gajianBerikutnya: Tanggal;
  uangMasuk: number;
  tagihan: InputTagihan[];
  amplop: InputAmplop[];
  nabungDiDepan: number;
}

export interface RincianAmplop {
  nama: string;
  nominal: number;
  /** Jumlah hari berlaku untuk amplop per hari; `null` untuk amplop per periode. */
  jumlahHari: number | null;
}

export interface Alokasi {
  akhir: Tanggal;
  jumlahHari: number;
  totalTagihan: number;
  rincianAmplop: RincianAmplop[];
  totalAmplop: number;
  nabungDiDepan: number;
  totalAlokasi: number;
  /** Uang masuk dikurangi total alokasi. Negatif berarti alokasi melebihi uang masuk. */
  posHarian: number;
  cukup: boolean;
}

/** Hari terakhir periode: sehari sebelum gajian berikutnya. */
export function akhirPeriode(periode: Pick<Periode, 'gajianBerikutnya'>): Tanggal {
  return tambahHari(periode.gajianBerikutnya, -1);
}

export function nominalAmplop(aturan: AturanAmplop, mulai: Tanggal, akhir: Tanggal): number {
  if (aturan.jenis === 'per-periode') return aturan.nominal;
  return aturan.nominalPerHari * hitungHariBerlaku(mulai, akhir, aturan.hariBerlaku);
}

function susunAlokasi(
  mulai: Tanggal,
  gajianBerikutnya: Tanggal,
  uangMasuk: number,
  tagihan: readonly { nominal: number }[],
  amplop: readonly InputAmplop[],
  nabungDiDepan: number,
): Alokasi {
  const akhir = tambahHari(gajianBerikutnya, -1);
  const totalTagihan = tagihan.reduce((jumlah, t) => jumlah + t.nominal, 0);
  const rincianAmplop = amplop.map((a) => ({
    nama: a.nama,
    nominal: nominalAmplop(a.aturan, mulai, akhir),
    jumlahHari: a.aturan.jenis === 'per-hari' ? hitungHariBerlaku(mulai, akhir, a.aturan.hariBerlaku) : null,
  }));
  const totalAmplop = rincianAmplop.reduce((jumlah, a) => jumlah + a.nominal, 0);
  const totalAlokasi = totalTagihan + totalAmplop + nabungDiDepan;
  const posHarian = uangMasuk - totalAlokasi;
  return {
    akhir,
    jumlahHari: selisihHari(mulai, akhir) + 1,
    totalTagihan,
    rincianAmplop,
    totalAmplop,
    nabungDiDepan,
    totalAlokasi,
    posHarian,
    cukup: posHarian >= 0,
  };
}

function validasiAturan(nama: string, aturan: AturanAmplop): Gagal | null {
  if (aturan.jenis === 'per-periode') {
    if (!apakahNominal(aturan.nominal)) {
      return gagal('NOMINAL_TIDAK_VALID', `Nominal amplop "${nama}" harus bilangan bulat rupiah lebih dari 0.`);
    }
    return null;
  }
  if (aturan.jenis === 'per-hari') {
    if (!apakahNominal(aturan.nominalPerHari)) {
      return gagal('NOMINAL_TIDAK_VALID', `Nominal per hari amplop "${nama}" harus bilangan bulat rupiah lebih dari 0.`);
    }
    const hariValid =
      Array.isArray(aturan.hariBerlaku) &&
      aturan.hariBerlaku.length > 0 &&
      aturan.hariBerlaku.every((h) => Number.isInteger(h) && h >= 0 && h <= 6);
    if (!hariValid) {
      return gagal('HARI_BERLAKU_TIDAK_VALID', `Pilih minimal satu hari berlaku untuk amplop "${nama}".`);
    }
    return null;
  }
  return gagal('NOMINAL_TIDAK_VALID', `Aturan amplop "${nama}" tidak dikenal.`);
}

function validasiInput(input: InputPeriode): Gagal | null {
  if (!apakahTanggal(input.mulai) || !apakahTanggal(input.gajianBerikutnya)) {
    return gagal('TANGGAL_TIDAK_VALID', 'Tanggal mulai dan tanggal gajian berikutnya harus diisi dengan benar.');
  }
  if (selisihHari(input.mulai, input.gajianBerikutnya) < 1) {
    return gagal('TANGGAL_TIDAK_VALID', 'Tanggal gajian berikutnya harus setelah tanggal mulai.');
  }
  if (selisihHari(input.mulai, input.gajianBerikutnya) > MAKS_HARI_PERIODE) {
    return gagal(
      'TANGGAL_TIDAK_VALID',
      `Satu periode paling lama ${MAKS_HARI_PERIODE} hari. Cek lagi tahun tanggal gajian berikutnya.`,
    );
  }
  if (!apakahNominal(input.uangMasuk)) {
    return gagal('NOMINAL_TIDAK_VALID', 'Uang masuk harus bilangan bulat rupiah lebih dari 0.');
  }
  for (const t of input.tagihan) {
    if (!t.nama.trim()) return gagal('NAMA_KOSONG', 'Setiap tagihan harus punya nama.');
    if (!apakahNominal(t.nominal)) {
      return gagal('NOMINAL_TIDAK_VALID', `Nominal tagihan "${t.nama}" harus bilangan bulat rupiah lebih dari 0.`);
    }
  }
  for (const a of input.amplop) {
    if (!a.nama.trim()) return gagal('NAMA_KOSONG', 'Setiap amplop harus punya nama.');
    const galat = validasiAturan(a.nama, a.aturan);
    if (galat) return galat;
  }
  if (!apakahNominal(input.nabungDiDepan, true)) {
    return gagal('NOMINAL_TIDAK_VALID', 'Nabung di depan harus bilangan bulat rupiah, boleh 0.');
  }
  return null;
}

/**
 * Hitung alokasi untuk pratinjau form periode. Alokasi yang melebihi uang masuk tetap `ok: true`
 * dengan `cukup: false` supaya UI bisa menampilkan selisihnya; `buatPeriode` yang menolaknya.
 */
export function hitungAlokasi(input: InputPeriode): Hasil<Alokasi> {
  const galat = validasiInput(input);
  if (galat) return galat;
  return berhasil(
    susunAlokasi(input.mulai, input.gajianBerikutnya, input.uangMasuk, input.tagihan, input.amplop, input.nabungDiDepan),
  );
}

/** Alokasi periode yang sudah tersimpan (selalu valid). */
export function alokasiPeriode(periode: Periode): Alokasi {
  return susunAlokasi(
    periode.mulai,
    periode.gajianBerikutnya,
    periode.uangMasuk,
    periode.tagihan,
    periode.amplop,
    periode.nabungDiDepan,
  );
}

export function salinAturan(aturan: AturanAmplop): AturanAmplop {
  return aturan.jenis === 'per-periode'
    ? { jenis: 'per-periode', nominal: aturan.nominal }
    : { jenis: 'per-hari', nominalPerHari: aturan.nominalPerHari, hariBerlaku: [...aturan.hariBerlaku] };
}

/**
 * Validasi dan susun periode baru. Ditolak bila alokasi melebihi uang masuk, masih ada periode aktif,
 * atau rentang tanggalnya bertumpuk dengan periode lain.
 */
export function buatPeriode(
  input: InputPeriode,
  periodeAda: readonly Periode[],
  meta: Meta,
): Hasil<{ periode: Periode; alokasi: Alokasi }> {
  const hasil = hitungAlokasi(input);
  if (!hasil.ok) return hasil;
  const alokasi = hasil.nilai;
  if (!alokasi.cukup) {
    return gagal(
      'ALOKASI_MELEBIHI',
      `Total alokasi ${formatRupiah(alokasi.totalAlokasi)} melebihi uang masuk ${formatRupiah(input.uangMasuk)}. ` +
        `Kurangi tagihan, amplop, atau nabung sebesar ${formatRupiah(-alokasi.posHarian)}.`,
    );
  }
  if (periodeAda.some((p) => p.status === 'aktif')) {
    return gagal('PERIODE_AKTIF_ADA', 'Masih ada periode yang berjalan. Tutup periode itu dulu.');
  }
  const bertumpuk = periodeAda.find(
    (p) => selisihHari(p.mulai, alokasi.akhir) >= 0 && selisihHari(input.mulai, akhirPeriode(p)) >= 0,
  );
  if (bertumpuk) {
    return gagal(
      'PERIODE_BERTUMPUK',
      `Tanggal periode bertumpuk dengan periode ${bertumpuk.mulai} sampai ${akhirPeriode(bertumpuk)}.`,
    );
  }

  const periode: Periode = {
    id: meta.buatId(),
    mulai: input.mulai,
    gajianBerikutnya: input.gajianBerikutnya,
    uangMasuk: input.uangMasuk,
    tagihan: input.tagihan.map((t) => ({
      id: meta.buatId(),
      nama: t.nama.trim(),
      nominal: t.nominal,
      sudahDibayar: t.sudahDibayar ?? false,
    })),
    amplop: input.amplop.map((a) => ({ id: meta.buatId(), nama: a.nama.trim(), aturan: salinAturan(a.aturan) })),
    nabungDiDepan: input.nabungDiDepan,
    status: 'aktif',
    dibuatPada: meta.waktu,
  };
  return berhasil({ periode, alokasi });
}

/** Susunan tagihan, amplop, dan nabung dari periode lama untuk mengisi form periode baru. */
export function salinSusunan(periode: Periode): Pick<InputPeriode, 'tagihan' | 'amplop' | 'nabungDiDepan'> {
  return {
    tagihan: periode.tagihan.map((t) => ({ nama: t.nama, nominal: t.nominal, sudahDibayar: false })),
    amplop: periode.amplop.map((a) => ({ nama: a.nama, aturan: salinAturan(a.aturan) })),
    nabungDiDepan: periode.nabungDiDepan,
  };
}

export function tandaiTagihan(periode: Periode, tagihanId: string, sudahDibayar: boolean): Hasil<Periode> {
  if (!periode.tagihan.some((t) => t.id === tagihanId)) {
    return gagal('TAGIHAN_TIDAK_DITEMUKAN', 'Tagihan tidak ditemukan.');
  }
  return berhasil({
    ...periode,
    tagihan: periode.tagihan.map((t) => (t.id === tagihanId ? { ...t, sudahDibayar } : t)),
  });
}
