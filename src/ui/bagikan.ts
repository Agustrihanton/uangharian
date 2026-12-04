// Ringkasan belanja satu hari sebagai teks untuk dikirim lewat WhatsApp. Murni (tanpa DOM) supaya bisa dites.
import {
  formatRupiah,
  hitungJatahHari,
  saldoHarian,
  transaksiPeriode,
  type Periode,
  type Tanggal,
  type Transaksi,
} from '@/lib/anggaran';
import { barisTerhitung, hitungCoretan, subtotalBaris, type Coretan } from '@/lib/coretan';
import { formatTanggal } from './format';
import { labelPos } from './label';

export const ALAMAT_APLIKASI = 'https://uangharian.vercel.app';

/**
 * Teks ringkasan: daftar belanja hari itu, total, sisa jatah, dan sisa uang harian sampai gajian.
 * Tanda `*` membuat teks tebal di WhatsApp.
 */
export function teksRingkasanHari(periode: Periode, transaksi: readonly Transaksi[], tanggal: Tanggal, hariIni: Tanggal): string {
  const milik = transaksiPeriode(transaksi, periode.id)
    .filter((t) => t.tanggal === tanggal)
    .sort((a, b) => (a.dibuatPada < b.dibuatPada ? -1 : 1));
  const belanja = milik.filter((t) => t.jenis === 'pengeluaran');
  const masuk = milik.filter((t) => t.jenis === 'uang-masuk');

  const baris: string[] = [`*Belanja ${formatTanggal(tanggal, hariIni)}*`, ''];
  if (belanja.length === 0) {
    baris.push('Belum ada belanja.');
  } else {
    for (const t of belanja) {
      const pos = labelPos(periode, t.pos);
      const nama = t.catatan ?? pos;
      const dari = t.catatan && t.pos.jenis !== 'harian' ? ` (${pos})` : '';
      baris.push(`• ${nama}: ${formatRupiah(t.nominal)}${dari}`);
    }
    const total = belanja.reduce((jumlah, t) => jumlah + t.nominal, 0);
    baris.push(`*Total: ${formatRupiah(total)}*`);
  }
  const totalMasuk = masuk.reduce((jumlah, t) => jumlah + t.nominal, 0);
  if (totalMasuk > 0) baris.push(`Uang masuk: +${formatRupiah(totalMasuk)}`);

  const jatah = hitungJatahHari(periode, transaksi, tanggal);
  if (jatah.ok && !jatah.nilai.saldoHabis) {
    const j = jatah.nilai;
    baris.push('', `Jatah ${tanggal === hariIni ? 'hari ini' : 'hari itu'}: ${formatRupiah(j.jatah)}`);
    baris.push(j.sisaJatah >= 0 ? `Sisa jatah: ${formatRupiah(j.sisaJatah)}` : `Lebih ${formatRupiah(-j.sisaJatah)} dari jatah`);
    if (tanggal === hariIni) {
      const saldo = Math.max(saldoHarian(periode, transaksi), 0);
      baris.push(`Uang harian tersisa ${formatRupiah(saldo)} untuk ${j.sisaHari} hari sampai gajian`);
    }
  }

  baris.push('', 'Dicatat dengan Uang Harian', ALAMAT_APLIKASI);
  return baris.join('\n');
}

/** Tautan wa.me: WhatsApp terbuka dengan teks terisi, pengguna memilih kontak dan menekan kirim sendiri. */
export function tautanWhatsApp(teks: string): string {
  return `https://wa.me/?text=${encodeURIComponent(teks)}`;
}

/**
 * Teks coretan (BRIEF P25): judul, tanggal, rincian barang yang harganya sudah diisi, dan total.
 * Baris tanpa harga tidak ikut, supaya total sama dengan jumlah rinciannya.
 */
export function teksCoretan(c: Coretan, hariIni: Tanggal): string {
  const h = hitungCoretan(c);
  const baris: string[] = [`*${c.judul.trim() || 'Coretan belanja'}*`, formatTanggal(c.tanggal, hariIni), ''];
  const terhitung = barisTerhitung(c);
  if (terhitung.length === 0) {
    baris.push('Belum ada rincian.');
  } else {
    for (const b of terhitung) {
      const nama = b.nama.trim() || 'Tanpa nama';
      const kali = b.jumlah > 1 && b.harga !== null ? ` (${b.jumlah} × ${formatRupiah(b.harga)})` : '';
      baris.push(`• ${nama}${kali}: ${formatRupiah(subtotalBaris(b))}`);
    }
    baris.push(`*Total: ${formatRupiah(h.total)}*`);
  }
  baris.push('', 'Dihitung di Uang Harian', ALAMAT_APLIKASI);
  return baris.join('\n');
}
