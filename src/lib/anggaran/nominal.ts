/** Batas atas satu nominal (Rp1 triliun) supaya penjumlahan tetap aman di Number.MAX_SAFE_INTEGER. */
export const NOMINAL_MAKS = 1_000_000_000_000;

/** Bilangan bulat rupiah: > 0, atau >= 0 bila `bolehNol`. */
export function apakahNominal(nilai: unknown, bolehNol = false): nilai is number {
  return (
    typeof nilai === 'number' &&
    Number.isSafeInteger(nilai) &&
    nilai <= NOMINAL_MAKS &&
    (bolehNol ? nilai >= 0 : nilai > 0)
  );
}

/** Spasi tak-putus supaya "Rp" tidak terpisah dari angkanya saat teks dibungkus. */
const SPASI_RUPIAH = ' ';

/** Angka dengan titik ribuan tanpa "Rp": `1480000` menjadi `1.480.000`. */
export function formatAngka(nilai: number): string {
  return String(Math.abs(nilai)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `1480000` menjadi `Rp 1.480.000`, `-20667` menjadi `-Rp 20.667` (spasinya U+00A0). */
export function formatRupiah(nilai: number): string {
  return (nilai < 0 ? '-Rp' : 'Rp') + SPASI_RUPIAH + formatAngka(nilai);
}
