import type { Metadata } from 'next';
import { Aplikasi } from '@/ui/aplikasi';

export const metadata: Metadata = {
  title: 'Aplikasi',
  // Halaman aplikasi hanya kerangka yang memuat data dari HP; yang diindeks adalah landing page di `/`.
  robots: { index: false, follow: true },
  alternates: { canonical: '/app/' },
};

export default function HalamanAplikasi() {
  return <Aplikasi />;
}
