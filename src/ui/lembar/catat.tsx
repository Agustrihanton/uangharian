'use client';

import { useId, useMemo, useRef, useState, type RefObject } from 'react';
import {
  akhirPeriode,
  catatPengeluaran,
  formatRupiah,
  hitungJatahHari,
  hapusPengeluaran,
  METODE_TUNAI,
  metodeAktif,
  namaMetode,
  saldoAmplop,
  saldoCelengan,
  sesuaikanTutupHari,
  ubahPengeluaran,
  type Hasil,
  type Meta,
  type Periode,
  type Tanggal,
  type TransaksiPengeluaran,
} from '@/lib/anggaran';
import { formatTanggal, labelTanggalDekat, pilihanTanggalCatat } from '../format';
import { useData } from '../data/penyedia-data';
import { useSamar } from '../data/samar';
import { INPUT, KETERANGAN, KOTAK_GALAT, KOTAK_INFO, TOMBOL_KEDUA, TOMBOL_UTAMA } from '../komponen/gaya';
import { tanganiKeyboard } from '../komponen/keypad';
import { Ilustrasi } from '../komponen/ilustrasi';
import { IkonLebih } from '../komponen/kotak-status';
import { Lembar } from '../komponen/lembar';
import { PapanNominal } from '../komponen/papan-nominal';
import { PilihanChip, type OpsiPilihan } from '../komponen/pilihan';
import { PilihTanggal } from '../komponen/pilih-tanggal';
import { PilihanRingkas, type ButirRingkas } from '../komponen/pilihan-ringkas';
import { TombolSamar } from '../komponen/tombol-samar';
import { nominalDariTeks, tekanKeypad, teksDariNominal, type TombolKeypad } from '../keypad-nilai';
import { ilustrasiCatatan, kunciPos, posDariKunci, saranCatatan } from '../label';
import { useLayarPendek } from '../layar-pendek';

const GAGAL_SIMPAN = 'Catatan belum tersimpan. Coba sekali lagi.';

/** Panel pilihan yang bisa dibuka dari baris ringkas; hanya satu yang terbuka. */
type Panel = 'pos' | 'metode' | 'tanggal';

/**
 * Catat belanja baru, atau ubah/hapus catatan lama bila `ubahId` diisi. Tanggalnya bisa dipilih: hari ini,
 * kemarin, atau tanggal lain di periode lewat kalender, untuk belanja yang baru sempat dicatat belakangan.
 * `tanggal` adalah pilihan awal, misalnya dari lembar tutup hari untuk hari lalu yang terlupa; bawaannya hari ini.
 */
