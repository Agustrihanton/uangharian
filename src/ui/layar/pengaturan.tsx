'use client';

import { useId, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { akhirPeriode, apakahJam } from '@/lib/anggaran';
import {
  buatTeksBackup,
  eksporBackup,
  hapusSemuaData,
  imporBackup,
  parseBackup,
  tandaiBackupSelesai,
  UKURAN_MAKS_BACKUP,
  type FileBackup,
} from '@/lib/db';
import { buatIcsTutupHari, NAMA_FILE_ICS } from '@/lib/pengingat/ics';
import { umumkanPerubahan, useData } from '../data/penyedia-data';
import { usePenyimpanan } from '../data/penyimpanan';
import { useSamar } from '../data/samar';
import { URL_DUKUNGAN } from '../dukungan';
import { formatTanggal, hashUntuk } from '../format';
import { INPUT, JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM_LEBAR, KOTAK_GALAT, KOTAK_INFO, LABEL, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
import { Ilustrasi, type NamaIlustrasi } from '../komponen/ilustrasi';
import { formatUkuran, hampirPenuh } from '../penyimpanan';
import { VERSI_APLIKASI } from '../versi';
import { AturMetodeBayar } from './atur-metode-bayar';
import { TautanKembali } from './keadaan';

/** Uid acara kalender tetap, supaya mengimpor ulang dengan jam baru memperbarui acara, bukan menggandakan. */
const UID_PENGINGAT = 'tutup-hari@jatah-harian';

function unduhFile(teks: string, namaFile: string, tipe: string): void {
  const url = URL.createObjectURL(new Blob([teks], { type: tipe }));
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
}

/**
 * Di HP, bagikan lewat menu share (andal juga di iPhone yang memasang aplikasi ke layar utama, tempat
 * unduhan blob sering gagal diam-diam). Di komputer, atau bila share ditolak browser, unduh biasa.
 */
async function simpanFileBackup(teks: string, namaFile: string): Promise<'dibagikan' | 'diunduh' | 'batal'> {
  const layarSentuh = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  if (layarSentuh && typeof navigator.canShare === 'function') {
    const file = new File([teks], namaFile, { type: 'application/json' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: namaFile });
        return 'dibagikan';
      } catch (galat) {
        if (galat instanceof DOMException && galat.name === 'AbortError') return 'batal';
        // NotAllowedError dan sejenisnya: lanjut ke unduhan biasa.
      }
    }
  }
  unduhFile(teks, namaFile, 'application/json');
  return 'diunduh';
}

type Pesan = { jenis: 'info' | 'galat'; teks: string } | null;

function KotakPesan({ pesan }: { pesan: Pesan }) {
  if (!pesan) return null;
  return (
    <p role={pesan.jenis === 'galat' ? 'alert' : 'status'} className={`mt-3 ${pesan.jenis === 'galat' ? KOTAK_GALAT : KOTAK_INFO}`}>
      {pesan.teks}
    </p>
  );
}

/**
 * Satu topik di layar Atur: kartu dengan ilustrasi kecil di samping judul. `lipat` untuk topik yang jarang
 * dipakai (pulihkan, pengingat, hapus semua): kartunya tertutup sampai judulnya ditekan, supaya layar Atur
 * tidak panjang. `bukaAwal` membukanya sejak awal; sesudah itu pengguna yang mengatur, jadi pesan hasil
 * di dalamnya tidak ikut tertutup saat data berubah.
 */
function Bagian({
  id,
  judul,
  ilustrasi,
  children,
  lipat = false,
  bukaAwal = false,
  ringkasan,
}: {
  id: string;
  judul: string;
  ilustrasi: NamaIlustrasi;
  children: ReactNode;
  lipat?: boolean;
  bukaAwal?: boolean;
  /** Satu baris kecil di bawah judul selama kartu tertutup, misalnya jam pengingat sekarang. */
  ringkasan?: string;
}) {
  const [buka, setBuka] = useState(bukaAwal);
  const kartu = 'kartu mt-4 rounded-3xl p-4 first:mt-0 min-[400px]:p-5';
  if (!lipat) {
    return (
      <section className={kartu} aria-labelledby={id}>
        <h2 id={id} className={`${JUDUL_BAGIAN} flex items-center gap-2`}>
          <Ilustrasi nama={ilustrasi} ukuran={32} />
          {judul}
        </h2>
        {children}
      </section>
    );
  }
  return (
    <section className={kartu} aria-labelledby={id}>
      <details className="group/bagian" open={buka} onToggle={(e) => setBuka(e.currentTarget.open)}>
        {/* Margin negatif: seluruh kepala kartu jadi area tekan, bukan hanya teks judulnya. */}
        <summary className="transisi-tekan -m-4 flex min-h-12 list-none items-center gap-2 rounded-3xl p-4 hover:bg-sorot active:bg-sorot min-[400px]:-m-5 min-[400px]:p-5 [&::-webkit-details-marker]:hidden">
          <Ilustrasi nama={ilustrasi} ukuran={32} />
          <span className="min-w-0 flex-1">
            <h2 id={id} className={JUDUL_BAGIAN}>
              {judul}
            </h2>
            {ringkasan ? <span className={`block group-open/bagian:hidden ${KETERANGAN}`}>{ringkasan}</span> : null}
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="transisi-putar size-5 shrink-0 text-redup group-open/bagian:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <div className="pt-4 min-[400px]:pt-5">{children}</div>
      </details>
    </section>
  );
}

