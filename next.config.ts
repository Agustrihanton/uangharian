import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

// Nomor versi aplikasi dari package.json, ditanam ke bundle saat build (ditampilkan di layar Atur).
const { version } = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as { version: string };

const EKSTENSI = ['tsx', 'ts', 'jsx', 'js'];

export default function konfigurasi(phase: string): NextConfig {
  // Production adalah static export tanpa server; `/api/ai` dilayani fungsi Vercel `api/ai.ts`.
  // Di `npm run dev` Next berjalan sebagai server biasa dan file `*.dev.ts` ikut jadi rute, supaya
  // `src/app/api/ai/route.dev.ts` (POST) bisa dicoba tanpa Vercel CLI.
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    output: dev ? undefined : 'export',
    pageExtensions: dev ? [...EKSTENSI, 'dev.ts'] : EKSTENSI,
    trailingSlash: true,
    images: { unoptimized: true },
    env: { VERSI_APLIKASI: version },
  };
}
