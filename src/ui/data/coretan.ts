'use client';

// Daftar coretan (BRIEF P25) untuk layar Coretan. Terpisah dari PenyediaData supaya data utama tidak ikut
// dimuat ulang saat coretan diketik, dan galat penyimpanan coretan tidak menutup aplikasi.
import { useSyncExternalStore } from 'react';
import { coretanKosong, urutkanCoretan, type Coretan } from '@/lib/coretan';
import { hapusCoretan, semuaCoretan, simpanCoretan } from '@/lib/db';

export type KeadaanCoretan = { tahap: 'memuat' } | { tahap: 'galat'; pesan: string } | { tahap: 'siap'; daftar: Coretan[] };

const MEMUAT: KeadaanCoretan = { tahap: 'memuat' };

let keadaan: KeadaanCoretan = MEMUAT;
const pendengar = new Set<() => void>();
let sedangMuat: Promise<void> | null = null;

function setel(baru: KeadaanCoretan): void {
  keadaan = baru;
  for (const ubah of pendengar) ubah();
}

function ganti(ubah: (daftar: Coretan[]) => Coretan[]): void {
  if (keadaan.tahap === 'siap') setel({ tahap: 'siap', daftar: ubah(keadaan.daftar) });
}

/** Muat ulang dari penyimpanan. Selama memuat, daftar lama tetap tampil. */
export function muatCoretan(): Promise<void> {
  sedangMuat ??= semuaCoretan()
    .then((daftar) => setel({ tahap: 'siap', daftar }))
    .catch((galat: unknown) =>
      setel({ tahap: 'galat', pesan: galat instanceof Error && galat.message ? galat.message : 'Penyimpanan coretan tidak bisa dibuka.' }),
    )
    .finally(() => {
      sedangMuat = null;
    });
  return sedangMuat;
}

function langgan(ubah: () => void): () => void {
  // Setiap kali layar Coretan dibuka lagi, ambil isi terbaru (tab lain mungkin sudah mengubahnya).
  if (pendengar.size === 0) void muatCoretan();
  pendengar.add(ubah);
  return () => {
    pendengar.delete(ubah);
  };
}

export function useCoretan(): KeadaanCoretan {
  return useSyncExternalStore(
    langgan,
    () => keadaan,
    () => MEMUAT,
  );
}

/** Simpan coretan, atau buang bila isinya kosong semua, supaya coretan baru yang ditinggal tidak menumpuk. */
export async function simpanAtauBuang(c: Coretan): Promise<void> {
  if (coretanKosong(c)) {
    await hapusCoretan(c.id);
    ganti((daftar) => daftar.filter((x) => x.id !== c.id));
    return;
  }
  await simpanCoretan(c);
  ganti((daftar) => urutkanCoretan([c, ...daftar.filter((x) => x.id !== c.id)]));
}

export async function buangCoretan(id: string): Promise<void> {
  await hapusCoretan(id);
  ganti((daftar) => daftar.filter((x) => x.id !== id));
}
