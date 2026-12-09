'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { apakahTanggal, type Tanggal } from '@/lib/anggaran';
import { formatTanggal, labelTanggalDekat } from '../format';
import { Lembar } from './lembar';
import { Centang, type OpsiPilihan } from './pilihan';

const BARIS =
  'transisi-tekan flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left active:scale-[0.99]';
const BARIS_PILIH = 'bg-sorot';
const BARIS_BIASA = 'hover:bg-sorot active:bg-sorot';

function IsiBaris({ label, keterangan, aktif, ikon }: { label: ReactNode; keterangan?: ReactNode; aktif: boolean; ikon?: ReactNode }) {
  return (
    <>
      <span className="min-w-0">
        <span className={`block leading-snug ${aktif ? 'font-bold' : 'font-semibold'}`}>{label}</span>
        {keterangan ? <span className="block text-sm leading-snug text-redup">{keterangan}</span> : null}
      </span>
      {/* Centang pink menandai pilihan yang berlaku, bersama latar sorot dan huruf tebal (tidak hanya warna). */}
      {aktif ? (
        <span className="shrink-0 text-aksen">
          <Centang />
        </span>
      ) : ikon ? (
        <span className="shrink-0 text-redup">{ikon}</span>
      ) : null}
    </>
  );
}

/**
 * Popup pilihan tunggal di atas lembar lain: semua pilihan tampil sebagai daftar ke bawah, satu ketukan
 * memilih dan menutup. Dipakai untuk pilihan ringkas di Catat belanja (sumber uang, metode bayar, tanggal).
 * Barisnya tombol biasa, bukan radio, supaya tombol panah di keyboard tidak langsung memilih dan menutup.
 * Render di luar `<Lembar>` pemanggil (sebagai saudara), supaya ketikan di sini tidak ikut mengisi keypad.
 */
export function LembarPilihan<T extends string>({
  judul,
  opsi,
  dipilih,
  onPilih,
  onTutup,
  children,
}: {
  judul: string;
  opsi: readonly OpsiPilihan<T>[];
  dipilih: T;
  onPilih: (nilai: T) => void;
  onTutup: () => void;
  /** Baris tambahan di bawah daftar, misalnya `BarisTanggalLain`. */
  children?: ReactNode;
}) {
  return (
    <Lembar judul={judul} onTutup={onTutup}>
      <ul className="-mx-1 grid gap-1">
        {opsi.map((o) => {
          const aktif = o.nilai === dipilih;
          return (
            <li key={o.nilai}>
              <button
                type="button"
                aria-current={aktif ? 'true' : undefined}
                onClick={() => onPilih(o.nilai)}
                className={`${BARIS} ${aktif ? BARIS_PILIH : BARIS_BIASA}`}
              >
                <IsiBaris label={o.label} keterangan={o.keterangan} aktif={aktif} />
              </button>
            </li>
          );
        })}
        {children ? <li>{children}</li> : null}
      </ul>
    </Lembar>
  );
}

export function IkonKalender({ className = 'size-5' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

/**
 * Baris "Tanggal lain" di `LembarPilihan`: membuka kalender bawaan HP untuk tanggal mana pun di `min..max`.
 * Input tanggal menutupi baris tanpa terlihat, jadi ketukan langsung mengenai input dan kalender terbuka
 * di semua browser HP. `terpilih` berarti tanggal sekarang bukan salah satu pilihan cepat di atasnya.
 */
export function BarisTanggalLain({
  nilai,
  terpilih,
  min,
  max,
  hariIni,
  onPilih,
}: {
  nilai: Tanggal;
  terpilih: boolean;
  min: Tanggal;
  max: Tanggal;
  hariIni: Tanggal;
  onPilih: (tanggal: Tanggal) => void;
}) {
  const kalender = useRef<HTMLInputElement>(null);

  const bukaKalender = () => {
    try {
      kalender.current?.showPicker();
    } catch {
      // Browser tanpa showPicker atau kalender sudah terbuka: ketukan pada input tetap membukanya.
    }
  };

  const tekanTombol = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      bukaKalender();
    }
  };

  return (
    <label className={`relative ${BARIS} ${terpilih ? BARIS_PILIH : BARIS_BIASA}`}>
      <span aria-hidden="true" className="contents">
        <IsiBaris
          label="Tanggal lain"
          keterangan={terpilih ? labelTanggalDekat(nilai, hariIni) : 'Pilih dari kalender'}
          aktif={terpilih}
          ikon={<IkonKalender />}
        />
      </span>
      <input
        ref={kalender}
        type="date"
        min={min}
        max={max}
        value={nilai}
        aria-label={terpilih ? `Tanggal lain, terpilih ${formatTanggal(nilai, hariIni)}` : 'Pilih tanggal lain'}
        onClick={bukaKalender}
        onKeyDown={tekanTombol}
        onChange={(e) => {
          const t = e.target.value;
          if (apakahTanggal(t) && t >= min && t <= max) onPilih(t);
        }}
        // text-base: iOS memperbesar halaman bila input di bawah 16px difokus.
        className="pemilih-tanggal absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
      />
    </label>
  );
}
