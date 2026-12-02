import { apakahJam, apakahTanggal, jamLokal, tanggalLokal, type Meta, type Tanggal } from '@/lib/anggaran';

export interface Waktu {
  hariIni: Tanggal;
  jam: string;
}

/**
 * Tanggal dan jam lokal HP. Hanya di mode pengembangan, `?tanggal=YYYY-MM-DD&jam=HH:MM` di URL
 * menggantikan jam HP supaya alur hari kedua, jam pengingat tutup hari, dan hari gajian bisa dicoba tanpa menunggu.
 */
export function sekarang(): Waktu {
  const kini = new Date();
  const asli: Waktu = { hariIni: tanggalLokal(kini), jam: jamLokal(kini) };
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') return asli;
  const param = new URLSearchParams(window.location.search);
  const tanggal = param.get('tanggal');
  const jam = param.get('jam');
  return {
    hariIni: apakahTanggal(tanggal) ? tanggal : asli.hariIni,
    jam: apakahJam(jam) ? jam : asli.jam,
  };
}

/** Id acak. `crypto.randomUUID` hanya ada di konteks aman (https/localhost), jadi ada cadangan. */
export function buatId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const acak = new Uint8Array(16);
  crypto.getRandomValues(acak);
  return Array.from(acak, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function buatMeta(): Meta {
  return { buatId, waktu: new Date().toISOString() };
}

/** Meta untuk pratinjau (hasilnya tidak pernah disimpan). */
export const META_PRATINJAU: Meta = { buatId: () => 'pratinjau', waktu: '1970-01-01T00:00:00.000Z' };
