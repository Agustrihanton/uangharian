'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  METODE_TUNAI,
  akhirPeriode,
  arsipPeriode,
  namaMetode,
  rekapPeriode,
  type JatahRekap,
  type Periode,
  type Tanggal,
} from '@/lib/anggaran';
import { tautanWhatsApp, teksRekapPeriode, teksRingkasanHari } from '../bagikan';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { formatRentang, formatTanggal, hashUntuk } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { DaftarCatatan } from '../komponen/daftar-catatan';
import { JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM_LEBAR, TOMBOL_KEDUA, TOMBOL_TEKS } from '../komponen/gaya';
import { IkonWhatsApp } from '../komponen/ikon-whatsapp';
import { IkonLebih, IkonSisih } from '../komponen/kotak-status';
import { TombolSamar } from '../komponen/tombol-samar';
import { gantiLayar, useBagianHash } from '../navigasi';
import type { BukaLembar } from './beranda';
import { TautanKembali } from './keadaan';

/**
 * Kartu hari yang digambar sekaligus. Periode boleh sampai 366 hari; menggambar semuanya sekaligus membuat
 * layar tersendat di HP, jadi hari yang lebih lama dimuat per 31 hari lewat tombol.
 */
const HARI_PER_MUAT = 31;

/** Periode lama yang langsung tampil di daftar; sisanya dibuka lewat tombol supaya daftar hari tidak terdorong jauh. */
const ARSIP_AWAL = 3;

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
 * Periode yang sudah ditutup tetap tersimpan sebagai arsip dan dibuka di `#catatan/<id periode>`, hanya untuk dilihat.
 */
export function LayarCatatan({ periode, onBuka }: { periode: Periode; onBuka: (l: BukaLembar) => void }) {
  const d = useData();
  const bagian = useBagianHash();
  const lama = bagian === null ? null : (d.data.periode.find((p) => p.id === bagian && p.status === 'ditutup') ?? null);

  // Tautan ke periode yang tidak ada lagi (misalnya sesudah memulihkan backup lain) kembali ke periode ini.
  useEffect(() => {
    if (bagian !== null && !lama) gantiLayar('catatan');
  }, [bagian, lama]);

  // Pindah antara periode ini dan arsip tidak mengganti layar, jadi gulir dan judul tab diatur di sini.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [bagian]);
  useEffect(() => {
    document.title = `${lama ? 'Catatan periode lalu' : 'Catatan periode ini'} · Uang Harian`;
  }, [lama]);

  return lama ? (
    <IsiCatatan key={lama.id} periode={lama} arsip onBuka={onBuka} />
  ) : (
    <IsiCatatan key={periode.id} periode={periode} arsip={false} onBuka={onBuka} />
  );
}

