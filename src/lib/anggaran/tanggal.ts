import type { Tanggal } from './tipe';

const POLA_TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;
const POLA_JAM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MS_SEHARI = 86_400_000;

// Tanggal dihitung sebagai jumlah hari sejak epoch di UTC, jadi tidak terpengaruh zona waktu atau DST.
function keNomorHari(tanggal: Tanggal): number {
  const m = POLA_TANGGAL.exec(tanggal);
  if (!m) throw new Error(`Tanggal tidak valid: ${tanggal}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS_SEHARI;
}

function dariNomorHari(nomor: number): Tanggal {
  return new Date(nomor * MS_SEHARI).toISOString().slice(0, 10);
}

export function apakahTanggal(nilai: unknown): nilai is Tanggal {
  if (typeof nilai !== 'string') return false;
  const m = POLA_TANGGAL.exec(nilai);
  if (!m) return false;
  const tahun = Number(m[1]);
  if (tahun < 2000 || tahun > 9999) return false;
  return dariNomorHari(keNomorHari(nilai)) === nilai;
}

/** Jam format `HH:MM` 24 jam. */
export function apakahJam(nilai: unknown): nilai is string {
  return typeof nilai === 'string' && POLA_JAM.test(nilai);
}

export function tambahHari(tanggal: Tanggal, jumlah: number): Tanggal {
  return dariNomorHari(keNomorHari(tanggal) + jumlah);
}

/** Jumlah hari dari `dari` ke `sampai`; negatif bila `sampai` lebih awal. */
export function selisihHari(dari: Tanggal, sampai: Tanggal): number {
  return keNomorHari(sampai) - keNomorHari(dari);
}

/** 0 = Minggu ... 6 = Sabtu. */
export function hariDalamMinggu(tanggal: Tanggal): number {
  return new Date(keNomorHari(tanggal) * MS_SEHARI).getUTCDay();
}

/** Semua tanggal dari `mulai` sampai `akhir`, keduanya termasuk. */
export function daftarTanggal(mulai: Tanggal, akhir: Tanggal): Tanggal[] {
  const hasil: Tanggal[] = [];
  for (let n = keNomorHari(mulai); n <= keNomorHari(akhir); n++) hasil.push(dariNomorHari(n));
  return hasil;
}

/** Jumlah tanggal di rentang `mulai..akhir` (termasuk) yang harinya ada di `hari`. */
export function hitungHariBerlaku(mulai: Tanggal, akhir: Tanggal, hari: readonly number[]): number {
  const berlaku = new Set(hari);
  return daftarTanggal(mulai, akhir).filter((t) => berlaku.has(hariDalamMinggu(t))).length;
}

/** Tanggal lokal perangkat. Jangan pakai `toISOString()` untuk "hari ini" karena itu tanggal UTC. */
export function tanggalLokal(waktu: Date): Tanggal {
  const bulan = String(waktu.getMonth() + 1).padStart(2, '0');
  const hari = String(waktu.getDate()).padStart(2, '0');
  return `${waktu.getFullYear()}-${bulan}-${hari}`;
}

/** Jam lokal perangkat, format `HH:MM`. */
export function jamLokal(waktu: Date): string {
  return `${String(waktu.getHours()).padStart(2, '0')}:${String(waktu.getMinutes()).padStart(2, '0')}`;
}
