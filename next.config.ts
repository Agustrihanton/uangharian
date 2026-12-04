import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

// Nomor versi aplikasi dari package.json, ditanam ke bundle saat build (ditampilkan di layar Atur).
const { version } = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as { version: string };

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  env: { VERSI_APLIKASI: version },
};

export default nextConfig;
