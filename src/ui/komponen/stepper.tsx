// Penanda langkah wizard. Langkah yang sudah lewat bisa diketuk untuk kembali ke sana. Langkah berikutnya
// hanya bisa diketuk bila isian sebelumnya sudah lengkap (`bolehSampai`), misalnya saat mengubah periode.

function Centang() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Bulatan({ nomor, keadaan }: { nomor: number; keadaan: 'selesai' | 'sekarang' | 'nanti' }) {
  const gaya =
    keadaan === 'selesai'
      ? 'bg-tinta text-permukaan'
      : keadaan === 'sekarang'
        ? 'border-2 border-aksen bg-permukaan text-tinta'
        : 'border-[1.5px] border-garis-kuat bg-permukaan text-redup';
  return (
    <span aria-hidden="true" className={`angka inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${gaya}`}>
      {keadaan === 'selesai' ? <Centang /> : nomor}
    </span>
  );
}

/**
 * `baris`: bulatan bernomor berderet untuk layar HP, dengan teks "Langkah 2 dari 5".
 * `kolom`: daftar bernama untuk sisi kanan layar komputer.
 */
export function Stepper<T extends string>({
  urutan,
  aktif,
  label,
  onPilih,
  bolehSampai,
  tata,
}: {
  urutan: readonly T[];
  aktif: T;
  label: (langkah: T) => string;
  onPilih: (langkah: T) => void;
  /** Indeks langkah terjauh yang boleh dibuka. */
  bolehSampai: number;
  tata: 'baris' | 'kolom';
}) {
  const iAktif = Math.max(urutan.indexOf(aktif), 0);
  const bisaDiketuk = (i: number) => i !== iAktif && i <= bolehSampai;
  const labelTombol = (l: T, i: number) => `${i < iAktif ? 'Kembali ke' : 'Ke'} langkah ${i + 1}, ${label(l)}`;

  if (tata === 'baris') {
    return (
      <div>
        <ol aria-label="Langkah pengisian" className="-mx-1.5 flex items-center">
          {urutan.map((l, i) => {
            const keadaan = i < iAktif ? 'selesai' : i === iAktif ? 'sekarang' : 'nanti';
            return (
              <li key={l} aria-current={i === iAktif ? 'step' : undefined} className={`flex items-center ${i < urutan.length - 1 ? 'flex-1' : ''}`}>
                {bisaDiketuk(i) ? (
                  <button
                    type="button"
                    onClick={() => onPilih(l)}
                    aria-label={labelTombol(l, i)}
                    className="transisi-tekan inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-sorot"
                  >
                    <Bulatan nomor={i + 1} keadaan={keadaan} />
                  </button>
                ) : (
                  <span className="inline-flex size-11 shrink-0 items-center justify-center">
                    <Bulatan nomor={i + 1} keadaan={keadaan} />
                    <span className="sr-only">
                      Langkah {i + 1}, {label(l)}
                      {keadaan === 'sekarang' ? ', sedang diisi' : ''}
                    </span>
                  </span>
                )}
                {i < urutan.length - 1 ? (
                  <span aria-hidden="true" className={`h-0.5 min-w-2 flex-1 rounded-full ${i < iAktif ? 'bg-tinta' : 'bg-garis'}`} />
                ) : null}
              </li>
            );
          })}
        </ol>
        <p aria-hidden="true" className="mt-1 text-sm font-semibold text-redup">
          Langkah {iAktif + 1} dari {urutan.length}
        </p>
      </div>
    );
  }

  return (
    <ol aria-label="Langkah pengisian" className="grid gap-0.5">
      {urutan.map((l, i) => {
        const keadaan = i < iAktif ? 'selesai' : i === iAktif ? 'sekarang' : 'nanti';
        const isi = (
          <>
            <Bulatan nomor={i + 1} keadaan={keadaan} />
            <span className={`min-w-0 ${keadaan === 'sekarang' ? 'font-bold text-tinta' : keadaan === 'selesai' ? 'font-semibold text-tinta' : 'text-redup'}`}>
              <span className="sr-only">Langkah {i + 1}, </span>
              {label(l)}
              {keadaan === 'sekarang' ? <span className="sr-only">, sedang diisi</span> : null}
            </span>
          </>
        );
        return (
          <li key={l} aria-current={i === iAktif ? 'step' : undefined}>
            {bisaDiketuk(i) ? (
              <button
                type="button"
                onClick={() => onPilih(l)}
                aria-label={labelTombol(l, i)}
                className="transisi-tekan flex min-h-11 w-full items-center gap-3 rounded-2xl px-2 text-left hover:bg-sorot"
              >
                {isi}
              </button>
            ) : (
              <div className={`flex min-h-11 items-center gap-3 rounded-2xl px-2 ${keadaan === 'sekarang' ? 'bg-latar' : ''}`}>{isi}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
