'use client';

// Layar Coretan (beta, BRIEF P25): hitung-hitungan belanja di luar uang rumah. `#coretan` berisi daftar,
// `#coretan/<id>` membuka satu coretan, jadi tombol kembali HP menutup coretan dan kembali ke daftar.
// Isian tersimpan otomatis di database coretan sendiri; data utama tidak disentuh.
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { formatRupiah, tambahHari, type Tanggal } from '@/lib/anggaran';
import {
  BARIS_MAKS_CORETAN,
  TEKS_MAKS_CORETAN,
  barisBaru,
  barisTerhitung,
  coretanBaru,
  coretanKosong,
  hitungCoretan,
  jumlahMaks,
  subtotalBaris,
  ubahHarga,
  ubahJumlah,
  type BarisCoretan,
  type Coretan,
} from '@/lib/coretan';
import { tautanWhatsApp, teksCoretan } from '../bagikan';
import { buangCoretan, muatCoretan, simpanAtauBuang, useCoretan } from '../data/coretan';
import { useData } from '../data/penyedia-data';
import { buatId, buatMeta } from '../data/waktu';
import { formatTanggal, labelTanggalDekat } from '../format';
import {
  INPUT,
  JUDUL_BAGIAN,
  JUDUL_LAYAR,
  KETERANGAN,
  KOLOM,
  KOLOM_LEBAR,
  KOTAK_GALAT,
  LABEL,
  TOMBOL_KEDUA,
  TOMBOL_TEKS,
  TOMBOL_UTAMA,
} from '../komponen/gaya';
import { IkonWhatsApp } from '../komponen/ikon-whatsapp';
import { Ilustrasi } from '../komponen/ilustrasi';
import { InputRupiah } from '../komponen/input-rupiah';
import { BarisTanggalLain, IkonKalender, LembarPilihan } from '../komponen/lembar-pilihan';
import { gantiLayar, useBagianHash } from '../navigasi';
import { TautanKembali } from './keadaan';

/** Jeda simpan otomatis sesudah berhenti mengetik. */
const JEDA_SIMPAN = 400;

/** Tanggal coretan boleh mundur atau maju setahun: belanja yang baru sempat dirinci, atau rencana belanja nanti. */
const RENTANG_TANGGAL_HARI = 365;

const TOMBOL_JUMLAH =
  'transisi-tekan inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-catatan text-tinta hover:bg-sorot active:scale-[0.96] active:bg-sorot disabled:scale-100 disabled:opacity-40 disabled:hover:bg-catatan';

/**
 * `maxLength` tidak selalu ditegakkan keyboard Android selama kata masih disusun. Teks yang lebih panjang dari
 * batas baca record akan membuat coretan dilewati saat dimuat, jadi dipotong juga di sini.
 */
function potongTeks(teks: string): string {
  return teks.slice(0, TEKS_MAKS_CORETAN);
}

/** Enter sungguhan, bukan Enter untuk memilih kata saran keyboard (IME). */
function tekanEnter(e: KeyboardEvent): boolean {
  return e.key === 'Enter' && !e.nativeEvent.isComposing;
}

export function LabelBeta() {
  return <span className="rounded-full bg-catatan px-2 py-0.5 text-xs font-bold tracking-wide text-redup uppercase">Beta</span>;
}

