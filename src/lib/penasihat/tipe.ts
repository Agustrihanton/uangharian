// Bentuk data penasihat AI (BRIEF P34) yang dipakai bersama oleh aplikasi dan `api/ai.ts`.
// File ini tidak boleh mengimpor apa pun. Fungsi Vercel hanya mengimpor tipenya (`import type`), jadi
// `NAMA_ASPEK` di sini disalin juga di `api/ai.ts`; test memastikan keduanya sama.

/** Seberapa besar pengaruh satu saran perbaikan, dari penilaian AI. */
export type DampakSaran = 'tinggi' | 'sedang' | 'rendah';

export interface PoinBagus {
  judul: string;
  /** Satu angka kunci dari data, misalnya "82% hari sesuai jatah". */
  angka: string;
  bukti: string;
}

export interface PoinPerbaikan extends PoinBagus {
  /** Langkah konkret yang bisa dicoba minggu ini. */
  saran: string;
  dampak: DampakSaran;
}

/** Bagian keuangan yang dinilai terpisah, supaya audit tidak hanya soal pola belanja. */
export const NAMA_ASPEK = ['Belanja harian', 'Tabungan', 'Tagihan', 'Amplop', 'Kebiasaan mencatat'] as const;
export type NamaAspek = (typeof NAMA_ASPEK)[number];

export interface AspekAudit {
  nama: NamaAspek;
  /** 0 sampai 100. */
  skor: number;
  /** Satu kalimat dengan angka dari data. */
  catatan: string;
}

export interface HasilAudit {
  /** 0 sampai 100. */
  skor: number;
  label: string;
  ringkasan: string;
  aspek: AspekAudit[];
  sudahBagus: PoinBagus[];
  perluDiperbaiki: PoinPerbaikan[];
  langkah: string[];
  literasi: { judul: string; penjelasan: string };
}

export type PeranPesan = 'pengguna' | 'penasihat';

export interface PesanChat {
  peran: PeranPesan;
  isi: string;
}

/** Isi POST ke `/api/ai`. `konteks` adalah ringkasan catatan yang disusun `teksKonteks`. */
export type PermintaanPenasihat = { jenis: 'audit'; konteks: string } | { jenis: 'chat'; konteks: string; pesan: PesanChat[] };

export type JawabanPenasihat =
  | { ok: true; jenis: 'audit'; audit: HasilAudit }
  | { ok: true; jenis: 'chat'; jawaban: string }
  | { ok: false; pesan: string };
