'use client';

import { useState } from 'react';
import { ringkasanPeriode, tandaiTagihan, type Periode } from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { hashUntuk, teksHariBerlaku } from '../format';
import { JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOTAK_GALAT, KOLOM_LEBAR, TOMBOL_KEDUA } from '../komponen/gaya';
import { Ilustrasi } from '../komponen/ilustrasi';
import { IkonLebih } from '../komponen/kotak-status';
import { MeterSisa } from '../komponen/meter';
import { TombolSamar } from '../komponen/tombol-samar';

/** Tagihan tetap (tandai sudah dibayar) dan sisa tiap amplop. */
export function LayarAmplop({ periode }: { periode: Periode }) {
  const { rp } = useSamar();
  const d = useData();
  const r = ringkasanPeriode(periode, d.data.transaksi, d.hariIni);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<string | null>(null);

  async function tandai(tagihanId: string, sudah: boolean) {
    const hasil = tandaiTagihan(periode, tagihanId, sudah);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setSibuk(tagihanId);
    setGalat(null);
    try {
      await d.simpan({ periode: [hasil.nilai] });
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
    } finally {
      setSibuk(null);
    }
  }

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:pt-10 lg:pb-16`}>
      <div className="flex items-start justify-between gap-3">
        <h1 className={JUDUL_LAYAR}>Tagihan dan amplop</h1>
        <TombolSamar className="-mt-1.5 -mr-3" />
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
        <section className="kartu mt-6 rounded-3xl px-4 pt-4 pb-2 min-[400px]:px-5 lg:mt-8" aria-labelledby="judul-tagihan">
          <h2 id="judul-tagihan" className={`${JUDUL_BAGIAN} flex items-center gap-2`}>
            <Ilustrasi nama="nota" ukuran={32} />
            Tagihan tetap
          </h2>
          {periode.tagihan.length > 0 ? (
            <p className={`mt-1 ${KETERANGAN}`}>
              {r.tagihanBelumDibayar > 0 ? `Belum dibayar ${rp(r.tagihanBelumDibayar)}` : 'Semua sudah dibayar'}
            </p>
          ) : null}
          {periode.tagihan.length === 0 ? (
            <p className={`mt-2 mb-3 ${KETERANGAN}`}>Periode ini tidak punya tagihan tetap.</p>
          ) : (
            <ul className="garis-nota mt-2">
              {periode.tagihan.map((t) => (
                <li key={t.id}>
                  <label className="flex min-h-14 items-center gap-3 py-2">
                    <input
                      type="checkbox"
                      checked={t.sudahDibayar}
                      // Semua dikunci selama menyimpan: perubahan kedua dibangun dari periode terbaru, bukan yang lama.
                      disabled={sibuk !== null}
                      onChange={(e) => tandai(t.id, e.target.checked)}
                      className="size-6 shrink-0 accent-[var(--aksen)]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block break-words ${t.sudahDibayar ? 'text-redup line-through' : ''}`}>{t.nama}</span>
                      <span className="block text-sm text-redup">{t.sudahDibayar ? 'Sudah dibayar' : 'Belum dibayar'}</span>
                    </span>
                    <span className={`angka shrink-0 ${t.sudahDibayar ? 'text-redup' : 'font-semibold'}`}>{rp(t.nominal)}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {galat ? (
            <p role="alert" className={`mt-3 mb-2 ${KOTAK_GALAT}`}>
              {galat}
            </p>
          ) : null}
        </section>

        <section className="kartu mt-4 rounded-3xl px-4 pt-4 pb-2 min-[400px]:px-5 lg:mt-8" aria-labelledby="judul-amplop">
          <h2 id="judul-amplop" className={`${JUDUL_BAGIAN} flex items-center gap-2`}>
            <Ilustrasi nama="surat" ukuran={32} />
            Amplop
          </h2>
          <p className={`mt-1 ${KETERANGAN}`}>Belanja dari amplop dicatat lewat Catat belanja, lalu pilih nama amplopnya.</p>
          {r.amplop.length === 0 ? (
            <p className={`mt-2 mb-3 ${KETERANGAN}`}>Periode ini tidak punya amplop.</p>
          ) : (
            <ul className="garis-nota mt-2">
              {r.amplop.map((a) => {
                const aturan = periode.amplop.find((x) => x.id === a.amplopId)?.aturan;
                const isi = a.nominal + a.sisaPeriodeLalu;
                const dariLalu = a.sisaPeriodeLalu > 0 ? ` Termasuk sisa periode lalu ${rp(a.sisaPeriodeLalu)}.` : '';
                return (
                  <li key={a.amplopId} className="py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 font-semibold break-words">{a.nama}</span>
                      <span className="angka shrink-0 font-semibold">{rp(Math.max(a.sisa, 0))}</span>
                    </div>
                    <div className="mt-2">
                      <MeterSisa sisa={a.sisa} dari={isi} />
                    </div>
                    <p className={`mt-2 ${a.sisa < 0 ? 'flex items-start gap-1.5 text-sm font-semibold text-lebih-kuat' : KETERANGAN}`}>
                      {a.sisa < 0 ? (
                        <>
                          <IkonLebih className="mt-0.5 size-4 shrink-0" />
                          <span>
                            Terpakai {rp(a.terpakai)}, lebih {rp(-a.sisa)} dari isi amplop {rp(isi)}.{dariLalu}
                          </span>
                        </>
                      ) : (
                        `Sisa dari ${rp(isi)}${
                            aturan?.jenis === 'per-hari'
                              ? ` (${rp(aturan.nominalPerHari)} per hari, ${teksHariBerlaku(aturan.hariBerlaku)})`
                              : ''
                          }. Terpakai ${rp(a.terpakai)}.${dariLalu}`
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <a href={hashUntuk('ubah-periode')} className={`${TOMBOL_KEDUA} mt-6 w-full lg:w-auto lg:px-6`}>
        Ubah tagihan, amplop, atau uang masuk
      </a>
    </main>
  );
}
