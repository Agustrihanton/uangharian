import { kekuranganCelengan } from './celengan';
import { berhasil, gagal, type Hasil } from './hasil';
import { formatRupiah } from './nominal';
import { akhirPeriode, hitungAlokasi, salinAturan, type Alokasi, type InputAmplop, type InputPeriode, type InputTagihan } from './periode';
import { transaksiPeriode } from './saldo';
import { selisihHari, tambahHari } from './tanggal';
import { CATATAN_SISA_PERIODE } from './tutup-periode';
import type { Amplop, DataAnggaran, Meta, Periode, Tagihan, Transaksi, TransaksiBawaanPeriode, TransaksiUangMasuk } from './tipe';

/** Baris lama membawa `id` supaya pengeluaran amplop dan tanda "sudah dibayar" tetap tersambung. */
export interface InputUbahTagihan extends InputTagihan {
  id?: string;
}

export interface InputUbahAmplop extends InputAmplop {
  id?: string;
}

export interface InputUbahPeriode extends Omit<InputPeriode, 'tagihan' | 'amplop'> {
  tagihan: InputUbahTagihan[];
  amplop: InputUbahAmplop[];
}

export interface HasilUbahPeriode {
  periode: Periode;
  alokasi: Alokasi;
  /**
   * Record yang ikut berubah: uang masuk "Sisa periode lalu" dan record `bawaan-periode`, yang pindah ke
   * tanggal mulai baru.
   */
  transaksi: Transaksi[];
}

/** Bawaan periode lalu yang ditulis `tutupPeriode` selalu bertanggal mulai periode. */
function apakahSisaDibawa(t: Transaksi, periode: Periode): t is TransaksiUangMasuk | TransaksiBawaanPeriode {
  if (t.jenis === 'bawaan-periode') return true;
  return t.jenis === 'uang-masuk' && t.catatan === CATATAN_SISA_PERIODE && t.tanggal === periode.mulai;
}

/**
 * Ubah susunan periode yang masih aktif: uang masuk, tanggal, tagihan, amplop, dan nabung di depan.
 * Catatan yang sudah ada tidak diubah; jatah dihitung ulang dari susunan baru, termasuk jatah hari ini.
 * Ditolak bila ada catatan di luar rentang tanggal baru, amplop yang dihapus sudah dipakai belanja,
 * atau nabung di depan dikurangi melebihi isi celengan yang masih ada.
 */
