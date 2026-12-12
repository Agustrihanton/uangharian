'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { harusTanyaTutupHari } from '@/lib/anggaran';
import { PenyediaData, useData } from './data/penyedia-data';
import type { Layar } from './format';
import { NavUtama } from './komponen/nav-utama';
import { LayarAmplop } from './layar/amplop';
import { LayarBeranda, type BukaLembar } from './layar/beranda';
import { LayarCatatan } from './layar/catatan';
import { LayarCelengan } from './layar/celengan';
import { LayarCoretan } from './layar/coretan';
import { LayarGalat, LayarKosong, LayarMemuat } from './layar/keadaan';
import { LayarPenasihat } from './layar/penasihat';
import { LayarPengaturan } from './layar/pengaturan';
import { LayarPeriodeBaru } from './layar/periode-baru';
import { LayarTutupPeriode } from './layar/tutup-periode';
import { LayarUbahPeriode } from './layar/ubah-periode';
import { LembarCatat } from './lembar/catat';
import { LembarDukungan } from './lembar/dukungan';
import { LembarTransfer } from './lembar/transfer';
import { LembarTutupHari } from './lembar/tutup-hari';
import { LembarUangMasuk } from './lembar/uang-masuk';
import { perluAjakanDukungan } from './dukungan';
import { gantiLayar, useBagianHash, useLayar } from './navigasi';
import { tandaiAdaData } from './penanda-data';

// Satu route `/` dengan layar berbasis hash (lihat navigasi.ts): offline cukup satu index.html.

const JUDUL_HALAMAN: Record<Layar, string> = {
  'hari-ini': 'Hari ini',
  catatan: 'Catatan periode ini',
  amplop: 'Tagihan dan amplop',
  celengan: 'Celengan',
  coretan: 'Coretan',
  penasihat: 'Penasihat keuangan',
  atur: 'Atur',
  'periode-baru': 'Atur uang sampai gajian',
  'ubah-periode': 'Ubah periode',
  'tutup-periode': 'Tutup periode',
};

function langganHash(ubah: () => void): () => void {
  window.addEventListener('hashchange', ubah);
  return () => window.removeEventListener('hashchange', ubah);
}

