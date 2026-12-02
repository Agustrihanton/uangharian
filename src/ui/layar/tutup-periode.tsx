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
import { bulanDepan, formatTanggal } from '../format';
import { apakahLangkahIsi, batasLangkah, galatSemuaLangkah, isiAwal, isiDariPeriode, keInput, type IsiForm } from '../isi-periode';
import { JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM, TOMBOL_TEKS } from '../komponen/gaya';
import { InputRupiah } from '../komponen/input-rupiah';
import { KotakStatus } from '../komponen/kotak-status';
import { BilahLangkah, KerangkaWizard } from '../komponen/wizard';
import { gantiLayar, useLangkah } from '../navigasi';
import { pratinjauTutupPeriode, teksKekurangan, type Pratinjau } from '../pratinjau';
import { TautanKembali } from './keadaan';
import { FormPeriode, labelLangkah, RingkasanAlokasi } from './periode-form';

const LANGKAH = ['sisa', 'uang', 'tagihan', 'amplop', 'nabung', 'cek'] as const;
const ALUR = 'Tutup periode dan mulai baru';

/**
 * Akhir periode: tunjukkan belanja lebih yang ditanggung hasil hemat, sisihkan sisa ke celengan, lalu atur
 * periode baru. Semua tersimpan sekaligus.
 */
