import { describe, expect, it } from 'vitest';
import { BATAS_HARIAN, KUNCI_KUOTA, pakaiKuota, simpanSetuju, sisaKuota, sudahSetuju, type PenyimpananSederhana } from '@/ui/penasihat/kuota';
import { blokJawaban } from '@/ui/penasihat/teks-jawaban';

function penyimpananPalsu(): PenyimpananSederhana & { isi: Map<string, string> } {
  const isi = new Map<string, string>();
  return { isi, getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => void isi.set(k, v) };
}

describe('kuota penasihat', () => {
  it('6 audit dan 15 pertanyaan per hari, dihitung terpisah', () => {
    expect(BATAS_HARIAN).toEqual({ audit: 6, chat: 15 });
    const s = penyimpananPalsu();
    expect(sisaKuota('audit', '2026-12-12', s)).toBe(6);
    expect(pakaiKuota('audit', '2026-12-12', s)).toBe(5);
    expect(pakaiKuota('chat', '2026-12-12', s)).toBe(14);
    expect(sisaKuota('audit', '2026-12-12', s)).toBe(5);
  });

  it('tidak turun di bawah 0 dan kembali penuh di hari berikutnya', () => {
    const s = penyimpananPalsu();
    for (let i = 0; i < 8; i++) pakaiKuota('audit', '2026-12-12', s);
    expect(sisaKuota('audit', '2026-12-12', s)).toBe(0);
    expect(sisaKuota('audit', '2026-12-13', s)).toBe(6);
  });

  it('isi rusak dianggap belum dipakai', () => {
    const s = penyimpananPalsu();
    s.setItem(KUNCI_KUOTA, '{rusak');
    expect(sisaKuota('chat', '2026-12-12', s)).toBe(15);
    s.setItem(KUNCI_KUOTA, JSON.stringify({ tanggal: '2026-12-12', audit: -4, chat: 'x' }));
    expect(sisaKuota('audit', '2026-12-12', s)).toBe(6);
  });

  it('persetujuan tersimpan', () => {
    const s = penyimpananPalsu();
    expect(sudahSetuju(s)).toBe(false);
    simpanSetuju(s);
    expect(sudahSetuju(s)).toBe(true);
    expect(sudahSetuju(null)).toBe(false);
  });
});

describe('blokJawaban', () => {
  it('memisah paragraf dan daftar, membuang tanda markdown', () => {
    expect(blokJawaban('## Judul\n**Halo** semua.\nBaris dua.\n\n- satu\n- **dua**\n\n1. pertama\n2) kedua\n\nPenutup')).toEqual([
      { jenis: 'paragraf', isi: 'Judul Halo semua. Baris dua.' },
      { jenis: 'daftar', berurut: false, butir: ['satu', 'dua'] },
      { jenis: 'daftar', berurut: true, butir: ['pertama', 'kedua'] },
      { jenis: 'paragraf', isi: 'Penutup' },
    ]);
  });
});

describe('faktaAspek', () => {
  it('memberi satu fakta per bagian dari angka aplikasi', async () => {
    const { faktaAspek, NAMA_ASPEK } = await import('@/ui/penasihat/aspek');
    const { hitungMetrikAudit } = await import('@/lib/penasihat');
    const { skenarioContoh } = await import('../helpers/anggaran');
    const m = hitungMetrikAudit(skenarioContoh().data, { dari: '2026-12-01', sampai: '2026-12-03' }, '2026-12-03');
    const f = faktaAspek(m, (n) => `Rp${n}`);
    expect(Object.keys(f)).toEqual([...NAMA_ASPEK]);
    expect(f.Tabungan).toBe('Disisihkan 7% dari uang masuk, celengan Rp200000');
    expect(f.Tagihan).toBe('27% dari uang masuk, belum dibayar Rp800000');
    expect(f.Amplop).toBe('2 amplop, semua masih bersisa');
    expect(f['Kebiasaan mencatat']).toBe('3 hari tanpa catatan, 0 hari sudah ditutup');
  });
});
