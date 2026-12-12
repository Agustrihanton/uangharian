// Hanya di `npm run dev` (lihat `pageExtensions` di next.config.ts). Static export tidak punya server,
// jadi di production `/api/ai` dilayani fungsi Vercel `api/ai.ts`; rute ini memanggil fungsi yang sama.
import { tangani } from '../../../../api/ai';

export function POST(request: Request): Promise<Response> {
  return tangani(request, { kunci: process.env.GROQ_API_KEY });
}
