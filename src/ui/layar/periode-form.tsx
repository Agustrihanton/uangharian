'use client';

import { useId, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import {
  formatRupiah,
  salinSusunan,
  type Alokasi,
  type InputPeriode,
  type InputUbahAmplop,
  type InputUbahPeriode,
  type Periode,
  type Tanggal,
} from '@/lib/anggaran';
import { buatId } from '../data/waktu';
import { bulanDepan, formatTanggal, formatTanggalPendek, HARI_SEKOLAH, NAMA_HARI_PENDEK, teksHariBerlaku, URUTAN_HARI } from '../format';
import { AngkaRupiah } from '../komponen/angka';
import { INPUT, JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM, LABEL, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { InputRupiah } from '../komponen/input-rupiah';
import { CentangChip, PilihanChip } from '../komponen/pilihan';
import type { Pratinjau } from '../pratinjau';

export interface BarisTagihan {
  kunci: string;
  /** Terisi untuk tagihan yang sudah tersimpan (layar ubah periode). */
  id?: string;
  sudahDibayar?: boolean;
  nama: string;
  nominal: number | null;
}

export interface BarisAmplop {
  kunci: string;
  /** Terisi untuk amplop yang sudah tersimpan supaya catatan belanjanya tetap tersambung. */
  id?: string;
  nama: string;
  jenis: 'per-periode' | 'per-hari';
  nominal: number | null;
  hari: number[];
}

export interface IsiForm {
  mulai: Tanggal;
  gajian: Tanggal;
  uangMasuk: number | null;
  tagihan: BarisTagihan[];
  amplop: BarisAmplop[];
  nabung: number | null;
}

const tagihanKosong = (): BarisTagihan => ({ kunci: buatId(), nama: '', nominal: null });
const amplopKosong = (): BarisAmplop => ({ kunci: buatId(), nama: '', jenis: 'per-periode', nominal: null, hari: [...HARI_SEKOLAH] });

export function isiAwal(mulai: Tanggal, gajian: Tanggal = bulanDepan(mulai)): IsiForm {
  return { mulai, gajian, uangMasuk: null, tagihan: [tagihanKosong()], amplop: [amplopKosong()], nabung: null };
}

/** Isi form dari susunan periode lama (`salinSusunan`). Uang masuk dan tanggal tidak disalin. */
export function isiDariPeriode(isi: IsiForm, periode: Periode): IsiForm {
  const susunan = salinSusunan(periode);
  return {
    ...isi,
    tagihan: susunan.tagihan.map((t) => ({ kunci: buatId(), nama: t.nama, nominal: t.nominal })),
    amplop: susunan.amplop.map((a): BarisAmplop =>
      a.aturan.jenis === 'per-periode'
        ? { kunci: buatId(), nama: a.nama, jenis: 'per-periode', nominal: a.aturan.nominal, hari: [...HARI_SEKOLAH] }
        : { kunci: buatId(), nama: a.nama, jenis: 'per-hari', nominal: a.aturan.nominalPerHari, hari: [...a.aturan.hariBerlaku] },
    ),
    nabung: susunan.nabungDiDepan > 0 ? susunan.nabungDiDepan : null,
  };
}

/** Isi form dari periode yang sedang berjalan, lengkap dengan id supaya bisa diubah di tempat. */
export function isiUntukUbah(periode: Periode): IsiForm {
  return {
    mulai: periode.mulai,
    gajian: periode.gajianBerikutnya,
    uangMasuk: periode.uangMasuk,
    tagihan: periode.tagihan.map((t) => ({ kunci: t.id, id: t.id, sudahDibayar: t.sudahDibayar, nama: t.nama, nominal: t.nominal })),
    amplop: periode.amplop.map((a): BarisAmplop =>
      a.aturan.jenis === 'per-periode'
        ? { kunci: a.id, id: a.id, nama: a.nama, jenis: 'per-periode', nominal: a.aturan.nominal, hari: [...HARI_SEKOLAH] }
        : { kunci: a.id, id: a.id, nama: a.nama, jenis: 'per-hari', nominal: a.aturan.nominalPerHari, hari: [...a.aturan.hariBerlaku] },
    ),
    nabung: periode.nabungDiDepan > 0 ? periode.nabungDiDepan : null,
  };
}

const barisKosong = (b: { nama: string; nominal: number | null }) => b.nama.trim() === '' && b.nominal === null;

/** Form menjadi `InputPeriode`. Baris yang sama sekali kosong diabaikan; sisanya divalidasi mesin hitung. */
export function keInput(isi: IsiForm): { ok: true; input: InputUbahPeriode; kunciAmplop: string[] } | { ok: false; pesan: string } {
  if (isi.uangMasuk === null) return { ok: false, pesan: 'Isi dulu uang yang masuk.' };
  const amplop = isi.amplop.filter((a) => !barisKosong(a));
  return {
    ok: true,
    kunciAmplop: amplop.map((a) => a.kunci),
    input: {
      mulai: isi.mulai,
      gajianBerikutnya: isi.gajian,
      uangMasuk: isi.uangMasuk,
      tagihan: isi.tagihan
        .filter((t) => !barisKosong(t))
        .map((t) => ({ id: t.id, sudahDibayar: t.sudahDibayar, nama: t.nama, nominal: t.nominal ?? 0 })),
      amplop: amplop.map((a): InputUbahAmplop => ({
        id: a.id,
        nama: a.nama,
        aturan:
          a.jenis === 'per-periode'
            ? { jenis: 'per-periode', nominal: a.nominal ?? 0 }
            : { jenis: 'per-hari', nominalPerHari: a.nominal ?? 0, hariBerlaku: [...a.hari].sort((x, y) => x - y) },
      })),
      nabungDiDepan: isi.nabung ?? 0,
    },
  };
}

function TombolHapusBaris({ label, onHapus }: { label: string; onHapus: () => void }) {
  return (
    <button
      type="button"
      onClick={onHapus}
      aria-label={label}
      className="transisi-tekan inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-redup hover:bg-catatan hover:text-tinta"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

const OPSI_JENIS = [
  { nilai: 'per-periode', label: 'Sekali sebulan' },
  { nilai: 'per-hari', label: 'Per hari' },
] as const;

export function FormPeriode({
  judul,
  pengantar,
  isi,
  setIsi,
  pratinjau,
  minMulai,
  periodeLalu,
  labelLanjut,
  onLanjut,
  atas,
}: {
  judul: string;
  pengantar: string;
  isi: IsiForm;
  setIsi: Dispatch<SetStateAction<IsiForm>>;
  /** Hasil pratinjau untuk isi sekarang, atau pesan bila belum lengkap. */
  pratinjau: Pratinjau;
  minMulai?: Tanggal;
  periodeLalu?: Periode | null;
  labelLanjut: string;
  onLanjut: () => void;
  atas?: ReactNode;
}) {
  const id = useId();
  const alokasi = pratinjau.alokasi;
  const kunciAmplop = (() => {
    const hasil = keInput(isi);
    return hasil.ok ? hasil.kunciAmplop : [];
  })();

  const ubahTagihan = (kunci: string, ubah: Partial<BarisTagihan>) =>
    setIsi((x) => ({ ...x, tagihan: x.tagihan.map((t) => (t.kunci === kunci ? { ...t, ...ubah } : t)) }));
  const ubahAmplop = (kunci: string, ubah: Partial<BarisAmplop>) =>
    setIsi((x) => ({ ...x, amplop: x.amplop.map((a) => (a.kunci === kunci ? { ...a, ...ubah } : a)) }));

  return (
    <main className={`${KOLOM} pt-4 pb-56`}>
      {atas}
      <h1 className={`${JUDUL_LAYAR} mt-2`}>{judul}</h1>
      <p className="mt-2 text-redup">{pengantar}</p>

      {periodeLalu ? (
        <div className="mt-4 rounded-2xl bg-catatan px-4 py-3">
          <p>Tagihan dan amplop bisa disalin dari periode {formatTanggalPendek(periodeLalu.mulai)} lalu.</p>
          <button type="button" className={TOMBOL_TEKS} onClick={() => setIsi((x) => isiDariPeriode(x, periodeLalu))}>
            Pakai susunan periode lalu
          </button>
        </div>
      ) : null}

      <section className="mt-8" aria-labelledby={`${id}-uang`}>
        <h2 id={`${id}-uang`} className={JUDUL_BAGIAN}>
          Uang masuk
        </h2>
        <div className="mt-3 grid gap-4">
          <InputRupiah
            id={`${id}-uang-masuk`}
            label="Uang yang masuk periode ini"
            nilai={isi.uangMasuk}
            onUbah={(v) => setIsi((x) => ({ ...x, uangMasuk: v }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor={`${id}-mulai`} className={LABEL}>
                Mulai
              </label>
              <input
                id={`${id}-mulai`}
                type="date"
                min={minMulai}
                value={isi.mulai}
                onChange={(e) => setIsi((x) => ({ ...x, mulai: e.target.value }))}
                className={INPUT}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor={`${id}-gajian`} className={LABEL}>
                Gajian berikutnya
              </label>
              <input
                id={`${id}-gajian`}
                type="date"
                value={isi.gajian}
                onChange={(e) => setIsi((x) => ({ ...x, gajian: e.target.value }))}
                className={INPUT}
              />
            </div>
          </div>
          {alokasi ? (
            <p className={KETERANGAN}>
              Dibagi untuk {alokasi.jumlahHari} hari, {formatTanggal(isi.mulai)} sampai {formatTanggal(alokasi.akhir, isi.mulai)}.
            </p>
          ) : null}
        </div>
      </section>

      <section className="mt-10" aria-labelledby={`${id}-tagihan`}>
        <h2 id={`${id}-tagihan`} className={JUDUL_BAGIAN}>
          Tagihan tetap
        </h2>
        <p className={`mt-1 ${KETERANGAN}`}>Listrik, SPP, cicilan, pulsa. Disisihkan dulu, tidak masuk jatah harian.</p>
        <ul className="garis-nota mt-3">
          {isi.tagihan.map((t, i) => (
            <li key={t.kunci} className="flex items-end gap-2 py-3">
              <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,9rem)] items-end gap-2">
                <div className="min-w-0">
                  <label htmlFor={`${id}-tn-${t.kunci}`} className={LABEL}>
                    Nama
                  </label>
                  <input
                    id={`${id}-tn-${t.kunci}`}
                    type="text"
                    value={t.nama}
                    maxLength={40}
                    placeholder={i === 0 ? 'Listrik' : ''}
                    onChange={(e) => ubahTagihan(t.kunci, { nama: e.target.value })}
                    className={INPUT}
                  />
                </div>
                <InputRupiah
                  id={`${id}-tr-${t.kunci}`}
                  label="Nominal"
                  nilai={t.nominal}
                  onUbah={(v) => ubahTagihan(t.kunci, { nominal: v })}
                />
              </div>
              <TombolHapusBaris
                label={`Hapus tagihan ${t.nama || 'ini'}`}
                onHapus={() => setIsi((x) => ({ ...x, tagihan: x.tagihan.filter((y) => y.kunci !== t.kunci) }))}
              />
            </li>
          ))}
        </ul>
        <button type="button" className={`${TOMBOL_KEDUA} mt-2 w-full`} onClick={() => setIsi((x) => ({ ...x, tagihan: [...x.tagihan, tagihanKosong()] }))}>
          Tambah tagihan
        </button>
      </section>

      <section className="mt-10" aria-labelledby={`${id}-amplop`}>
        <h2 id={`${id}-amplop`} className={JUDUL_BAGIAN}>
          Uang per orang (amplop)
        </h2>
        <p className={`mt-1 ${KETERANGAN}`}>Jajan anak, uang saku, uang pribadi. Disisihkan di depan, dicatat terpisah.</p>
        <ul className="garis-nota mt-3">
          {isi.amplop.map((a) => {
            const ke = kunciAmplop.indexOf(a.kunci);
            const rincian = ke >= 0 ? alokasi?.rincianAmplop[ke] : undefined;
            return (
              <li key={a.kunci} className="py-4">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`${id}-an-${a.kunci}`} className={LABEL}>
                      Untuk siapa atau apa
                    </label>
                    <input
                      id={`${id}-an-${a.kunci}`}
                      type="text"
                      value={a.nama}
                      maxLength={40}
                      placeholder="Jajan anak"
                      onChange={(e) => ubahAmplop(a.kunci, { nama: e.target.value })}
                      className={INPUT}
                    />
                  </div>
                  <TombolHapusBaris
                    label={`Hapus amplop ${a.nama || 'ini'}`}
                    onHapus={() => setIsi((x) => ({ ...x, amplop: x.amplop.filter((y) => y.kunci !== a.kunci) }))}
                  />
                </div>
                <div className="mt-3">
                  <PilihanChip
                    nama={`${id}-jenis-${a.kunci}`}
                    legend="Cara menghitung"
                    opsi={OPSI_JENIS}
                    dipilih={a.jenis}
                    onPilih={(jenis) => ubahAmplop(a.kunci, { jenis })}
                  />
                </div>
                <div className="mt-3 pr-14">
                  <InputRupiah
                    id={`${id}-ar-${a.kunci}`}
                    label={a.jenis === 'per-hari' ? 'Nominal per hari' : 'Nominal untuk satu periode'}
                    nilai={a.nominal}
                    onUbah={(v) => ubahAmplop(a.kunci, { nominal: v })}
                  />
                </div>
                {a.jenis === 'per-hari' ? (
                  <fieldset className="mt-3 min-w-0">
                    <legend className="mb-2 font-semibold">Berlaku hari</legend>
                    <div className="flex flex-wrap gap-2">
                      {URUTAN_HARI.map((h) => (
                        <CentangChip
                          key={h}
                          label={NAMA_HARI_PENDEK[h]}
                          aktif={a.hari.includes(h)}
                          onUbah={(aktif) =>
                            ubahAmplop(a.kunci, { hari: aktif ? [...a.hari, h] : a.hari.filter((x) => x !== h) })
                          }
                        />
                      ))}
                    </div>
                    <button type="button" className={`${TOMBOL_TEKS} mt-1`} onClick={() => ubahAmplop(a.kunci, { hari: [...HARI_SEKOLAH] })}>
                      Hari sekolah saja (Senin sampai Jumat)
                    </button>
                  </fieldset>
                ) : null}
                {rincian ? (
                  <p className={`mt-2 ${KETERANGAN}`}>
                    {rincian.jumlahHari !== null
                      ? `${rincian.jumlahHari} hari (${teksHariBerlaku(a.hari)}), total ${formatRupiah(rincian.nominal)}.`
                      : `Total ${formatRupiah(rincian.nominal)}.`}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        <button type="button" className={`${TOMBOL_KEDUA} mt-2 w-full`} onClick={() => setIsi((x) => ({ ...x, amplop: [...x.amplop, amplopKosong()] }))}>
          Tambah amplop
        </button>
      </section>

      <section className="mt-10" aria-labelledby={`${id}-nabung`}>
        <h2 id={`${id}-nabung`} className={JUDUL_BAGIAN}>
          Nabung di depan
        </h2>
        <div className="mt-3">
          <InputRupiah
            id={`${id}-nabung-isi`}
            label="Langsung masuk celengan (boleh kosong)"
            nilai={isi.nabung}
            onUbah={(v) => setIsi((x) => ({ ...x, nabung: v }))}
          />
        </div>
      </section>

      <BilahJatah pratinjau={pratinjau} labelLanjut={labelLanjut} onLanjut={onLanjut} />
    </main>
  );
}

/** Bilah bawah yang menempel: jatah harian awal langsung terlihat saat form diisi. */
function BilahJatah({ pratinjau, labelLanjut, onLanjut }: { pratinjau: Pratinjau; labelLanjut: string; onLanjut: () => void }) {
  const kurang = !pratinjau.ok && pratinjau.alokasi && !pratinjau.alokasi.cukup ? -pratinjau.alokasi.posHarian : 0;
  const idStatus = useId();
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-garis bg-latar pb-[env(safe-area-inset-bottom)]">
      <div className={`${KOLOM} py-3`}>
        <div id={idStatus} aria-live="polite" className="min-h-12">
          {pratinjau.ok ? (
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-redup">Jatah per hari</span>
              <AngkaRupiah nilai={pratinjau.jatahAwal} ukuran="sedang" />
            </div>
          ) : kurang > 0 ? (
            <p className="leading-snug">
              <span className="font-bold">Kurang {formatRupiah(kurang)}.</span> Kurangi tagihan, amplop, atau tabungan dulu.
            </p>
          ) : (
            <p className="leading-snug">{pratinjau.pesan}</p>
          )}
        </div>
        <button
          type="button"
          className={`${TOMBOL_UTAMA} mt-2`}
          onClick={onLanjut}
          disabled={!pratinjau.ok}
          aria-describedby={idStatus}
        >
          {labelLanjut}
        </button>
      </div>
    </div>
  );
}

/** Layar cek alokasi sebelum menyimpan: jatah per hari di atas, rinciannya seperti nota di bawah. */
export function RingkasanAlokasi({
  input,
  alokasi,
  jatahAwal,
  sisaDibawa,
  galat,
  menyimpan,
  labelSimpan,
  onSimpan,
  onUbah,
  atas,
  labelJatah,
  keteranganJatah,
  pengantar,
}: {
  input: InputPeriode;
  alokasi: Alokasi;
  jatahAwal: number;
  sisaDibawa: number;
  galat: string | null;
  menyimpan: boolean;
  labelSimpan: string;
  onSimpan: () => void;
  onUbah: () => void;
  atas?: ReactNode;
  /** Pengganti "Jatah per hari mulai ...", misalnya untuk jatah hari ini saat periode diubah. */
  labelJatah?: string;
  keteranganJatah?: string;
  pengantar?: string;
}) {
  return (
    <main className={`${KOLOM} pt-4 pb-12`}>
      {atas}
      <h1 className={`${JUDUL_LAYAR} mt-2`}>Cek dulu sebelum disimpan</h1>
      {pengantar ? <p className="mt-2 text-redup">{pengantar}</p> : null}

      <section className="mt-6" aria-label="Jatah per hari">
        <p className="text-redup">{labelJatah ?? `Jatah per hari mulai ${formatTanggal(input.mulai)}`}</p>
        <p className="mt-2">
          <AngkaRupiah nilai={jatahAwal} />
        </p>
        <p className={`mt-3 ${KETERANGAN}`}>
          {keteranganJatah ??
            `Uang harian ${formatRupiah(alokasi.posHarian + sisaDibawa)} dibagi ${alokasi.jumlahHari} hari sampai ${formatTanggal(alokasi.akhir, input.mulai)}.`}
        </p>
      </section>

      <section className="mt-8 rounded-2xl bg-permukaan px-4 py-2" aria-label="Rincian">
        <dl className="garis-nota">
          <BarisNota label="Uang masuk" nilai={formatRupiah(input.uangMasuk)} />
          {input.tagihan.map((t, i) => (
            <BarisNota key={`t${i}`} label={t.nama} keterangan="Tagihan" nilai={formatRupiah(-t.nominal)} />
          ))}
          {alokasi.rincianAmplop.map((a, i) => {
            const aturan = input.amplop[i]?.aturan;
            return (
              <BarisNota
                key={`a${i}`}
                label={a.nama}
                keterangan={
                  aturan?.jenis === 'per-hari' && a.jumlahHari !== null
                    ? `${formatRupiah(aturan.nominalPerHari)} × ${a.jumlahHari} hari`
                    : 'Amplop'
                }
                nilai={formatRupiah(-a.nominal)}
              />
            );
          })}
          {alokasi.nabungDiDepan > 0 ? (
            <BarisNota label="Nabung di depan" keterangan="Masuk celengan" nilai={formatRupiah(-alokasi.nabungDiDepan)} />
          ) : null}
          <BarisNota label="Uang harian" nilai={formatRupiah(alokasi.posHarian)} tebal />
          {sisaDibawa > 0 ? (
            <BarisNota label="Ditambah sisa periode lalu" nilai={`+${formatRupiah(sisaDibawa)}`} />
          ) : null}
        </dl>
      </section>

      {galat ? (
        <p role="alert" className="mt-4 rounded-xl bg-catatan px-3 py-2">
          {galat}
        </p>
      ) : null}

      <div className="mt-8 grid gap-2">
        <button type="button" className={TOMBOL_UTAMA} onClick={onSimpan} disabled={menyimpan}>
          {menyimpan ? 'Menyimpan…' : labelSimpan}
        </button>
        <button type="button" className={TOMBOL_KEDUA} onClick={onUbah} disabled={menyimpan}>
          Ubah lagi
        </button>
      </div>
    </main>
  );
}

function BarisNota({ label, nilai, keterangan, tebal = false }: { label: string; nilai: string; keterangan?: string; tebal?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-3 ${tebal ? 'font-bold' : ''}`}>
      <dt className="min-w-0 break-words">
        {label}
        {keterangan ? <span className="block text-sm font-normal text-redup">{keterangan}</span> : null}
      </dt>
      <dd className="angka shrink-0 text-right">{nilai}</dd>
    </div>
  );
}
