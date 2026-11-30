import {
  buatPeriode,
  type DataAnggaran,
  type Hasil,
  type InputPeriode,
  type Meta,
  type Periode,
  type Transaksi,
} from '@/lib/anggaran';

export const WAKTU = '2026-12-01T08:00:00.000Z';

/** Id berurutan `id-1`, `id-2`, ... supaya hasil mudah dibandingkan. */
export function buatMeta(waktu = WAKTU, awalan = 'id'): Meta {
  let n = 0;
  return { buatId: () => `${awalan}-${++n}`, waktu };
}

/**
 * Contoh brief: 3.000.000, 2026-12-01 (Selasa) s.d. 2026-12-30 = 30 hari, 22 hari Senin-Jumat.
 * Tagihan 800.000, jajan anak 10.000 x 22, jajan ibu 300.000, nabung 200.000.
 */
export function inputContoh(ubah: Partial<InputPeriode> = {}): InputPeriode {
  return {
    mulai: '2026-12-01',
    gajianBerikutnya: '2026-12-31',
    uangMasuk: 3_000_000,
    tagihan: [
      { nama: 'Listrik', nominal: 300_000 },
      { nama: 'SPP', nominal: 500_000 },
    ],
    amplop: [
      { nama: 'Jajan anak', aturan: { jenis: 'per-hari', nominalPerHari: 10_000, hariBerlaku: [1, 2, 3, 4, 5] } },
      { nama: 'Jajan ibu', aturan: { jenis: 'per-periode', nominal: 300_000 } },
    ],
    nabungDiDepan: 200_000,
    ...ubah,
  };
}

export function pastikan<T>(hasil: Hasil<T>): T {
  if (!hasil.ok) throw new Error(`Diharapkan berhasil, dapat ${hasil.kode}: ${hasil.pesan}`);
  return hasil.nilai;
}

export interface Skenario {
  data: DataAnggaran;
  periode: Periode;
  meta: Meta;
}

/** Data berisi satu periode contoh brief tanpa transaksi. */
export function skenarioContoh(): Skenario {
  const meta = buatMeta();
  const { periode } = pastikan(buatPeriode(inputContoh(), [], meta));
  return { data: { periode: [periode], transaksi: [] }, periode, meta };
}

/** Ambil hasil yang berhasil lalu tambahkan (atau ganti bila id sama) ke `data.transaksi`. */
export function simpan<T extends Transaksi>(data: DataAnggaran, hasil: Hasil<T>): T {
  const t = pastikan(hasil);
  const i = data.transaksi.findIndex((x) => x.id === t.id);
  if (i >= 0) data.transaksi[i] = t;
  else data.transaksi.push(t);
  return t;
}
