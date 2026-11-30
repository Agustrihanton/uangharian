import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { DaftarSw } from './daftar-sw';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jatah Harian',
  description: 'Atur uang belanja rumah sampai gajian berikutnya.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <DaftarSw />
      </body>
    </html>
  );
}
