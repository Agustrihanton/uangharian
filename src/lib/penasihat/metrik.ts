import {
  METODE_TUNAI,
  akhirPeriode,
  alokasiPeriode,
  hariDalamMinggu,
  namaMetode,
  posHarianAwal,
  rekapPeriode,
  ringkasanPeriode,
  saldoCelengan,
  selisihHari,
  sisihanPeriode,
  transaksiPeriode,
  type DataAnggaran,
  type MetodeBayar,
  type Periode,
  type Pos,
  type Tanggal,
} from '@/lib/anggaran';

/** Rentang tanggal audit, termasuk kedua ujungnya. */
export interface RentangAudit {
  dari: Tanggal;
  sampai: Tanggal;
}

export interface HariAudit {
  tanggal: Tanggal;
  jatah: number;
  /** Belanja dari uang harian; yang dibandingkan dengan jatah. */
  belanjaHarian: number;
  /** Belanja dari pos mana pun. */
  belanja: number;
  sisaJatah: number;
  saldoHabis: boolean;
  ditutup: boolean;
  dicelengin: number;
  jumlahCatatan: number;
}

export interface KeteranganAudit {
  nama: string;
  total: number;
  kali: number;
}

export interface BelanjaTerbesar {
  tanggal: Tanggal;
  nominal: number;
  keterangan: string;
  pos: Pos['jenis'];
}

export interface AmplopAudit {
  nama: string;
  nominal: number;
  terpakai: number;
  sisa: number;
}

export interface TagihanAudit {
  nama: string;
  nominal: number;
  sudahDibayar: boolean;
}

/** Asal uang yang masuk celengan dari satu periode (`sisihanPeriode`). */
export interface SisihanAudit {
  total: number;
  nabungDiDepan: number;
  dariSisaHarian: number;
  uangMasukCelengan: number;
  dariTutupPeriode: number;
}

/** Periode sebelumnya untuk melihat arah tabungan dan belanja dari waktu ke waktu. */
export interface PeriodeLaluAudit {
  mulai: Tanggal;
  akhir: Tanggal;
  uangMasuk: number;
  tagihan: number;
  /** Semua pengeluaran yang dicatat di periode itu (tagihan tidak termasuk; tagihan bukan catatan). */
  belanja: number;
  disisihkan: number;
  persenDisisihkan: number | null;
}

/** Keadaan periode gajian yang memuat akhir rentang, sampai hari ini. */
export interface PeriodeAudit {
  mulai: Tanggal;
  akhir: Tanggal;
  jumlahHari: number;
  /** Hari yang sudah dijalani termasuk hari ini, paling banyak `jumlahHari`. */
  hariBerjalan: number;
  uangMasuk: number;
  tagihan: number;
  tagihanBelumDibayar: number;
  tagihanRinci: TagihanAudit[];
  amplop: AmplopAudit[];
  totalAmplop: number;
  nabungDiDepan: number;
  /** Alokasi uang harian di awal periode. */
  posHarian: number;
  /** Uang harian awal sesudah dikurangi kekurangan periode lalu (BRIEF P13); sama dengan `posHarian` bila tidak ada. */
  posHarianAwal: number;
  /** Uang harian awal dibagi jumlah hari, dibulatkan ke bawah: jatah per hari bila dibagi rata sejak awal. */
  jatahAwal: number;
  /** Jatah hari ini dan asal hitungannya; `null` bila hari ini di luar periode. */
  jatahHariIni: { jatah: number; sisaUangHarian: number; sisaHari: number; saldoHabis: boolean } | null;
  /** Uang harian yang tersedia selama periode: pos harian awal (sesudah kekurangan periode lalu) + uang masuk ke uang harian. */
  uangHarianTersedia: number;
  uangHarianTerpakai: number;
  /** Semua yang masuk celengan dari periode ini (BRIEF P9 dan P12). */
  disisihkan: number;
  sisihan: SisihanAudit;
  /** Belanja periode ini yang diambil dari celengan. */
  diambilDariCelengan: number;
  /** Pengeluaran sebulan menurut rencana: uang masuk dikurangi nabung di depan. Acuan dana darurat. */
  pengeluaranRencana: number;
  persen: {
    tagihan: number | null;
    amplop: number | null;
    nabung: number | null;
    harian: number | null;
    waktuBerjalan: number | null;
    uangHarianTerpakai: number | null;
    disisihkan: number | null;
    tagihanDibayar: number | null;
  };
}