export function ubahPeriode(
  data: DataAnggaran,
  periodeId: string,
  input: InputUbahPeriode,
  meta: Meta,
): Hasil<HasilUbahPeriode> {
  const lama = data.periode.find((p) => p.id === periodeId);
  if (!lama) return gagal('PERIODE_TIDAK_DITEMUKAN', 'Periode tidak ditemukan.');
  if (lama.status !== 'aktif') return gagal('PERIODE_DITUTUP', 'Periode yang sudah ditutup tidak bisa diubah.');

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

  // Periode lain selalu periode yang sudah ditutup sebelum periode ini; urutan waktunya harus tetap.
  const gajianTerakhirLain = data.periode
    .filter((p) => p.id !== lama.id)
    .reduce<string | null>((maks, p) => (maks === null || p.gajianBerikutnya > maks ? p.gajianBerikutnya : maks), null);
  if (gajianTerakhirLain !== null && input.mulai < gajianTerakhirLain) {
    return gagal('PERIODE_BERTUMPUK', `Periode ini paling cepat mulai ${gajianTerakhirLain}, setelah periode sebelumnya.`);
  }

  const bertumpuk = data.periode.find(
    (p) => p.id !== lama.id && selisihHari(p.mulai, alokasi.akhir) >= 0 && selisihHari(input.mulai, akhirPeriode(p)) >= 0,
  );
  if (bertumpuk) {
    return gagal(
      'PERIODE_BERTUMPUK',
      `Tanggal periode bertumpuk dengan periode ${bertumpuk.mulai} sampai ${akhirPeriode(bertumpuk)}.`,
    );
  }

  const idTagihan = input.tagihan.flatMap((t) => (t.id === undefined ? [] : [t.id]));
  const idAmplop = input.amplop.flatMap((a) => (a.id === undefined ? [] : [a.id]));
  if (new Set(idTagihan).size !== idTagihan.length || new Set(idAmplop).size !== idAmplop.length) {
    return gagal('PILIHAN_TIDAK_VALID', 'Ada tagihan atau amplop yang tercantum dua kali.');
  }
  for (const t of input.tagihan) {
    if (t.id !== undefined && !lama.tagihan.some((x) => x.id === t.id)) {
      return gagal('TAGIHAN_TIDAK_DITEMUKAN', 'Tagihan tidak ditemukan di periode ini.');
    }
  }
  for (const a of input.amplop) {
    if (a.id !== undefined && !lama.amplop.some((x) => x.id === a.id)) {
      return gagal('AMPLOP_TIDAK_DITEMUKAN', 'Amplop tidak ditemukan di periode ini.');
    }
  }

  const milik = transaksiPeriode(data.transaksi, lama.id);
  const dipakai = new Set(milik.flatMap((t) => (t.jenis === 'pengeluaran' && t.pos.jenis === 'amplop' ? [t.pos.amplopId] : [])));
  const berisiSisaLalu = new Set(
    milik.flatMap((t) => (t.jenis === 'bawaan-periode' ? t.amplop.filter((a) => a.nominal > 0).map((a) => a.amplopId) : [])),
  );
  for (const a of lama.amplop) {
    if (input.amplop.some((x) => x.id === a.id)) continue;
    if (dipakai.has(a.id)) {
      return gagal('AMPLOP_SUDAH_DIPAKAI', `Amplop "${a.nama}" sudah dipakai belanja, jadi tidak bisa dihapus. Ubah nominalnya saja.`);
    }
    if (berisiSisaLalu.has(a.id)) {
      return gagal('AMPLOP_SUDAH_DIPAKAI', `Amplop "${a.nama}" berisi sisa periode lalu, jadi tidak bisa dihapus. Ubah nominalnya saja.`);
    }
  }

  const sisaDibawa = milik.filter((t) => apakahSisaDibawa(t, lama));
  // Transfer ke bank boleh bertanggal di luar periode (dicatat pada hari gajian sebelum tutup periode).
  const tanggalCatatan = milik
    .filter((t) => !apakahSisaDibawa(t, lama) && t.jenis !== 'transfer-bank')
    .map((t) => t.tanggal)
    .sort();
  const pertama = tanggalCatatan[0];
  const terakhir = tanggalCatatan[tanggalCatatan.length - 1];
  if (pertama !== undefined && pertama < input.mulai) {
    return gagal('TANGGAL_DI_LUAR_PERIODE', `Sudah ada catatan tanggal ${pertama}. Tanggal mulai paling lambat ${pertama}.`);
  }
  if (terakhir !== undefined && terakhir > alokasi.akhir) {
    return gagal(
      'TANGGAL_DI_LUAR_PERIODE',
      `Sudah ada catatan tanggal ${terakhir}. Gajian berikutnya paling cepat ${tambahHari(terakhir, 1)}.`,
    );
  }

  const tagihan: Tagihan[] = input.tagihan.map((t) => ({
    id: t.id ?? meta.buatId(),
    nama: t.nama.trim(),
    nominal: t.nominal,
    sudahDibayar: t.sudahDibayar ?? lama.tagihan.find((x) => x.id === t.id)?.sudahDibayar ?? false,
  }));
  const amplop: Amplop[] = input.amplop.map((a) => ({ id: a.id ?? meta.buatId(), nama: a.nama.trim(), aturan: salinAturan(a.aturan) }));
  const periode: Periode = {
    ...lama,
    mulai: input.mulai,
    gajianBerikutnya: input.gajianBerikutnya,
    uangMasuk: input.uangMasuk,
    tagihan,
    amplop,
    nabungDiDepan: input.nabungDiDepan,
  };

  const transaksi: Transaksi[] =
    input.mulai === lama.mulai ? [] : sisaDibawa.map((t) => ({ ...t, tanggal: input.mulai, diubahPada: meta.waktu }));

  // Nabung di depan ikut membentuk saldo celengan; menguranginya tidak boleh membuat celengan minus.
  const periodeBaru = data.periode.map((p) => (p.id === lama.id ? periode : p));
  const transaksiBaru = data.transaksi.map((t) => transaksi.find((x) => x.id === t.id) ?? t);
  const kurang = kekuranganCelengan(periodeBaru, transaksiBaru) - kekuranganCelengan(data.periode, data.transaksi);
  if (kurang > 0) {
    return gagal(
      'SALDO_CELENGAN_KURANG',
      `Sebagian celengan sudah ditransfer atau dipakai. Nabung di depan paling kecil ${formatRupiah(input.nabungDiDepan + kurang)}.`,
    );
  }

  return berhasil({ periode, alokasi, transaksi });
}
