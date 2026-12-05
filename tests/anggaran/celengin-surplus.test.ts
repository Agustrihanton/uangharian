// BRIEF P12 dan P15: yang dicelengin hanya surplus nyata terhadap garis rencana, dan belanja yang dicatat
// sesudah tutup hari lebih dulu mengurangi celengin hari itu.
import { describe, expect, it } from 'vitest';
import {
  berhasil,
  catatPengeluaran,
  catatUangMasuk,
  hapusPengeluaran,
  hitungJatahHari,
  saldoCelengan,
  saldoHarian,
  sesuaikanTutupHari,
  tambahHari,
  tandaiTransfer,
  tutupHari,
  ubahPengeluaran,
  type PilihanTutupHari,
  type Tanggal,
  type TransaksiPengeluaran,
  type TransaksiTutupHari,
} from '@/lib/anggaran';
import { pastikan, simpan, skenarioContoh, type Skenario } from '../helpers/anggaran';

const WAKTU_UBAH = '2026-12-01T14:00:00.000Z';

function tanggalKe(s: Skenario, ke: number): Tanggal {
  return tambahHari(s.periode.mulai, ke - 1);
}

function belanja(s: Skenario, tanggal: Tanggal, nominal: number, hariIni = tanggal): TransaksiPengeluaran {
  return simpan(
    s.data,
    catatPengeluaran(s.data, { periodeId: s.periode.id, tanggal, nominal, pos: { jenis: 'harian' } }, hariIni, s.meta),
  );
}

function tutup(s: Skenario, tanggal: Tanggal, pilihan: PilihanTutupHari, hariIni = tanggal) {
  return tutupHari(s.data, { periodeId: s.periode.id, tanggal, pilihan }, hariIni, s.meta);
}

/** Tutup hari ini dengan satu-satunya pilihan yang sah untuk hari ini. */
function tutupHariIni(s: Skenario, tanggal: Tanggal): TransaksiTutupHari {
  const j = pastikan(hitungJatahHari(s.periode, s.data.transaksi, tanggal));
  const pilihan: PilihanTutupHari = j.sisaJatah <= 0 ? 'konfirmasi' : j.bisaDicelengin > 0 ? 'celengin' : 'tambahan';
  return simpan(s.data, tutup(s, tanggal, pilihan));
}

interface HariJalan {
  ke: number;
  jatah: number;
  sisaJatah: number;
  dicelengin: number;
}

/** Sebulan penuh: tiap hari belanja lalu malamnya ditutup. */
function jalankanSebulan(s: Skenario, belanjaKe: (ke: number, tanggal: Tanggal) => number): HariJalan[] {
  const hasil: HariJalan[] = [];
  for (let ke = 1; ke <= 30; ke++) {
    const tanggal = tanggalKe(s, ke);
    belanja(s, tanggal, belanjaKe(ke, tanggal));
    const j = pastikan(hitungJatahHari(s.periode, s.data.transaksi, tanggal));
    const t = tutupHariIni(s, tanggal);
    hasil.push({ ke, jatah: j.jatah, sisaJatah: j.sisaJatah, dicelengin: t.nominalDicelengin });
  }
  return hasil;
}

const totalDicelengin = (hari: readonly HariJalan[]) => hari.reduce((n, h) => n + h.dicelengin, 0);