export function LayarCoretan({ adaMenu }: { adaMenu: boolean }) {
  const d = useData();
  const keadaan = useCoretan();
  const bagian = useBagianHash();
  const [draf, setDraf] = useState<Coretan | null>(null);
  // Coretan dibuka dari daftar di sesi ini: menutupnya cukup mundur satu entri riwayat.
  const dariDaftar = useRef(false);

  const daftar = keadaan.tahap === 'siap' ? keadaan.daftar : [];
  const terbuka = bagian === null ? null : (daftar.find((c) => c.id === bagian) ?? (draf?.id === bagian ? draf : null));

  useEffect(() => {
    if (bagian === null) dariDaftar.current = false;
  }, [bagian]);

  // Tautan ke coretan yang sudah dihapus, atau coretan baru yang belum diisi lalu halaman dimuat ulang.
  useEffect(() => {
    if (bagian !== null && keadaan.tahap === 'siap' && !terbuka) gantiLayar('coretan');
  }, [bagian, keadaan.tahap, terbuka]);

  const tutup = useCallback(() => {
    // Draf yang sudah ditutup jangan terbuka lagi lewat tombol maju browser.
    setDraf(null);
    if (dariDaftar.current) {
      dariDaftar.current = false;
      window.history.back();
      return;
    }
    gantiLayar('coretan');
  }, []);

  function baru() {
    const c = coretanBaru(buatMeta(), d.hariIni);
    setDraf(c);
    dariDaftar.current = true;
    window.location.hash = `coretan/${c.id}`;
  }

  if (terbuka) return <EditorCoretan key={terbuka.id} awal={terbuka} hariIni={d.hariIni} onTutup={tutup} />;

  return (
    <main className={`${KOLOM_LEBAR} pt-6 pb-32 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12 lg:pt-10 lg:pb-16`}>
      <div>
        {adaMenu ? null : <TautanKembali />}
        <div className={`flex items-center gap-2 ${adaMenu ? '' : 'mt-2'}`}>
          <h1 className={JUDUL_LAYAR}>Coretan</h1>
          <LabelBeta />
        </div>
        <p className="mt-2">
          Corat-coret hitungan belanja di luar uang rumah, misalnya merinci belanja pasar barusan. Jatah, amplop, dan celengan
          tidak berubah.
        </p>
        <button type="button" className={`${TOMBOL_UTAMA} mt-5`} onClick={baru}>
          Coretan baru
        </button>
        <p className={`mt-2 ${KETERANGAN}`}>Tersimpan di HP ini sampai dihapus. Tidak ikut file backup.</p>
      </div>

      <section className="mt-10 lg:mt-0" aria-labelledby="judul-daftar-coretan">
        <h2 id="judul-daftar-coretan" className={JUDUL_BAGIAN}>
          Coretan tersimpan
        </h2>
        {keadaan.tahap === 'memuat' ? (
          <p role="status" className={`mt-2 ${KETERANGAN}`}>
            Membuka coretan…
          </p>
        ) : keadaan.tahap === 'galat' ? (
          <div role="alert" className={`mt-2 ${KOTAK_GALAT}`}>
            <p>Coretan belum bisa dibuka. Catatan belanja utama tidak terpengaruh.</p>
            <button type="button" className={`${TOMBOL_TEKS} mt-1`} onClick={() => void muatCoretan()}>
              Coba lagi
            </button>
          </div>
        ) : daftar.length === 0 ? (
          <div className="mt-3 flex items-center gap-3 rounded-2xl bg-catatan px-4 py-3">
            <Ilustrasi nama="nota" ukuran={40} />
            <p className="text-redup">Belum ada coretan.</p>
          </div>
        ) : (
          <ul className="garis-nota mt-2">
            {daftar.map((c) => {
              const h = hitungCoretan(c);
              return (
                <li key={c.id}>
                  <a
                    href={`#coretan/${c.id}`}
                    onClick={() => {
                      dariDaftar.current = true;
                    }}
                    className="transisi-tekan -mx-2 flex min-h-14 items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-sorot"
                  >
                    <span className="min-w-0">
                      <span className="block break-words">{c.judul.trim() || 'Coretan tanpa judul'}</span>
                      <span className="block text-sm text-redup">
                        {formatTanggal(c.tanggal, d.hariIni)}, {h.banyakBarang} barang
                      </span>
                    </span>
                    <span className="angka shrink-0 font-semibold">{formatRupiah(h.total)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

function EditorCoretan({ awal, hariIni, onTutup }: { awal: Coretan; hariIni: Tanggal; onTutup: () => void }) {
  const id = useId();
  const [c, setC] = useState(awal);
  const [galat, setGalat] = useState<string | null>(null);
  const [tanyaHapus, setTanyaHapus] = useState(false);
  const [menghapus, setMenghapus] = useState(false);
  const [fokus, setFokus] = useState<string | null>(null);
  const [pilihTanggal, setPilihTanggal] = useState(false);
  const tertunda = useRef<Coretan | null>(null);
  const jeda = useRef<number | undefined>(undefined);

  const simpanSekarang = useCallback(() => {
    window.clearTimeout(jeda.current);
    const isi = tertunda.current;
    tertunda.current = null;
    if (!isi) return;
    simpanAtauBuang(isi).then(
      () => setGalat(null),
      () => setGalat('Coretan belum tersimpan di HP ini. Coba ubah isinya sekali lagi.'),
    );
  }, []);

  // Simpan segera saat coretan ditutup, layar berganti, atau aplikasi disembunyikan.
  useEffect(() => {
    window.scrollTo(0, 0);
    const saatTersembunyi = () => {
      if (document.visibilityState === 'hidden') simpanSekarang();
    };
    document.addEventListener('visibilitychange', saatTersembunyi);
    window.addEventListener('pagehide', simpanSekarang);
    return () => {
      document.removeEventListener('visibilitychange', saatTersembunyi);
      window.removeEventListener('pagehide', simpanSekarang);
      simpanSekarang();
    };
  }, [simpanSekarang]);

  useEffect(() => {
    if (!fokus) return;
    document.getElementById(fokus)?.focus();
    setFokus(null);
  }, [fokus]);

  function ubah(perubahan: (lama: Coretan) => Coretan) {
    const baru = { ...perubahan(c), diubahPada: new Date().toISOString() };
    setC(baru);
    tertunda.current = baru;
    window.clearTimeout(jeda.current);
    jeda.current = window.setTimeout(simpanSekarang, JEDA_SIMPAN);
  }

  function ubahBaris(barisId: string, perubahan: (b: BarisCoretan) => BarisCoretan) {
    ubah((lama) => ({ ...lama, baris: lama.baris.map((b) => (b.id === barisId ? perubahan(b) : b)) }));
  }

  const idNama = (b: BarisCoretan) => `${id}-nama-${b.id}`;
  const idHarga = (b: BarisCoretan) => `${id}-harga-${b.id}`;
  const penuh = c.baris.length >= BARIS_MAKS_CORETAN;

  function tambahBaris() {
    if (penuh) return;
    const b = barisBaru(buatId());
    ubah((lama) => ({ ...lama, baris: [...lama.baris, b] }));
    setFokus(idNama(b));
  }

  function hapusBaris(i: number) {
    if (c.baris.length === 1) {
      const b = barisBaru(buatId());
      ubah((lama) => ({ ...lama, baris: [b] }));
      setFokus(idNama(b));
      return;
    }
    const sisa = c.baris.filter((_, j) => j !== i);
    ubah((lama) => ({ ...lama, baris: sisa }));
    setFokus(idNama(sisa[Math.min(i, sisa.length - 1)]!));
  }

  // Enter di nama pindah ke harga; Enter di harga pindah ke barang berikutnya, atau menambah barang baru.
  function enterNama(e: KeyboardEvent, b: BarisCoretan) {
    if (!tekanEnter(e)) return;
    e.preventDefault();
    setFokus(idHarga(b));
  }

  function enterHarga(e: KeyboardEvent, i: number) {
    if (!tekanEnter(e)) return;
    e.preventDefault();
    const berikut = c.baris[i + 1];
    if (berikut) setFokus(idNama(berikut));
    else tambahBaris();
  }

  async function hapus() {
    // Batalkan simpan otomatis yang tertunda supaya coretan tidak tersimpan lagi sesudah dihapus.
    window.clearTimeout(jeda.current);
    tertunda.current = null;
    setMenghapus(true);
    try {
      await buangCoretan(c.id);
    } catch {
      setMenghapus(false);
      setGalat('Coretan belum terhapus. Coba sekali lagi.');
      return;
    }
    onTutup();
  }

  const tanggalCepat = [hariIni, tambahHari(hariIni, -1)];

  function gantiTanggal(t: Tanggal) {
    setPilihTanggal(false);
    if (t !== c.tanggal) ubah((lama) => ({ ...lama, tanggal: t }));
  }

  const h = hitungCoretan(c);
  const bisaKirim = barisTerhitung(c).length > 0;
  const kosong = coretanKosong(c);

  return (
    <main
      className={`${KOLOM_LEBAR} pt-4 pb-48 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-x-14 lg:pt-10 lg:pb-16`}
    >
      <div className="min-w-0 lg:max-w-[40rem]">
        <button type="button" onClick={onTutup} className={`${TOMBOL_TEKS} -ml-1`}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="mr-1 size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Daftar coretan
        </button>
        <p className="mt-2 flex items-center gap-2 font-semibold text-redup">
          Coretan <LabelBeta />
        </p>
        <h1 className={`${JUDUL_LAYAR} mt-1 break-words lg:text-[1.875rem]`}>{c.judul.trim() || 'Coretan baru'}</h1>
        <p className="mt-1 text-redup">Di luar uang rumah: jatah, amplop, dan celengan tidak berubah.</p>

        {/* Di layar lebar judul dan tanggal sebaris; di HP bertumpuk. */}
        <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem] sm:gap-3">
          <div>
            <label htmlFor={`${id}-judul`} className={LABEL}>
              Judul <span className="font-normal text-redup">(boleh kosong)</span>
            </label>
            <input
              id={`${id}-judul`}
              type="text"
              autoComplete="off"
              enterKeyHint="next"
              maxLength={TEKS_MAKS_CORETAN}
              placeholder="Misalnya Belanja pasar"
              value={c.judul}
              onChange={(e) => ubah((lama) => ({ ...lama, judul: potongTeks(e.target.value) }))}
              onKeyDown={(e) => {
                if (!tekanEnter(e) || !c.baris[0]) return;
                e.preventDefault();
                setFokus(idNama(c.baris[0]));
              }}
              className={INPUT}
            />
          </div>
          <div>
            <span id={`${id}-label-tanggal`} className={LABEL}>
              Tanggal
            </span>
            {/* Berbentuk kolom isian, tetapi membuka popup pilihan yang sama dengan Catat belanja. */}
            <button
              type="button"
              aria-haspopup="dialog"
              aria-labelledby={`${id}-label-tanggal ${id}-nilai-tanggal`}
              onClick={(e) => {
                // Safari tidak memfokus tombol saat diketuk; fokus di sini supaya kembali ke tombol ini saat popup ditutup.
                e.currentTarget.focus({ preventScroll: true });
                setPilihTanggal(true);
              }}
              className="transisi-tekan flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-garis-kuat bg-permukaan px-3 text-left text-base text-tinta hover:bg-sorot active:bg-sorot"
            >
              <span id={`${id}-nilai-tanggal`} className="min-w-0 truncate">
                {formatTanggal(c.tanggal, hariIni)}
              </span>
              <IkonKalender className="size-5 shrink-0 text-redup" />
            </button>
          </div>
        </div>

        <section className="mt-6" aria-labelledby={`${id}-rincian`}>
          <h2 id={`${id}-rincian`} className={JUDUL_BAGIAN}>
            Rincian
          </h2>
          <p className={KETERANGAN}>Nama barang, harga satuan, dan jumlahnya. Baris tanpa harga tidak ikut dihitung.</p>
          <ol className="garis-nota mt-1">
            {c.baris.map((b, i) => {
              const nomor = i + 1;
              const sebutan = b.nama.trim() || `barang ${nomor}`;
              const maks = jumlahMaks(b.harga);
              return (
                <li key={b.id} className="py-3">
                  <div className="flex items-center gap-2">
                    <label htmlFor={idNama(b)} className="sr-only">
                      Nama barang {nomor}
                    </label>
                    <input
                      id={idNama(b)}
                      type="text"
                      autoComplete="off"
                      enterKeyHint="next"
                      maxLength={TEKS_MAKS_CORETAN}
                      placeholder={`Barang ${nomor}`}
                      value={b.nama}
                      onChange={(e) => ubahBaris(b.id, (x) => ({ ...x, nama: potongTeks(e.target.value) }))}
                      onKeyDown={(e) => enterNama(e, b)}
                      className={`${INPUT} min-w-0 flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => hapusBaris(i)}
                      aria-label={`Hapus ${sebutan}`}
                      className="transisi-tekan -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-redup hover:bg-sorot hover:text-tinta active:bg-sorot"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="min-w-0 flex-1" onKeyDown={(e) => enterHarga(e, i)}>
                      <InputRupiah
                        id={idHarga(b)}
                        label={`Harga ${sebutan}`}
                        labelTersembunyi
                        nilai={b.harga}
                        onUbah={(nilai) => ubahBaris(b.id, (x) => ubahHarga(x, nilai))}
                      />
                    </div>
                    <div role="group" aria-label={`Jumlah ${sebutan}`} className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className={TOMBOL_JUMLAH}
                        aria-label="Kurangi"
                        disabled={b.jumlah <= 1}
                        onClick={() => ubahBaris(b.id, (x) => ubahJumlah(x, x.jumlah - 1))}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                          <path d="M6 12h12" />
                        </svg>
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label="Jumlah"
                        value={String(b.jumlah)}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const angka = Number(e.target.value.replace(/\D/g, '').slice(0, 3));
                          ubahBaris(b.id, (x) => ubahJumlah(x, angka || 1));
                        }}
                        className="angka block h-11 w-12 rounded-xl border-[1.5px] border-garis-kuat bg-permukaan text-center text-base font-bold text-tinta"
                      />
                      <button
                        type="button"
                        className={TOMBOL_JUMLAH}
                        aria-label="Tambah"
                        disabled={b.jumlah >= maks}
                        onClick={() => ubahBaris(b.id, (x) => ubahJumlah(x, x.jumlah + 1))}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                          <path d="M6 12h12M12 6v12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  {b.harga !== null && b.harga > 0 && b.jumlah > 1 ? (
                    <p className="angka mt-1.5 text-right text-sm text-redup">
                      {b.jumlah} × {formatRupiah(b.harga)} ={' '}
                      <span className="font-bold text-tinta">{formatRupiah(subtotalBaris(b))}</span>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <button type="button" className={`${TOMBOL_KEDUA} mt-1 w-full gap-2`} onClick={tambahBaris} disabled={penuh}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 12h12M12 6v12" />
            </svg>
            Tambah barang
          </button>
          {penuh ? <p className={`mt-1 ${KETERANGAN}`}>Paling banyak {BARIS_MAKS_CORETAN} barang dalam satu coretan.</p> : null}
        </section>

        <p className={`mt-6 ${KETERANGAN}`}>
          {kosong ? 'Coretan kosong tidak disimpan.' : 'Tersimpan otomatis di HP ini. Tidak ikut file backup.'}
        </p>
        {galat ? (
          <p role="alert" className={`mt-3 ${KOTAK_GALAT}`}>
            {galat}
          </p>
        ) : null}

        {tanyaHapus ? (
          <div className="mt-4 rounded-2xl border-2 border-tinta p-4">
            <p className="font-semibold">Hapus coretan ini?</p>
            <p className="mt-1">Hanya coretan ini yang hilang. Catatan belanja dan uang rumah tidak berubah.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaHapus(false)} disabled={menghapus}>
                Batal
              </button>
              <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={() => void hapus()} disabled={menghapus}>
                {menghapus ? 'Menghapus…' : 'Ya, hapus'}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className={`${TOMBOL_TEKS} mt-2`} onClick={() => setTanyaHapus(true)}>
            Hapus coretan ini
          </button>
        )}
      </div>

      <div className="lg:sticky lg:top-10">
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-tepi bg-permukaan pb-[env(safe-area-inset-bottom)] lg:static lg:kartu lg:rounded-3xl lg:pb-0">
          <div className={`${KOLOM} py-3 lg:max-w-none lg:p-5`}>
            <div aria-live="polite">
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-redup">Total{h.banyakBarang > 0 ? `, ${h.banyakBarang} barang` : ''}</span>
                <span className="angka text-[1.5rem] leading-tight font-extrabold">{formatRupiah(h.total)}</span>
              </p>
            </div>
            <div className="mt-2 flex gap-2">
              {bisaKirim ? (
                <a
                  href={tautanWhatsApp(teksCoretan(c, hariIni))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Kirim coretan ke WhatsApp"
                  className={`${TOMBOL_KEDUA} min-h-14 shrink-0 gap-2 px-4`}
                >
                  <IkonWhatsApp />
                  WhatsApp
                </a>
              ) : (
                <button type="button" disabled aria-label="Kirim coretan ke WhatsApp" className={`${TOMBOL_KEDUA} min-h-14 shrink-0 gap-2 px-4`}>
                  <IkonWhatsApp />
                  WhatsApp
                </button>
              )}
              <button type="button" className={`${TOMBOL_UTAMA} min-w-0 flex-1`} onClick={onTutup}>
                Selesai
              </button>
            </div>
          </div>
        </div>
      </div>

      {pilihTanggal ? (
        <LembarPilihan
          judul="Tanggal coretan"
          opsi={tanggalCepat.map((t) => ({ nilai: t, label: labelTanggalDekat(t, hariIni), keterangan: formatTanggal(t, hariIni) }))}
          dipilih={c.tanggal}
          onPilih={gantiTanggal}
          onTutup={() => setPilihTanggal(false)}
        >
          <BarisTanggalLain
            nilai={c.tanggal}
            terpilih={!tanggalCepat.includes(c.tanggal)}
            min={tambahHari(hariIni, -RENTANG_TANGGAL_HARI)}
            max={tambahHari(hariIni, RENTANG_TANGGAL_HARI)}
            hariIni={hariIni}
            onPilih={gantiTanggal}
          />
        </LembarPilihan>
      ) : null}
    </main>
  );
}
