import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { DaftarSw } from './daftar-sw';
import './globals.css';
import { ALAMAT_SITUS, DESKRIPSI, metaBerbagi, NAMA_PRODUK } from './seo';

// Cloudflare Web Analytics (BRIEF P24): hitung kunjungan tanpa cookie. Token ini memang publik (terlihat di HTML).
// Hanya di build production supaya kunjungan localhost tidak ikut terhitung. Domainnya juga terdaftar di CSP
// vercel.json (script-src dan connect-src); ubah keduanya bersamaan.
const TOKEN_CF_ANALYTICS = '3a7092e43b4148bd83a0179a541dd24b';
const PAKAI_ANALITIK = process.env.NODE_ENV === 'production';

// Huruf membulat yang ramah (DESIGN.md). File woff2 (subset latin, variable) ada di repo: build tidak butuh
// internet, tidak ada request ke Google, aman untuk CSP, dan ikut tersimpan untuk offline. Lisensi: fonts/LISENSI.md.
const nunito = localFont({
  src: './fonts/nunito-latin.woff2',
  weight: '200 1000',
  display: 'swap',
  variable: '--font-nunito',
});
const fredoka = localFont({
  src: './fonts/fredoka-latin.woff2',
  weight: '300 700',
  display: 'swap',
  variable: '--font-fredoka',
});

export const metadata: Metadata = {
  metadataBase: new URL(ALAMAT_SITUS),
  applicationName: NAMA_PRODUK,
  title: { default: `${NAMA_PRODUK}: atur uang belanja sampai gajian`, template: `%s · ${NAMA_PRODUK}` },
  description: DESKRIPSI,
  alternates: { canonical: '/' },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/ikon.svg', type: 'image/svg+xml' },
      { url: '/ikon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: NAMA_PRODUK, statusBarStyle: 'default' },
  // iOS jangan mengubah nominal seperti 3.000.000 menjadi tautan nomor telepon.
  formatDetection: { telephone: false, email: false, address: false },
  ...metaBerbagi(`${NAMA_PRODUK}: atur uang belanja sampai gajian`, DESKRIPSI, '/'),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFCF8' },
    { media: '(prefers-color-scheme: dark)', color: '#1E1A1E' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${nunito.variable} ${fredoka.variable}`}>
      <body className="bg-latar text-tinta antialiased">
        {children}
        <DaftarSw />
        {PAKAI_ANALITIK ? (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: TOKEN_CF_ANALYTICS })}
          />
        ) : null}
      </body>
    </html>
  );
}