describe('celengin hanya surplus nyata (P12)', () => {
  // Kartu T-527: pos harian 1.480.000, pasar 200.000 tiap hari ke-1, 8, 15, 22, 29 dan 19.200 di hari lain.
  // Total belanja tepat 1.480.000. Dengan aturan lama 298.684 dicelengin dan pos harian akhir -298.684.
  const PASAR = new Set([1, 8, 15, 22, 29]);
  const belanjaPasar = (ke: number) => (PASAR.has(ke) ? 200_000 : 19_200);

  it('belanja pasar seminggu sekali tidak menghasilkan hasil hemat palsu', () => {
    const s = skenarioContoh();
    const hari = jalankanSebulan(s, belanjaPasar);

    expect(hari[1]).toMatchObject({ ke: 2, sisaJatah: 24_937, dicelengin: 0 });
    expect(hari[2]!.jatah).toBe(45_028);
    expect(hari[6]).toMatchObject({ ke: 7, dicelengin: 30_133 });

    // 30.133 di hari ke-7, 14, 21, dan 28, ditambah 1 rupiah sisa pembulatan di hari ke-27.
    expect(hari.filter((h) => h.dicelengin > 0).map((h) => [h.ke, h.dicelengin])).toEqual([
      [7, 30_133],
      [14, 30_133],
      [21, 30_133],
      [27, 1],
      [28, 30_133],
    ]);
    expect(totalDicelengin(hari)).toBe(120_533);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(200_000 + 120_533);
  });

  it('kekurangan sisa skenario pasar belum tertutup sampai aturan tutup periode (P13) dikerjakan', () => {
    const s = skenarioContoh();
    const hari = jalankanSebulan(s, belanjaPasar);
    expect(hari[29]!.jatah).toBe(0);
    expect(saldoHarian(s.periode, s.data.transaksi)).toBe(-120_533);
  });

  it('celengin tidak pernah melebihi sisa jatah', () => {
    const s = skenarioContoh();
    const hari = jalankanSebulan(s, belanjaPasar);
    for (const h of hari) expect(h.dicelengin, `hari ke-${h.ke}`).toBeLessThanOrEqual(Math.max(h.sisaJatah, 0));
    // Hari ke-21 selisih terhadap garis 30.134, tetapi sisa jatahnya 30.133.
    expect(hari[20]).toMatchObject({ sisaJatah: 30_133, dicelengin: 30_133 });
  });

  it('belanja rata 49.333 per hari hanya mencelengin sisa pembulatan', () => {
    const s = skenarioContoh();
    const hari = jalankanSebulan(s, (ke, tanggal) =>
      ke < 30 ? 49_333 : pastikan(hitungJatahHari(s.periode, s.data.transaksi, tanggal)).saldoAwalHari,
    );
    // 1.480.000 - 30 x 49.333 = 10 rupiah. Mulai hari ke-21 jatah jadi 49.334 (floor 493.340 / 10), jadi
    // sisa 1 rupiah per hari sampai hari ke-29 ikut dicelengin karena saldo masih di atas garis.
    expect(hari.filter((h) => h.dicelengin > 0).map((h) => h.ke)).toEqual([21, 22, 23, 24, 25, 26, 27, 28, 29]);
    expect(totalDicelengin(hari)).toBe(9);
    expect(saldoHarian(s.periode, s.data.transaksi)).toBe(0);
  });

  it('sisa yang menutup belanja lebih kemarin tetap di uang harian, jatah pulih ke angka biasa', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 60_000);
    tutupHariIni(s, '2026-12-01');
    belanja(s, '2026-12-02', 19_200);

    const hari2 = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02'));
    expect(hari2).toMatchObject({ jatah: 48_965, sisaJatah: 29_765, bisaDicelengin: 19_466 });
    const t = tutupHariIni(s, '2026-12-02');
    expect(t).toMatchObject({ pilihan: 'celengin', nominalDicelengin: 19_466 });
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-03')).jatah).toBe(49_333);
  });

  it('uang masuk ke uang harian ikut menaikkan garis rencana, jadi tidak dihitung sebagai hemat', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 200_000);
    tutupHariIni(s, '2026-12-01');
    simpan(
      s.data,
      catatUangMasuk(s.data, { periodeId: s.periode.id, tanggal: '2026-12-02', nominal: 150_000, tujuan: 'harian' }, '2026-12-02', s.meta),
    );
    belanja(s, '2026-12-02', 19_200);

    // Tanpa uang masuk di garis, selisihnya 29.466 dan terbaca hemat padahal kelebihan pasar belum tertutup.
    const hari2 = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02'));
    expect(hari2).toMatchObject({ jatah: 49_310, sisaJatah: 30_110, bisaDicelengin: 0 });
  });

  it('hari ini dengan sisa jatah tetapi tanpa surplus ditutup jadi tambahan dengan nominal 0', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 200_000);
    tutupHariIni(s, '2026-12-01');
    belanja(s, '2026-12-02', 19_200);

    const celengin = tutup(s, '2026-12-02', 'celengin');
    expect(celengin.ok ? null : celengin.kode).toBe('PILIHAN_TIDAK_VALID');
    const t = pastikan(tutup(s, '2026-12-02', 'tambahan'));
    expect(t).toMatchObject({ pilihan: 'tambahan', nominalDicelengin: 0 });
  });

  it('hari lewat tanpa surplus hanya bisa jadi tambahan', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 200_000);
    tutupHariIni(s, '2026-12-01');
    belanja(s, '2026-12-02', 19_200, '2026-12-03');

    const celengin = tutup(s, '2026-12-02', 'celengin', '2026-12-03');
    expect(celengin.ok ? null : celengin.kode).toBe('PILIHAN_TIDAK_VALID');
    expect(pastikan(tutup(s, '2026-12-02', 'tambahan', '2026-12-03')).nominalDicelengin).toBe(0);
  });

  it('hari lewat dengan surplus mencelengin sebesar surplusnya', () => {
    const s = skenarioContoh();
    belanja(s, '2026-12-01', 30_000, '2026-12-02');
    const t = pastikan(tutup(s, '2026-12-01', 'celengin', '2026-12-02'));
    expect(t.nominalDicelengin).toBe(19_333);
  });
});

