import { describe, expect, it } from 'vitest';
import {
  METODE_BAYAR_BAWAAN,
  belanjaPerMetode,
  hapusMetodeBayar,
  metodeAktif,
  namaMetode,
  rapikanDaftarMetode,
  tambahMetodeBayar,
  ubahNamaMetodeBayar,
  type MetodeBayar,
  type Transaksi,
} from '@/lib/anggaran';

const bawaan = (): MetodeBayar[] => METODE_BAYAR_BAWAAN.map((m) => ({ ...m }));
const idBaru = () => 'baru';

function pastikanDaftar(hasil: ReturnType<typeof tambahMetodeBayar>): MetodeBayar[] {
  if (!hasil.ok) throw new Error(hasil.pesan);
  return hasil.nilai;
}

describe('daftar metode bayar', () => {
  it('daftar bawaan dimulai dari Tunai dan berisi contoh dompet digital', () => {
    expect(metodeAktif(bawaan()).map((m) => m.nama)).toEqual(['Tunai', 'Transfer bank', 'DANA', 'ShopeePay', 'GoPay', 'OVO']);
  });

  it('merapikan isi penyimpanan: entri rusak dan id ganda dibuang, Tunai selalu ada di depan', () => {
    expect(rapikanDaftarMetode(undefined)).toEqual(bawaan());
    expect(
      rapikanDaftarMetode([
        { id: 'dana', nama: ' DANA ' },
        { id: 'dana', nama: 'DANA lagi' },
        { id: '', nama: 'Tanpa id' },
        { id: 'kosong', nama: '  ' },
        'rusak',
        { id: 'ovo', nama: 'OVO', dihapus: true },
      ]),
    ).toEqual([
      { id: 'tunai', nama: 'Tunai' },
      { id: 'dana', nama: 'DANA' },
      { id: 'ovo', nama: 'OVO', dihapus: true },
    ]);
    expect(rapikanDaftarMetode([{ id: 'tunai', nama: 'Cash', dihapus: true }])).toEqual([{ id: 'tunai', nama: 'Cash' }]);
  });

  it('menambah metode baru di akhir dan menolak nama kosong, terlalu panjang, atau yang sudah ada', () => {
    const daftar = pastikanDaftar(tambahMetodeBayar(bawaan(), '  BCA   mobile ', idBaru));
    expect(daftar.at(-1)).toEqual({ id: 'baru', nama: 'BCA mobile' });

    const kosong = tambahMetodeBayar(bawaan(), '   ', idBaru);
    expect(kosong.ok ? null : kosong.kode).toBe('NAMA_KOSONG');
    expect(tambahMetodeBayar(bawaan(), 'x'.repeat(31), idBaru).ok).toBe(false);
    const ganda = tambahMetodeBayar(bawaan(), 'dana', idBaru);
    expect(ganda.ok ? null : ganda.pesan).toBe('DANA sudah ada di daftar.');
  });

  it('menghapus hanya menyembunyikan dari pilihan; nama tetap terbaca untuk catatan lama', () => {
    const daftar = pastikanDaftar(hapusMetodeBayar(bawaan(), 'ovo'));
    expect(metodeAktif(daftar).map((m) => m.id)).not.toContain('ovo');
    expect(namaMetode(daftar, 'ovo')).toBe('OVO');
    expect(hapusMetodeBayar(daftar, 'ovo').ok).toBe(false);
  });

  it('Tunai tidak bisa dihapus tetapi bisa diganti namanya', () => {
    const hapus = hapusMetodeBayar(bawaan(), 'tunai');
    expect(hapus.ok ? null : hapus.pesan).toContain('tidak bisa dihapus');
    const daftar = pastikanDaftar(ubahNamaMetodeBayar(bawaan(), 'tunai', 'Cash'));
    expect(namaMetode(daftar, undefined)).toBe('Cash');
  });

  it('menambah lagi nama yang pernah dihapus memunculkan id lama, jadi totalnya tidak terpecah', () => {
    const dihapus = pastikanDaftar(hapusMetodeBayar(bawaan(), 'gopay'));
    const kembali = pastikanDaftar(tambahMetodeBayar(dihapus, 'gopay', idBaru));
    expect(kembali.find((m) => m.id === 'gopay')).toEqual({ id: 'gopay', nama: 'gopay' });
    expect(kembali.some((m) => m.id === 'baru')).toBe(false);
  });

  it('mengganti nama menolak nama metode lain yang masih aktif', () => {
    const ganda = ubahNamaMetodeBayar(bawaan(), 'dana', 'OVO');
    expect(ganda.ok).toBe(false);
    expect(pastikanDaftar(ubahNamaMetodeBayar(bawaan(), 'dana', 'dana')).find((m) => m.id === 'dana')?.nama).toBe('dana');
    expect(ubahNamaMetodeBayar(bawaan(), 'hilang', 'Apa saja').ok).toBe(false);
  });

  it('id yang tidak dikenal ditulis Metode lain', () => {
    expect(namaMetode(bawaan(), 'hilang')).toBe('Metode lain');
  });
});

describe('belanjaPerMetode', () => {
  const dasar = { periodeId: 'p', tanggal: '2026-12-01', dibuatPada: 'w', pos: { jenis: 'harian' } as const };
  it('menjumlah per metode, tanpa metode masuk Tunai, mengabaikan yang dihapus dan selain belanja', () => {
    const transaksi: Transaksi[] = [
      { ...dasar, id: '1', jenis: 'pengeluaran', nominal: 10_000 },
      { ...dasar, id: '2', jenis: 'pengeluaran', nominal: 25_000, metodeBayar: 'dana' },
      { ...dasar, id: '3', jenis: 'pengeluaran', nominal: 5_000, metodeBayar: 'dana' },
      { ...dasar, id: '4', jenis: 'pengeluaran', nominal: 99_000, metodeBayar: 'ovo', dihapusPada: 'w' },
      { id: '5', jenis: 'uang-masuk', periodeId: 'p', tanggal: '2026-12-01', dibuatPada: 'w', nominal: 50_000, tujuan: 'harian' },
    ];
    expect(belanjaPerMetode(transaksi)).toEqual([
      { metodeBayar: 'dana', total: 30_000 },
      { metodeBayar: 'tunai', total: 10_000 },
    ]);
  });
});
