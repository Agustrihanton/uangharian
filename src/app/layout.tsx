import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { DaftarSw } from './daftar-sw';
import './globals.css';
import { ALAMAT_SITUS, DESKRIPSI, metaBerbagi, NAMA_PRODUK } from './seo';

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
    { media: '(prefers-color-scheme: light)', color: '#F6F1E7' },
    { media: '(prefers-color-scheme: dark)', color: '#1E1B2E' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-latar text-tinta antialiased">
        {children}
        <DaftarSw />
      </body>
    </html>
  );
}