export interface MetrikAudit {
  rentang: RentangAudit;
  hariIni: Tanggal;
  /** Hari di rentang yang masuk periode mana pun, urut dari terlama. */
  hari: HariAudit[];
  belanja: { total: number; harian: number; amplop: number; celengan: number };
  uangMasukTambahan: number;
  jumlahCatatanBelanja: number;
  hariTanpaCatatan: number;
  hariSesuaiJatah: number;
  hariLebihJatah: number;
  /** Jumlah kelebihan dari hari-hari yang lebih jatah. */
  totalLebih: number;
  totalJatah: number;
  dicelengin: number;
  hariDitutup: number;
  /** Total belanja dibagi jumlah hari, dibulatkan ke bawah. */
  rataBelanjaPerHari: number;
  perKeterangan: KeteranganAudit[];
  terbesar: BelanjaTerbesar[];
  /** Total belanja per hari dalam minggu, indeks 0 = Minggu. */
  perHariMinggu: number[];
  perMetode: { nama: string; total: number }[];
  persen: { hariSesuaiJatah: number | null; jatahTerpakai: number | null };
  periode: PeriodeAudit | null;
  /** Saldo celengan saat ini, lintas periode. */
  celengan: number;
  celenganBelumDitransfer: number;
  /**
   * Saldo celengan dibagi pengeluaran sebulan menurut rencana periode, satu desimal dibulatkan ke bawah.
   * Pembanding dana darurat 3 sampai 6 bulan. `null` tanpa periode.
   */
  danaDaruratBulan: number | null;
  /** Sampai tiga periode sebelum periode di atas, terbaru dulu. */
  periodeLalu: PeriodeLaluAudit[];
}

const KETERANGAN_MAKS = 8;
const TERBESAR_MAKS = 5;
export const TANPA_KETERANGAN = 'tanpa keterangan';

/** Persen bulat dari `bagian / dari`; `null` bila pembaginya 0. */
export function persen(bagian: number, dari: number): number | null {
  return dari > 0 ? Math.round((bagian * 100) / dari) : null;
}

/** Rentang dirapikan: ujung ditukar bila terbalik, dan tidak melewati hari ini. */
export function rapikanRentang(r: RentangAudit, hariIni: Tanggal): RentangAudit {
  const [a, b] = r.dari <= r.sampai ? [r.dari, r.sampai] : [r.sampai, r.dari];
  return { dari: a > hariIni ? hariIni : a, sampai: b > hariIni ? hariIni : b };
}

/** Tanggal paling awal yang bisa diaudit (mulai periode tertua), atau `null` bila belum ada periode. */
export function tanggalAuditPertama(data: DataAnggaran): Tanggal | null {
  return data.periode.reduce<Tanggal | null>((min, p) => (min === null || p.mulai < min ? p.mulai : min), null);
}

function bersihkanKeterangan(catatan: string | undefined): string {
  return (catatan ?? '').replace(/\s+/g, ' ').trim();
}

