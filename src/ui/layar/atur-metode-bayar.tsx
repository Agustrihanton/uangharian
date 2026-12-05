'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  METODE_TUNAI,
  NAMA_METODE_MAKS,
  hapusMetodeBayar,
  metodeAktif,
  tambahMetodeBayar,
  ubahNamaMetodeBayar,
  type Hasil,
  type MetodeBayar,
} from '@/lib/anggaran';
import { umumkanPerubahan, useData } from '../data/penyedia-data';
import { buatId } from '../data/waktu';
import { INPUT, KETERANGAN, KOTAK_GALAT, LABEL, TOMBOL_KEDUA, TOMBOL_TEKS } from '../komponen/gaya';

/**
 * Isi kartu "Metode bayar" di layar Atur: ubah nama, hapus, dan tambah metode. Daftarnya dipakai sebagai
 * pilihan "Bayar pakai apa?" di lembar catat; pilihan itu hanya muncul bila ada metode selain Tunai.
 */
export function AturMetodeBayar() {
  const d = useData();
  const id = useId();
  const daftar = metodeAktif(d.pengaturan.metodeBayar);
  const [baru, setBaru] = useState('');
  const [ubahId, setUbahId] = useState<string | null>(null);
  const [namaUbah, setNamaUbah] = useState('');
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function simpan(hasil: Hasil<MetodeBayar[]>): Promise<boolean> {
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return false;
    }
    setSibuk(true);
    try {
      await d.ubahAtur({ metodeBayar: hasil.nilai });
      umumkanPerubahan();
      setGalat(null);
      return true;
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      return false;
    } finally {
      setSibuk(false);
    }
  }

  async function tambah(e: FormEvent) {
    e.preventDefault();
    if (sibuk) return;
    if (await simpan(tambahMetodeBayar(d.pengaturan.metodeBayar, baru, buatId))) setBaru('');
  }

  async function simpanNama(e: FormEvent) {
    e.preventDefault();
    if (!ubahId || sibuk) return;
    if (await simpan(ubahNamaMetodeBayar(d.pengaturan.metodeBayar, ubahId, namaUbah))) setUbahId(null);
  }

  async function hapus(metodeId: string) {
    if (sibuk) return;
    if (await simpan(hapusMetodeBayar(d.pengaturan.metodeBayar, metodeId))) setHapusId(null);
  }

  function mulaiUbah(m: MetodeBayar) {
    setGalat(null);
    setHapusId(null);
    setUbahId(m.id);
    setNamaUbah(m.nama);
  }

  return (
    <>
      <p className={`mt-2 ${KETERANGAN}`}>
        Pilihan &ldquo;Bayar pakai apa?&rdquo; saat mencatat belanja, misalnya tunai, dompet digital, atau transfer. Hanya
        label untuk melihat total per metode di Catatan; jatah tetap dihitung sama.
      </p>
      <ul className="garis-nota mt-2">
        {daftar.map((m) =>
          ubahId === m.id ? (
            <li key={m.id} className="py-2">
              <form onSubmit={simpanNama} onKeyDown={(e) => e.key === 'Escape' && setUbahId(null)}>
                <label htmlFor={`${id}-ubah`} className="sr-only">
                  Nama baru untuk {m.nama}
                </label>
                <input
                  id={`${id}-ubah`}
                  type="text"
                  value={namaUbah}
                  maxLength={NAMA_METODE_MAKS}
                  autoComplete="off"
                  enterKeyHint="done"
                  autoFocus
                  onChange={(e) => setNamaUbah(e.target.value)}
                  className={INPUT}
                />
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className={TOMBOL_KEDUA} onClick={() => setUbahId(null)}>
                    Batal
                  </button>
                  <button type="submit" className={`${TOMBOL_KEDUA} border-tinta`} disabled={sibuk}>
                    Simpan nama
                  </button>
                </div>
              </form>
            </li>
          ) : hapusId === m.id ? (
            <li key={m.id} className="py-2">
              <div className="rounded-xl border border-garis-kuat p-3">
                <p className="font-semibold">Hapus {m.nama} dari pilihan?</p>
                <p className={KETERANGAN}>Catatan lama tetap menulis {m.nama}. Tambahkan lagi kapan saja bila perlu.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className={TOMBOL_KEDUA} onClick={() => setHapusId(null)}>
                    Batal
                  </button>
                  <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={() => void hapus(m.id)} disabled={sibuk}>
                    Ya, hapus
                  </button>
                </div>
              </div>
            </li>
          ) : (
            <li key={m.id} className="flex min-h-12 items-center justify-between gap-2 py-1">
              <span className="min-w-0 break-words font-semibold">
                {m.nama}
                {m.id === METODE_TUNAI ? <span className={`block font-normal ${KETERANGAN}`}>Pilihan bawaan, selalu ada</span> : null}
              </span>
              <span className="flex shrink-0 gap-2">
                <button type="button" className={TOMBOL_TEKS} onClick={() => mulaiUbah(m)} aria-label={`Ubah nama ${m.nama}`}>
                  Ubah
                </button>
                {m.id === METODE_TUNAI ? null : (
                  <button
                    type="button"
                    className={TOMBOL_TEKS}
                    onClick={() => {
                      setGalat(null);
                      setUbahId(null);
                      setHapusId(m.id);
                    }}
                    aria-label={`Hapus ${m.nama}`}
                  >
                    Hapus
                  </button>
                )}
              </span>
            </li>
          ),
        )}
      </ul>

      <form onSubmit={tambah} className="mt-3">
        <label htmlFor={`${id}-baru`} className={LABEL}>
          Tambah metode bayar
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input
            id={`${id}-baru`}
            type="text"
            value={baru}
            maxLength={NAMA_METODE_MAKS}
            autoComplete="off"
            enterKeyHint="done"
            placeholder="Misalnya: BCA, QRIS, Jago"
            onChange={(e) => {
              setGalat(null);
              setBaru(e.target.value);
            }}
            className={INPUT}
          />
          <button type="submit" className={`${TOMBOL_KEDUA} px-5`} disabled={sibuk || !baru.trim()}>
            Tambah
          </button>
        </div>
      </form>
      {galat ? (
        <p role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
          {galat}
        </p>
      ) : null}
    </>
  );
}
