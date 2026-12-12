// Memanggil `/api/ai/` (fungsi Vercel `api/ai.ts`; di `npm run dev` rute `src/app/api/ai/route.dev.ts`).
import type { HasilAudit, JawabanPenasihat, PermintaanPenasihat } from '@/lib/penasihat';

export type HasilPanggilan<T> = { ok: true; nilai: T } | { ok: false; pesan: string };

const PESAN_LUAR_JARINGAN = 'Penasihat butuh internet. Sambungkan HP ke internet lalu coba lagi.';

async function kirim(permintaan: PermintaanPenasihat): Promise<JawabanPenasihat> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, pesan: PESAN_LUAR_JARINGAN };
  let res: Response;
  try {
    // Garis miring di akhir: situs memakai trailingSlash, jadi `/api/ai` selalu dialihkan 308 dulu.
    res = await fetch('/api/ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(permintaan),
    });
  } catch {
    return { ok: false, pesan: PESAN_LUAR_JARINGAN };
  }
  try {
    const isi = (await res.json()) as JawabanPenasihat;
    if (isi && typeof isi === 'object' && 'ok' in isi) return isi;
  } catch {
    // Jatuh ke pesan umum di bawah.
  }
  return { ok: false, pesan: 'Penasihat sedang tidak bisa dihubungi. Coba lagi nanti.' };
}

export async function mintaAudit(konteks: string): Promise<HasilPanggilan<HasilAudit>> {
  const j = await kirim({ jenis: 'audit', konteks });
  if (!j.ok) return j;
  return j.jenis === 'audit' ? { ok: true, nilai: j.audit } : { ok: false, pesan: 'Jawaban penasihat tidak terbaca. Coba lagi.' };
}

export async function mintaJawaban(
  konteks: string,
  pesan: Extract<PermintaanPenasihat, { jenis: 'chat' }>['pesan'],
): Promise<HasilPanggilan<string>> {
  const j = await kirim({ jenis: 'chat', konteks, pesan });
  if (!j.ok) return j;
  return j.jenis === 'chat' ? { ok: true, nilai: j.jawaban } : { ok: false, pesan: 'Jawaban penasihat tidak terbaca. Coba lagi.' };
}