export function LembarCatat({
  periode,
  ubahId,
  tanggal,
  onTutup,
}: {
  periode: Periode;
  ubahId?: string;
  tanggal?: Tanggal;
  onTutup: () => void;
}) {
  const { rp } = useSamar();
  const d = useData();
  const lama = useMemo(
    () =>
      ubahId
        ? (d.data.transaksi.find((t): t is TransaksiPengeluaran => t.id === ubahId && t.jenis === 'pengeluaran') ?? null)
        : null,
    [d.data.transaksi, ubahId],
  );
  const [teks, setTeks] = useState(() => teksDariNominal(lama?.nominal ?? 0));
  const [pos, setPos] = useState(() => (lama ? kunciPos(lama.pos) : 'harian'));
  const [catatan, setCatatan] = useState(lama?.catatan ?? '');
  const [tanggalCatat, setTanggalCatat] = useState(() => lama?.tanggal ?? tanggal ?? d.hariIni);
  const [metode, setMetode] = useState(() => lama?.metodeBayar ?? METODE_TUNAI);
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [tanyaHapus, setTanyaHapus] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const dariSentuhan = useRef(false);
  const tombolPos = useRef<HTMLButtonElement>(null);
  const tombolMetode = useRef<HTMLButtonElement>(null);
  const tombolTanggal = useRef<HTMLButtonElement>(null);
  const idCatatan = useId();
  const idPanel = useId();
  // Di layar pendek label pindah ke placeholder, supaya baris Dari/Bayar/Tanggal tidak tertutup keypad.
  const pendek = useLayarPendek();

  const nominal = nominalDariTeks(teks);
  const hariLain = tanggalCatat !== d.hariIni;
  // Jatah dihitung tanpa catatan yang sedang diubah, supaya benar juga saat tanggalnya dipindah.
  const transaksiLain = useMemo(
    () => (lama ? d.data.transaksi.filter((t) => t.id !== lama.id) : d.data.transaksi),
    [d.data.transaksi, lama],
  );
  const jatahHari = useMemo(() => hitungJatahHari(periode, transaksiLain, tanggalCatat), [periode, transaksiLain, tanggalCatat]);
  /** Belanja uang harian catatan lama yang sudah terhitung di tanggal terpilih; 0 bila tanggalnya dipindah. */
  const lamaHarian = lama?.pos.jenis === 'harian' && lama.tanggal === tanggalCatat ? lama.nominal : 0;
  const tutupHariItu = jatahHari.ok ? jatahHari.nilai.tutupHari : null;
  const ditutup = tutupHariItu !== null;
  const [tanyaLebih, setTanyaLebih] = useState(false);

  /** Hasil mesin hitung untuk isian sekarang; dipakai saat simpan dan untuk pratinjau peringatan. */
  const buatHasil = (meta: Meta): Hasil<TransaksiPengeluaran> => {
    const isi = { nominal, pos: posDariKunci(pos), catatan, metodeBayar: metode };
    return lama
      ? ubahPengeluaran(d.data, lama.id, { ...isi, tanggal: tanggalCatat }, d.hariIni, meta.waktu)
      : catatPengeluaran(d.data, { ...isi, periodeId: periode.id, tanggal: tanggalCatat }, d.hariIni, meta);
  };

  /**
   * Hari yang sudah ditutup: belanja uang harian baru atau yang dinaikkan lebih dulu mengurangi celengin
   * hari itu (BRIEF P15), dihitung dengan `sesuaikanTutupHari` yang sama dengan saat simpan.
   */
  const peringatanDitutup = ((): string | null => {
    if (!tutupHariItu || pos !== 'harian') return null;
    if (lama && nominal <= lamaHarian) return null;
    const awal = `${hariLain ? 'Hari itu' : 'Hari ini'} sudah ditutup.`;
    const dicelengin = tutupHariItu.nominalDicelengin;
    const sebar = 'Belanja dari uang harian ini mengurangi jatah hari-hari berikutnya.';
    if (nominal <= 0) {
      return dicelengin > 0
        ? `${awal} Belanja dari uang harian lebih dulu mengurangi ${rp(dicelengin)} yang sudah dicelengin.`
        : `${awal} ${sebar}`;
    }
    const calon = buatHasil({ buatId: () => 'pratinjau', waktu: '' });
    const baru = calon.ok ? sesuaikanTutupHari(d.data, calon.nilai, '') : null;
    if (!baru) return `${awal} ${sebar}`;
    const lebih = nominal - lamaHarian - (dicelengin - baru.nominalDicelengin);
    return `${awal} Belanja ini lebih dulu mengurangi yang sudah dicelengin, ${rp(dicelengin)} jadi ${rp(
      baru.nominalDicelengin,
    )}.${lebih > 0 ? ` Sisanya ${rp(lebih)} mengurangi jatah hari-hari berikutnya.` : ''}`;
  })();

  /**
   * Akibat nominal yang sedang diketik pada sisa jatah hari itu, hanya untuk uang harian di hari yang
   * belum ditutup. Saat mengubah catatan, jatah dihitung tanpa catatan lamanya (`transaksiLain`).
   */
  const dampak = useMemo(() => {
    if (pos !== 'harian' || !jatahHari.ok || ditutup) return null;
    const j = jatahHari.nilai;
    const sisaSebelum = j.sisaJatah;
    const sisaHariBesok = j.sisaHari - 1;
    const saldoBesok = j.saldoAkhirHari - nominal;
    return {
      sisaSesudah: sisaSebelum - nominal,
      lebih: nominal - Math.max(sisaSebelum, 0),
      // Rumus yang sama dengan `hitungJatahHari`; hanya untuk hari ini, karena untuk hari lalu jatah
      // hari-hari sesudahnya sudah dipengaruhi catatan lain.
      jatahBesok: !hariLain && sisaHariBesok >= 1 ? Math.max(Math.floor(saldoBesok / sisaHariBesok), 0) : null,
    };
  }, [pos, jatahHari, ditutup, nominal, hariLain]);
  const lewatJatah = dampak !== null && nominal > 0 && dampak.sisaSesudah < 0;
  const hariItu = hariLain ? 'hari itu' : 'hari ini';

  const opsiPos = useMemo<OpsiPilihan<string>[]>(() => {
    const amplop = saldoAmplop(periode, d.data.transaksi);
    const celengan = saldoCelengan(d.data.periode, d.data.transaksi);
    return [
      { nilai: 'harian', label: 'Uang harian' },
      ...amplop.map((a) => ({
        nilai: `amplop:${a.amplopId}`,
        label: a.nama,
        keterangan: a.sisa > 0 ? `sisa ${rp(a.sisa)}` : 'sudah habis',
      })),
      {
        nilai: 'celengan',
        label: 'Celengan',
        keterangan: celengan.total > 0 ? `darurat, ada ${rp(celengan.total)}` : 'masih kosong',
      },
    ];
  }, [periode, d.data, rp]);

  /** Metode yang masih aktif, ditambah metode catatan lama bila sudah dihapus dari daftar supaya tetap terpilih. */
  const daftarMetode = d.pengaturan.metodeBayar;
  const metodeLama = lama?.metodeBayar;
  const opsiMetode = useMemo<OpsiPilihan<string>[]>(() => {
    const aktif = metodeAktif(daftarMetode).map((m) => ({ nilai: m.id, label: m.nama }));
    if (metodeLama && !aktif.some((m) => m.nilai === metodeLama)) {
      aktif.push({ nilai: metodeLama, label: namaMetode(daftarMetode, metodeLama) });
    }
    return aktif;
  }, [daftarMetode, metodeLama]);

  const opsiTanggal = useMemo(() => pilihanTanggalCatat(periode.mulai, akhirPeriode(periode), d.hariIni), [periode, d.hariIni]);

  const saran = useMemo(() => saranCatatan(d.data.transaksi), [d.data.transaksi]);

  const tekan = (t: TombolKeypad) => {
    setGalat(null);
    setTanyaLebih(false);
    setTeks((x) => tekanKeypad(x, t));
  };

  /**
   * Sesudah memilih lewat sentuhan atau mouse, panel menutup sendiri dan fokus kembali ke tombol ringkasnya
   * (keyboard fisik tetap bisa mengetik nominal). Lewat keyboard panel tetap terbuka, karena tombol panah
   * langsung mengganti pilihan radio.
   */
  const tutupPanelSesudahPilih = (tombol: RefObject<HTMLButtonElement | null>) => {
    if (!dariSentuhan.current) return;
    dariSentuhan.current = false;
    setPanel(null);
    tombol.current?.focus({ preventScroll: true });
  };

  const pilihPos = (kunci: string) => {
    setTanyaLebih(false);
    setPos(kunci);
    tutupPanelSesudahPilih(tombolPos);
  };

  const pilihMetode = (id: string) => {
    setMetode(id);
    tutupPanelSesudahPilih(tombolMetode);
  };

  const pilihTanggal = (t: string) => {
    setGalat(null);
    setTanggalCatat(t);
    setTanyaLebih(false);
    tutupPanelSesudahPilih(tombolTanggal);
  };

  async function simpan() {
    if (nominal <= 0 || menyimpan) return;
    // Melebihi sisa jatah: tanya sekali dulu. Sekaligus menahan salah ketik nol, misal 500.000 untuk 50.000.
    if (lewatJatah && !tanyaLebih) {
      setTanyaLebih(true);
      return;
    }
    const meta = d.meta();
    const hasil = buatHasil(meta);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    // Belanja untuk tutup hari terakhir mengurangi celengin hari itu; keduanya disimpan atomik.
    const tutupBaru = sesuaikanTutupHari(d.data, hasil.nilai, meta.waktu);
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: tutupBaru ? [hasil.nilai, tutupBaru] : [hasil.nilai] });
      onTutup();
    } catch {
      setGalat(GAGAL_SIMPAN);
      setMenyimpan(false);
    }
  }

  async function hapus() {
    if (!lama || menyimpan) return;
    const hasil = hapusPengeluaran(d.data, lama.id, d.meta().waktu);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }
    setMenyimpan(true);
    try {
      await d.simpan({ transaksi: [hasil.nilai] });
      onTutup();
    } catch {
      setGalat(GAGAL_SIMPAN);
      setMenyimpan(false);
    }
  }

  const butirRingkas: ButirRingkas<Panel>[] = [
    { kunci: 'pos', judul: 'Dari', nilai: opsiPos.find((o) => o.nilai === pos)?.label ?? 'Uang harian', idPanel: `${idPanel}-pos`, tombolRef: tombolPos },
  ];
  // Hanya muncul bila ada metode selain Tunai; selama itu lembar catat tetap seperti biasa.
  if (opsiMetode.length > 1) {
    butirRingkas.push({
      kunci: 'metode',
      judul: 'Bayar',
      nilai: opsiMetode.find((o) => o.nilai === metode)?.label ?? namaMetode(daftarMetode, metode),
      idPanel: `${idPanel}-metode`,
      tombolRef: tombolMetode,
    });
  }
  // Disembunyikan hanya di hari pertama periode, saat tidak ada tanggal lain yang bisa dipilih.
  if (opsiTanggal.min < opsiTanggal.max || tanggalCatat !== d.hariIni) {
    butirRingkas.push({
      kunci: 'tanggal',
      judul: 'Tanggal',
      nilai: labelTanggalDekat(tanggalCatat, d.hariIni),
      idPanel: `${idPanel}-tanggal`,
      tombolRef: tombolTanggal,
    });
  }

  return (
    <Lembar
      judul={lama ? 'Ubah catatan' : 'Catat belanja'}
      keterangan={hariLain ? `Untuk ${formatTanggal(tanggalCatat, d.hariIni)}` : undefined}
      aksi={<TombolSamar ringkas />}
      onTutup={onTutup}
      onKeyDown={(e) => tanganiKeyboard(e, tekan)}
    >
      <div>
        {peringatanDitutup ? (
          <p className={`mb-3 text-sm leading-snug ${KOTAK_INFO}`}>{peringatanDitutup}</p>
        ) : null}

        <div>
          <label htmlFor={idCatatan} className={pendek ? 'sr-only' : 'mb-2 block font-semibold'}>
            Belanja apa? <span className="font-normal text-redup">(boleh kosong)</span>
          </label>
          <input
            id={idCatatan}
            type="text"
            value={catatan}
            maxLength={80}
            enterKeyHint="done"
            autoComplete="off"
            onChange={(e) => setCatatan(e.target.value)}
            placeholder={pendek ? 'Belanja apa? (boleh kosong)' : 'Misalnya: sayur dan telur'}
            className={INPUT}
          />
          <div role="group" aria-label="Pilihan cepat belanja apa" className="tanpa-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1">
            {saran.map((teks) => {
              const aktif = catatan.trim().toLocaleLowerCase('id-ID') === teks.toLocaleLowerCase('id-ID');
              const gambar = ilustrasiCatatan(teks);
              return (
                <button
                  key={teks}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setCatatan(aktif ? '' : teks)}
                  className={`transisi-tekan inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full text-sm font-semibold active:scale-[0.97] ${gambar ? 'pr-4 pl-2' : 'px-4'} ${
                    aktif ? 'bg-aksen text-di-aksen' : 'bg-catatan text-tinta hover:bg-sorot'
                  }`}
                >
                  {gambar ? <Ilustrasi nama={gambar} ukuran={24} /> : null}
                  {teks}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pilihan yang jarang diganti diringkas jadi satu baris, supaya keypad tidak terdorong keluar layar. */}
        <div className="mt-3">
          <PilihanRingkas butir={butirRingkas} terbuka={panel} onBuka={setPanel} />
          {panel !== null ? (
            <div
              id={`${idPanel}-${panel}`}
              className="gerak-muncul mt-3"
              onPointerDown={() => {
                dariSentuhan.current = true;
              }}
              onKeyDown={() => {
                dariSentuhan.current = false;
              }}
            >
              {panel === 'pos' ? (
                <PilihanChip nama="pos" legend="Diambil dari uang apa?" opsi={opsiPos} dipilih={pos} onPilih={pilihPos} gulir />
              ) : panel === 'metode' ? (
                <PilihanChip nama="metode" legend="Bayar pakai apa?" opsi={opsiMetode} dipilih={metode} onPilih={pilihMetode} gulir />
              ) : (
                <PilihTanggal
                  nama="tanggal"
                  legend="Kapan belanjanya?"
                  nilai={tanggalCatat}
                  cepat={opsiTanggal.cepat}
                  min={opsiTanggal.min}
                  max={opsiTanggal.max}
                  hariIni={d.hariIni}
                  onPilih={pilihTanggal}
                />
              )}
            </div>
          ) : null}
        </div>

        <PapanNominal
          nominal={nominal}
          onTekan={tekan}
          info={
            dampak !== null && nominal > 0 ? (
              // Lebih jatah memakai lila dan ikon keranjang (arti "lebih"), bukan merah (DESIGN.md, Palet).
              dampak.sisaSesudah >= 0 ? (
                <span className="text-redup">
                  Sisa jatah {hariItu} jadi {rp(dampak.sisaSesudah)}.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-lebih-kuat">
                  <IkonLebih className="size-4 shrink-0" />
                  Lebih {rp(dampak.lebih)} dari sisa jatah {hariItu}.
                </span>
              )
            ) : null
          }
        >
          {galat ? (
            <p role="alert" className={`mb-3 ${KOTAK_GALAT}`}>
              {galat}
            </p>
          ) : null}
          {tanyaHapus ? (
            <div className="rounded-xl border border-garis-kuat p-3">
              <p className="font-semibold">Hapus catatan {formatRupiah(lama?.nominal ?? 0)} ini?</p>
              <p className={KETERANGAN}>
                Jatah {lama?.tanggal === d.hariIni ? 'hari ini' : 'hari itu'} akan dihitung tanpa catatan ini.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaHapus(false)}>
                  Batal
                </button>
                <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={hapus} disabled={menyimpan}>
                  Ya, hapus
                </button>
              </div>
            </div>
          ) : tanyaLebih && dampak !== null ? (
            <div className="rounded-xl border border-garis-kuat p-3">
              <p className="font-semibold">
                Lebih {rp(dampak.lebih)} dari sisa jatah {hariItu}. Yakin dicatat?
              </p>
              <p className={KETERANGAN}>
                {dampak.jatahBesok !== null
                  ? `Jatah besok jadi sekitar ${rp(dampak.jatahBesok)}, karena kelebihannya dibagi ke hari-hari berikutnya.`
                  : hariLain
                    ? 'Kelebihannya dibagi ke hari-hari berikutnya, jadi jatahnya ikut turun.'
                    : 'Ini hari terakhir sebelum gajian, jadi kelebihannya tidak bisa dibagi ke hari lain.'}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className={TOMBOL_KEDUA} onClick={() => setTanyaLebih(false)}>
                  Cek lagi
                </button>
                <button type="button" className={`${TOMBOL_KEDUA} border-2 border-tinta`} onClick={simpan} disabled={menyimpan}>
                  {menyimpan ? 'Menyimpan…' : 'Ya, simpan'}
                </button>
              </div>
            </div>
          ) : (
            <div className={lama ? 'grid grid-cols-[auto_1fr] gap-2' : ''}>
              {lama ? (
                <button type="button" className={`${TOMBOL_KEDUA} min-h-14 px-5`} onClick={() => setTanyaHapus(true)}>
                  Hapus
                </button>
              ) : null}
              <button type="button" className={TOMBOL_UTAMA} onClick={simpan} disabled={nominal <= 0 || menyimpan}>
                {menyimpan ? 'Menyimpan…' : nominal > 0 ? `Simpan ${formatRupiah(nominal)}` : 'Ketik nominalnya dulu'}
              </button>
            </div>
          )}
        </PapanNominal>
      </div>
    </Lembar>
  );
}