/** Hash lengkap termasuk langkah wizard, untuk memindah fokus saat layar atau langkah berganti. */
function useHashLengkap(): string {
  return useSyncExternalStore(
    langganHash,
    () => window.location.hash,
    () => '',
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
  const bagianHash = useBagianHash();
  const [lembar, setLembar] = useState<BukaLembar | null>(null);
  const [ajakDukung, setAjakDukung] = useState(false);
  const [tundaPada, setTundaPada] = useState<string | null>(bacaTunda);
  const periode = d.periode;

  const hash = useHashLengkap();
  const hashSebelumnya = useRef<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${JUDUL_HALAMAN[layar]} · Uang Harian`;
  }, [layar]);

  // Pembaca layar mengumumkan layar atau langkah baru: fokus pindah ke judulnya (bukan saat pertama dibuka).
  useEffect(() => {
    const sebelumnya = hashSebelumnya.current;
    hashSebelumnya.current = hash;
    if (sebelumnya === null || sebelumnya === hash) return;
    const judul = document.querySelector<HTMLElement>('main h1');
    if (!judul) return;
    judul.tabIndex = -1;
    judul.focus({ preventScroll: true });
  }, [hash]);

  // Landing page langsung membuka aplikasi selama HP ini punya catatan (BRIEF P26); hapus semua data mencabutnya.
  const adaData = d.data.periode.length > 0;
  useEffect(() => {
    tandaiAdaData(adaData);
  }, [adaData]);

  // Wizard yang sudah selesai tidak boleh terbuka lagi lewat tombol kembali.
  useEffect(() => {
    if (periode && layar === 'periode-baru') gantiLayar('hari-ini');
  }, [periode, layar]);

  const tutupLembar = useCallback(() => setLembar(null), []);
  const tutupAjakan = useCallback(() => setAjakDukung(false), []);

  // Antrean tutup hari habis: sesudah tutup hari ke-3, pesan traktir cendol muncul sekali (BRIEF P23).
  const transaksi = d.data.transaksi;
  const sudahAjak = d.pengaturan.sudahAjakDukungan;
  const selesaiTutupHari = useCallback(() => {
    setLembar(null);
    if (perluAjakanDukungan(transaksi, sudahAjak)) setAjakDukung(true);
  }, [transaksi, sudahAjak]);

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

  // Pertanyaan otomatis mulai jam pengingat dari pengaturan (BRIEF P15).
  const perluTanya =
    periode !== null &&
    layar === 'hari-ini' &&
    harusTanyaTutupHari(periode, d.data.transaksi, d.hariIni, d.jam, d.pengaturan.jamPengingat);

  // Lembar milik layar tempat ia dibuka. Bila layar berganti di belakangnya (tombol kembali di browser yang
  // tidak menutup dialog lebih dulu), lembar ikut ditutup supaya tidak menggantung di atas layar lain.
  // Harus sebelum efek antrean tutup hari di bawah, supaya pertanyaan otomatis tidak ikut tertutup.
  useEffect(() => {
    setLembar(null);
    setAjakDukung(false);
  }, [layar]);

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
      ) : layar === 'coretan' ? (
        <LayarCoretan adaMenu={false} />
      ) : (
        <LayarKosong />
      );
  } else {
    switch (layar) {
      case 'amplop':
        isi = <LayarAmplop periode={periode} />;
        break;
      case 'catatan':
        isi = <LayarCatatan periode={periode} onBuka={setLembar} />;
        break;
      case 'celengan':
        isi = <LayarCelengan onTransfer={() => setLembar({ jenis: 'transfer' })} />;
        break;
      case 'coretan':
        isi = <LayarCoretan adaMenu />;
        break;
      case 'penasihat':
        isi = <LayarPenasihat periode={periode} />;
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
        isi = <LayarBeranda periode={periode} onBuka={setLembar} onDibukaLagi={tunda} />;
    }
  }

  // Wizard (ubah dan tutup periode) dan coretan yang sedang dibuka tampil tanpa menu supaya fokus pada isian.
  const adaMenu =
    periode !== null &&
    layar !== 'tutup-periode' &&
    layar !== 'ubah-periode' &&
    !(layar === 'coretan' && bagianHash !== null);

  return (
    <>
      <div className={adaMenu ? 'lg:pl-64' : undefined}>{isi}</div>
      {/* Catatan periode ini dan Penasihat dibuka dari layar Hari ini, jadi menu tetap menandai Hari ini. */}
      {adaMenu ? (
        <NavUtama aktif={layar === 'periode-baru' || layar === 'catatan' || layar === 'penasihat' ? 'hari-ini' : layar} />
      ) : null}
      {periode && lembar?.jenis === 'catat' ? (
        <LembarCatat periode={periode} ubahId={lembar.ubahId} tanggal={lembar.tanggal} onTutup={tutupLembar} />
      ) : null}
      {periode && lembar?.jenis === 'uang-masuk' ? <LembarUangMasuk periode={periode} onTutup={tutupLembar} /> : null}
      {periode && lembar?.jenis === 'transfer' ? <LembarTransfer onTutup={tutupLembar} /> : null}
      {periode && lembar?.jenis === 'tutup-hari' ? (
        <LembarTutupHari
          periode={periode}
          manual={lembar.manual}
          onCatat={(tanggal) => setLembar({ jenis: 'catat', tanggal })}
          onSelesai={selesaiTutupHari}
          onTunda={lembar.manual ? tutupLembar : tunda}
        />
      ) : null}
      {periode && ajakDukung ? <LembarDukungan onTutup={tutupAjakan} /> : null}
    </>
  );
}
