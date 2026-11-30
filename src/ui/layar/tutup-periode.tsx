'use client';

import { useState } from 'react';
import {
  formatRupiah,
  perluTutupPeriode,
  ringkasanTutupPeriode,
  tutupPeriode,
  type Periode,
  type PilihanTutupPeriode,
} from '@/lib/anggaran';
import { useData } from '../data/penyedia-data';
import { bulanDepan, formatTanggal, hashUntuk } from '../format';
import { JUDUL_LAYAR, KETERANGAN, KOLOM, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { InputRupiah } from '../komponen/input-rupiah';
import { pratinjauTutupPeriode, type Pratinjau } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, isiAwal, isiDariPeriode, keInput, RingkasanAlokasi, type IsiForm } from './periode-form';

type Langkah = 'sisa' | 'isi' | 'cek';

/** Akhir periode: sisihkan sisa ke celengan, lalu atur periode baru. Semua tersimpan sekaligus. */
export function LayarTutupPeriode({ periode }: { periode: Periode }) {
  const d = useData();
  const ringkasan = ringkasanTutupPeriode(periode, d.data.transaksi, d.hariIni);
  const [langkah, setLangkah] = useState<Langkah>('sisa');
  const [harian, setHarian] = useState<number | null>(() => Math.max(ringkasan.sisaHarian, 0));
  const [amplop, setAmplop] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(ringkasan.amplop.map((a) => [a.amplopId, Math.max(a.sisa, 0)])),
  );
  const [isi, setIsi] = useState<IsiForm>(() =>
    isiDariPeriode(isiAwal(periode.gajianBerikutnya, bulanDepan(periode.gajianBerikutnya)), periode),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  if (!perluTutupPeriode(periode, d.hariIni)) {
    return (
      <main className={`${KOLOM} pt-4 pb-12`}>
        <TautanKembali />
        <h1 className={`${JUDUL_LAYAR} mt-2`}>Periode masih berjalan</h1>
        <p className="mt-3">
          Periode ini berakhir {formatTanggal(ringkasan.akhir, d.hariIni)}. Tutup periode bisa dilakukan mulai hari gajian,{' '}
          {formatTanggal(periode.gajianBerikutnya, d.hariIni)}.
        </p>
      </main>
    );
  }

  const pilihan: PilihanTutupPeriode = {
    harianDicelengin: harian ?? 0,
    amplopDicelengin: Object.fromEntries(Object.entries(amplop).map(([k, v]) => [k, v ?? 0])),
  };
  const hasilInput = keInput(isi);
  const pratinjau: Pratinjau = hasilInput.ok
    ? pratinjauTutupPeriode(d.data, periode.id, pilihan, hasilInput.input, d.hariIni)
    : { ok: false, pesan: hasilInput.pesan, alokasi: null };

  const sisaPositif = [
    ...(ringkasan.sisaHarian > 0
      ? [{ kunci: 'harian', nama: 'Uang harian', sisa: ringkasan.sisaHarian, nilai: harian, ubah: (v: number | null) => setHarian(v) }]
      : []),
    ...ringkasan.amplop
      .filter((a) => a.sisa > 0)
      .map((a) => ({
        kunci: a.amplopId,
        nama: a.nama,
        sisa: a.sisa,
        nilai: amplop[a.amplopId] ?? null,
        ubah: (v: number | null) => setAmplop((x) => ({ ...x, [a.amplopId]: v })),
      })),
  ];
  const kelebihan = sisaPositif.find((s) => (s.nilai ?? 0) > s.sisa);

  async function simpan() {
    if (!hasilInput.ok) return;
    const hasil = tutupPeriode(d.data, periode.id, pilihan, hasilInput.input, d.hariIni, d.meta());
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      const { periodeLama, periodeBaru, transaksi } = hasil.nilai;
      await d.simpan({ periode: [periodeLama, periodeBaru], transaksi });
      window.location.hash = hashUntuk('hari-ini');
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  const keAtas = () => window.scrollTo(0, 0);

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    return (
      <RingkasanAlokasi
        input={hasilInput.input}
        alokasi={pratinjau.alokasi}
        jatahAwal={pratinjau.jatahAwal}
        sisaDibawa={pratinjau.sisaDibawa}
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Tutup periode lama dan mulai"
        onSimpan={simpan}
        onUbah={() => {
          setGalat(null);
          setLangkah('isi');
        }}
      />
    );
  }

  if (langkah === 'isi') {
    return (
      <FormPeriode
        atas={
          <button type="button" className={`${TOMBOL_TEKS} -ml-1`} onClick={() => setLangkah('sisa')}>
            Kembali ke sisa uang
          </button>
        }
        judul="Atur uang gajian baru"
        pengantar="Tagihan dan amplop sudah disalin dari periode lalu. Ubah yang berbeda bulan ini."
        isi={isi}
        setIsi={setIsi}
        pratinjau={pratinjau}
        minMulai={periode.gajianBerikutnya}
        labelLanjut="Lanjut, cek rinciannya"
        onLanjut={() => {
          setGalat(null);
          setLangkah('cek');
          keAtas();
        }}
      />
    );
  }

  return (
    <main className={`${KOLOM} pt-4 pb-12`}>
      <TautanKembali />
      <h1 className={`${JUDUL_LAYAR} mt-2`}>Sisa uang periode ini</h1>
      <p className="mt-2 text-redup">
        Periode {formatTanggal(periode.mulai, d.hariIni)} sampai {formatTanggal(ringkasan.akhir, d.hariIni)} sudah selesai.
      </p>

      {sisaPositif.length === 0 ? (
        <p className="mt-6">Tidak ada sisa uang harian atau amplop. Lanjut atur uang gajian yang baru.</p>
      ) : (
        <>
          <p className="mt-6">
            Berapa yang mau dicelengin? Yang tidak dicelengin dibawa ke uang harian periode baru, jadi tidak ada yang hilang.
          </p>
          <ul className="garis-nota mt-4">
            {sisaPositif.map((s) => (
              <li key={s.kunci} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 font-semibold break-words">{s.nama}</span>
                  <span className="angka shrink-0">sisa {formatRupiah(s.sisa)}</span>
                </div>
                <div className="mt-2">
                  <InputRupiah
                    id={`celengin-${s.kunci}`}
                    label={`Dicelengin dari ${s.nama.toLowerCase()}`}
                    nilai={s.nilai}
                    onUbah={s.ubah}
                    keterangan={
                      (s.nilai ?? 0) <= s.sisa
                        ? `Dibawa ke periode baru: ${formatRupiah(s.sisa - (s.nilai ?? 0))}`
                        : `Paling banyak ${formatRupiah(s.sisa)}.`
                    }
                  />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4">
                  <button type="button" className={TOMBOL_TEKS} onClick={() => s.ubah(s.sisa)}>
                    Celengin semua
                  </button>
                  <button type="button" className={TOMBOL_TEKS} onClick={() => s.ubah(0)}>
                    Bawa semua
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {kelebihan ? (
        <p role="alert" className="mt-4 rounded-xl bg-catatan px-3 py-2">
          Nominal celengin {kelebihan.nama.toLowerCase()} lebih besar dari sisanya.
        </p>
      ) : null}

      <p className={`mt-6 ${KETERANGAN}`}>Belum ada yang disimpan sampai langkah terakhir.</p>
      <button
        type="button"
        className={`${TOMBOL_UTAMA} mt-3`}
        disabled={Boolean(kelebihan)}
        onClick={() => {
          setLangkah('isi');
          keAtas();
        }}
      >
        Lanjut atur gajian baru
      </button>
    </main>
  );
}
