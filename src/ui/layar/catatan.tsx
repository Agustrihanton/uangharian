'use client';

import { useMemo, useState } from 'react';
import { akhirPeriode, rekapPeriode, type JatahRekap, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { formatTanggal, formatTanggalPendek } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { DaftarCatatan } from '../komponen/daftar-catatan';
import { JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM_LEBAR, TOMBOL_KEDUA } from '../komponen/gaya';
import { IkonLebih, IkonSisih } from '../komponen/kotak-status';
import { TombolSamar } from '../komponen/tombol-samar';
import type { BukaLembar } from './beranda';
import { TautanKembali } from './keadaan';

/**
 * Kartu hari yang digambar sekaligus. Periode boleh sampai 366 hari; menggambar semuanya sekaligus membuat
 * layar tersendat di HP, jadi hari yang lebih lama dimuat per 31 hari lewat tombol.
 */
const HARI_PER_MUAT = 31;

/**
 * Keadaan jatah satu hari dalam satu kalimat pendek. Lebih belanja dan sisa yang dicelengin diberi ikon
 * dengan warna artinya, teksnya tetap `redup` (DESIGN.md, Palet).
 */
function KeadaanHari({ j, rp }: { j: JatahRekap; rp: (nilai: number) => string }) {
  if (j.saldoHabis) return <span>uang harian habis</span>;
  const dicelengin = j.dicelengin;
  if (j.sisaJatah < 0) {
    return (
      <span>
        <IkonLebih className="mr-1 inline size-4 align-[-0.2em] text-lebih-kuat" />
        jatah {rp(j.jatah)}, lebih {rp(-j.sisaJatah)}
      </span>
    );
  }
  if (dicelengin > 0) {
    return (
      <span>
        <IkonSisih className="mr-1 inline size-4 align-[-0.2em] text-sisih-kuat" />
        jatah {rp(j.jatah)}, {rp(dicelengin)} dicelengin
      </span>
    );
  }
  return (
    <span>
      jatah {rp(j.jatah)}, sisa {rp(j.sisaJatah)}
    </span>
  );
}

/**
 * Semua catatan periode yang sedang berjalan, dikelompokkan per hari dari hari ini sampai hari pertama.
 * Layar Hari ini hanya memuat catatan hari ini; catatan hari-hari sebelumnya dilihat dan diubah di sini.
 */
export function LayarCatatan({ periode, onBuka }: { periode: Periode; onBuka: (l: BukaLembar) => void }) {
  const { samar, rp } = useSamar();
  const d = useData();
  // Dihitung ulang hanya saat data atau tanggal berubah, bukan saat mode sembunyikan angka diganti.
  const r = useMemo(() => rekapPeriode(periode, d.data.transaksi, d.hariIni), [periode, d.data.transaksi, d.hariIni]);
  const [batas, setBatas] = useState(HARI_PER_MUAT);
  const sisaTersembunyi = r.hari.length - batas;
  const akhir = akhirPeriode(periode);
  const ubah = (id: string) => onBuka({ jenis: 'catat', ubahId: id });
  const rincian = [
    { label: 'Dari uang harian', nilai: r.belanja.harian },
    { label: 'Dari amplop', nilai: r.belanja.amplop },
    { label: 'Dari celengan', nilai: r.belanja.celengan },
  ].filter((b) => b.nilai > 0);

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12 lg:pt-10 lg:pb-16`}>
      <div className="lg:sticky lg:top-10">
        <TautanKembali label="Hari ini" />
        <div className="mt-2 flex items-start justify-between gap-3">
          <h1 className={JUDUL_LAYAR}>Catatan periode ini</h1>
          <TombolSamar className="-mt-2.5 -mr-3" />
        </div>
        <p className="mt-1 text-redup">
          {formatTanggalPendek(periode.mulai)} sampai {formatTanggalPendek(akhir)}
        </p>

        <section className="mt-6" aria-labelledby="judul-total-belanja">
          <h2 id="judul-total-belanja" className="font-semibold text-redup">
            Total belanja {r.hari.length > 0 ? `${r.hari.length} hari` : ''}
          </h2>
          <p className="mt-2">
            <AngkaRupiah nilai={r.belanja.total} ukuran="keypad" samar={samar} />
          </p>
          {rincian.length > 0 || r.uangMasuk > 0 ? (
            <dl className="garis-nota kartu mt-4 rounded-2xl px-4">
              {rincian.map((b) => (
                <div key={b.label} className="flex items-baseline justify-between gap-3 py-3">
                  <dt>{b.label}</dt>
                  <dd className="angka shrink-0 font-semibold">{rp(b.nilai)}</dd>
                </div>
              ))}
              {r.uangMasuk > 0 ? (
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt>Uang masuk tambahan</dt>
                  <dd className="angka shrink-0 font-semibold">+{rp(r.uangMasuk)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <p className={`mt-3 ${KETERANGAN}`}>Tekan satu belanja untuk mengubah atau menghapusnya.</p>
        </section>
      </div>

      <section className="mt-10 lg:mt-0" aria-labelledby="judul-per-hari">
        <h2 id="judul-per-hari" className={JUDUL_BAGIAN}>
          Per hari
        </h2>
        {r.hari.length === 0 ? (
          <p className={`mt-2 ${KETERANGAN}`}>
            Periode mulai {formatTanggal(periode.mulai, d.hariIni)}. Catatan belanja muncul di sini mulai hari itu.
          </p>
        ) : (
          <ol className="mt-3 grid gap-3">
            {r.hari.slice(0, batas).map((h) => (
              <li key={h.tanggal} className="kartu rounded-2xl px-4 pt-3 pb-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="min-w-0 font-bold">{formatTanggal(h.tanggal, d.hariIni)}</h3>
                  <p className="angka shrink-0 font-semibold">
                    <span className="sr-only">Belanja </span>
                    {rp(h.belanja)}
                  </p>
                </div>
                <p className="mt-0.5 text-sm text-redup">
                  {h.tanggal === d.hariIni ? 'Hari ini' : `Hari ke-${h.hariKe}`}
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                  <KeadaanHari j={h.jatah} rp={rp} />
                </p>
                {h.catatan.length > 0 ? (
                  <DaftarCatatan periode={periode} catatan={h.catatan} onUbah={ubah} className="mt-1" />
                ) : (
                  <p className="pt-1 pb-2 text-sm text-redup">Tidak ada catatan.</p>
                )}
              </li>
            ))}
          </ol>
        )}
        {sisaTersembunyi > 0 ? (
          <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={() => setBatas((b) => b + HARI_PER_MUAT)}>
            Tampilkan {Math.min(sisaTersembunyi, HARI_PER_MUAT)} hari sebelumnya
          </button>
        ) : null}
      </section>
    </main>
  );
}