function IsiCatatan({ periode, arsip, onBuka }: { periode: Periode; arsip: boolean; onBuka: (l: BukaLembar) => void }) {
  const { samar, rp } = useSamar();
  const d = useData();
  // Dihitung ulang hanya saat data atau tanggal berubah, bukan saat mode sembunyikan angka diganti.
  const r = useMemo(() => rekapPeriode(periode, d.data.transaksi, d.hariIni), [periode, d.data.transaksi, d.hariIni]);
  const daftarArsip = useMemo(() => (arsip ? [] : arsipPeriode(d.data)), [arsip, d.data]);
  const [batas, setBatas] = useState(HARI_PER_MUAT);
  const [semuaArsip, setSemuaArsip] = useState(false);
  const sisaTersembunyi = r.hari.length - batas;
  // Tautan WhatsApp hanya untuk hari yang tampil dan ada belanjanya; tidak dihitung ulang saat angka disamarkan.
  const tautanHari = useMemo(() => {
    const peta = new Map<Tanggal, string>();
    for (const h of r.hari.slice(0, batas)) {
      if (h.belanja > 0) peta.set(h.tanggal, tautanWhatsApp(teksRingkasanHari(periode, d.data.transaksi, h.tanggal, d.hariIni)));
    }
    return peta;
  }, [r, batas, periode, d.data.transaksi, d.hariIni]);
  const adaCatatan = r.belanja.total > 0 || r.uangMasuk > 0;
  const tautanRekap = useMemo(
    () => (adaCatatan ? tautanWhatsApp(teksRekapPeriode(periode, d.data.transaksi, d.hariIni)) : null),
    [adaCatatan, periode, d.data.transaksi, d.hariIni],
  );
  const akhir = akhirPeriode(periode);
  // Periode yang sudah ditutup tidak bisa diubah (mesin hitung menolaknya), jadi barisnya hanya ditampilkan.
  const ubah = arsip ? undefined : (id: string) => onBuka({ jenis: 'catat', ubahId: id });
  const arsipTampil = semuaArsip ? daftarArsip : daftarArsip.slice(0, ARSIP_AWAL);
  const rincian = [
    { label: 'Dari uang harian', nilai: r.belanja.harian },
    { label: 'Dari amplop', nilai: r.belanja.amplop },
    { label: 'Dari celengan', nilai: r.belanja.celengan },
  ].filter((b) => b.nilai > 0);
  // Rincian per metode bayar hanya berarti bila ada belanja yang tidak tunai.
  const perMetode = r.perMetode.some((m) => m.metodeBayar !== METODE_TUNAI) ? r.perMetode : [];

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12 lg:pt-10 lg:pb-16`}>
      <div className="lg:sticky lg:top-10">
        {arsip ? <TautanKembali ke="catatan" label="Periode ini" /> : <TautanKembali label="Hari ini" />}
        <div className="mt-2 flex items-start justify-between gap-3">
          <h1 className={JUDUL_LAYAR}>{arsip ? 'Catatan periode lalu' : 'Catatan periode ini'}</h1>
          <TombolSamar className="-mt-2.5 -mr-3" />
        </div>
        <p className="mt-1 text-redup">
          {formatRentang(periode.mulai, akhir, d.hariIni)}
          {arsip ? ', sudah ditutup' : ''}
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
          {perMetode.length > 0 ? (
            <>
              <h3 className="mt-5 font-semibold text-redup">Dibayar pakai</h3>
              <dl className="garis-nota kartu mt-2 rounded-2xl px-4">
                {perMetode.map((m) => (
                  <div key={m.metodeBayar} className="flex items-baseline justify-between gap-3 py-3">
                    <dt className="min-w-0 break-words">{namaMetode(d.pengaturan.metodeBayar, m.metodeBayar)}</dt>
                    <dd className="angka shrink-0 font-semibold">{rp(m.total)}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}
          {tautanRekap ? (
            <a href={tautanRekap} target="_blank" rel="noopener noreferrer" className={`${TOMBOL_KEDUA} mt-4 w-full gap-2`}>
              <IkonWhatsApp />
              Kirim rekap semua hari ke WhatsApp
            </a>
          ) : null}
          {!arsip && r.belanja.total > 0 ? (
            <a href={hashUntuk('penasihat')} className={`${TOMBOL_TEKS} mt-2 -ml-1`}>
              Audit periode ini dengan penasihat AI
            </a>
          ) : null}
          <p className={`mt-3 ${KETERANGAN}`}>
            {arsip
              ? 'Periode itu sudah ditutup. Catatannya tetap disimpan sebagai arsip dan hanya bisa dilihat.'
              : 'Tekan satu belanja untuk mengubah atau menghapusnya.'}
          </p>
        </section>

        {daftarArsip.length > 0 ? (
          <section className="mt-8" aria-labelledby="judul-arsip">
            <h2 id="judul-arsip" className={JUDUL_BAGIAN}>
              Periode sebelumnya
            </h2>
            <p className={`mt-1 ${KETERANGAN}`}>Catatan periode yang sudah ditutup tidak dihapus. Semuanya tersimpan di sini.</p>
            <ul className="garis-nota kartu mt-2 rounded-2xl px-4">
              {arsipTampil.map((a) => (
                <li key={a.periode.id}>
                  <a
                    href={`#catatan/${a.periode.id}`}
                    className="transisi-tekan -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-sorot"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{formatRentang(a.periode.mulai, akhirPeriode(a.periode), d.hariIni)}</span>
                      <span className="block text-sm text-redup">{a.jumlahCatatan} catatan</span>
                    </span>
                    <span className="angka shrink-0 font-semibold">
                      <span className="sr-only">Belanja </span>
                      {rp(a.belanja)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {!semuaArsip && daftarArsip.length > ARSIP_AWAL ? (
              <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={() => setSemuaArsip(true)}>
                Tampilkan semua ({daftarArsip.length} periode)
              </button>
            ) : null}
          </section>
        ) : null}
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
            {r.hari.slice(0, batas).map((h) => {
              const tanggal = formatTanggal(h.tanggal, d.hariIni);
              const tautan = tautanHari.get(h.tanggal);
              return (
                <li key={h.tanggal} className="kartu rounded-2xl px-4 pt-3 pb-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="min-w-0 font-bold">{tanggal}</h3>
                    <p className="angka shrink-0 font-semibold">
                      <span className="sr-only">Belanja </span>
                      {rp(h.belanja)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm text-redup">
                    {!arsip && h.tanggal === d.hariIni ? 'Hari ini' : `Hari ke-${h.hariKe}`}
                    <span aria-hidden="true"> · </span>
                    <span className="sr-only">, </span>
                    <KeadaanHari j={h.jatah} rp={rp} />
                  </p>
                  {h.catatan.length > 0 ? (
                    <div className="garis-nota mt-1">
                      <DaftarCatatan periode={periode} catatan={h.catatan} onUbah={ubah} className="" />
                      {tautan ? (
                        <p className="py-1">
                          <a href={tautan} target="_blank" rel="noopener noreferrer" className={`${TOMBOL_TEKS} -ml-1 gap-2`}>
                            <IkonWhatsApp />
                            <span>
                              Kirim ke WhatsApp<span className="sr-only">, catatan {tanggal}</span>
                            </span>
                          </a>
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="pt-1 pb-2 text-sm text-redup">Tidak ada catatan.</p>
                  )}
                </li>
              );
            })}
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
