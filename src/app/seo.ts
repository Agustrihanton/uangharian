// Nilai SEO bersama. Next.js menggabung metadata per kunci teratas secara dangkal, jadi halaman yang
// menimpa `openGraph` atau `twitter` harus menyertakan gambar ini lagi.
import type { Metadata } from 'next';

export const ALAMAT_SITUS = 'https://uangharian.vercel.app';
export const NAMA_PRODUK = 'Uang Harian';
export const DESKRIPSI =
  'Uang belanja sampai gajian dibagi jadi satu angka per hari. Tagihan dan uang jajan disisihkan dulu, sisanya jadi jatah harian. Gratis, tanpa akun, data tetap di HP.';

const GAMBAR = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'Uang Harian: hari ini boleh belanja berapa? Contoh layar sisa jatah hari ini Rp 78.333.',
};

export function metaBerbagi(judul: string, deskripsi: string, path: string): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      type: 'website',
      siteName: NAMA_PRODUK,
      locale: 'id_ID',
      url: path,
      title: judul,
      description: deskripsi,
      images: [GAMBAR],
    },
    twitter: { card: 'summary_large_image', title: judul, description: deskripsi, images: [GAMBAR.url] },
  };
}
