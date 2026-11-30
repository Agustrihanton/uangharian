import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { DaftarSw } from './daftar-sw';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jatah Harian',
  description: 'Atur uang belanja rumah sampai gajian berikutnya.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/ikon.svg', type: 'image/svg+xml' }],
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Jatah Harian', statusBarStyle: 'default' },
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
