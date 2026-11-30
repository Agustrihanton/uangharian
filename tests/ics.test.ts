import { describe, expect, it } from 'vitest';
import { buatIcsTutupHari, escapeTeksIcs, lipatBaris } from '@/lib/pengingat/ics';
import { pastikan } from './helpers/anggaran';

const OPSI = { mulai: '2026-12-01', uid: 'abc-123@jatah-harian', dibuatPada: '2026-12-01T08:15:30.123Z' };

function baris(ics: string): string[] {
  return ics.split('\r\n');
}

describe('buatIcsTutupHari', () => {
  it('membuat acara harian pukul 21:00 secara bawaan', () => {
    const ics = pastikan(buatIcsTutupHari(OPSI));
    const isi = baris(ics);
    expect(isi[0]).toBe('BEGIN:VCALENDAR');
    expect(isi).toContain('DTSTART:20261201T210000');
    expect(isi).toContain('RRULE:FREQ=DAILY');
    expect(isi).toContain('SUMMARY:Tutup hari di Jatah Harian');
    expect(isi).toContain('UID:abc-123@jatah-harian');
    expect(isi).toContain('DTSTAMP:20261201T081530Z');
    expect(isi).toContain('BEGIN:VALARM');
    expect(isi).toContain('ACTION:DISPLAY');
    expect(isi.at(-2)).toBe('END:VCALENDAR');
  });

  it('memakai jam yang diatur pengguna', () => {
    const ics = pastikan(buatIcsTutupHari({ ...OPSI, jam: '06:30' }));
    expect(baris(ics)).toContain('DTSTART:20261201T063000');
  });

  it('setiap baris diakhiri CRLF tanpa LF tunggal', () => {
    const ics = pastikan(buatIcsTutupHari(OPSI));
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('menolak jam dan tanggal tidak valid', () => {
    for (const jam of ['24:00', '9:00', '21.00', '']) {
      const hasil = buatIcsTutupHari({ ...OPSI, jam });
      expect(hasil.ok).toBe(false);
      if (!hasil.ok) expect(hasil.kode).toBe('JAM_TIDAK_VALID');
    }
    expect(buatIcsTutupHari({ ...OPSI, mulai: '2026-02-30' }).ok).toBe(false);
    expect(buatIcsTutupHari({ ...OPSI, dibuatPada: 'kemarin' }).ok).toBe(false);
  });
});

describe('escape dan lipat baris', () => {
  it('meng-escape karakter khusus RFC 5545', () => {
    expect(escapeTeksIcs('a,b;c\\d\nE')).toBe('a\\,b\\;c\\\\d\\nE');
  });

  it('melipat baris panjang pada 75 oktet', () => {
    const terlipat = lipatBaris('X'.repeat(160));
    const bagian = terlipat.split('\r\n');
    expect(bagian.map((b) => b.length)).toEqual([75, 75, 12]);
    expect(bagian[1]!.startsWith(' ')).toBe(true);
    expect(bagian.map((b, i) => (i === 0 ? b : b.slice(1))).join('')).toBe('X'.repeat(160));
  });

  it('tidak memotong karakter multibyte', () => {
    const terlipat = lipatBaris('é'.repeat(40));
    for (const b of terlipat.split('\r\n')) {
      expect(new TextEncoder().encode(b).length).toBeLessThanOrEqual(75);
    }
  });
});
