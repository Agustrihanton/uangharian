// Kelas Tailwind bersama supaya semua tombol dan input punya ukuran dan state yang sama.

/**
 * Aksi utama satu layar (rose). Tinggi 56px, lebar penuh. Bibir padat di bawah seperti stiker;
 * saat ditekan tombol turun dan bibirnya hilang.
 */
export const TOMBOL_UTAMA =
  'transisi-tekan inline-flex min-h-14 w-full items-center justify-center rounded-full bg-aksen px-5 text-center text-[1.0625rem] font-extrabold text-di-aksen shadow-tombol hover:bg-aksen-tekan active:translate-y-1 active:bg-aksen-tekan active:shadow-none disabled:translate-y-0 disabled:bg-garis disabled:text-redup disabled:shadow-none disabled:hover:bg-garis';

/** Aksi kedua: garis tepi, latar permukaan, bibir tipis. Tinggi 48px. */
export const TOMBOL_KEDUA =
  'transisi-tekan inline-flex min-h-12 items-center justify-center rounded-full border-2 border-garis-kuat bg-permukaan px-3 text-center font-bold text-tinta shadow-tombol-kedua hover:bg-sorot active:translate-y-[3px] active:bg-sorot active:shadow-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none disabled:hover:bg-permukaan';

/** Aksi ringan berbentuk tautan bergaris bawah. Tinggi 44px. */
export const TOMBOL_TEKS =
  'inline-flex min-h-11 items-center px-1 font-semibold text-tinta underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta';

export const INPUT =
  'block min-h-12 w-full rounded-2xl border-2 border-garis-kuat bg-permukaan px-3 text-base text-tinta placeholder:text-redup';

export const LABEL = 'mb-1.5 block font-semibold';

export const KETERANGAN = 'text-sm text-redup';

/**
 * Pesan galat: dibedakan dari pengingat lewat bentuk (tepi tinta tebal) dan teks, bukan lewat hue baru,
 * supaya tidak ada merah dan palet tidak bertambah (DESIGN.md, Palet). Selalu dipasang dengan role="alert".
 */
export const KOTAK_GALAT = 'rounded-xl border-2 border-tinta bg-permukaan px-3 py-2 font-semibold';

/** Info dan pengingat: latar netral hangat, tanpa tepi. */
export const KOTAK_INFO = 'rounded-xl bg-catatan px-3 py-2';

/** Kolom halaman: satu kolom sempit di tengah (lihat DESIGN.md, Layout). */
export const KOLOM = 'mx-auto w-full max-w-[30rem] px-4';

/** Kolom layar utama dan wizard: sama dengan `KOLOM` di HP, melebar di layar komputer untuk tata dua kolom. */
export const KOLOM_LEBAR = 'mx-auto w-full max-w-[30rem] px-4 lg:max-w-[68rem] lg:px-10';

export const JUDUL_LAYAR = 'text-[1.375rem] font-bold leading-tight';

export const JUDUL_BAGIAN = 'text-[1.0625rem] font-bold';
