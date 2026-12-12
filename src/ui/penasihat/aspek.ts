// Lima bagian yang dinilai audit (BRIEF P34): penjelasan singkat, ilustrasi, dan satu fakta dari angka
// yang dihitung aplikasi. Dipakai di daftar "Yang dinilai", stepper saat mengaudit, dan nilai per bagian.
import { NAMA_ASPEK, type MetrikAudit, type NamaAspek } from '@/lib/penasihat';
import type { NamaIlustrasi } from '../komponen/ilustrasi';

export interface InfoAspek {
  ilustrasi: NamaIlustrasi;
  /** Apa yang diperiksa, dalam bahasa pengguna. */
  dinilai: string;
}

export const INFO_ASPEK: Record<NamaAspek, InfoAspek> = {
  'Belanja harian': {
    ilustrasi: 'keranjang',
    dinilai: 'Berapa hari belanja sesuai jatah, berapa jatah yang terpakai, dan belanja yang besar.',
  },
  Tabungan: {
    ilustrasi: 'kantong-uang',
    dinilai: 'Berapa persen uang masuk yang disisihkan, isi celengan, dan dana darurat.',
  },
  Tagihan: {
    ilustrasi: 'nota',
    dinilai: 'Berapa persen uang masuk untuk tagihan, dan tagihan yang belum dibayar.',
  },
  Amplop: {
    ilustrasi: 'surat',
    dinilai: 'Isi tiap amplop dibanding yang sudah terpakai, dan amplop yang kurang.',
  },
  'Kebiasaan mencatat': {
    ilustrasi: 'kalender',
    dinilai: 'Hari yang tidak ada catatannya, dan hari yang sudah ditutup.',
  },
};

export { NAMA_ASPEK };

function persen(n: number | null): string {
  return n === null ? '-' : `${n}%`;
}

/** Satu kalimat fakta per bagian dari angka aplikasi. `rp` menyamarkan nominal bila mode sembunyikan angka aktif. */
export function faktaAspek(m: MetrikAudit, rp: (n: number) => string): Record<NamaAspek, string> {
  const p = m.periode;
  const hariDinilai = m.hariSesuaiJatah + m.hariLebihJatah;
  const amplopKurang = p ? p.amplop.filter((a) => a.sisa < 0).length : 0;
  return {
    'Belanja harian':
      hariDinilai > 0
        ? `${m.hariSesuaiJatah} dari ${hariDinilai} hari sesuai jatah, jatah terpakai ${persen(m.persen.jatahTerpakai)}`
        : 'Belum ada hari yang bisa dinilai',
    Tabungan: p
      ? `Disisihkan ${persen(p.persen.disisihkan)} dari uang masuk, celengan ${rp(m.celengan)}`
      : `Celengan ${rp(m.celengan)}`,
    Tagihan:
      p && p.tagihanRinci.length > 0
        ? `${persen(p.persen.tagihan)} dari uang masuk, ${
            p.tagihanBelumDibayar > 0 ? `belum dibayar ${rp(p.tagihanBelumDibayar)}` : 'semua sudah dibayar'
          }`
        : 'Belum ada tagihan yang dicatat',
    Amplop:
      p && p.amplop.length > 0
        ? `${p.amplop.length} amplop, ${amplopKurang > 0 ? `${amplopKurang} kurang` : 'semua masih bersisa'}`
        : 'Belum ada amplop',
    'Kebiasaan mencatat': `${m.hariTanpaCatatan} hari tanpa catatan, ${m.hariDitutup} hari sudah ditutup`,
  };
}
