'use client';

import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { harusTanyaTutupHari } from '@/lib/anggaran';
import { PenyediaData, useData } from './data/penyedia-data';
import { layarDariHash, type Layar } from './format';
import { NavBawah } from './komponen/nav-bawah';
import { LayarAmplop } from './layar/amplop';
import { LayarBeranda, type BukaLembar } from './layar/beranda';
import { LayarCelengan } from './layar/celengan';
import { LayarGalat, LayarKosong, LayarMemuat } from './layar/keadaan';
import { LayarPengaturan } from './layar/pengaturan';
import { LayarPeriodeBaru } from './layar/periode-baru';
import { LayarTutupPeriode } from './layar/tutup-periode';
import { LayarUbahPeriode } from './layar/ubah-periode';
import { LembarCatat } from './lembar/catat';
import { LembarTransfer } from './lembar/transfer';
import { LembarTutupHari } from './lembar/tutup-hari';
import { LembarUangMasuk } from './lembar/uang-masuk';

/** Satu route `/` dengan layar berbasis hash: offline cukup satu index.html, tombol kembali Android tetap jalan. */
function langganHash(ubah: () => void): () => void {
  window.addEventListener('hashchange', ubah);
  return () => window.removeEventListener('hashchange', ubah);
}

function useLayar(): Layar {
  return useSyncExternalStore(
    langganHash,
    () => layarDariHash(window.location.hash),
    () => 'hari-ini' as Layar,
  );
}

const KUNCI_TUNDA_TUTUP_HARI = 'jh-tunda-tutup-hari';

function bacaTunda(): string | null {
  try {
    return sessionStorage.getItem(KUNCI_TUNDA_TUTUP_HARI);
  } catch {
    return null;
  }
}

export function Aplikasi() {
  return (
    <PenyediaData
      tampilanMuat={(tahap, cobaLagi) =>
        tahap.tahap === 'galat' ? <LayarGalat pesan={tahap.pesan} onCobaLagi={cobaLagi} /> : <LayarMemuat />
      }
    >
      <Isi />
    </PenyediaData>
  );
}

function Isi() {
  const d = useData();
  const layar = useLayar();
  const [lembar, setLembar] = useState<BukaLembar | null>(null);
  const [tundaPada, setTundaPada] = useState<string | null>(bacaTunda);
  const periode = d.periode;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [layar]);

  const tutupLembar = useCallback(() => setLembar(null), []);

  // "Nanti saja": tidak ditanya otomatis lagi hari ini selama sesi browser ini.
  const tunda = useCallback(() => {
    try {
      sessionStorage.setItem(KUNCI_TUNDA_TUTUP_HARI, d.hariIni);
    } catch {
      // Mode privat bisa menolak sessionStorage; penundaan tetap berlaku di memori.
    }
    setTundaPada(d.hariIni);
    setLembar(null);
  }, [d.hariIni]);

  const perluTanya =
    periode !== null && layar === 'hari-ini' && harusTanyaTutupHari(periode, d.data.transaksi, d.hariIni, d.jam);

  // Antrean otomatis saat aplikasi dibuka atau kembali terlihat: hari-hari yang belum ditutup, dari yang terlama.
  useEffect(() => {
    if (perluTanya && lembar === null && tundaPada !== d.hariIni) setLembar({ jenis: 'tutup-hari', manual: false });
  }, [perluTanya, lembar, tundaPada, d.hariIni]);

  // Bentuk pohon sama dengan atau tanpa periode, supaya layar Atur tidak dipasang ulang (dan pesannya
  // tidak hilang) saat pemulihan backup membuat periode aktif muncul.
  let isi: ReactNode;
  if (!periode) {
    isi =
      layar === 'periode-baru' ? (
        <LayarPeriodeBaru />
      ) : layar === 'atur' ? (
        <LayarPengaturan adaPeriode={false} />
      ) : (
        <LayarKosong />
      );
  } else {
    switch (layar) {
      case 'amplop':
        isi = <LayarAmplop periode={periode} />;
        break;
      case 'celengan':
        isi = <LayarCelengan onTransfer={() => setLembar({ jenis: 'transfer' })} />;
        break;
      case 'atur':
        isi = <LayarPengaturan adaPeriode />;
        break;
      case 'tutup-periode':
        isi = <LayarTutupPeriode periode={periode} />;
        break;
      case 'ubah-periode':
        isi = <LayarUbahPeriode periode={periode} />;
        break;
      default:
        isi = <LayarBeranda periode={periode} onBuka={setLembar} />;
    }
  }

  if (!periode) return <>{isi}</>;

  return (
    <>
      {isi}
      {layar === 'tutup-periode' || layar === 'ubah-periode' ? null : <NavBawah aktif={layar === 'periode-baru' ? 'hari-ini' : layar} />}
      {lembar?.jenis === 'catat' ? <LembarCatat periode={periode} ubahId={lembar.ubahId} onTutup={tutupLembar} /> : null}
      {lembar?.jenis === 'uang-masuk' ? <LembarUangMasuk periode={periode} onTutup={tutupLembar} /> : null}
      {lembar?.jenis === 'transfer' ? <LembarTransfer onTutup={tutupLembar} /> : null}
      {lembar?.jenis === 'tutup-hari' ? (
        <LembarTutupHari
          periode={periode}
          manual={lembar.manual}
          onSelesai={tutupLembar}
          onTunda={lembar.manual ? tutupLembar : tunda}
        />
      ) : null}
    </>
  );
}