describe('belanja sesudah tutup hari mengurangi celengin hari itu (P15)', () => {
  function tutupDenganCelengin(s: Skenario): TransaksiTutupHari {
    belanja(s, '2026-12-01', 30_000);
    const t = tutupHariIni(s, '2026-12-01');
    expect(t.nominalDicelengin).toBe(19_333);
    return t;
  }

  function catatHari1(s: Skenario, nominal: number): TransaksiPengeluaran {
    return pastikan(
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal, pos: { jenis: 'harian' } },
        '2026-12-01',
        s.meta,
      ),
    );
  }

  it('martabak 25.000 sesudah celengin 19.333: celengin jadi 0 dan kelebihan 5.667 tersebar', () => {
    const s = skenarioContoh();
    const lama = tutupDenganCelengin(s);
    const martabak = catatHari1(s, 25_000);

    const baru = sesuaikanTutupHari(s.data, martabak, WAKTU_UBAH);
    expect(baru).toEqual({ ...lama, pilihan: 'konfirmasi', nominalDicelengin: 0, diubahPada: WAKTU_UBAH });
    simpan(s.data, berhasil(martabak));
    simpan(s.data, berhasil(baru!));

    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01')).sisaJatah).toBe(-5_667);
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(49_137);
    expect(saldoCelengan(s.data.periode, s.data.transaksi).belumDitransfer).toBe(200_000);
  });

  it('belanja kecil hanya mengurangi celengin sebesar belanjanya, jatah besok tetap', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    const kerupuk = catatHari1(s, 5_000);

    const baru = sesuaikanTutupHari(s.data, kerupuk, WAKTU_UBAH);
    expect(baru).toMatchObject({ pilihan: 'celengin', nominalDicelengin: 14_333 });
    simpan(s.data, berhasil(kerupuk));
    simpan(s.data, berhasil(baru!));
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(49_333);
  });

  it('mengubah catatan jadi lebih besar ikut mengurangi celengin', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    const catatan = s.data.transaksi.find((t): t is TransaksiPengeluaran => t.jenis === 'pengeluaran')!;
    const ubah = pastikan(
      ubahPengeluaran(s.data, catatan.id, { tanggal: '2026-12-01', nominal: 40_000, pos: { jenis: 'harian' } }, '2026-12-01', WAKTU_UBAH),
    );
    expect(sesuaikanTutupHari(s.data, ubah, WAKTU_UBAH)).toMatchObject({ nominalDicelengin: 9_333 });
  });

  it('tidak mengubah apa pun untuk belanja dari amplop, catatan yang diturunkan, atau dihapus', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    const amplop = pastikan(
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 25_000, pos: { jenis: 'amplop', amplopId: s.periode.amplop[0]!.id } },
        '2026-12-01',
        s.meta,
      ),
    );
    expect(sesuaikanTutupHari(s.data, amplop, WAKTU_UBAH)).toBeNull();

    const catatan = s.data.transaksi.find((t): t is TransaksiPengeluaran => t.jenis === 'pengeluaran')!;
    const turun = pastikan(
      ubahPengeluaran(s.data, catatan.id, { tanggal: '2026-12-01', nominal: 10_000, pos: { jenis: 'harian' } }, '2026-12-01', WAKTU_UBAH),
    );
    expect(sesuaikanTutupHari(s.data, turun, WAKTU_UBAH)).toBeNull();
    expect(sesuaikanTutupHari(s.data, pastikan(hapusPengeluaran(s.data, catatan.id, WAKTU_UBAH)), WAKTU_UBAH)).toBeNull();
  });

  it('menghapus belanja sesudah celengin dikurangi tidak menaikkan celengin lagi', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    const martabak = catatHari1(s, 25_000);
    const baru = sesuaikanTutupHari(s.data, martabak, WAKTU_UBAH);
    simpan(s.data, berhasil(martabak));
    simpan(s.data, berhasil(baru!));

    const hapus = pastikan(hapusPengeluaran(s.data, martabak.id, WAKTU_UBAH));
    expect(sesuaikanTutupHari(s.data, hapus, WAKTU_UBAH)).toBeNull();
    simpan(s.data, berhasil(hapus));
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-01')).tutupHari?.nominalDicelengin).toBe(0);
  });

  it('hanya berlaku untuk tutup hari terakhir', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    belanja(s, '2026-12-02', 10_000);
    tutupHariIni(s, '2026-12-02');
    const lupa = pastikan(
      catatPengeluaran(
        s.data,
        { periodeId: s.periode.id, tanggal: '2026-12-01', nominal: 25_000, pos: { jenis: 'harian' } },
        '2026-12-02',
        s.meta,
      ),
    );
    expect(sesuaikanTutupHari(s.data, lupa, WAKTU_UBAH)).toBeNull();
  });

  it('belanja kemarin yang terlanjur dicatat hari ini bisa dipindah ke kemarin dan mengurangi celengin kemarin', () => {
    const s = skenarioContoh();
    const lama = tutupDenganCelengin(s);
    const salahHari = belanja(s, '2026-12-02', 5_000);

    const pindah = pastikan(
      ubahPengeluaran(s.data, salahHari.id, { tanggal: '2026-12-01', nominal: 5_000, pos: { jenis: 'harian' } }, '2026-12-02', WAKTU_UBAH),
    );
    expect(pindah).toMatchObject({ id: salahHari.id, tanggal: '2026-12-01', dibuatPada: salahHari.dibuatPada });
    const baru = sesuaikanTutupHari(s.data, pindah, WAKTU_UBAH);
    expect(baru).toEqual({ ...lama, nominalDicelengin: 14_333, diubahPada: WAKTU_UBAH });
    simpan(s.data, berhasil(pindah));
    simpan(s.data, berhasil(baru!));

    const hariIni = pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02'));
    expect(hariIni.jatah).toBe(49_333);
    expect(hariIni.terpakai).toBe(0);
  });

  it('memindah belanja ke tanggal di masa depan atau di luar periode ditolak', () => {
    const s = skenarioContoh();
    const catatan = belanja(s, '2026-12-01', 5_000);
    const ubah = (tanggal: Tanggal) =>
      ubahPengeluaran(s.data, catatan.id, { tanggal, nominal: 5_000, pos: { jenis: 'harian' } }, '2026-12-01', WAKTU_UBAH);
    const besok = ubah('2026-12-02');
    expect(besok.ok ? null : besok.kode).toBe('TANGGAL_DI_MASA_DEPAN');
    const sebelumMulai = ubah(tambahHari(s.periode.mulai, -1));
    expect(sebelumMulai.ok ? null : sebelumMulai.kode).toBe('TANGGAL_DI_LUAR_PERIODE');
  });

  it('celengin yang sudah ditransfer tidak dikurangi, kelebihan tersebar seperti biasa', () => {
    const s = skenarioContoh();
    tutupDenganCelengin(s);
    simpan(s.data, tandaiTransfer(s.data, { nominal: 219_333 }, '2026-12-01', s.meta));
    const martabak = catatHari1(s, 25_000);

    expect(sesuaikanTutupHari(s.data, martabak, WAKTU_UBAH)).toBeNull();
    simpan(s.data, berhasil(martabak));
    expect(pastikan(hitungJatahHari(s.periode, s.data.transaksi, '2026-12-02')).jatah).toBe(48_471);
  });
});