function periodeAudit(periode: Periode, data: DataAnggaran, hariIni: Tanggal): PeriodeAudit {
  const alokasi = alokasiPeriode(periode);
  const akhir = akhirPeriode(periode);
  const milik = transaksiPeriode(data.transaksi, periode.id);
  const ringkasan = ringkasanPeriode(periode, data.transaksi, hariIni);
  let uangMasukHarian = 0;
  let terpakai = 0;
  for (const t of milik) {
    if (t.tanggal > hariIni) continue;
    if (t.jenis === 'uang-masuk' && t.tujuan === 'harian') uangMasukHarian += t.nominal;
    if (t.jenis === 'pengeluaran' && t.pos.jenis === 'harian') terpakai += t.nominal;
  }
  const awal = posHarianAwal(periode, milik);
  const tersedia = awal + uangMasukHarian;
  const j = ringkasan.jatahHariIni;
  const batas = hariIni < akhir ? hariIni : akhir;
  const hariBerjalan = hariIni < periode.mulai ? 0 : Math.min(selisihHari(periode.mulai, batas) + 1, alokasi.jumlahHari);
  const s = sisihanPeriode(periode, data.transaksi, hariIni);
  const disisihkan = s.total;
  let diambilDariCelengan = 0;
  for (const t of milik) if (t.jenis === 'pengeluaran' && t.pos.jenis === 'celengan') diambilDariCelengan += t.nominal;
  const dibayar = periode.tagihan.filter((t) => t.sudahDibayar).reduce((n, t) => n + t.nominal, 0);
  return {
    mulai: periode.mulai,
    akhir,
    jumlahHari: alokasi.jumlahHari,
    hariBerjalan,
    uangMasuk: periode.uangMasuk,
    tagihan: alokasi.totalTagihan,
    tagihanBelumDibayar: ringkasan.tagihanBelumDibayar,
    tagihanRinci: periode.tagihan.map((t) => ({ nama: t.nama, nominal: t.nominal, sudahDibayar: t.sudahDibayar })),
    amplop: ringkasan.amplop.map((a) => ({ nama: a.nama, nominal: a.nominal + a.sisaPeriodeLalu, terpakai: a.terpakai, sisa: a.sisa })),
    totalAmplop: alokasi.totalAmplop,
    nabungDiDepan: alokasi.nabungDiDepan,
    posHarian: alokasi.posHarian,
    posHarianAwal: awal,
    jatahAwal: alokasi.jumlahHari > 0 ? Math.floor(Math.max(0, awal) / alokasi.jumlahHari) : 0,
    jatahHariIni: j
      ? { jatah: j.jatah, sisaUangHarian: j.saldoAwalHari + j.uangMasukHariIni, sisaHari: j.sisaHari, saldoHabis: j.saldoHabis }
      : null,
    uangHarianTersedia: tersedia,
    uangHarianTerpakai: terpakai,
    disisihkan,
    sisihan: {
      total: s.total,
      nabungDiDepan: s.nabungDiDepan,
      dariSisaHarian: s.dariSisaHarian,
      uangMasukCelengan: s.uangMasukCelengan,
      dariTutupPeriode: s.dariTutupPeriode,
    },
    diambilDariCelengan,
    pengeluaranRencana: Math.max(0, periode.uangMasuk - alokasi.nabungDiDepan),
    persen: {
      tagihan: persen(alokasi.totalTagihan, periode.uangMasuk),
      amplop: persen(alokasi.totalAmplop, periode.uangMasuk),
      nabung: persen(alokasi.nabungDiDepan, periode.uangMasuk),
      harian: persen(alokasi.posHarian, periode.uangMasuk),
      waktuBerjalan: persen(hariBerjalan, alokasi.jumlahHari),
      uangHarianTerpakai: persen(terpakai, tersedia),
      disisihkan: persen(disisihkan, periode.uangMasuk),
      tagihanDibayar: persen(dibayar, alokasi.totalTagihan),
    },
  };
}

function periodeLaluAudit(sebelum: Periode, data: DataAnggaran, hariIni: Tanggal): PeriodeLaluAudit[] {
  return data.periode
    .filter((p) => p.mulai < sebelum.mulai)
    .sort((a, b) => (a.mulai < b.mulai ? 1 : a.mulai > b.mulai ? -1 : 0))
    .slice(0, 3)
    .map((p) => {
      let belanja = 0;
      for (const t of transaksiPeriode(data.transaksi, p.id)) if (t.jenis === 'pengeluaran') belanja += t.nominal;
      const disisihkan = sisihanPeriode(p, data.transaksi, hariIni).total;
      return {
        mulai: p.mulai,
        akhir: akhirPeriode(p),
        uangMasuk: p.uangMasuk,
        tagihan: alokasiPeriode(p).totalTagihan,
        belanja,
        disisihkan,
        persenDisisihkan: persen(disisihkan, p.uangMasuk),
      };
    });
}

/**
 * Angka-angka audit untuk satu rentang tanggal, lintas periode. Semua angka dihitung di sini dengan rumus
 * mesin hitung (`rekapPeriode`), bukan oleh AI: layar menampilkannya apa adanya dan AI hanya menafsirkannya.
 */
