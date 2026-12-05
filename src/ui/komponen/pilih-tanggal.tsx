'use client';

import { useRef, type KeyboardEvent } from 'react';
import { apakahTanggal, type Tanggal } from '@/lib/anggaran';
import { formatTanggal, labelTanggalDekat } from '../format';
import { CHIP_BIASA, CHIP_DASAR, CHIP_PILIH, Centang } from './pilihan';

function IkonKalender() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

/**
 * Pilih satu tanggal: chip cepat (hari ini, kemarin) sebagai radio, ditambah chip "Tanggal lain" yang
 * membuka kalender bawaan HP untuk tanggal mana pun di `min..max`. Input tanggal menutupi chip itu
 * tanpa terlihat, jadi ketukan langsung mengenai input dan kalender terbuka di semua browser HP.
 */
export function PilihTanggal({
  nama,
  legend,
  nilai,
  cepat,
  min,
  max,
  hariIni,
  onPilih,
}: {
  nama: string;
  legend: string;
  nilai: Tanggal;
  cepat: readonly Tanggal[];
  min: Tanggal;
  max: Tanggal;
  hariIni: Tanggal;
  onPilih: (tanggal: Tanggal) => void;
}) {
  const kalender = useRef<HTMLInputElement>(null);
  const lain = !cepat.includes(nilai);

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
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {cepat.map((t) => {
          const aktif = t === nilai;
          return (
            <label key={t} className={`${CHIP_DASAR} ${aktif ? CHIP_PILIH : CHIP_BIASA}`}>
              <input type="radio" className="sr-only" name={nama} value={t} checked={aktif} onChange={() => onPilih(t)} />
              {aktif ? <Centang /> : null}
              {labelTanggalDekat(t, hariIni)}
            </label>
          );
        })}
        <label className={`relative ${CHIP_DASAR} ${lain ? CHIP_PILIH : CHIP_BIASA}`}>
          {lain ? <Centang /> : <IkonKalender />}
          <span aria-hidden="true">{lain ? labelTanggalDekat(nilai, hariIni) : 'Tanggal lain'}</span>
          <input
            ref={kalender}
            type="date"
            min={min}
            max={max}
            value={nilai}
            aria-label={lain ? `Tanggal lain, terpilih ${formatTanggal(nilai, hariIni)}` : 'Pilih tanggal lain'}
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
      </div>
    </fieldset>
  );
}
