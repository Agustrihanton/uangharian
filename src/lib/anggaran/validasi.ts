import { berhasil, gagal, type Hasil } from './hasil';
import { akhirPeriode } from './periode';
import { apakahTanggal } from './tanggal';
import type { DataAnggaran, Periode, Tanggal } from './tipe';

/** Periode harus ada dan aktif, `tanggal` di dalam periode dan tidak melewati hari ini. */
export function periodeUntukDicatat(
  data: DataAnggaran,
  periodeId: string,
  tanggal: Tanggal,
  hariIni: Tanggal,
): Hasil<Periode> {
  const periode = data.periode.find((p) => p.id === periodeId);
  if (!periode) return gagal('PERIODE_TIDAK_DITEMUKAN', 'Periode tidak ditemukan.');
  if (periode.status !== 'aktif') return gagal('PERIODE_DITUTUP', 'Periode ini sudah ditutup dan tidak bisa diubah.');
  if (!apakahTanggal(tanggal) || !apakahTanggal(hariIni)) return gagal('TANGGAL_TIDAK_VALID', 'Tanggal tidak valid.');
  const akhir = akhirPeriode(periode);
  if (tanggal < periode.mulai || tanggal > akhir) {
    return gagal('TANGGAL_DI_LUAR_PERIODE', `Tanggal harus antara ${periode.mulai} dan ${akhir}.`);
  }
  if (tanggal > hariIni) return gagal('TANGGAL_DI_MASA_DEPAN', 'Tanggal tidak boleh melewati hari ini.');
  return berhasil(periode);
}

export function rapikanCatatan(catatan: string | undefined): { catatan?: string } {
  const rapi = catatan?.trim();
  return rapi ? { catatan: rapi } : {};
}
