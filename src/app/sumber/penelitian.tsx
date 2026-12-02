import type { ReactNode } from 'react';

/**
 * Ringkasan temuan yang mendasari cara kerja Uang Harian. Dulu tampil sebagai enam kartu di landing page;
 * sejak P21 dan P22 (BRIEF.md) ringkasan ini ada di halaman /sumber di bawah daftar pustaka, dan landing
 * hanya menautkannya dari footer.
 * `diIndonesia`: temuan penelitian di Indonesia yang menguatkan prinsip yang sama.
 */
const PENELITIAN: {
  teori: string;
  temuan: ReactNode;
  diIndonesia?: ReactNode;
  diAplikasi: string;
  sumber: string;
  /** Angka temuan yang ditonjolkan, diambil apa adanya dari `temuan` atau `diIndonesia`. */
  angka?: { nilai: string; arti: string };
}[] = [
  {
    teori: 'Uang habis di awal bulan itu pola umum, bukan soal kurang disiplin',
    temuan: (
      <>
        Penerima tunjangan di Amerika Serikat makan lebih sedikit menjelang tunjangan berikutnya: asupan kalori turun 10
        sampai 15 persen selama 30 hari setelah kupon makanan diterima. Pada pensiunan penerima jaminan sosial, belanja
        juga naik tepat setelah uang cair lalu menurun. Di sini polanya sudah punya nama sendiri: tanggal tua.
      </>
    ),
    diAplikasi: 'Uang dibagi per hari sejak awal, jadi hari-hari menjelang gajian tetap kebagian.',
    sumber: 'Shapiro (2005); Stephens (2003)',
    angka: { nilai: '10–15%', arti: 'turunnya asupan kalori keluarga di Amerika Serikat dalam 30 hari setelah kupon makanan diterima' },
  },
  {
    teori: 'Uang yang diberi label lebih mudah dijaga',
    temuan: (
      <>
        Orang tidak memperlakukan semua uang sama. Uang yang sudah diberi nama (&ldquo;uang listrik&rdquo;, &ldquo;uang
        jajan&rdquo;) cenderung dipakai sesuai namanya. Richard Thaler, peraih Nobel Ekonomi 2017, menyebutnya{' '}
        <i>mental accounting</i>.
      </>
    ),
    diIndonesia: (
      <>
        Survei terhadap 124 ibu rumah tangga di Surabaya menemukan: ibu yang lebih terbiasa memilah uang ke pos-pos
        tertentu (<i>mental budgeting</i>) cenderung lebih baik mengelola keuangan rumah tangga.
      </>
    ),
    diAplikasi: 'Tagihan, amplop, celengan, dan jatah hari ini masing-masing punya tempat sendiri.',
    sumber: 'Thaler (1999); Chrisandi, Halim & Yuwanto (2019)',
  },
  {
    teori: 'Uang yang dipisah ke amplop lebih tahan godaan',
    temuan: (
      <>
        Dalam percobaan lapangan dengan buruh berupah mingguan di pedesaan India, sebagian upah disisihkan ke amplop
        tertutup. Rumah tangga yang tabungannya dipecah ke dua amplop menabung lebih banyak: mereka lebih sadar target
        dan lebih jarang membongkar amplop kedua.
      </>
    ),
    diAplikasi: 'Uang per orang dikunci di amplop sendiri dan tidak ikut terpakai untuk belanja dapur.',
    sumber: 'Soman & Cheema (2011); Cheema & Soman (2008)',
  },
  {
    teori: 'Nabung di depan, bukan menunggu sisa',
    temuan: (
      <>
        Nasabah bank di Filipina yang ditawari rekening tabungan &ldquo;terkunci&rdquo; sampai target tercapai menabung 81
        persen lebih banyak dibanding kelompok pembanding setelah 12 bulan.
      </>
    ),
    diIndonesia: (
      <>
        Arisan bekerja dengan prinsip serupa. Data survei rumah tangga IFLS tahun 2000, 2007, dan 2014 menunjukkan ikut
        arisan berdampak positif pada total aset rumah tangga, dan pesertanya sebagian besar perempuan. Menurut
        penelitinya, setoran rutin itulah yang memaksa disiplin menabung.
      </>
    ),
    diAplikasi: 'Tabungan keluarga (nabung di depan) langsung masuk celengan saat periode dibuat, sebelum jatah harian dihitung.',
    sumber: 'Ashraf, Karlan & Yin (2006); Ajija & Siddiqui (2021)',
    angka: { nilai: '81%', arti: 'lebih banyak tabungan nasabah di Filipina setelah 12 bulan memakai rekening terkunci' },
  },
  {
    teori: 'Uang pas-pasan bikin pikiran penuh',
    temuan: (
      <>
        Saat uang terbatas, sebagian besar perhatian habis untuk menghitung dan khawatir, sehingga keputusan lain jadi
        lebih sulit. Mullainathan dan Shafir menyebutnya beban <i>scarcity</i>.
      </>
    ),
    diIndonesia: (
      <>
        Tahu saja belum cukup. Sebanyak 93,61 persen masyarakat sudah memakai layanan keuangan, tetapi baru 69,57 persen
        yang melek keuangan. Dalam percobaan lapangan di Indonesia, pelatihan keuangan tidak membuat keluarga
        membuka tabungan, kecuali yang tidak pernah sekolah. Dorongan kecil yang praktis justru berpengaruh: menaikkan
        hadiah dari US$3 ke US$14 membuat yang membuka rekening naik dari 3,5 menjadi 12,7 persen.
      </>
    ),
    diAplikasi: 'Yang perlu diingat hanya satu angka: sisa jatah hari ini. Rumusnya dikerjakan aplikasi.',
    sumber: 'Mullainathan & Shafir (2013); OJK, LPS & BPS (2026); Cole, Sampson & Zia (2011)',
    angka: { nilai: '69,57%', arti: 'masyarakat Indonesia yang melek keuangan, padahal 93,61% sudah memakai layanan keuangan' },
  },
  {
    teori: 'Belanja yang dicatat terasa lebih nyata',
    temuan: (
      <>
        Rasa &ldquo;sakitnya membayar&rdquo; ikut mengerem belanja. Saat pembayaran terpisah dari saat menikmati
        barangnya, misalnya dibayar belakangan dengan kartu kredit, rasa itu melemah dan orang cenderung belanja lebih
        banyak.
      </>
    ),
    diAplikasi: 'Setiap belanja dicatat saat itu juga dan sisa jatah langsung berkurang di depan mata.',
    sumber: 'Prelec & Loewenstein (1998)',
  },
];

export function RingkasanPenelitian() {
  return (
    <ul className="mt-6 grid gap-4">
      {PENELITIAN.map((p) => (
        <li key={p.teori} className="kartu rounded-3xl p-6 sm:p-7">
          <h3 className="font-judul text-xl leading-snug font-semibold">{p.teori}</h3>
          {p.angka ? (
            <p className="mt-4">
              <span className="angka block font-judul text-[2.5rem] leading-none font-semibold">{p.angka.nilai}</span>
              <span className="mt-2 block text-sm leading-snug text-redup">{p.angka.arti}</span>
            </p>
          ) : null}
          <p className="mt-4 leading-relaxed">{p.temuan}</p>
          {p.diIndonesia ? (
            <p className="mt-3 border-l-4 border-garis-kuat pl-3 leading-relaxed">
              <span className="font-extrabold">Di Indonesia: </span>
              {p.diIndonesia}
            </p>
          ) : null}
          <p className="mt-4 rounded-2xl bg-catatan px-4 py-3 leading-relaxed">
            <span className="font-extrabold">Di aplikasi: </span>
            {p.diAplikasi}
          </p>
          <p className="mt-3 text-sm text-redup">{p.sumber}</p>
        </li>
      ))}
    </ul>
  );
}
