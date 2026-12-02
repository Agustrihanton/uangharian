'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { akhirPeriode, apakahJam } from '@/lib/anggaran';
import {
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
import { useSamar } from '../data/samar';
import { formatTanggal, hashUntuk } from '../format';
import { INPUT, JUDUL_BAGIAN, JUDUL_LAYAR, KETERANGAN, KOLOM_LEBAR, KOTAK_GALAT, KOTAK_INFO, LABEL, TOMBOL_KEDUA, TOMBOL_TEKS, TOMBOL_UTAMA } from '../komponen/gaya';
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
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
        <div>
          {d.periode ? (
            <section className="mt-8" aria-labelledby={`${id}-periode`}>
              <h2 id={`${id}-periode`} className={JUDUL_BAGIAN}>
                Periode ini
              </h2>
              <p className={`mt-1 ${KETERANGAN}`}>
                {formatTanggal(d.periode.mulai, d.hariIni)} sampai {formatTanggal(akhirPeriode(d.periode), d.hariIni)}. Salah isi uang masuk,
                tanggal, tagihan, atau amplop? Ubah di sini tanpa menghapus catatan belanja.
              </p>
              <a href={hashUntuk('ubah-periode')} className={`${TOMBOL_KEDUA} mt-3 w-full`}>
                Ubah periode ini
              </a>
            </section>
          ) : null}

          <section className="mt-8" aria-labelledby={`${id}-backup`}>
            <h2 id={`${id}-backup`} className={JUDUL_BAGIAN}>
              Backup catatan
            </h2>
            <p className={`mt-1 ${KETERANGAN}`}>
              {d.pengaturan.backupTerakhir
                ? `Backup terakhir ${formatTanggal(d.pengaturan.backupTerakhir, d.hariIni)}.`
                : 'Belum pernah backup.'}{' '}
              Catatan hanya ada di HP ini; file backup menyelamatkannya kalau HP rusak atau ganti HP. Isinya semua catatan
              uang dan tidak dikunci, jadi simpan di tempat pribadi, jangan di grup WhatsApp.
            </p>
            <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={ekspor} disabled={sibuk || !adaData}>
              Simpan file backup
            </button>
            {!adaData ? <p className={`mt-1 ${KETERANGAN}`}>Belum ada catatan untuk di-backup.</p> : null}
            <KotakPesan pesan={pesanBackup} />
          </section>

          <section className="mt-10" aria-labelledby={`${id}-pulihkan`}>
            <h2 id={`${id}-pulihkan`} className={JUDUL_BAGIAN}>
              Pulihkan dari file backup
            </h2>
            <p className={`mt-1 ${KETERANGAN}`}>
              Pilih file yang namanya diawali uang-harian-backup (atau jatah-harian-backup untuk file lama). Isinya dicek dulu sebelum apa pun diganti.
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
          </section>

        </div>

        <div>
          <section className="mt-10 lg:mt-8" aria-labelledby={`${id}-samar`}>
            <h2 id={`${id}-samar`} className={JUDUL_BAGIAN}>
              Sembunyikan angka
            </h2>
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
          </section>

          <section className="mt-10" aria-labelledby={`${id}-pengingat`}>
            <h2 id={`${id}-pengingat`} className={JUDUL_BAGIAN}>
              Pengingat tutup hari
            </h2>
            <p className={`mt-1 ${KETERANGAN}`}>
              Aplikasi ini tidak bisa mengirim notifikasi. Sebagai gantinya, pasang acara harian di kalender HP. Mulai jam ini
              juga, aplikasi menanyakan tutup hari saat dibuka.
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
            <div className="kartu mt-4 rounded-2xl px-4 py-3">
              <p className="font-semibold">Cara memasang</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                <li>Unduh filenya, lalu buka dari notifikasi unduhan atau aplikasi File.</li>
                <li>Pilih aplikasi kalender (Google Kalender, Samsung Kalender, atau Kalender di iPhone), lalu simpan.</li>
                <li>Bila HP tidak menawarkan kalender, buka calendar.google.com di komputer: Setelan, Impor, lalu pilih file ini.</li>
              </ol>
              <p className={`mt-2 ${KETERANGAN}`}>
                Ganti jam lalu unduh dan buka lagi untuk memperbarui acara yang sama. Langkahnya bisa sedikit berbeda di tiap HP.
              </p>
            </div>
          </section>

          <section className="mt-10" aria-labelledby={`${id}-simpan`}>
            <h2 id={`${id}-simpan`} className={JUDUL_BAGIAN}>
              Penyimpanan
            </h2>
            <p className={`mt-1 ${KETERANGAN}`}>
              {d.persisten
                ? 'Browser sudah menjaga catatan ini supaya tidak terhapus otomatis.'
                : 'Browser belum menjamin catatan tidak terhapus saat memori HP penuh. Backup rutin supaya aman.'}
            </p>
          </section>

          <section className="mt-10" aria-labelledby={`${id}-hapus`}>
            <h2 id={`${id}-hapus`} className={JUDUL_BAGIAN}>
              Hapus semua data
            </h2>
            {tanyaHapus ? (
              <div className="mt-3 rounded-2xl border-2 border-tinta p-4">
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
                <p className={`mt-1 ${KETERANGAN}`}>Untuk mulai dari nol atau sebelum memberikan HP ke orang lain.</p>
                <button type="button" className={`${TOMBOL_KEDUA} mt-3 w-full`} onClick={() => setTanyaHapus(true)} disabled={!adaData}>
                  Hapus semua data
                </button>
              </>
            )}
          </section>

          <nav aria-label="Tentang aplikasi" className="mt-10 flex flex-wrap gap-x-6">
            <a href="/" className={TOMBOL_TEKS}>
              Tentang Uang Harian
            </a>
            <a href="/privasi/" className={TOMBOL_TEKS}>
              Kebijakan privasi
            </a>
          </nav>
        </div>
      </div>
    </main>
  );
}
