// Ikon PWA SEMENTARA (placeholder, bukan logo final): lingkaran rose tua bercelah koin di atas kotak paper.
// Dijalankan sekali: `node scripts/buat-ikon.mjs`. Menulis PNG memakai node:zlib, tanpa dependency.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const PAPER = [0xf6, 0xf1, 0xe7];
const ROSE = [0xc8, 0x32, 0x4f];
// Jari-jari 28% sisi: masih di dalam zona aman ikon maskable (lingkaran 40% dari tengah).
const RASIO_JARI = 0.28;
const SAMPEL = 4;

const TABEL_CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABEL_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function potongan(jenis, data) {
  const panjang = Buffer.alloc(4);
  panjang.writeUInt32BE(data.length);
  const isi = Buffer.concat([Buffer.from(jenis, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(isi));
  return Buffer.concat([panjang, isi, crc]);
}

// Celah koin berbentuk kapsul di sepertiga atas lingkaran, supaya tidak terbaca sebagai bendera.
function diCelah(dx, dy, jari) {
  const setengahPanjang = jari * 0.45;
  const tebal = jari * 0.2;
  const pusatY = -jari * 0.38;
  const xTerdekat = Math.max(-setengahPanjang, Math.min(setengahPanjang, dx));
  const jx = dx - xTerdekat;
  const jy = dy - pusatY;
  return jx * jx + jy * jy <= (tebal / 2) * (tebal / 2);
}

function gambar(sisi) {
  const baris = 1 + sisi * 3;
  const mentah = Buffer.alloc(baris * sisi);
  const pusat = sisi / 2;
  const jari = sisi * RASIO_JARI;
  for (let y = 0; y < sisi; y++) {
    mentah[y * baris] = 0;
    for (let x = 0; x < sisi; x++) {
      let kena = 0;
      for (let sy = 0; sy < SAMPEL; sy++) {
        for (let sx = 0; sx < SAMPEL; sx++) {
          const dx = x + (sx + 0.5) / SAMPEL - pusat;
          const dy = y + (sy + 0.5) / SAMPEL - pusat;
          if (dx * dx + dy * dy <= jari * jari && !diCelah(dx, dy, jari)) kena++;
        }
      }
      const a = kena / (SAMPEL * SAMPEL);
      const o = y * baris + 1 + x * 3;
      for (let k = 0; k < 3; k++) mentah[o + k] = Math.round(PAPER[k] * (1 - a) + ROSE[k] * a);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(sisi, 0);
  ihdr.writeUInt32BE(sisi, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    potongan('IHDR', ihdr),
    potongan('IDAT', deflateSync(mentah, { level: 9 })),
    potongan('IEND', Buffer.alloc(0)),
  ]);
}

const PUBLIC = path.resolve('public');
const target = [
  ['ikon-192.png', 192],
  ['ikon-512.png', 512],
  ['ikon-maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
];
for (const [nama, sisi] of target) {
  writeFileSync(path.join(PUBLIC, nama), gambar(sisi));
  console.log(`${nama}: ${sisi}x${sisi}`);
}
