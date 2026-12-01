// Kelas Tailwind bersama supaya semua tombol dan input punya ukuran dan state yang sama.

/** Aksi utama satu layar (rose). Tinggi 56px, lebar penuh. */
export const TOMBOL_UTAMA =
  'transisi-tekan inline-flex min-h-14 w-full items-center justify-center rounded-full bg-aksen px-5 text-center text-[1.0625rem] font-extrabold text-di-aksen hover:bg-aksen-tekan active:bg-aksen-tekan disabled:bg-garis disabled:text-redup disabled:hover:bg-garis';

/** Aksi kedua: garis tepi, latar permukaan. Tinggi 48px. */
export const TOMBOL_KEDUA =
  'transisi-tekan inline-flex min-h-12 items-center justify-center rounded-full border-2 border-garis-kuat bg-permukaan px-4 text-center font-bold text-tinta hover:bg-catatan active:bg-catatan disabled:opacity-40 disabled:hover:bg-permukaan';

/** Aksi ringan berbentuk tautan bergaris bawah. Tinggi 44px. */
export const TOMBOL_TEKS =
  'inline-flex min-h-11 items-center px-1 font-semibold text-tinta underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta';

export const INPUT =
  'block min-h-12 w-full rounded-2xl border-2 border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-redup';

export const LABEL = 'mb-1.5 block font-semibold';

export const KETERANGAN = 'text-sm text-redup';

/** Kolom halaman: satu kolom sempit di tengah (lihat DESIGN.md, Layout). */
export const KOLOM = 'mx-auto w-full max-w-[30rem] px-4';

/** Kolom layar utama dan wizard: sama dengan `KOLOM` di HP, melebar di layar komputer untuk tata dua kolom. */
export const KOLOM_LEBAR = 'mx-auto w-full max-w-[30rem] px-4 lg:max-w-[68rem] lg:px-10';

export const JUDUL_LAYAR = 'text-[1.375rem] font-bold leading-tight';

export const JUDUL_BAGIAN = 'text-[1.0625rem] font-bold';
