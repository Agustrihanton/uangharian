import { formatAngka, hariDalamMinggu, type Tanggal } from '@/lib/anggaran';
import type { HariAudit, MetrikAudit } from './metrik';
import type { HasilAudit } from './tipe';

/** Panjang maksimal ringkasan yang dikirim ke penasihat; sama dengan `KONTEKS_MAKS` di `api/ai.ts`. */
export const KONTEKS_MAKS = 9_000;

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const NAMA_POS = { harian: 'uang harian', amplop: 'amplop', celengan: 'celengan' } as const;

function rp(n: number): string {
  return `${n < 0 ? '-' : ''}Rp ${formatAngka(n)}`;
}

function persenDari(bagian: number, dari: number): number | null {
  return dari > 0 ? Math.round((bagian * 100) / dari) : null;
}

function pr(n: number | null): string {
  return n === null ? '-' : `${n}%`;
}

function tgl(t: Tanggal): string {
  return `${t} ${HARI[hariDalamMinggu(t)]}`;
}

/** Teks bebas dari pengguna (catatan belanja, nama amplop) dibuat satu baris tanpa `<` `>`, supaya tidak keluar dari tag data. */
export function bersihkan(teks: string, maks = 40): string {
  const t = teks.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > maks ? `${t.slice(0, maks - 1)}…` : t;
}

/** `0,4 bulan`; celengan yang ada tetapi di bawah 0,1 bulan ditulis "kurang dari 0,1 bulan", bukan 0. */
export function teksBulanDanaDarurat(m: MetrikAudit): string | null {
  if (m.danaDaruratBulan === null) return null;
  if (m.danaDaruratBulan === 0 && m.celengan > 0) return 'kurang dari 0,1 bulan';
  return `${String(m.danaDaruratBulan).replace('.', ',')} bulan`;
}

function barisHari(h: HariAudit): string {
  const isi = [h.saldoHabis ? 'uang harian habis' : `jatah ${rp(h.jatah)}`];
  isi.push(`belanja uang harian ${rp(h.belanjaHarian)}${h.belanja !== h.belanjaHarian ? ` (semua pos ${rp(h.belanja)})` : ''}`);
  if (!h.saldoHabis) isi.push(h.sisaJatah < 0 ? `lebih ${rp(-h.sisaJatah)}` : `sisa ${rp(h.sisaJatah)}`);
  if (h.jumlahCatatan === 0) isi.push('tidak ada catatan');
  if (h.ditutup) isi.push(h.dicelengin > 0 ? `ditutup, dicelengin ${rp(h.dicelengin)}` : 'ditutup');
  return `- ${tgl(h.tanggal)}: ${isi.join(', ')}`;
}

/**
 * Ringkasan catatan dalam teks polos untuk penasihat AI. Hanya angka hasil `hitungMetrikAudit` dan
 * keterangan belanja yang dipendekkan; tidak ada id, waktu simpan, atau data lain dari HP.
 * Bila terlalu panjang, rincian per hari dipangkas dari hari terlama.
 */