export function LayarTutupPeriode({ periode }: { periode: Periode }) {
  const d = useData();
  const ringkasan = ringkasanTutupPeriode(d.data, periode, d.hariIni);
  const kekurangan = teksKekurangan(ringkasan);
  const [harian, setHarian] = useState<number | null>(() => Math.max(ringkasan.sisaHarian, 0));
  const [amplop, setAmplop] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(ringkasan.amplop.map((a) => [a.amplopId, Math.max(a.sisa, 0)])),
  );
  const [isi, setIsi] = useState<IsiForm>(() =>
    isiDariPeriode(isiAwal(periode.gajianBerikutnya, bulanDepan(periode.gajianBerikutnya)), periode),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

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
      ? [
          {
            kunci: 'harian',
            nama: 'Uang harian',
            sisa: ringkasan.sisaHarian,
            nilai: harian,
            ubah: (v: number | null) => setHarian(v),
            tujuan: 'Dibawa ke uang harian periode baru',
          },
        ]
      : []),
    ...ringkasan.amplop
      .filter((a) => a.sisa > 0)
      .map((a) => ({
        kunci: a.amplopId,
        nama: a.nama,
        sisa: a.sisa,
        nilai: amplop[a.amplopId] ?? null,
        ubah: (v: number | null) => setAmplop((x) => ({ ...x, [a.amplopId]: v })),
        tujuan: `Pindah ke amplop ${a.nama} periode baru`,
      })),
  ];
  const kelebihan = sisaPositif.find((s) => (s.nilai ?? 0) > s.sisa);
  const galatSisa = kelebihan ? `Nominal celengin ${kelebihan.nama.toLowerCase()} lebih besar dari sisanya.` : null;
  const galatLangkah = { sisa: galatSisa, ...galatSemuaLangkah(isi, pratinjau) };
  const batas = batasLangkah(LANGKAH, galatLangkah);
  const [langkah, setLangkah] = useLangkah('tutup-periode', LANGKAH, batas);

  const pindah = (l: (typeof LANGKAH)[number]) => {
    setGalat(null);
    setLangkah(l);
  };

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
      gantiLayar('hari-ini');
    } catch {
      setGalat('Belum tersimpan. Coba sekali lagi.');
      setMenyimpan(false);
    }
  }

  const atas = <TautanKembali label="Batal" />;

  if (langkah === 'cek' && hasilInput.ok && pratinjau.ok) {
    const rincian = pratinjau.tutup;
    const adaRincian = rincian !== undefined && (rincian.kekurangan > 0 || rincian.amplop.length > 0);
    return (
      <RingkasanAlokasi
        atas={atas}
        alur={ALUR}
        urutan={LANGKAH}
        aktif="cek"
        onPindah={pindah}
        bolehSampai={batas}
        input={hasilInput.input}
        alokasi={pratinjau.alokasi}
        jatahAwal={pratinjau.jatahAwal}
        sisaDibawa={pratinjau.sisaDibawa}
        kurangDibawa={pratinjau.kurangDibawa}
        tambahan={
          adaRincian ? (
            <section className="mt-8" aria-labelledby="judul-dari-periode-lalu">
              <h2 id="judul-dari-periode-lalu" className={JUDUL_BAGIAN}>
                Dari periode lalu
              </h2>
              {kekurangan.length > 0 ? (
                <KotakStatus jenis="lebih" className="mt-3">
                  {kekurangan.map((teks, i) => (
                    <p key={i}>{teks}</p>
                  ))}
                  {rincian.kurangDibawa > 0 ? (
                    <p className="mt-1">
                      Karena itu jatah per hari {formatRupiah(pratinjau.jatahAwal)}, bukan {formatRupiah(rincian.jatahTanpaKurang)}.
                    </p>
                  ) : null}
                </KotakStatus>
              ) : null}
              {rincian.amplop.length > 0 ? (
                <ul className="garis-nota mt-3">
                  {rincian.amplop.map((a, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-4 py-3">
                      <span className="min-w-0 break-words">
                        Sisa {a.nama}
                        <span className={`block ${KETERANGAN}`}>
                          {a.keAmplop ? `Pindah ke amplop ${a.keAmplop}` : 'Masuk uang harian, amplopnya tidak ada lagi'}
                        </span>
                      </span>
                      <span className="angka shrink-0">{formatRupiah(a.dibawa)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null
        }
        galat={galat}
        menyimpan={menyimpan}
        labelSimpan="Tutup periode lama dan mulai"
        onSimpan={simpan}
        onUbah={() => pindah('nabung')}
      />
    );
  }

  if (apakahLangkahIsi(langkah)) {
    return (
      <FormPeriode
        atas={atas}
        alur={ALUR}
        pengantar="Tagihan dan amplop sudah disalin dari periode lalu. Ubah yang berbeda bulan ini."
        langkah={langkah}
        urutan={LANGKAH}
        onPindah={pindah}
        bolehSampai={batas}
        galat={galatLangkah[langkah]}
        isi={isi}
        setIsi={setIsi}
        pratinjau={pratinjau}
        minMulai={periode.gajianBerikutnya}
        labelCek="Cek rinciannya"
      />
    );
  }

  return (
    <KerangkaWizard
      atas={atas}
      alur={ALUR}
      urutan={LANGKAH}
      aktif="sisa"
      label={labelLangkah}
      onPindah={pindah}
      bolehSampai={batas}
      judul="Sisa uang periode ini"
      pengantar={`Periode ${formatTanggal(periode.mulai, d.hariIni)} sampai ${formatTanggal(ringkasan.akhir, d.hariIni)} sudah selesai.`}
      sisi={
        <BilahLangkah
          status={
            galatSisa ? (
              <p className="leading-snug font-semibold">{galatSisa}</p>
            ) : (
              <p className="leading-snug text-redup">Belum ada yang disimpan sampai langkah terakhir.</p>
            )
          }
          labelLanjut="Lanjut"
          bisaLanjut={galatSisa === null}
          onLanjut={() => pindah('uang')}
        />
      }
    >
      {kekurangan.length > 0 ? (
        <KotakStatus jenis="lebih" className="mt-6">
          {kekurangan.map((teks, i) => (
            <p key={i}>{teks}</p>
          ))}
        </KotakStatus>
      ) : null}
      {sisaPositif.length === 0 ? (
        <p className="mt-6">Tidak ada sisa uang harian atau amplop. Lanjut atur uang gajian yang baru.</p>
      ) : (
        <>
          <p className="mt-6">
            Berapa yang mau dicelengin? Sisa uang harian yang tidak dicelengin masuk uang harian periode baru. Sisa amplop pindah ke
            amplop yang sama, jadi tidak ada yang hilang.
          </p>
          <ul className="garis-nota mt-4">
            {sisaPositif.map((s) => (
              <li key={s.kunci} className="py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 font-semibold break-words">{s.nama}</span>
                  <span className="angka shrink-0">sisa {formatRupiah(s.sisa)}</span>
                </div>
                <div className="mt-2 lg:max-w-[24rem]">
                  <InputRupiah
                    id={`celengin-${s.kunci}`}
                    label={`Dicelengin dari ${s.nama.toLowerCase()}`}
                    nilai={s.nilai}
                    onUbah={s.ubah}
                    keterangan={
                      (s.nilai ?? 0) <= s.sisa
                        ? `${s.tujuan}: ${formatRupiah(s.sisa - (s.nilai ?? 0))}`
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
    </KerangkaWizard>
  );
}