export function LayarPengaturan({ adaPeriode }: { adaPeriode: boolean }) {
  const d = useData();
  const id = useId();
  const [pesanBackup, setPesanBackup] = useState<Pesan>(null);
  const [pesanImpor, setPesanImpor] = useState<Pesan>(null);
  const [calonImpor, setCalonImpor] = useState<{ teks: string; isi: FileBackup; namaFile: string } | null>(null);
  const [pesanJam, setPesanJam] = useState<Pesan>(null);
  const [jam, setJam] = useState(d.pengaturan.jamPengingat);
  const [tanyaHapus, setTanyaHapus] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const { samar, ubahSamar } = useSamar();
  const [sibukSamar, setSibukSamar] = useState(false);
  const [pesanSamar, setPesanSamar] = useState<Pesan>(null);
  const adaData = d.data.periode.length > 0;
  const ruang = usePenyimpanan();
  const isi = useMemo(
    () => ({
      periode: d.data.periode.length,
      catatan: d.data.transaksi.filter((t) => !t.dihapusPada && (t.jenis === 'pengeluaran' || t.jenis === 'uang-masuk')).length,
      // Ukuran file yang dibuat tombol Simpan file backup (UTF-8), supaya terlihat seberapa kecil datanya.
      ukuranBackup: new Blob([buatTeksBackup(d.data, d.pengaturan, '')]).size,
    }),
    [d.data, d.pengaturan],
  );

  async function gantiSamar(nilai: boolean) {
    setSibukSamar(true);
    setPesanSamar(null);
    try {
      await ubahSamar(nilai);
    } catch {
      setPesanSamar({ jenis: 'galat', teks: 'Pilihan belum tersimpan. Coba sekali lagi.' });
    } finally {
      setSibukSamar(false);
    }
  }

  async function ekspor() {
    setSibuk(true);
    try {
      const { teks, namaFile } = await eksporBackup(new Date().toISOString(), d.hariIni);
      const hasil = await simpanFileBackup(teks, namaFile);
      if (hasil === 'batal') {
        setPesanBackup({ jenis: 'info', teks: 'Backup dibatalkan. Belum ada file yang disimpan.' });
        return;
      }
      await tandaiBackupSelesai(d.hariIni);
      await d.muatUlang();
      setPesanBackup({
        jenis: 'info',
        teks:
          hasil === 'dibagikan'
            ? `File ${namaFile} sudah dibagikan. Pastikan tersimpan di Google Drive, WhatsApp ke diri sendiri, atau laptop.`
            : `File ${namaFile} sudah diunduh. Simpan juga di Google Drive, WhatsApp ke diri sendiri, atau laptop.`,
      });
    } catch {
      setPesanBackup({ jenis: 'galat', teks: 'File backup belum bisa dibuat. Coba sekali lagi.' });
    } finally {
      setSibuk(false);
    }
  }

  async function pilihFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    setCalonImpor(null);
    setPesanImpor(null);
    if (!file) return;
    if (file.size > UKURAN_MAKS_BACKUP) {
      setPesanImpor({ jenis: 'galat', teks: 'File ini terlalu besar untuk file backup Uang Harian.' });
      return;
    }
    let teks: string;
    try {
      teks = await file.text();
    } catch {
      setPesanImpor({ jenis: 'galat', teks: 'File tidak bisa dibaca.' });
      return;
    }
    const hasil = parseBackup(teks);
    if (!hasil.ok) {
      setPesanImpor({ jenis: 'galat', teks: hasil.pesan });
      return;
    }
    setCalonImpor({ teks, isi: hasil.nilai, namaFile: file.name });
  }

  async function impor() {
    if (!calonImpor) return;
    setSibuk(true);
    try {
      const hasil = await imporBackup(calonImpor.teks);
      if (!hasil.ok) {
        setPesanImpor({ jenis: 'galat', teks: hasil.pesan });
        return;
      }
      setCalonImpor(null);
      umumkanPerubahan();
      // Pemulihan sudah tersimpan; gagal muat ulang tidak boleh dilaporkan sebagai pemulihan gagal.
      await d.muatUlang().catch(() => window.location.reload());
      setPesanImpor({
        jenis: 'info',
        teks: `Data dipulihkan: ${hasil.nilai.jumlahPeriode} periode dan ${hasil.nilai.jumlahTransaksi} catatan.`,
      });
    } catch {
      setPesanImpor({ jenis: 'galat', teks: 'Pemulihan gagal. Data lama di HP ini tidak berubah.' });
    } finally {
      setSibuk(false);
    }
  }

  async function simpanJam(nilai: string) {
    setJam(nilai);
    setPesanJam(null);
    if (!apakahJam(nilai)) return;
    try {
      await d.ubahAtur({ jamPengingat: nilai });
    } catch {
      setPesanJam({ jenis: 'galat', teks: 'Jam belum tersimpan.' });
    }
  }

  function unduhPengingat() {
    const hasil = buatIcsTutupHari({ mulai: d.hariIni, jam, uid: UID_PENGINGAT, dibuatPada: new Date().toISOString() });
    if (!hasil.ok) {
      setPesanJam({ jenis: 'galat', teks: hasil.pesan });
      return;
    }
    unduhFile(hasil.nilai, NAMA_FILE_ICS, 'text/calendar');
    setPesanJam({ jenis: 'info', teks: `File ${NAMA_FILE_ICS} sudah diunduh. Buka filenya untuk menambahkan ke kalender.` });
  }

  async function hapusSemua() {
    setSibuk(true);
    try {
      await hapusSemuaData();
    } catch {
      setSibuk(false);
      setTanyaHapus(false);
      setPesanBackup({ jenis: 'galat', teks: 'Data belum terhapus. Coba sekali lagi.' });
      return;
    }
    umumkanPerubahan();
    try {
      // Pengaturan ikut terhapus; catat ulang tanggal mulai pakai supaya pengingat backup tetap jalan.
      await d.ubahAtur({ mulaiPakai: d.hariIni });
      await d.muatUlang();
      window.location.replace(hashUntuk('hari-ini'));
    } catch {
      // Data sudah terhapus; muat ulang halaman supaya layar tidak menampilkan data lama.
      window.location.replace('/app/');
    }
  }

  const transaksiAktifImpor = calonImpor ? calonImpor.isi.transaksi.filter((t) => !t.dihapusPada).length : 0;

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:pt-10 lg:pb-16`}>
      {adaPeriode ? null : <TautanKembali />}
      <h1 className={`${JUDUL_LAYAR} ${adaPeriode ? '' : 'mt-2'}`}>Atur</h1>

      {/* Di komputer: data dan backup di kiri, pengingat dan hapus di kanan. */}
      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div>
          {d.periode ? (
            <Bagian id={`${id}-periode`} judul="Periode ini" ilustrasi="kalender">
              <p className={`mt-2 ${KETERANGAN}`}>
                {formatTanggal(d.periode.mulai, d.hariIni)} sampai {formatTanggal(akhirPeriode(d.periode), d.hariIni)}. Salah isi
                uang masuk, tanggal, tagihan, atau amplop? Ubah tanpa menghapus catatan belanja.
              </p>
              <a href={hashUntuk('ubah-periode')} className={`${TOMBOL_KEDUA} mt-3 w-full`}>
                Ubah periode ini
              </a>
            </Bagian>
          ) : null}

          <Bagian id={`${id}-metode`} judul="Metode bayar" ilustrasi="kantong-uang">
            <AturMetodeBayar />
          </Bagian>

          <Bagian id={`${id}-penyimpanan`} judul="Penyimpanan" ilustrasi="hp">
            <p className={`mt-2 ${KETERANGAN}`}>
              Semua catatan tersimpan di HP ini, termasuk periode yang sudah ditutup. Tidak ada catatan yang terhapus otomatis.
            </p>
            <dl className="garis-nota mt-2">
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt>Catatan tersimpan</dt>
                <dd className="angka text-right font-semibold">
                  {isi.periode} periode, {isi.catatan} catatan
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 py-2.5">
                <dt>Ukuran file backup</dt>
                <dd className="angka shrink-0 font-semibold">{formatUkuran(isi.ukuranBackup)}</dd>
              </div>
              {ruang ? (
                <div className="flex items-baseline justify-between gap-3 py-2.5">
                  <dt className="min-w-0">
                    Ruang browser terpakai
                    <span className={`block ${KETERANGAN}`}>Termasuk file aplikasi untuk dipakai offline</span>
                  </dt>
                  <dd className="angka shrink-0 text-right font-semibold">
                    {formatUkuran(ruang.dipakai)}
                    <span className={`block font-normal ${KETERANGAN}`}>dari {formatUkuran(ruang.kuota)}</span>
                  </dd>
                </div>
              ) : null}
            </dl>
            {hampirPenuh(ruang) ? (
              <p role="status" className={`mt-3 ${KOTAK_INFO}`}>
                <strong>Memori HP hampir penuh.</strong> Catatan baru bisa gagal tersimpan dan browser bisa membersihkan data
                aplikasi. Simpan file backup di bawah, lalu kosongkan memori HP, misalnya foto, video, atau aplikasi yang jarang
                dipakai.
              </p>
            ) : null}
            {d.periode ? (
              <a href={hashUntuk('catatan')} className={`${TOMBOL_TEKS} mt-2 -ml-1`}>
                Lihat catatan periode ini dan sebelumnya
              </a>
            ) : null}
          </Bagian>

          <Bagian id={`${id}-backup`} judul="Backup catatan" ilustrasi="map">
            <p className={`mt-2 ${KETERANGAN}`}>
              {d.pengaturan.backupTerakhir
                ? `Backup terakhir ${formatTanggal(d.pengaturan.backupTerakhir, d.hariIni)}.`
                : 'Belum pernah backup.'}{' '}
              Catatan hanya ada di HP ini. Isi file backup tidak dikunci, jadi simpan di tempat pribadi, jangan di grup WhatsApp.
              {d.persisten ? null : ' Browser belum menjamin catatan tidak terhapus saat memori HP penuh, jadi backup rutin.'}
            </p>
            <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={ekspor} disabled={sibuk || !adaData}>
              Simpan file backup
            </button>
            {!adaData ? <p className={`mt-1 ${KETERANGAN}`}>Belum ada catatan untuk di-backup.</p> : null}
            <KotakPesan pesan={pesanBackup} />
          </Bagian>

          {/* Tanpa data, orang datang ke sini justru untuk memulihkan (tautan di layar pertama), jadi langsung terbuka. */}
          <Bagian id={`${id}-pulihkan`} judul="Pulihkan dari file backup" ilustrasi="map-terbuka" lipat bukaAwal={!adaData}>
            <p className={KETERANGAN}>
              Pilih file uang-harian-backup (atau jatah-harian-backup untuk file lama). Isinya dicek dulu sebelum apa pun diganti.
            </p>
            <input
              id={`${id}-file`}
              type="file"
              accept=".json,application/json,text/plain,application/octet-stream"
              className="pemilih-file sr-only"
              onChange={(e) => void pilihFile(e)}
            />
            <label htmlFor={`${id}-file`} className={`${TOMBOL_KEDUA} mt-3 w-full`}>
              Pilih file backup
            </label>
            {calonImpor ? (
              <div className="mt-3 rounded-2xl border border-garis-kuat p-4">
                <p className="font-semibold break-words">{calonImpor.namaFile}</p>
                <p className={KETERANGAN}>
                  {calonImpor.isi.diekspor ? `Dibuat ${formatTanggal(calonImpor.isi.diekspor.slice(0, 10), d.hariIni)}. ` : ''}
                  Berisi {calonImpor.isi.periode.length} periode dan {transaksiAktifImpor} catatan.
                </p>
                <p className="mt-3">
                  {adaData
                    ? 'Semua data di HP ini akan diganti dengan isi file ini.'
                    : 'Isi file ini akan dipakai di HP ini.'}
                </p>
                <div className="mt-3 grid gap-2">
                  <button type="button" className={TOMBOL_UTAMA} onClick={impor} disabled={sibuk}>
                    {adaData ? 'Ganti semua data di HP ini' : 'Pulihkan'}
                  </button>
                  <button type="button" className={TOMBOL_KEDUA} onClick={() => setCalonImpor(null)} disabled={sibuk}>
                    Batal
                  </button>
                </div>
              </div>
            ) : null}
            <KotakPesan pesan={pesanImpor} />
          </Bagian>
        </div>

        <div className="mt-4 lg:mt-0">
          <Bagian id={`${id}-samar`} judul="Sembunyikan angka" ilustrasi="monyet">
            <label className="mt-2 flex min-h-12 items-center gap-3">
              <input
                type="checkbox"
                checked={samar}
                disabled={sibukSamar}
                onChange={(e) => void gantiSamar(e.target.checked)}
                className="size-6 shrink-0 accent-[var(--aksen)]"
              />
              <span>Samarkan saldo dan jatah jadi Rp •••</span>
            </label>
            <p className={`mt-1 ${KETERANGAN}`}>
              Untuk membuka aplikasi di depan orang lain. Berlaku di Hari ini, Amplop, Celengan, Tutup hari, dan saldo saat
              mencatat belanja. Angka yang sedang diketik tetap terlihat. Bisa juga lewat tombol mata di atas layar.
            </p>
            <KotakPesan pesan={pesanSamar} />
          </Bagian>

          <Bagian id={`${id}-pengingat`} judul="Pengingat tutup hari" ilustrasi="weker" lipat ringkasan={apakahJam(jam) ? `Jam ${jam}` : undefined}>
            <p className={KETERANGAN}>
              Aplikasi ini tidak bisa mengirim notifikasi, jadi pasang acara harian di kalender HP. Mulai jam ini juga,
              aplikasi menanyakan tutup hari saat dibuka.
            </p>
            <div className="mt-3 max-w-[12rem]">
              <label htmlFor={`${id}-jam`} className={LABEL}>
                Jam pengingat
              </label>
              <input id={`${id}-jam`} type="time" value={jam} onChange={(e) => void simpanJam(e.target.value)} className={INPUT} />
            </div>
            <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={unduhPengingat} disabled={!apakahJam(jam)}>
              Unduh file pengingat kalender
            </button>
            <KotakPesan pesan={pesanJam} />
            <details className="group mt-3 rounded-2xl bg-catatan px-4">
              <summary className="flex min-h-12 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                Cara memasang
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <ol className="list-decimal space-y-1 pb-3 pl-5">
                <li>Unduh filenya, lalu buka dari notifikasi unduhan atau aplikasi File.</li>
                <li>Pilih aplikasi kalender (Google Kalender, Samsung Kalender, atau Kalender di iPhone), lalu simpan.</li>
                <li>Bila HP tidak menawarkan kalender, buka calendar.google.com di komputer: Setelan, Impor, lalu pilih file ini.</li>
              </ol>
              <p className={`pb-3 ${KETERANGAN}`}>
                Ganti jam lalu unduh dan buka lagi untuk memperbarui acara yang sama. Langkahnya bisa sedikit berbeda di tiap HP.
              </p>
            </details>
          </Bagian>

          <Bagian id={`${id}-dukung`} judul="Traktir cendol" ilustrasi="kado">
            <p className={`mt-1 ${KETERANGAN}`}>
              Uang Harian gratis dan tanpa iklan. Kalau bermanfaat, boleh traktir cendol untuk pembuatnya lewat Trakteer.
            </p>
            <a href={URL_DUKUNGAN} target="_blank" rel="noopener noreferrer" className={`${TOMBOL_KEDUA} mt-3 w-full`}>
              Traktir cendol di Trakteer
            </a>
          </Bagian>

          <Bagian id={`${id}-hapus`} judul="Hapus semua data" ilustrasi="tempat-sampah" lipat>
            {tanyaHapus ? (
              <div className="rounded-2xl border-2 border-tinta p-4">
                <p className="font-semibold">Hapus semua periode, catatan, dan celengan di HP ini?</p>
                <p className="mt-1">Ini tidak bisa dibatalkan. Simpan file backup dulu bila masih perlu.</p>
                <div className="mt-3 grid gap-2">
                  <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaHapus(false)} disabled={sibuk}>
                    Batal
                  </button>
                  <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={hapusSemua} disabled={sibuk}>
                    Ya, hapus semuanya
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className={KETERANGAN}>Untuk mulai dari nol atau sebelum memberikan HP ke orang lain.</p>
                <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={() => setTanyaHapus(true)} disabled={!adaData}>
                  Hapus semua data
                </button>
              </>
            )}
          </Bagian>

          <nav aria-label="Tentang aplikasi" className="mt-8 flex flex-wrap gap-x-6">
            <a href="/" className={TOMBOL_TEKS}>
              Tentang Uang Harian
            </a>
            <a href="/privasi/" className={TOMBOL_TEKS}>
              Kebijakan privasi
            </a>
          </nav>
          <p className={`mt-2 ${KETERANGAN}`}>Uang Harian versi {VERSI_APLIKASI}</p>
        </div>
      </div>
    </main>
  );
}