export function hitungMetrikAudit(
  data: DataAnggaran,
  rentangMentah: RentangAudit,
  hariIni: Tanggal,
  daftarMetode: readonly MetodeBayar[] = [],
): MetrikAudit {
  const rentang = rapikanRentang(rentangMentah, hariIni);
  const hari: HariAudit[] = [];
  const belanja = { total: 0, harian: 0, amplop: 0, celengan: 0 };
  let uangMasukTambahan = 0;
  let jumlahCatatanBelanja = 0;
  const perKet = new Map<string, KeteranganAudit>();
  const semuaBelanja: BelanjaTerbesar[] = [];
  const perHariMinggu = [0, 0, 0, 0, 0, 0, 0];
  const perMetode = new Map<string, number>();

  const urut = [...data.periode].sort((a, b) => (a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : 0));
  let periodeAkhir: Periode | null = null;
  for (const p of urut) {
    const akhir = akhirPeriode(p);
    if (p.mulai > rentang.sampai || akhir < rentang.dari) continue;
    periodeAkhir = p;
    const rekap = rekapPeriode(p, data.transaksi, hariIni);
    // `rekap.hari` terbaru di atas; audit membaca dari terlama.
    for (const h of [...rekap.hari].reverse()) {
      if (h.tanggal < rentang.dari || h.tanggal > rentang.sampai) continue;
      let belanjaHarian = 0;
      let jumlahCatatan = 0;
      for (const t of h.catatan) {
        if (t.jenis === 'uang-masuk') {
          uangMasukTambahan += t.nominal;
          continue;
        }
        jumlahCatatan += 1;
        jumlahCatatanBelanja += 1;
        belanja.total += t.nominal;
        belanja[t.pos.jenis] += t.nominal;
        if (t.pos.jenis === 'harian') belanjaHarian += t.nominal;
        perHariMinggu[hariDalamMinggu(t.tanggal)]! += t.nominal;
        const ket = bersihkanKeterangan(t.catatan);
        const kunci = ket ? ket.toLowerCase() : TANPA_KETERANGAN;
        const isi = perKet.get(kunci) ?? { nama: ket || TANPA_KETERANGAN, total: 0, kali: 0 };
        isi.total += t.nominal;
        isi.kali += 1;
        perKet.set(kunci, isi);
        semuaBelanja.push({ tanggal: t.tanggal, nominal: t.nominal, keterangan: ket, pos: t.pos.jenis });
        const metode = t.metodeBayar ?? METODE_TUNAI;
        perMetode.set(metode, (perMetode.get(metode) ?? 0) + t.nominal);
      }
      hari.push({
        tanggal: h.tanggal,
        jatah: h.jatah.jatah,
        belanjaHarian,
        belanja: h.belanja,
        sisaJatah: h.jatah.sisaJatah,
        saldoHabis: h.jatah.saldoHabis,
        ditutup: h.jatah.ditutup,
        dicelengin: h.jatah.dicelengin,
        jumlahCatatan,
      });
    }
  }

  let hariSesuaiJatah = 0;
  let hariLebihJatah = 0;
  let totalLebih = 0;
  let totalJatah = 0;
  let dicelengin = 0;
  let hariDitutup = 0;
  let hariTanpaCatatan = 0;
  for (const h of hari) {
    totalJatah += h.jatah;
    dicelengin += h.dicelengin;
    if (h.ditutup) hariDitutup += 1;
    if (h.jumlahCatatan === 0) hariTanpaCatatan += 1;
    if (h.saldoHabis) continue;
    if (h.sisaJatah < 0) {
      hariLebihJatah += 1;
      totalLebih += -h.sisaJatah;
    } else hariSesuaiJatah += 1;
  }

  const pa = periodeAkhir ? periodeAudit(periodeAkhir, data, hariIni) : null;
  const celengan = saldoCelengan(data.periode, data.transaksi);
  return {
    rentang,
    hariIni,
    hari,
    belanja,
    uangMasukTambahan,
    jumlahCatatanBelanja,
    hariTanpaCatatan,
    hariSesuaiJatah,
    hariLebihJatah,
    totalLebih,
    totalJatah,
    dicelengin,
    hariDitutup,
    rataBelanjaPerHari: hari.length > 0 ? Math.floor(belanja.total / hari.length) : 0,
    perKeterangan: [...perKet.values()].sort((a, b) => b.total - a.total || b.kali - a.kali).slice(0, KETERANGAN_MAKS),
    terbesar: semuaBelanja
      .sort((a, b) => b.nominal - a.nominal || (a.tanggal < b.tanggal ? -1 : 1))
      .slice(0, TERBESAR_MAKS),
    perHariMinggu,
    perMetode: [...perMetode]
      .map(([id, total]) => ({ nama: namaMetode(daftarMetode, id), total }))
      .sort((a, b) => b.total - a.total),
    persen: {
      hariSesuaiJatah: persen(hariSesuaiJatah, hariSesuaiJatah + hariLebihJatah),
      jatahTerpakai: persen(belanja.harian, totalJatah),
    },
    periode: pa,
    celengan: celengan.total,
    celenganBelumDitransfer: celengan.belumDitransfer,
    danaDaruratBulan: pa && pa.pengeluaranRencana > 0 ? Math.floor((Math.max(0, celengan.total) * 10) / pa.pengeluaranRencana) / 10 : null,
    periodeLalu: periodeAkhir ? periodeLaluAudit(periodeAkhir, data, hariIni) : [],
  };
}
