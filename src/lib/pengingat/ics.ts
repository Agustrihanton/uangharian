import { apakahJam, apakahTanggal, berhasil, gagal, type Hasil, type Tanggal } from '@/lib/anggaran';

export const JUDUL_TUTUP_HARI = 'Tutup hari di Uang Harian';
export const JAM_PENGINGAT_BAWAAN = '21:00';
export const NAMA_FILE_ICS = 'uang-harian-tutup-hari.ics';

export interface OpsiIcsTutupHari {
  /** Tanggal acara pertama, biasanya hari ini. */
  mulai: Tanggal;
  /** `HH:MM` waktu lokal HP; bawaan 21:00. */
  jam?: string;
  /** Id unik acara, misalnya `${crypto.randomUUID()}@jatah-harian`. Pakai id yang sama untuk memperbarui acara. */
  uid: string;
  /** Waktu pembuatan ISO 8601 untuk DTSTAMP. */
  dibuatPada: string;
}

/** Escape teks sesuai RFC 5545: backslash, titik koma, koma, dan baris baru. */
export function escapeTeksIcs(teks: string): string {
  return teks.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lipat baris lebih dari 75 oktet UTF-8; lanjutan diawali satu spasi. */
export function lipatBaris(baris: string): string {
  const encoder = new TextEncoder();
  const potongan: string[] = [];
  let sekarang = '';
  let oktet = 0;
  for (const huruf of baris) {
    const ukuran = encoder.encode(huruf).length;
    const batas = potongan.length === 0 ? 75 : 74;
    if (oktet + ukuran > batas) {
      potongan.push(sekarang);
      sekarang = '';
      oktet = 0;
    }
    sekarang += huruf;
    oktet += ukuran;
  }
  potongan.push(sekarang);
  return potongan.join('\r\n ');
}

/** Menit sejak 2026-01-01 UTC: angka SEQUENCE tetap kecil (aman sebagai integer 32-bit) dan selalu naik. */
const URUTAN_DASAR = Math.floor(Date.UTC(2026, 0, 1) / 60_000);

function formatDtstamp(iso: string): string | null {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return null;
  return waktu.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * File kalender berisi satu acara berulang harian dengan alarm, untuk diunduh lalu dibuka di aplikasi kalender HP.
 * DTSTART tanpa zona waktu (floating) supaya acara selalu pada jam lokal HP.
 */
export function buatIcsTutupHari(opsi: OpsiIcsTutupHari): Hasil<string> {
  const jam = opsi.jam ?? JAM_PENGINGAT_BAWAAN;
  if (!apakahJam(jam)) return gagal('JAM_TIDAK_VALID', 'Jam pengingat harus format JJ:MM, misalnya 21:00.');
  if (!apakahTanggal(opsi.mulai)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal mulai pengingat tidak valid.');
  const dtstamp = formatDtstamp(opsi.dibuatPada);
  if (!dtstamp) return gagal('TANGGAL_TIDAK_VALID', 'Waktu pembuatan pengingat tidak valid.');

  const dtstart = `${opsi.mulai.replace(/-/g, '')}T${jam.replace(':', '')}00`;
  const baris = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Uang Harian//Pengingat Tutup Hari//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeTeksIcs(opsi.uid)}`,
    `DTSTAMP:${dtstamp}`,
    // Naik setiap kali file dibuat ulang, supaya kalender memperlakukan jam baru sebagai pembaruan acara.
    `SEQUENCE:${Math.max(0, Math.floor(Date.parse(opsi.dibuatPada) / 60_000) - URUTAN_DASAR)}`,
    `DTSTART:${dtstart}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeTeksIcs(JUDUL_TUTUP_HARI)}`,
    `DESCRIPTION:${escapeTeksIcs('Buka Uang Harian, cek pengeluaran hari ini, lalu tutup hari.')}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeTeksIcs(JUDUL_TUTUP_HARI)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return berhasil(baris.map(lipatBaris).join('\r\n') + '\r\n');
}
