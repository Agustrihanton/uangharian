/**
 * Ilustrasi kecil dari Fluent Emoji 3D (Microsoft, lisensi MIT, lihat `public/ilustrasi/LISENSI.txt`),
 * disimpan sebagai WebP 96 px. Warnanya bagian dari gambar, bukan token arti (DESIGN.md, Ilustrasi),
 * jadi boleh dipakai di landing, keadaan kosong, pilihan cepat, dan judul bagian. Selalu dekoratif:
 * teks di dekatnya yang membawa informasi.
 */
export type NamaIlustrasi =
  | 'balon-chat'
  | 'bensin'
  | 'boba'
  | 'bulan'
  | 'gembok'
  | 'hp'
  | 'kado'
  | 'kalender'
  | 'kantong-uang'
  | 'keranjang'
  | 'koin'
  | 'losion'
  | 'map'
  | 'map-terbuka'
  | 'monyet'
  | 'nasi'
  | 'nota'
  | 'pesawat'
  | 'rahasia'
  | 'sayur'
  | 'surat'
  | 'tempat-sampah'
  | 'tetes'
  | 'weker';

export function Ilustrasi({ nama, ukuran = 48, className = '' }: { nama: NamaIlustrasi; ukuran?: number; className?: string }) {
  return (
    // Gambar statis kecil dari public/; static export tidak memakai optimasi next/image.
    <img
      src={`/ilustrasi/${nama}.webp`}
      alt=""
      width={ukuran}
      height={ukuran}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`shrink-0 select-none ${className}`}
    />
  );
}

/** Ilustrasi di ubin putih berbayang lembut, untuk di atas latar atau blok berwarna (bukan di dalam kartu putih). */
export function UbinIlustrasi({ nama, className = '' }: { nama: NamaIlustrasi; className?: string }) {
  return (
    <span aria-hidden="true" className={`kartu inline-flex size-16 shrink-0 items-center justify-center rounded-[1.25rem] ${className}`}>
      <Ilustrasi nama={nama} ukuran={44} />
    </span>
  );
}
