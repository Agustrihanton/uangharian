// Penasihat AI (BRIEF P34): angka audit yang dihitung tepat di HP, dan ringkasan teks yang dikirim ke
// `/api/ai`. Murni, tanpa DOM atau jaringan; hanya membaca `@/lib/anggaran`.
export type * from './tipe';
export { NAMA_ASPEK } from './tipe';
export { KONTEKS_MAKS, bersihkan, denganAuditTerakhir, teksBulanDanaDarurat, teksKonteks } from './konteks';
export {
  TANPA_KETERANGAN,
  hitungMetrikAudit,
  persen,
  rapikanRentang,
  tanggalAuditPertama,
  type AmplopAudit,
  type BelanjaTerbesar,
  type HariAudit,
  type KeteranganAudit,
  type MetrikAudit,
  type PeriodeAudit,
  type PeriodeLaluAudit,
  type RentangAudit,
  type SisihanAudit,
  type TagihanAudit,
} from './metrik';