export function teksKonteks(m: MetrikAudit, opsi: { judul: string; hariMaks?: number }): string {
  const atas: string[] = [];
  const jumlahHari = m.hari.length;
  atas.push(`Jenis: ${opsi.judul}`);
  atas.push(`Hari ini: ${tgl(m.hariIni)}`);
  atas.push(`Rentang: ${tgl(m.rentang.dari)} sampai ${tgl(m.rentang.sampai)} (${jumlahHari} hari tercatat di periode)`);

  const p = m.periode;
  if (p) {
    atas.push('', 'PERIODE GAJIAN (yang memuat akhir rentang)');
    atas.push(
      `- ${p.mulai} sampai ${p.akhir}, ${p.jumlahHari} hari; sudah berjalan ${p.hariBerjalan} hari (${pr(p.persen.waktuBerjalan)} waktu periode)`,
    );
    atas.push(`- Uang masuk: ${rp(p.uangMasuk)}`);
    atas.push(`- Uang harian (dibagi jadi jatah per hari): ${rp(p.posHarian)} (${pr(p.persen.harian)} dari uang masuk)`);
    atas.push(
      `- Uang harian terpakai sampai hari ini: ${rp(p.uangHarianTerpakai)} dari ${rp(p.uangHarianTersedia)} tersedia (${pr(p.persen.uangHarianTerpakai)})`,
    );

    atas.push('', 'TAGIHAN TETAP');
    if (p.tagihanRinci.length === 0) atas.push('- Tidak ada tagihan yang dicatat di periode ini');
    else {
      atas.push(
        `- Total ${rp(p.tagihan)} (${pr(p.persen.tagihan)} dari uang masuk); sudah ditandai dibayar ${pr(p.persen.tagihanDibayar)}, belum ${rp(p.tagihanBelumDibayar)}`,
      );
      for (const t of p.tagihanRinci) {
        atas.push(`  - ${bersihkan(t.nama, 30)}: ${rp(t.nominal)} (${pr(persenDari(t.nominal, p.uangMasuk))}), ${t.sudahDibayar ? 'sudah dibayar' : 'belum dibayar'}`);
      }
    }

    atas.push('', 'AMPLOP PER ORANG');
    if (p.amplop.length === 0) atas.push('- Tidak ada amplop');
    else {
      atas.push(`- Total ${rp(p.totalAmplop)} (${pr(p.persen.amplop)} dari uang masuk)`);
      for (const a of p.amplop) {
        atas.push(`  - ${bersihkan(a.nama, 30)}: isi ${rp(a.nominal)}, terpakai ${rp(a.terpakai)}, sisa ${rp(a.sisa)}`);
      }
    }

    atas.push('', 'TABUNGAN DAN CELENGAN');
    atas.push(`- Nabung di depan (disisihkan sebelum belanja): ${rp(p.nabungDiDepan)} (${pr(p.persen.nabung)} dari uang masuk)`);
    atas.push(
      `- Semua yang disisihkan dari periode ini: ${rp(p.disisihkan)} (${pr(p.persen.disisihkan)} dari uang masuk): nabung di depan ${rp(p.sisihan.nabungDiDepan)}, sisa jatah dicelengin ${rp(p.sisihan.dariSisaHarian)}, uang masuk ke celengan ${rp(p.sisihan.uangMasukCelengan)}, sisa saat tutup periode ${rp(p.sisihan.dariTutupPeriode)}`,
    );
    atas.push(`- Diambil dari celengan untuk belanja periode ini: ${rp(p.diambilDariCelengan)}`);
  } else {
    atas.push('', 'TABUNGAN DAN CELENGAN');
  }
  atas.push(
    `- Saldo celengan sekarang (semua periode): ${rp(m.celengan)}; masih di rumah ${rp(m.celenganBelumDitransfer)}, sudah di bank ${rp(m.celengan - m.celenganBelumDitransfer)}`,
  );
  const bulan = teksBulanDanaDarurat(m);
  if (p && bulan !== null) {
    atas.push(
      `- Celengan setara ${bulan} pengeluaran (pengeluaran sebulan menurut rencana = uang masuk dikurangi nabung di depan = ${rp(p.pengeluaranRencana)})`,
    );
  }
  if (m.periodeLalu.length > 0) {
    atas.push('', 'PERIODE SEBELUMNYA (terbaru dulu)');
    for (const l of m.periodeLalu) {
      atas.push(
        `- ${l.mulai} sampai ${l.akhir}: uang masuk ${rp(l.uangMasuk)}, tagihan ${rp(l.tagihan)}, belanja tercatat ${rp(l.belanja)}, disisihkan ${rp(l.disisihkan)} (${pr(l.persenDisisihkan)})`,
      );
    }
  }

  atas.push('', 'RINGKASAN RENTANG');
  atas.push(
    `- Total belanja: ${rp(m.belanja.total)} (uang harian ${rp(m.belanja.harian)}, amplop ${rp(m.belanja.amplop)}, celengan ${rp(m.belanja.celengan)}); ${m.jumlahCatatanBelanja} catatan`,
  );
  atas.push(`- Rata-rata belanja per hari, semua pos termasuk amplop: ${rp(m.rataBelanjaPerHari)}`);
  if (jumlahHari > 0) atas.push(`- Rata-rata belanja uang harian per hari (pembanding jatah): ${rp(Math.floor(m.belanja.harian / jumlahHari))}`);
  atas.push(
    `- Hari sesuai jatah: ${m.hariSesuaiJatah} dari ${m.hariSesuaiJatah + m.hariLebihJatah} hari (${pr(m.persen.hariSesuaiJatah)}); hari lebih jatah: ${m.hariLebihJatah}, total kelebihan ${rp(m.totalLebih)}`,
  );
  atas.push(`- Jatah terpakai: ${pr(m.persen.jatahTerpakai)} (belanja uang harian ${rp(m.belanja.harian)} dari total jatah ${rp(m.totalJatah)})`);
  atas.push(`- Hari tanpa catatan belanja: ${m.hariTanpaCatatan} dari ${jumlahHari}`);
  atas.push(`- Hari sudah ditutup: ${m.hariDitutup}; sisa jatah yang dicelengin: ${rp(m.dicelengin)}`);
  if (m.uangMasukTambahan > 0) atas.push(`- Uang masuk tambahan: ${rp(m.uangMasukTambahan)}`);
  if (m.belanja.total > 0) {
    atas.push(
      `- Belanja per hari dalam minggu: ${m.perHariMinggu
        .map((n, i) => ({ n, i }))
        .filter((x) => x.n > 0)
        .map((x) => `${HARI[x.i]} ${rp(x.n)}`)
        .join(', ')}`,
    );
  }
  if (m.perMetode.length > 1) {
    atas.push(`- Metode bayar: ${m.perMetode.map((x) => `${bersihkan(x.nama, 30)} ${rp(x.total)}`).join(', ')}`);
  }

  if (m.perKeterangan.length > 0) {
    atas.push('', 'BELANJA MENURUT KETERANGAN (terbesar dulu)');
    for (const k of m.perKeterangan) atas.push(`- ${bersihkan(k.nama)}: ${rp(k.total)} (${k.kali} kali)`);
  }
  if (m.terbesar.length > 0) {
    atas.push('', 'BELANJA SATUAN TERBESAR');
    for (const b of m.terbesar) {
      atas.push(`- ${tgl(b.tanggal)}: ${rp(b.nominal)} ${b.keterangan ? bersihkan(b.keterangan) : '(tanpa keterangan)'}, dari ${NAMA_POS[b.pos]}`);
    }
  }

  const teksAtas = atas.join('\n');
  const semuaBaris = m.hari.map(barisHari);
  let jumlah = Math.min(semuaBaris.length, opsi.hariMaks ?? semuaBaris.length);
  for (;;) {
    const dipakai = semuaBaris.slice(semuaBaris.length - jumlah);
    const dilewati = semuaBaris.length - jumlah;
    const bawah = ['', `PER HARI (terlama dulu${dilewati > 0 ? `; ${dilewati} hari terlama tidak dirinci` : ''})`, ...dipakai];
    const hasil = jumlah > 0 ? `${teksAtas}\n${bawah.join('\n')}` : teksAtas;
    if (hasil.length <= KONTEKS_MAKS || jumlah === 0) return hasil.slice(0, KONTEKS_MAKS);
    jumlah -= Math.max(1, Math.ceil((hasil.length - KONTEKS_MAKS) / 80));
    if (jumlah < 0) jumlah = 0;
  }
}

/**
 * Hasil audit terakhir ditambahkan ke konteks chat, supaya pertanyaan lanjutan ("kenapa skorku 68?") nyambung.
 * Teks dari AI ikut dibersihkan seperti teks pengguna. Bila tidak muat, konteks dikembalikan tanpa tambahan.
 */
export function denganAuditTerakhir(konteks: string, a: HasilAudit, judul: string): string {
  const baris = [
    '',
    'HASIL AUDIT TERAKHIR (dibuat penasihat sebelumnya di aplikasi ini)',
    `- ${bersihkan(judul, 80)}: skor ${a.skor} dari 100, ${bersihkan(a.label, 40)}`,
    `- Ringkasan: ${bersihkan(a.ringkasan, 400)}`,
    ...a.sudahBagus.map((p) => `- Sudah bagus: ${bersihkan(p.judul, 80)}`),
    ...a.perluDiperbaiki.map((p) => `- Bisa diperbaiki: ${bersihkan(p.judul, 80)}. Saran: ${bersihkan(p.saran, 200)}`),
  ];
  const hasil = `${konteks}\n${baris.join('\n')}`;
  return hasil.length <= KONTEKS_MAKS ? hasil : konteks;
}
