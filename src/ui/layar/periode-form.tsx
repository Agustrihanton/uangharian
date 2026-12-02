'use client';

import { useId, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { formatRupiah, type Alokasi, type InputPeriode, type Periode, type Tanggal } from '@/lib/anggaran';
import { formatTanggal, formatTanggalPendek, HARI_SEKOLAH, NAMA_HARI_PENDEK, teksHariBerlaku, URUTAN_HARI } from '../format';
import {
  alokasiSampai,
  amplopKosong,
  isiDariPeriode,
  LABEL_LANGKAH,
  tagihanKosong,
  type BarisAmplop,
  type BarisTagihan,
  type IsiForm,
  type LangkahIsi,
} from '../isi-periode';
import { AngkaRupiah } from '../komponen/angka';
import { INPUT, KETERANGAN, KOTAK_GALAT, LABEL, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { InputRupiah } from '../komponen/input-rupiah';
import { CentangChip, PilihanChip } from '../komponen/pilihan';
import { BilahLangkah, KerangkaWizard } from '../komponen/wizard';
import type { Pratinjau } from '../pratinjau';

export const labelLangkah = (langkah: string): string => LABEL_LANGKAH[langkah] ?? langkah;

const JUDUL_LANGKAH: Record<LangkahIsi, string> = {
  uang: 'Uang masuk dan tanggal gajian',
  tagihan: 'Tagihan tetap',
  amplop: 'Uang per orang (amplop)',
  nabung: 'Nabung di depan',
};

const PENGANTAR_LANGKAH: Record<LangkahIsi, string> = {
  uang: 'Uang yang masuk dibagi rata menjadi jatah harian sampai sehari sebelum gajian berikutnya.',
  tagihan: 'Listrik, SPP, cicilan, pulsa. Disisihkan dulu, tidak masuk jatah harian. Boleh dikosongkan.',
  amplop: 'Jajan anak, uang saku, uang pribadi. Disisihkan di depan dan dicatat terpisah. Boleh dikosongkan.',
  nabung: 'Langsung masuk celengan sebelum sisanya dibagi menjadi jatah harian. Boleh dikosongkan.',
};

function TombolHapusBaris({ label, onHapus }: { label: string; onHapus: () => void }) {
  return (
    <button
      type="button"
      onClick={onHapus}
      aria-label={label}
      className="transisi-tekan inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-redup hover:bg-sorot hover:text-tinta"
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

/**
 * Satu langkah form periode. Layar pemanggil memegang isian dan langkah (lewat `useLangkah`), lalu
 * menyerahkan `galat` langkah ini: selama ada galat, tombol Lanjut nonaktif dan alasannya tampil di bilah.
 */
export function FormPeriode<T extends string>({
  alur,
  pengantar,
  langkah,
  urutan,
  onPindah,
  bolehSampai,
  galat,
  isi,
  setIsi,
  pratinjau,
  minMulai,
  periodeLalu,
  labelCek,
  atas,
}: {
  alur: string;
  /** Pengantar layar, tampil di langkah pertama form menggantikan pengantar bawaan langkah itu. */
  pengantar?: string;
  langkah: LangkahIsi & T;
  urutan: readonly T[];
  onPindah: (langkah: T) => void;
  bolehSampai: number;
  galat: string | null;
  isi: IsiForm;
  setIsi: Dispatch<SetStateAction<IsiForm>>;
  /** Pratinjau penuh layar untuk isian sekarang (sama dengan saat menyimpan). */
  pratinjau: Pratinjau;
  minMulai?: Tanggal;
  periodeLalu?: Periode | null;
  /** Label tombol Lanjut di langkah terakhir sebelum cek, misalnya "Cek rinciannya". */
  labelCek: string;
  atas?: ReactNode;
}) {
  const ke = urutan.indexOf(langkah);
  const sebelumnya = ke > 0 ? urutan[ke - 1] : undefined;
  const berikutnya = urutan[ke + 1];
  const keCek = berikutnya !== undefined && berikutnya === urutan[urutan.length - 1];

  return (
    <KerangkaWizard
      atas={atas}
      alur={alur}
      urutan={urutan}
      aktif={langkah}
      label={labelLangkah}
      onPindah={onPindah}
      bolehSampai={bolehSampai}
      judul={JUDUL_LANGKAH[langkah]}
      pengantar={langkah === 'uang' && pengantar ? pengantar : PENGANTAR_LANGKAH[langkah]}
      sisi={
        <BilahLangkah
          status={<StatusJatah galat={galat} pratinjau={pratinjau} />}
          rincian={<RincianSementara isi={isi} langkah={langkah} pratinjau={pratinjau} />}
          labelLanjut={keCek ? labelCek : 'Lanjut'}
          bisaLanjut={galat === null && berikutnya !== undefined}
          onLanjut={() => {
            if (berikutnya !== undefined) onPindah(berikutnya);
          }}
          onKembali={sebelumnya !== undefined ? () => onPindah(sebelumnya) : undefined}
        />
      }
    >
      {langkah === 'uang' ? <LangkahUang isi={isi} setIsi={setIsi} minMulai={minMulai} /> : null}
      {langkah === 'tagihan' ? <LangkahTagihan isi={isi} setIsi={setIsi} periodeLalu={periodeLalu} /> : null}
      {langkah === 'amplop' ? <LangkahAmplop isi={isi} setIsi={setIsi} /> : null}
      {langkah === 'nabung' ? <LangkahNabung isi={isi} setIsi={setIsi} /> : null}
    </KerangkaWizard>
  );
}

type PropsLangkah = { isi: IsiForm; setIsi: Dispatch<SetStateAction<IsiForm>> };

function LangkahUang({ isi, setIsi, minMulai }: PropsLangkah & { minMulai?: Tanggal }) {
  const id = useId();
  const hasil = alokasiSampai(isi, 'uang');
  return (
    <div className="mt-6 grid gap-4">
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
      {hasil ? (
        <p className={KETERANGAN}>
          Dibagi untuk {hasil.alokasi.jumlahHari} hari, {formatTanggal(isi.mulai)} sampai {formatTanggal(hasil.alokasi.akhir, isi.mulai)}.
        </p>
      ) : null}
    </div>
  );
}

function LangkahTagihan({ isi, setIsi, periodeLalu }: PropsLangkah & { periodeLalu?: Periode | null }) {
  const id = useId();
  const hasil = alokasiSampai(isi, 'tagihan');
  const ubahTagihan = (kunci: string, ubah: Partial<BarisTagihan>) =>
    setIsi((x) => ({ ...x, tagihan: x.tagihan.map((t) => (t.kunci === kunci ? { ...t, ...ubah } : t)) }));

  return (
    <>
      {periodeLalu ? (
        <div className="mt-5 rounded-2xl bg-catatan px-4 py-3">
          <p>Tagihan, amplop, dan nabung bisa disalin dari periode {formatTanggalPendek(periodeLalu.mulai)} lalu.</p>
          <button type="button" className={TOMBOL_TEKS} onClick={() => setIsi((x) => isiDariPeriode(x, periodeLalu))}>
            Pakai susunan periode lalu
          </button>
        </div>
      ) : null}
      <ul className="garis-nota mt-4">
        {isi.tagihan.map((t, i) => (
          <li key={t.kunci} className="flex items-end gap-2 py-3">
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,9rem)] items-end gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]">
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
              <InputRupiah id={`${id}-tr-${t.kunci}`} label="Nominal" nilai={t.nominal} onUbah={(v) => ubahTagihan(t.kunci, { nominal: v })} />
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
      {hasil && hasil.alokasi.totalTagihan > 0 ? (
        <p className={`mt-3 ${KETERANGAN}`}>Total tagihan {formatRupiah(hasil.alokasi.totalTagihan)}.</p>
      ) : null}
    </>
  );
}

function LangkahAmplop({ isi, setIsi }: PropsLangkah) {
  const id = useId();
  const hasil = alokasiSampai(isi, 'amplop');
  const ubahAmplop = (kunci: string, ubah: Partial<BarisAmplop>) =>
    setIsi((x) => ({ ...x, amplop: x.amplop.map((a) => (a.kunci === kunci ? { ...a, ...ubah } : a)) }));

  return (
    <>
      <ul className="garis-nota mt-4">
        {isi.amplop.map((a) => {
          const ke = hasil ? hasil.kunciAmplop.indexOf(a.kunci) : -1;
          const rincian = ke >= 0 ? hasil?.alokasi.rincianAmplop[ke] : undefined;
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
              <div className="mt-3 pr-14 lg:max-w-[24rem] lg:pr-0">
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
                        onUbah={(aktif) => ubahAmplop(a.kunci, { hari: aktif ? [...a.hari, h] : a.hari.filter((x) => x !== h) })}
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
    </>
  );
}

function LangkahNabung({ isi, setIsi }: PropsLangkah) {
  const id = useId();
  const sebelum = alokasiSampai(isi, 'amplop');
  return (
    <div className="mt-6 grid gap-3 lg:max-w-[24rem]">
      {sebelum && sebelum.alokasi.cukup ? (
        <p className="rounded-2xl bg-catatan px-4 py-3">
          Setelah tagihan dan amplop, tersisa <strong className="angka">{formatRupiah(sebelum.alokasi.posHarian)}</strong> untuk{' '}
          {sebelum.alokasi.jumlahHari} hari.
        </p>
      ) : null}
      <InputRupiah
        id={`${id}-nabung-isi`}
        label="Langsung masuk celengan (boleh kosong)"
        nilai={isi.nabung}
        onUbah={(v) => setIsi((x) => ({ ...x, nabung: v }))}
      />
    </div>
  );
}

/** Isi bilah: alasan belum bisa lanjut, atau jatah per hari dari pratinjau penuh. */
function StatusJatah({ galat, pratinjau }: { galat: string | null; pratinjau: Pratinjau }) {
  if (galat) return <p className="leading-snug font-semibold">{galat}</p>;
  if (pratinjau.ok) {
    return (
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-redup">Jatah per hari</span>
        <AngkaRupiah nilai={pratinjau.jatahAwal} ukuran="sedang" />
      </div>
    );
  }
  return <p className="leading-snug text-redup">Jatah per hari muncul setelah semua langkah lengkap.</p>;
}

/** Nota kecil di kolom kanan layar komputer: uang masuk dikurangi isian sejauh ini. */
function RincianSementara({ isi, langkah, pratinjau }: { isi: IsiForm; langkah: LangkahIsi; pratinjau: Pratinjau }) {
  const alokasi: Alokasi | null = pratinjau.alokasi ?? alokasiSampai(isi, langkah)?.alokasi ?? null;
  if (!alokasi || isi.uangMasuk === null) return null;
  const sisaDibawa = pratinjau.ok ? pratinjau.sisaDibawa : 0;
  const kurangDibawa = pratinjau.ok ? pratinjau.kurangDibawa : 0;
  return (
    <section aria-label="Ringkasan sementara">
      <p className="text-sm font-semibold text-redup">Ringkasan sementara</p>
      <dl className="garis-nota mt-1 text-[0.9375rem]">
        <BarisNota label="Uang masuk" nilai={formatRupiah(isi.uangMasuk)} rapat />
        {alokasi.totalTagihan > 0 ? <BarisNota label="Tagihan" nilai={formatRupiah(-alokasi.totalTagihan)} rapat /> : null}
        {alokasi.totalAmplop > 0 ? <BarisNota label="Amplop" nilai={formatRupiah(-alokasi.totalAmplop)} rapat /> : null}
        {alokasi.nabungDiDepan > 0 ? <BarisNota label="Nabung" nilai={formatRupiah(-alokasi.nabungDiDepan)} rapat /> : null}
        {sisaDibawa > 0 ? <BarisNota label="Sisa periode lalu" nilai={`+${formatRupiah(sisaDibawa)}`} rapat /> : null}
        {kurangDibawa > 0 ? <BarisNota label="Belanja lebih periode lalu" nilai={formatRupiah(-kurangDibawa)} rapat /> : null}
        <BarisNota
          label="Uang harian"
          keterangan={`Untuk ${alokasi.jumlahHari} hari`}
          nilai={formatRupiah(alokasi.posHarian + sisaDibawa - kurangDibawa)}
          tebal
          rapat
        />
      </dl>
    </section>
  );
}

/** Langkah cek sebelum menyimpan: jatah per hari di atas, rinciannya seperti nota di bawah. */
export function RingkasanAlokasi<T extends string>({
  alur,
  urutan,
  aktif,
  onPindah,
  bolehSampai,
  input,
  alokasi,
  jatahAwal,
  sisaDibawa,
  kurangDibawa,
  galat,
  menyimpan,
  labelSimpan,
  onSimpan,
  onUbah,
  atas,
  labelJatah,
  keteranganJatah,
  pengantar,
  tambahan,
}: {
  alur: string;
  urutan: readonly T[];
  aktif: T;
  onPindah: (langkah: T) => void;
  bolehSampai: number;
  input: InputPeriode;
  alokasi: Alokasi;
  jatahAwal: number;
  sisaDibawa: number;
  /** Kekurangan periode lalu yang mengurangi uang harian (BRIEF P13). */
  kurangDibawa: number;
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
  /** Bagian tambahan di antara jatah dan rincian, misalnya rincian tutup periode. */
  tambahan?: ReactNode;
}) {
  return (
    <KerangkaWizard
      atas={atas}
      alur={alur}
      urutan={urutan}
      aktif={aktif}
      label={labelLangkah}
      onPindah={(l) => {
        if (!menyimpan) onPindah(l);
      }}
      bolehSampai={bolehSampai}
      judul="Cek dulu sebelum disimpan"
      pengantar={pengantar}
      bilahMenempel={false}
      sisi={
        <div className="mt-8 lg:mt-4 lg:rounded-3xl lg:bg-permukaan lg:p-5">
          {galat ? (
            <p role="alert" className={`mb-3 ${KOTAK_GALAT}`}>
              {galat}
            </p>
          ) : null}
          <div className="grid gap-2">
            <button type="button" className={TOMBOL_UTAMA} onClick={onSimpan} disabled={menyimpan}>
              {menyimpan ? 'Menyimpan…' : labelSimpan}
            </button>
            <button type="button" className={`${TOMBOL_KEDUA} w-full`} onClick={onUbah} disabled={menyimpan}>
              Ubah lagi
            </button>
          </div>
        </div>
      }
    >
      <section className="mt-6" aria-label="Jatah per hari">
        <p className="text-redup">{labelJatah ?? `Jatah per hari mulai ${formatTanggal(input.mulai)}`}</p>
        <p className="mt-2">
          <AngkaRupiah nilai={jatahAwal} />
        </p>
        <p className={`mt-3 ${KETERANGAN}`}>
          {keteranganJatah ??
            `Uang harian ${formatRupiah(alokasi.posHarian + sisaDibawa - kurangDibawa)} dibagi ${alokasi.jumlahHari} hari sampai ${formatTanggal(alokasi.akhir, input.mulai)}.`}
        </p>
      </section>

      {tambahan}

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
                  aturan?.jenis === 'per-hari' && a.jumlahHari !== null ? `${formatRupiah(aturan.nominalPerHari)} × ${a.jumlahHari} hari` : 'Amplop'
                }
                nilai={formatRupiah(-a.nominal)}
              />
            );
          })}
          {alokasi.nabungDiDepan > 0 ? (
            <BarisNota label="Nabung di depan" keterangan="Masuk celengan" nilai={formatRupiah(-alokasi.nabungDiDepan)} />
          ) : null}
          <BarisNota label="Uang harian" nilai={formatRupiah(alokasi.posHarian)} tebal />
          {sisaDibawa > 0 ? <BarisNota label="Ditambah sisa periode lalu" nilai={`+${formatRupiah(sisaDibawa)}`} /> : null}
          {kurangDibawa > 0 ? (
            <BarisNota label="Dikurangi belanja lebih periode lalu" nilai={formatRupiah(-kurangDibawa)} />
          ) : null}
        </dl>
      </section>
    </KerangkaWizard>
  );
}

function BarisNota({
  label,
  nilai,
  keterangan,
  tebal = false,
  rapat = false,
}: {
  label: string;
  nilai: string;
  keterangan?: string;
  tebal?: boolean;
  rapat?: boolean;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${rapat ? 'py-2' : 'py-3'} ${tebal ? 'font-bold' : ''}`}>
      <dt className="min-w-0 break-words">
        {label}
        {keterangan ? <span className="block text-sm font-normal text-redup">{keterangan}</span> : null}
      </dt>
      <dd className="angka shrink-0 text-right">{nilai}</dd>
    </div>
  );
}
