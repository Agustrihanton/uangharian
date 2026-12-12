'use client';

import { useEffect, useRef, useState } from 'react';
import { Ilustrasi, type NamaIlustrasi } from '../komponen/ilustrasi';
import { MaskotCelengan } from '../komponen/maskot';
import { Centang } from '../komponen/pilihan';

export interface LangkahAudit {
  judul: string;
  /** Fakta dari angka aplikasi, tampil saat langkah ini diperiksa. */
  detail: string;
  ilustrasi?: NamaIlustrasi;
}

/** Jeda antar langkah selama menunggu jawaban; langkah terakhir menunggu sampai jawaban datang. */
const JEDA_LANGKAH_MS = 1_100;
/** Sesudah jawaban datang, langkah yang tersisa dicentang cepat satu per satu. */
const JEDA_SELESAI_MS = 140;

function kurangiGerak(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Stepper "sedang mengaudit": tiap bagian yang dinilai diperiksa bergantian dengan faktanya, lalu dicentang.
 * Waktu langkah hanya tampilan; penilaiannya sendiri datang sekaligus dari `/api/ai`. Warna mengikuti stepper
 * wizard (DESIGN.md): langkah aktif `aksen`, langkah selesai bulatan `tinta`, langkah berikutnya `garis-kuat`.
 * Dengan kurangi gerak, tidak ada putaran dan maskot diam; teks langkah tetap berganti.
 */
export function StepperAudit({
  langkah,
  selesai,
  onSelesai,
}: {
  langkah: readonly LangkahAudit[];
  /** Jawaban sudah datang. */
  selesai: boolean;
  /** Dipanggil sekali sesudah semua langkah tercentang. */
  onSelesai: () => void;
}) {
  const [aktif, setAktif] = useState(0);
  const sudahLapor = useRef(false);
  const terakhir = langkah.length - 1;

  useEffect(() => {
    if (selesai) {
      if (kurangiGerak()) {
        setAktif(langkah.length);
        return;
      }
      const id = window.setInterval(() => setAktif((i) => Math.min(i + 1, langkah.length)), JEDA_SELESAI_MS);
      return () => window.clearInterval(id);
    }
    const id = window.setInterval(() => setAktif((i) => Math.min(i + 1, terakhir)), JEDA_LANGKAH_MS);
    return () => window.clearInterval(id);
  }, [selesai, langkah.length, terakhir]);

  useEffect(() => {
    if (aktif < langkah.length || sudahLapor.current) return;
    sudahLapor.current = true;
    const id = window.setTimeout(onSelesai, kurangiGerak() ? 0 : 450);
    return () => window.clearTimeout(id);
  }, [aktif, langkah.length, onSelesai]);

  const jumlahSelesai = Math.min(aktif, langkah.length);
  const persen = Math.round((jumlahSelesai / langkah.length) * 100);
  const sekarang = langkah[Math.min(aktif, terakhir)];

  return (
    <section aria-labelledby="judul-mengaudit" className="kartu gerak-muncul mt-8 rounded-3xl p-5">
      <div className="flex items-center gap-3">
        <MaskotCelengan hidup={aktif < langkah.length} className="gerak-melayang w-14 shrink-0" />
        <div className="min-w-0">
          <h2 id="judul-mengaudit" className="font-bold leading-snug">
            {aktif >= langkah.length ? 'Audit selesai' : 'Penasihat sedang mengaudit'}
          </h2>
          <p className="text-sm text-redup">
            {jumlahSelesai} dari {langkah.length} langkah
          </p>
        </div>
      </div>
      <div aria-hidden="true" className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-garis">
        <div className="meter-isi h-full rounded-full bg-aksen" style={{ width: `${persen}%` }} />
      </div>
      {/* Hanya langkah yang sedang berjalan yang diumumkan, supaya pembaca layar tidak ramai. */}
      <p role="status" className="sr-only">
        {aktif >= langkah.length ? 'Audit selesai.' : sekarang ? `Memeriksa ${sekarang.judul}.` : ''}
      </p>

      <ol className="mt-5 space-y-3">
        {langkah.map((l, i) => {
          const keadaan = i < aktif ? 'selesai' : i === aktif ? 'aktif' : 'nanti';
          return (
            <li key={l.judul} className="flex gap-3">
              <span aria-hidden="true" className="relative mt-0.5 flex size-7 shrink-0 items-center justify-center">
                {keadaan === 'selesai' ? (
                  <span className="gerak-muncul flex size-7 items-center justify-center rounded-full bg-tinta text-permukaan">
                    <Centang />
                  </span>
                ) : keadaan === 'aktif' ? (
                  <>
                    <span className="absolute inset-0 rounded-full border-2 border-garis" />
                    <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-aksen motion-safe:animate-spin" />
                    <span className="size-2 rounded-full bg-aksen" />
                  </>
                ) : (
                  <span className="flex size-7 items-center justify-center rounded-full border-2 border-garis-kuat text-xs font-bold text-redup">
                    {i + 1}
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`flex items-center gap-2 leading-snug ${keadaan === 'nanti' ? 'text-redup' : 'font-bold'}`}>
                  {l.ilustrasi ? <Ilustrasi nama={l.ilustrasi} ukuran={20} className={keadaan === 'nanti' ? 'opacity-50' : ''} /> : null}
                  {l.judul}
                </p>
                {keadaan !== 'nanti' ? <p className="gerak-muncul mt-0.5 text-sm leading-snug text-redup">{l.detail}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
