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

/** `1480000` menjadi `Rp1.480.000`, `-20667` menjadi `-Rp20.667`. */
export function formatRupiah(nilai: number): string {
  const angka = String(Math.abs(nilai)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (nilai < 0 ? '-Rp' : 'Rp') + angka;
}
