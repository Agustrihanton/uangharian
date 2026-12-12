// Jawaban chat penasihat dipecah menjadi paragraf dan daftar untuk dirender sebagai elemen React biasa
// (tanpa innerHTML). Tanda markdown yang tersisa (huruf tebal, judul) dibuang.

export type BlokJawaban = { jenis: 'paragraf'; isi: string } | { jenis: 'daftar'; berurut: boolean; butir: string[] };

const BUTIR = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;

function rapikanBaris(baris: string): string {
  return baris
    .replace(/\*\*|__/g, '')
    .replace(/^#{1,6}\s+/, '')
    .replace(/`/g, '')
    .trim();
}

export function blokJawaban(teks: string): BlokJawaban[] {
  const blok: BlokJawaban[] = [];
  let paragraf: string[] = [];
  const tutupParagraf = () => {
    if (paragraf.length > 0) blok.push({ jenis: 'paragraf', isi: paragraf.join(' ') });
    paragraf = [];
  };
  for (const mentah of teks.replace(/\r\n?/g, '\n').split('\n')) {
    const cocok = BUTIR.exec(mentah);
    if (cocok) {
      tutupParagraf();
      const isi = rapikanBaris(cocok[2] ?? '');
      if (!isi) continue;
      const berurut = cocok[1] !== undefined;
      const akhir = blok[blok.length - 1];
      if (akhir?.jenis === 'daftar' && akhir.berurut === berurut) akhir.butir.push(isi);
      else blok.push({ jenis: 'daftar', berurut, butir: [isi] });
      continue;
    }
    const baris = rapikanBaris(mentah);
    if (!baris || /^[-*_]{3,}$/.test(baris)) tutupParagraf();
    else paragraf.push(baris);
  }
  tutupParagraf();
  return blok;
}
