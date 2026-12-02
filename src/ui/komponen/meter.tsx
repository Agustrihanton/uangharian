/**
 * Batang sisa yang memendek saat uang terpakai. Hanya hiasan pendukung: angkanya selalu ditulis
 * sebagai teks di dekatnya, jadi batang disembunyikan dari pembaca layar. Isinya `redup`, bukan
 * `tinta`, supaya tidak menjadi bagian paling berat di layar; tetap 5:1 terhadap lintasan `garis`.
 * Saat terpakai melebihi isi, batang kosong tanpa warna peringatan (DESIGN.md, Nada).
 */
export function MeterSisa({ sisa, dari, tebal = false }: { sisa: number; dari: number; tebal?: boolean }) {
  const persen = dari > 0 ? Math.min(Math.max(sisa / dari, 0), 1) * 100 : 0;
  return (
    <div aria-hidden="true" className={`w-full overflow-hidden rounded-full bg-garis ${tebal ? 'h-2.5' : 'h-1.5'}`}>
      <div className="meter-isi h-full rounded-full bg-redup" style={{ width: `${persen}%` }} />
    </div>
  );
}
