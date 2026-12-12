// Percakapan dan hasil audit terakhir disimpan di memori selama aplikasi terbuka, supaya tidak hilang
// saat pindah layar atau tab. Tidak ditulis ke HP: hilang saat aplikasi ditutup atau dimuat ulang.
import type { HasilAudit, MetrikAudit, PesanChat } from '@/lib/penasihat';

export interface AuditTersimpan {
  audit: HasilAudit;
  metrik: MetrikAudit;
  judul: string;
}

let percakapan: PesanChat[] = [];
let auditTerakhir: AuditTersimpan | null = null;
let draf: string | null = null;

export function ambilPercakapan(): PesanChat[] {
  return percakapan;
}

export function simpanPercakapan(p: PesanChat[]): void {
  percakapan = p;
}

export function ambilAuditTerakhir(): AuditTersimpan | null {
  return auditTerakhir;
}

export function simpanAuditTerakhir(a: AuditTersimpan | null): void {
  auditTerakhir = a;
}

/** Pertanyaan yang disiapkan dari hasil audit untuk kotak Tanya. Tidak langsung dikirim, supaya kuota tidak terpakai tanpa sengaja. */
export function siapkanDraf(teks: string): void {
  draf = teks;
}

/** Draf yang menunggu; tidak menghapusnya, supaya aman dipanggil dua kali oleh StrictMode. */
export function lihatDraf(): string | null {
  return draf;
}

export function hapusDraf(): void {
  draf = null;
}
