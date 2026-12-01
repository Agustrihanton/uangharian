# Arsitektur Uang Harian

Pegangan untuk membangun layar di atas fondasi ini. Aturan bisnis lengkap ada di [BRIEF.md](BRIEF.md); dokumen ini menjelaskan bagaimana aturan itu dipetakan ke kode dan API apa yang dipakai UI.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan Next.js |
| `npm run build` | `next build` (static export ke `out/`) lalu `scripts/build-sw.mjs` membuat `out/sw.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | `vitest run --maxWorkers=2` |

## Struktur folder

```
src/
  app/                  Next.js App Router (static export)
    layout.tsx          <html lang="id">, metadata, manifest, registrasi service worker
    page.tsx            Merender <Aplikasi /> (client component)
    daftar-sw.tsx       Mendaftarkan /sw.js hanya di production
    globals.css         Token warna/tipografi (lihat docs/DESIGN.md), fokus, reduced-motion
  ui/                   Lapisan tampilan (client): hanya memanggil lib, tidak menghitung uang
    aplikasi.tsx        Kerangka: layar berbasis hash, antrean tutup hari otomatis, lembar bawah
    data/               PenyediaData (context data + simpan + muat ulang), waktu (hariIni/jam, buatId, meta)
    layar/              Beranda, amplop, celengan, pengaturan, form periode (per langkah), ubah periode, tutup periode, keadaan (memuat/galat/kosong)
    lembar/             Lembar bawah: catat, uang masuk, tutup hari, transfer
    komponen/           Lembar (<dialog>), keypad, angka rupiah, input rupiah, chip pilihan, banner, menu utama, batang sisa, stepper, kerangka wizard
    format.ts           Teks tanggal Indonesia, sisa hari, hari berlaku, peta hash ke layar
    isi-periode.ts      Isian form periode ke InputPeriode, dan galat per langkah wizard (langkah mana yang boleh dibuka)
    keypad-nilai.ts     Logika keypad angka
    label.ts            Nama pos dan riwayat celengan untuk ditampilkan
    pratinjau.ts        Pratinjau alokasi + jatah lewat buatPeriode/tutupPeriode/ubahPeriode dengan meta sementara
  lib/
    anggaran/           Mesin hitung: fungsi murni, tanpa DOM/IndexedDB/Date.now
      tipe.ts           Tipe data (Periode, Transaksi, DataAnggaran, Meta)
      hasil.ts          Hasil<T>, kode galat
      nominal.ts        Validasi nominal, formatRupiah
      tanggal.ts        Aritmetika tanggal YYYY-MM-DD, tanggalLokal, jamLokal
      periode.ts        Alokasi, buat periode, salin susunan, tandai tagihan
      saldo.ts          Fold transaksi menjadi saldo pos harian dan amplop
      jatah.ts          Jatah hari ini
      ringkasan.ts      Data layar beranda per periode
      transaksi.ts      Catat/ubah/hapus pengeluaran, uang masuk tambahan
      tutup-hari.ts     Tutup hari, daftar hari belum ditutup
      celengan.ts       Saldo celengan, transfer ke bank, pengingat transfer
      tutup-periode.ts  Tutup periode dan buat periode baru
      pengingat.ts      Pengingat backup 14 hari
      validasi.ts       Helper internal (tidak diekspor dari index)
      index.ts          Satu-satunya pintu impor: `@/lib/anggaran`
    db/                 IndexedDB: koneksi, repository, persist, backup
      index.ts          Pintu impor: `@/lib/db`
    pengingat/
      ics.ts            Generator file .ics pengingat tutup hari
scripts/build-sw.mjs    Service worker precache seluruh out/ untuk offline
public/manifest.webmanifest
tests/                  Vitest; tests/helpers berisi fixture dan fake IndexedDB
```

## Aturan dependensi

```
app  ->  ui
ui   ->  lib/db  ->  lib/anggaran
ui   ->  lib/anggaran
ui   ->  lib/pengingat  ->  lib/anggaran
```

### Navigasi

Landing page publik ada di `/` (`src/app/page.tsx`, statis; komponen kliennya di `src/app/_landing/`). Hitungan simulasi sebulan di landing (`src/app/_landing/simulasi-bulan.ts`) murni tanpa DOM dan diuji terhadap mesin hitung asli di `tests/ui/simulasi-bulan.test.ts`, supaya angkanya tidak menyimpang dari aplikasi. Aplikasinya satu route `/app/` (satu `app/index.html` yang pasti ada di cache service worker). Layar dipilih dari hash: `#hari-ini`, `#amplop`, `#celengan`, `#atur`, `#periode-baru`, `#ubah-periode`, `#tutup-periode`. Tombol kembali Android berpindah antar hash. Langkah wizard (periode baru, ubah periode, tutup periode) ikut tercatat sebagai `#layar/langkah` lewat `src/ui/navigasi.ts` (`uang`, `tagihan`, `amplop`, `nabung`, `cek`, dan `sisa` di depan untuk tutup periode), jadi tombol kembali mundur satu langkah tanpa membuang isian. Setiap entri riwayat menyimpan langkah-langkah di belakangnya, supaya stepper bisa melompat mundur lewat riwayat. Langkah di hash yang isian sebelumnya belum lengkap (misalnya setelah halaman dimuat ulang) dikembalikan ke langkah pertama yang belum lengkap; setelah disimpan, hash diganti (bukan ditambah) ke `#hari-ini`. Tab atau jendela lain yang terbuka dimuat ulang lewat `BroadcastChannel` setiap kali data disimpan, dipulihkan, atau dihapus. Catat, uang masuk, tutup hari, dan transfer adalah `<dialog>` di atas layar yang sedang terbuka.

Hanya di `npm run dev`: `?tanggal=YYYY-MM-DD&jam=HH:MM` di URL menggantikan jam HP (lihat `src/ui/data/waktu.ts`) untuk mencoba hari kedua, jam pengingat tutup hari (bawaan 21.00), atau hari gajian.

- `lib/anggaran` tidak mengimpor apa pun dari `lib/db`, `lib/pengingat`, React, atau API browser. Semua fungsinya deterministik.
- Fungsi mesin hitung tidak memanggil `Date.now()`, `new Date()`, atau `crypto`. UI memberikan `hariIni`, `jam`, dan `Meta` (sumber id + waktu).
- Fungsi tulis di mesin hitung **tidak menyimpan apa pun**. Mereka mengembalikan record baru; UI menyimpannya lewat repository `lib/db`.

## Konvensi

- **Nominal**: bilangan bulat rupiah (`number`, `Number.isSafeInteger`), maksimal Rp1 triliun per nominal. Tidak ada float. Pembagian memakai `Math.floor`, kecuali garis rencana yang dibulatkan ke atas (lihat Rumus saldo).
- **Tanggal**: string `YYYY-MM-DD` (tipe `Tanggal`) dalam tanggal lokal HP. Ambil dengan `tanggalLokal(new Date())`, jangan `toISOString()` karena itu tanggal UTC (di WIB, pukul 00.00 sampai 06.59 akan tercatat sebagai kemarin).
- **Jam**: string `HH:MM`, ambil dengan `jamLokal(new Date())`.
- **Waktu record** (`dibuatPada`, `diubahPada`, `dihapusPada`, `ditutupPada`): ISO 8601 dari `new Date().toISOString()`.
- **Hasil**: fungsi yang bisa gagal mengembalikan `Hasil<T>`:
  ```ts
  type Hasil<T> = { ok: true; nilai: T } | { ok: false; kode: KodeGalat; pesan: string };
  ```
  `pesan` sudah berbahasa Indonesia dan siap ditampilkan. `kode` untuk logika UI (misalnya menyorot field).
- **Meta**: `{ buatId: () => string; waktu: string }`. Di UI:
  ```ts
  const meta = { buatId: () => crypto.randomUUID(), waktu: new Date().toISOString() };
  ```

## Model data

Saldo tidak pernah disimpan. Semua saldo dihitung ulang dari alokasi periode + daftar transaksi, sehingga bisa diaudit dan dihitung ulang kapan saja.

### Periode

```ts
interface Periode {
  id: string;
  mulai: Tanggal;
  gajianBerikutnya: Tanggal;   // periode berakhir H-1 tanggal ini
  uangMasuk: number;
  tagihan: { id; nama; nominal; sudahDibayar: boolean }[];
  amplop: { id; nama; aturan: AturanAmplop }[];
  nabungDiDepan: number;
  status: 'aktif' | 'ditutup';
  dibuatPada: string;
  ditutupPada?: string;
}

type AturanAmplop =
  | { jenis: 'per-periode'; nominal: number }
  | { jenis: 'per-hari'; nominalPerHari: number; hariBerlaku: number[] }; // 0=Minggu ... 6=Sabtu
```

Hanya boleh ada satu periode `aktif`. Periode tidak boleh bertumpuk tanggalnya.

### Transaksi

Union berdiskriminasi `jenis`. Semua punya `id`, `periodeId`, `tanggal`, `dibuatPada`, dan opsional `diubahPada`, `dihapusPada`, `catatan`.

| `jenis` | Kolom khusus | Pengaruh |
|---|---|---|
| `pengeluaran` | `nominal`, `pos` (`{jenis:'harian'}`, `{jenis:'amplop', amplopId}`, `{jenis:'celengan'}`) | Mengurangi pos terkait |
| `uang-masuk` | `nominal`, `tujuan: 'harian' \| 'celengan'` | Menambah pos harian atau celengan |
| `tutup-hari` | `pilihan: 'celengin' \| 'tambahan' \| 'konfirmasi'`, `nominalDicelengin` | Memindah `bisaDicelengin` (bagian sisa jatah di atas garis rencana) ke celengan bila `celengin` |
| `transfer-bank` | `nominal` | Celengan: belum ditransfer ke sudah ditransfer |
| `tutup-periode` | `harianDicelengin`, `harianDibawa`, `amplop: {amplopId, dicelengin, dibawa}[]` | Mengosongkan sisa pos harian/amplop ke celengan atau ke periode baru |

**Ubah** menimpa record dengan id yang sama dan mengisi `diubahPada`. **Hapus** adalah soft delete: record tetap disimpan dengan `dihapusPada`, mesin hitung mengabaikannya. UI riwayat sebaiknya menyaring `dihapusPada`.

### Rumus saldo

- Pos harian awal = `uangMasuk - totalTagihan - totalAmplop - nabungDiDepan`.
- Saldo pos harian di awal tanggal D = pos harian awal + jumlah efek semua transaksi aktif periode itu dengan `tanggal < D`.
- Jatah hari D = `floor((saldo awal D + uang masuk pos harian bertanggal D) / sisa hari termasuk D)`, atau 0 bila pembilangnya <= 0.
- Garis rencana sesudah hari D (BRIEF P12), `garisRencana` di `saldo.ts`: uang harian yang seharusnya masih ada bila belanja tepat rencana. Dengan s = hari sesudah D sampai akhir periode dan N = jumlah hari periode, G(D) = `ceil(pos harian awal x s / N)` + jumlah `ceil(nominal x s / hari dari k sampai akhir)` untuk tiap uang masuk pos harian bertanggal k <= D (termasuk "Sisa periode lalu"). Tiap komponen dibulatkan ke atas dengan pembagian bilangan bulat yang eksak.
- Yang boleh dicelengin saat hari D ditutup: `bisaDicelengin = max(0, min(sisa jatah D, saldo akhir hari D - G(D)))`. Sisa jatah yang tidak dicelengin tetap di pos harian.
- Saldo amplop = nominal amplop periode itu - pengeluaran amplop - yang dipindah saat tutup periode.
- Celengan berlaku lintas periode: nabung di depan (bertanggal `mulai` periode) + uang masuk ke celengan + celengin tutup hari + celengin tutup periode - pengeluaran dari celengan. Transfer memindah dari "belum" ke "sudah".

### IndexedDB (`jatah-harian`, versi 1)

| Store | keyPath | Index | Isi |
|---|---|---|---|
| `periode` | `id` | - | `Periode` |
| `transaksi` | `id` | `periodeId`, `tanggal` | `Transaksi` |
| `pengaturan` | `kunci` | - | `{ kunci, nilai }` untuk setiap field `Pengaturan` |

```ts
interface Pengaturan {
  jamPengingat: string;          // bawaan '21:00'
  backupTerakhir: Tanggal | null;
  mulaiPakai: Tanggal | null;
  persistDiminta: boolean;
}
```

Perubahan skema berikutnya: naikkan `VERSI_DB` di `db/koneksi.ts`, tambah langkah baru di `DB_UPGRADES` (jangan ubah langkah lama), naikkan `VERSI_SKEMA` di `db/backup.ts`, dan tambahkan migrasi backup versi lama ke baru sebelum validasi di `parseBackup`.

## API publik

### `@/lib/anggaran`

**Tanggal dan nominal**

| Fungsi | Keterangan |
|---|---|
| `tanggalLokal(date): Tanggal` | Tanggal lokal HP |
| `jamLokal(date): string` | Jam lokal `HH:MM` |
| `apakahTanggal(x)`, `apakahJam(x)`, `apakahNominal(x, bolehNol?)` | Type guard validasi |
| `tambahHari(t, n)`, `selisihHari(dari, sampai)`, `daftarTanggal(mulai, akhir)`, `hariDalamMinggu(t)` | Aritmetika tanggal |
| `hitungHariBerlaku(mulai, akhir, hari[])` | Jumlah hari tertentu (misal Senin-Jumat) di rentang |
| `formatRupiah(n)` | `1480000` menjadi `Rp 1.480.000` (spasi tak-putus U+00A0), `-20667` menjadi `-Rp 20.667` |
| `formatAngka(n)` | `1480000` menjadi `1.480.000` tanpa "Rp" dan tanpa tanda minus |

**Periode**

| Fungsi | Keterangan |
|---|---|
| `hitungAlokasi(input): Hasil<Alokasi>` | Pratinjau form. `ok: true` walau alokasi melebihi uang masuk; cek `alokasi.cukup` dan `alokasi.posHarian` (negatif = kurang) |
| `buatPeriode(input, periodeAda, meta): Hasil<{ periode, alokasi }>` | Validasi penuh, menolak alokasi berlebih, periode aktif lain, dan tanggal bertumpuk |
| `alokasiPeriode(periode): Alokasi` | Alokasi periode tersimpan |
| `akhirPeriode(periode): Tanggal` | H-1 gajian |
| `salinSusunan(periodeLama)` | `{ tagihan, amplop, nabungDiDepan }` untuk mengisi form periode baru |
| `tandaiTagihan(periode, tagihanId, sudahDibayar): Hasil<Periode>` | Simpan hasilnya dengan `simpanPeriode` |

`Alokasi`: `{ akhir, jumlahHari, totalTagihan, rincianAmplop: { nama, nominal, jumlahHari | null }[], totalAmplop, nabungDiDepan, totalAlokasi, posHarian, cukup }`.

**Saldo dan jatah**

| Fungsi | Keterangan |
|---|---|
| `ringkasanPeriode(periode, transaksi, hariIni): RingkasanPeriode` | Data beranda: `status` (`belum-mulai`/`berjalan`/`berakhir`), `sisaHari`, `saldoHarian`, `amplop[]`, `tagihanBelumDibayar`, `jatahHariIni` |
| `hitungJatahHari(periode, transaksi, tanggal): Hasil<JatahHari>` | `{ jatah, terpakai, sisaJatah, saldoAwalHari, uangMasukHariIni, saldoAkhirHari, bisaDicelengin, sisaHari, saldoHabis, tutupHari }`. `bisaDicelengin` adalah nominal yang dicelengin bila hari itu ditutup (lihat Rumus saldo) |
| `saldoHarian(periode, transaksi)`, `saldoHarianSebelum(periode, transaksi, tanggal)` | Saldo pos harian |
| `garisRencana(periode, transaksi, tanggal): number` | Garis rencana sesudah `tanggal` (BRIEF P12) |
| `saldoAmplop(periode, transaksi): SaldoAmplop[]` | `{ amplopId, nama, nominal, terpakai, dipindah, sisa }` |
| `transaksiAktif(list)`, `transaksiPeriode(list, periodeId)` | Saring yang tidak terhapus |

`saldoHabis: true` berarti tampilkan pesan "saldo pos harian habis", bukan angka jatah. `sisaJatah` boleh minus (hari ini melebihi jatah).

**Pencatatan**

| Fungsi | Keterangan |
|---|---|
| `catatPengeluaran(data, { periodeId, tanggal, nominal, pos, catatan? }, hariIni, meta)` | `Hasil<TransaksiPengeluaran>`. Ditolak bila tanggal di luar periode, setelah hari ini, periode ditutup, amplop tidak ada, atau membuat celengan minus di titik mana pun pada linimasa (untuk pos celengan) |
| `ubahPengeluaran(data, id, { tanggal, nominal, pos, catatan? }, hariIni, waktu)` | Record yang sama dengan isi baru |
| `hapusPengeluaran(data, id, waktu)` | Record dengan `dihapusPada` |
| `catatUangMasuk(data, { periodeId, tanggal, nominal, tujuan, catatan? }, hariIni, meta)` | `tujuan: 'harian'` menaikkan jatah hari itu juga |

**Tutup hari**

| Fungsi | Keterangan |
|---|---|
| `hariBelumDitutup(periode, transaksi, hariIni, jam, jamTanya): Tanggal[]` | Hari lalu (maksimal 7 ke belakang, dan sesudah hari terakhir yang sudah ditutup) yang belum ditutup, ditambah hari ini bila `jam >= jamTanya`. UI mengisi `jamTanya` dengan `pengaturan.jamPengingat` (bawaan `'21:00'`), dan `'00:00'` untuk tombol manual. `jamTanya` tidak valid menghasilkan `[]`. Urut dari terlama |
| `harusTanyaTutupHari(periode, transaksi, hariIni, jam, jamTanya): boolean` | Tampilkan dialog tutup hari saat aplikasi dibuka |
| `tutupHari(data, { periodeId, tanggal, pilihan }, hariIni, meta)` | `Hasil<TransaksiTutupHari>`. Dengan `j = hitungJatahHari(...)`: bila `j.sisaJatah <= 0` hanya `konfirmasi`. Bila positif, hari ini harus `celengin` saat `j.bisaDicelengin > 0` dan `tambahan` (nominal 0) saat `bisaDicelengin = 0`; hari yang sudah lewat boleh `tambahan`, atau `celengin` bila `bisaDicelengin > 0`. `celengin` menyimpan `nominalDicelengin = bisaDicelengin`. Harus berurutan dari hari terlama; hari sebelum hari terakhir yang sudah ditutup ditolak. Id record tetap `idTutupHari(periodeId, tanggal)` supaya dua tab tidak menutup dua kali. Tombol manual boleh menutup hari ini kapan saja |
| `batalTutupHari(data, { periodeId, tanggal }, hariIni, waktu)` | `Hasil<TransaksiTutupHari>`: record yang sama dengan `dihapusPada` (soft delete). Hanya tutup hari terakhir di periode aktif (`HARI_SUDAH_DITUTUP` untuk hari sebelumnya, `TRANSAKSI_TIDAK_DITEMUKAN` bila belum ditutup), paling lama 7 hari lalu (`HARI_TERLALU_LAMA`), dan ditolak bila celengan jadi minus di titik mana pun pada linimasa (`SALDO_CELENGAN_KURANG`, misalnya celenginnya sudah ditransfer). Menutup ulang tanggal itu menulis record ber-id sama tanpa `dihapusPada` |
| `tutupHariTerakhir(periode, transaksi): TransaksiTutupHari \| null` | Record tutup hari aktif dengan tanggal paling akhir |
| `sesuaikanTutupHari(data, pengeluaran, waktu): TransaksiTutupHari \| null` | Panggil sesudah `catatPengeluaran`/`ubahPengeluaran` berhasil. Bila belanja uang harian untuk tanggal tutup hari terakhir bertambah dan `nominalDicelengin > 0`, mengembalikan record tutup hari dengan `nominalDicelengin = min(lama, bisaDicelengin sesudah belanja)`, pilihan menyesuaikan, dan `diubahPada`. Simpan bersama pengeluarannya lewat `simpanData`. `null` bila tidak ada yang berubah atau bila pengurangan membuat celengan minus |

Konstanta: `BATAS_HARI_KE_BELAKANG = 7`. Jam tanya tutup hari tidak lagi konstanta; nilainya `pengaturan.jamPengingat`.

**Celengan**

| Fungsi | Keterangan |
|---|---|
| `saldoCelengan(semuaPeriode, semuaTransaksi): SaldoCelengan` | `{ belumDitransfer, sudahDitransfer, total, transferTerakhir, setoranPertama }` |
| `sisihanPeriode(periode, transaksi, hariIni): SisihanPeriode` | Total yang disisihkan dalam satu periode (nabung di depan, sisa harian yang dicelengin, uang masuk ke celengan, sisa saat tutup periode), rata-rata celengin per hari, dan perkiraan sampai gajian (`null` sebelum 3 hari) |
| `kekuranganCelengan(semuaPeriode, semuaTransaksi): number` | Kekurangan terbesar celengan sepanjang linimasa (0 bila selalu cukup). Dipakai untuk menolak pengambilan bertanggal mundur, transfer, dan penurunan nabung di depan |
| `tandaiTransfer(data, { nominal, catatan? }, hariIni, meta)` | "Sudah ditransfer ke bank Rp X". Ditolak bila melebihi saldo belum ditransfer |
| `perluPengingatTransfer(saldo, hariIni): boolean` | Saldo belum ditransfer > 0 dan transfer terakhir > 7 hari lalu |

**Tutup periode**

| Fungsi | Keterangan |
|---|---|
| `perluTutupPeriode(periode, hariIni): boolean` | Periode aktif dan tanggal gajian sudah tiba |
| `ringkasanTutupPeriode(periode, transaksi, hariIni)` | `{ bisaDitutup, sisaHarian, amplop[] }` untuk form tutup periode |
| `tutupPeriode(data, periodeId, { harianDicelengin, amplopDicelengin: { [amplopId]: nominal } }, inputPeriodeBaru, hariIni, meta)` | `Hasil<{ periodeLama, periodeBaru, alokasiBaru, transaksi }>`. Simpan semuanya sekaligus dengan `simpanData` |
| `ubahPeriode(data, periodeId, inputUbah, meta)` | Ubah susunan periode aktif (uang masuk, tanggal, tagihan, amplop, nabung). Baris lama membawa `id` supaya pengeluaran amplop dan tanda sudah dibayar tetap tersambung. `Hasil<{ periode, alokasi, transaksi }>`; `transaksi` berisi uang masuk "Sisa periode lalu" yang pindah ke tanggal mulai baru. Ditolak bila ada catatan di luar rentang baru, amplop yang dihapus sudah dipakai (`AMPLOP_SUDAH_DIPAKAI`), atau nabung dikurangi melebihi isi celengan |

**Pengingat backup**: `perluPengingatBackup(backupTerakhir, mulaiPakai, hariIni): boolean` (lebih dari 14 hari).

### `@/lib/db`

Semua fungsi async dan hanya berjalan di browser (client component).

| Fungsi | Keterangan |
|---|---|
| `siapkanPenyimpanan(hariIni): Promise<boolean>` | Panggil sekali saat aplikasi dibuka: mencatat `mulaiPakai` dan meminta `navigator.storage.persist()` satu kali. `true` bila persisten |
| `muatData(): Promise<DataAnggaran>` | Seluruh periode + transaksi (termasuk yang terhapus) |
| `semuaPeriode()`, `ambilPeriode(id)`, `periodeAktif()` | Baca periode |
| `semuaTransaksi()`, `transaksiUntukPeriode(periodeId)` | Baca transaksi |
| `simpanPeriode(p)`, `simpanTransaksi(t)` | Insert atau timpa berdasarkan id |
| `simpanData({ periode?, transaksi? })` | Simpan banyak record dalam satu transaksi DB (atomik) |
| `ambilPengaturan()`, `ubahPengaturan(partial)` | Pengaturan dengan nilai bawaan |
| `eksporBackup(waktu, hariIni): Promise<{ teks, namaFile }>` | JSON backup siap diunduh. Tidak mencatat apa pun |
| `tandaiBackupSelesai(hariIni)` | Catat `backupTerakhir`; panggil hanya setelah file berhasil dibagikan atau diunduh |
| `imporBackup(teks): Promise<Hasil<{ jumlahPeriode, jumlahTransaksi }>>` | Validasi penuh lalu ganti semua data dalam satu transaksi. Gagal = data lama utuh |
| `parseBackup(teks): Hasil<FileBackup>` | Validasi saja (murni), untuk pratinjau sebelum impor |
| `hapusSemuaData()` | Kosongkan periode, transaksi, dan pengaturan dalam satu transaksi DB. UI wajib konfirmasi dulu |
| `tutupDb()` | Menutup koneksi (dipakai test) |

Format file backup: `{ app: 'jatah-harian', versiSkema: 1, diekspor, periode[], transaksi[], pengaturan: { jamPengingat, mulaiPakai } }`.

### `@/lib/pengingat/ics`

| Fungsi | Keterangan |
|---|---|
| `buatIcsTutupHari({ mulai, jam?, uid, dibuatPada }): Hasil<string>` | Acara harian berulang "Tutup hari di Uang Harian" dengan alarm. `jam` bawaan `'21:00'` |
| `NAMA_FILE_ICS` | `uang-harian-tutup-hari.ics` |

Gunakan `uid` yang sama supaya mengimpor ulang dengan jam baru memperbarui acara, bukan menggandakan. UI memakai uid tetap `tutup-hari@jatah-harian` (satu HP, satu acara), jadi tidak perlu field baru di pengaturan.

## Contoh alur

### Membuka aplikasi

```ts
import { tanggalLokal, jamLokal, ringkasanPeriode, harusTanyaTutupHari, hariBelumDitutup,
  saldoCelengan, perluPengingatTransfer, perluPengingatBackup, perluTutupPeriode } from '@/lib/anggaran';
import { siapkanPenyimpanan, muatData, ambilPengaturan } from '@/lib/db';

const sekarang = new Date();
const hariIni = tanggalLokal(sekarang);
const jam = jamLokal(sekarang);

await siapkanPenyimpanan(hariIni);
const data = await muatData();
const pengaturan = await ambilPengaturan();
const periode = data.periode.find((p) => p.status === 'aktif');
if (!periode) { /* tampilkan form periode pertama */ }
else {
  const ringkasan = ringkasanPeriode(periode, data.transaksi, hariIni);
  if (perluTutupPeriode(periode, hariIni)) { /* minta tutup periode */ }
  if (harusTanyaTutupHari(periode, data.transaksi, hariIni, jam, pengaturan.jamPengingat)) {
    const daftar = hariBelumDitutup(periode, data.transaksi, hariIni, jam, pengaturan.jamPengingat); // tanya satu per satu, urut
  }
}
const celengan = saldoCelengan(data.periode, data.transaksi);
const ingatTransfer = perluPengingatTransfer(celengan, hariIni);
const ingatBackup = perluPengingatBackup(pengaturan.backupTerakhir, pengaturan.mulaiPakai, hariIni);
```

### Membuat periode pertama

```ts
const input = {
  mulai: '2026-12-01', gajianBerikutnya: '2026-12-31', uangMasuk: 3_000_000,
  tagihan: [{ nama: 'Listrik', nominal: 300_000 }, { nama: 'SPP', nominal: 500_000 }],
  amplop: [
    { nama: 'Jajan anak', aturan: { jenis: 'per-hari', nominalPerHari: 10_000, hariBerlaku: [1, 2, 3, 4, 5] } },
    { nama: 'Jajan ibu', aturan: { jenis: 'per-periode', nominal: 300_000 } },
  ],
  nabungDiDepan: 200_000,
};
const pratinjau = hitungAlokasi(input);       // tampilkan pos harian 1.480.000, jajan anak 22 hari
const hasil = buatPeriode(input, data.periode, meta);
if (!hasil.ok) tampilkanGalat(hasil.pesan);
else await simpanPeriode(hasil.nilai.periode);
```

### Mencatat, mengubah, menghapus

```ts
const catat = catatPengeluaran(data, { periodeId: periode.id, tanggal: hariIni, nominal: 70_000, pos: { jenis: 'harian' } }, hariIni, meta);
if (catat.ok) {
  // Hari itu sudah ditutup dengan celengin: belanjanya lebih dulu mengurangi celengin (BRIEF P15).
  const tutup = sesuaikanTutupHari(data, catat.nilai, meta.waktu);
  await simpanData({ transaksi: tutup ? [catat.nilai, tutup] : [catat.nilai] });
}

const ubah = ubahPengeluaran(data, id, { tanggal: hariIni, nominal: 40_000, pos: { jenis: 'harian' } }, hariIni, new Date().toISOString());
// ubah: sama dengan catat, termasuk sesuaikanTutupHari
const hapus = hapusPengeluaran(data, id, new Date().toISOString());
// hapus: if (hapus.ok) await simpanTransaksi(hapus.nilai); celengin tidak naik lagi
```

Setelah menyimpan, muat ulang `data` (atau perbarui state lokal dengan record yang sama) lalu hitung ulang ringkasan.

### Tutup hari

```ts
const jatah = hitungJatahHari(periode, data.transaksi, tanggal);
// sisaJatah > 0, bisaDicelengin > 0, tanggal === hariIni: hanya "Celengin Rp bisaDicelengin"
// sisaJatah > 0, bisaDicelengin = 0, tanggal === hariIni: hanya "Tutup hari" (pilihan 'tambahan', nominal 0)
// sisaJatah > 0 untuk hari yang sudah lewat: "Jadi tambahan hari berikutnya", ditambah "Celengin Rp X" bila bisaDicelengin > 0
// bisaDicelengin < sisaJatah: tampilkan alasannya, selisihnya menutup belanja lebih sebelumnya
// selain itu: hanya tombol konfirmasi
const hasil = tutupHari(data, { periodeId: periode.id, tanggal, pilihan: 'celengin' }, hariIni, meta);
if (hasil.ok) await simpanTransaksi(hasil.nilai);

// "Buka lagi" untuk tutup hari terakhir (hari ini atau kemarin di UI):
const terakhir = tutupHariTerakhir(periode, data.transaksi);
const batal = terakhir && batalTutupHari(data, { periodeId: periode.id, tanggal: terakhir.tanggal }, hariIni, new Date().toISOString());
if (batal?.ok) await simpanTransaksi(batal.nilai);
```

### Tutup periode

```ts
const r = ringkasanTutupPeriode(periode, data.transaksi, hariIni);
const inputBaru = { ...salinSusunan(periode), mulai: periode.gajianBerikutnya, gajianBerikutnya: '2027-01-31', uangMasuk: 3_000_000 };
const hasil = tutupPeriode(data, periode.id, { harianDicelengin: 200_000, amplopDicelengin: { [amplopId]: 50_000 } }, inputBaru, hariIni, meta);
if (hasil.ok) {
  const { periodeLama, periodeBaru, transaksi } = hasil.nilai;
  await simpanData({ periode: [periodeLama, periodeBaru], transaksi });
}
```

### Backup dan pengingat kalender

```ts
const { teks, namaFile } = await eksporBackup(new Date().toISOString(), hariIni);
// unduh: new Blob([teks], { type: 'application/json' })

const hasil = await imporBackup(await file.text());
if (!hasil.ok) tampilkanGalat(hasil.pesan);

const ics = buatIcsTutupHari({ mulai: hariIni, jam: pengaturan.jamPengingat, uid: `${uid}@jatah-harian`, dibuatPada: new Date().toISOString() });
// unduh: new Blob([ics.nilai], { type: 'text/calendar' }) dengan nama NAMA_FILE_ICS
```

## Kode galat

`NOMINAL_TIDAK_VALID`, `NAMA_KOSONG`, `TANGGAL_TIDAK_VALID`, `JAM_TIDAK_VALID`, `HARI_BERLAKU_TIDAK_VALID`, `ALOKASI_MELEBIHI`, `PERIODE_TIDAK_DITEMUKAN`, `PERIODE_DITUTUP`, `PERIODE_AKTIF_ADA`, `PERIODE_BERTUMPUK`, `PERIODE_BELUM_BERAKHIR`, `TANGGAL_DI_LUAR_PERIODE`, `TANGGAL_DI_MASA_DEPAN`, `TAGIHAN_TIDAK_DITEMUKAN`, `AMPLOP_TIDAK_DITEMUKAN`, `AMPLOP_SUDAH_DIPAKAI`, `TRANSAKSI_TIDAK_DITEMUKAN`, `SALDO_CELENGAN_KURANG`, `HARI_SUDAH_DITUTUP`, `HARI_SEBELUMNYA_BELUM_DITUTUP`, `HARI_TERLALU_LAMA`, `PILIHAN_TIDAK_VALID`, `BACKUP_TIDAK_VALID`.

## Catatan tafsiran

Aturan BRIEF yang ambigu, beserta tafsiran yang dipakai. Semua bisa diubah di satu tempat beserta test-nya.

1. **Uang masuk tambahan ke pos harian menaikkan jatah hari itu juga.** Jatah = floor((saldo awal hari + uang masuk pos harian hari itu) / sisa hari). Pengeluaran tetap tidak menghitung ulang jatah. (`jatah.ts`)
2. **Hari yang tidak ditutup dianggap "jadi tambahan" tanpa record.** Saldo sisa otomatis tetap di pos harian, jadi aturan "lebih dari 7 hari otomatis tambahan" berlaku tanpa menulis apa pun. Hari lebih dari 7 hari lalu tidak bisa ditutup lagi. (`tutup-hari.ts`)
3. **Nominal celengin disimpan di record tutup hari.** Nominal itu hanya berubah lewat `sesuaikanTutupHari` (butir 22): belanja uang harian yang bertambah untuk tutup hari terakhir menurunkannya, tidak pernah menaikkannya. Menghapus atau menurunkan catatan tidak menaikkan celengin; uangnya tetap di pos harian. Celengin tidak pernah membuat pos harian minus karena `bisaDicelengin <= saldo akhir hari - garis rencana`.
4. **Hari ditutup berurutan dari yang terlama**, supaya jatah hari yang sudah ditutup tidak berubah karena penutupan hari sebelumnya. Hari sebelum hari terakhir yang sudah ditutup (misalnya setelah tanggal mulai dimundurkan) otomatis jadi tambahan.
5. **Pengeluaran dari celengan** mengambil saldo "belum ditransfer" lebih dulu, sisanya dari "sudah ditransfer". Ditolak bila celengan jadi minus di titik mana pun pada linimasa, bukan hanya di saldo akhir. (`celengan.ts`)
6. **Saldo pos harian dan amplop boleh minus.** Pengeluaran dicatat apa adanya; UI memberi peringatan. Transfer ke bank ditolak bila melebihi saldo belum ditransfer.
7. **Pengingat transfer saat belum pernah transfer** memakai tanggal setoran celengan pertama sebagai acuan 7 hari.
8. **Tutup periode**: sisa positif pos harian dan amplop yang tidak dicelengin dibawa ke pos harian periode baru sebagai `uang-masuk` bercatatan "Sisa periode lalu". Uang tidak hilang diam-diam. Sisa minus tidak dibawa dan tidak dicelengin.
9. **Periode hanya bisa ditutup mulai tanggal gajian**, dan periode baru paling cepat mulai tanggal itu (tidak boleh bertumpuk). Gajian yang cair lebih awal (pertanyaan terbuka di BRIEF) belum didukung.
10. **Jumlah hari amplop per hari** dihitung murni dari kalender, tanpa libur nasional atau libur sekolah.
11. **Pengingat backup sebelum backup pertama** memakai `mulaiPakai` (tanggal pertama `siapkanPenyimpanan` dipanggil) sebagai acuan 14 hari.
12. **Transfer ke bank** menempel ke periode aktif (atau periode terbaru) dan boleh bertanggal di luar rentang periodenya, karena celengan lintas periode.
13. **Periode yang sudah ditutup bersifat baca saja**: catat, ubah, hapus, dan tutup hari ditolak dengan `PERIODE_DITUTUP`.
15. **Satu periode paling lama 366 hari** (`MAKS_HARI_PERIODE`), untuk menangkap salah ketik tahun dan menjaga hitungan per hari tetap ringan.
16. **Id record tutup hari, tutup periode, periode lanjutan, dan sisa periode lalu bersifat tetap** (turunan id periode dan tanggal). Dua tab yang melakukan aksi yang sama menulis record yang sama, bukan duplikat.
14. **Sisa pembulatan** floor terkumpul di hari terakhir periode karena sisa hari = 1 dan jatahnya = seluruh saldo.
17. **Surplus hari ini hanya bisa dicelengin** (BRIEF P10, dibatasi P12), supaya sisa terkumpul terpisah dan jatah besok tidak terasa "bertambah". Bila hari ini punya sisa jatah tetapi `bisaDicelengin = 0`, hari ditutup sebagai `tambahan` dengan nominal 0: sisa itu menutup belanja lebih sebelumnya. `tambahan` tetap boleh untuk hari yang sudah lewat, karena belanja hari itu mungkin ada yang lupa dicatat. Menunda tutup hari ini lewat "Nanti saja" membuatnya ditanyakan besok sebagai hari lewat. (`tutup-hari.ts`)
18. **Garis rencana dibulatkan ke atas per komponen** (BRIEF P12): pos harian awal dan tiap uang masuk pos harian masing-masing `ceil`, supaya celengin tidak mengambil uang yang masih direncanakan. Uang masuk bertanggal k dibagi ke hari k sampai akhir periode, karena uang masuk menaikkan jatah hari k itu sendiri (butir 1). Uang masuk ke celengan dan tutup periode tidak ikut garis. (`saldo.ts`)
19. **Sisa pembulatan floor bisa ikut dicelengin beberapa rupiah.** Jatah = floor, garis = ceil, dan sisa bagi pos harian (paling banyak N - 1 rupiah) menumpuk di hari-hari akhir. Contoh: pos harian 1.480.000 selama 30 hari dengan belanja rata 49.333 per hari menyisakan 10 rupiah; mulai hari ke-21 jatah jadi 49.334, dan 1 rupiah per hari di hari ke-21 sampai 29 ikut dicelengin (total 9 rupiah). Kriteria kartu T-530 meminta 0, tetapi mengubah rumus garis untuk itu menggeser angka kriteria lain (hari ke-7 jadi 30.131, bukan 30.133); test mengunci 9. (`tests/anggaran/celengin-surplus.test.ts`)
20. **Pertanyaan tutup hari otomatis mengikuti jam pengingat** (BRIEF P15): `hariBelumDitutup` dan `harusTanyaTutupHari` menerima `jamTanya`, diisi `pengaturan.jamPengingat` (bawaan 21.00). Mengubah jam di layar Atur sekaligus mengubah jam pertanyaan dan jam acara kalender yang diunduh berikutnya. Tombol "Tutup hari" manual memakai `'00:00'`, jadi boleh kapan saja.
21. **Buka lagi tutup hari** (BRIEF P15) hanya untuk tutup hari terakhir dalam 7 hari, lewat soft delete; hari sebelumnya tidak bisa dibuka karena jatah hari-hari sesudahnya sudah dikunci. Ditolak bila celengan jadi minus di linimasa. UI menawarkan "Buka lagi" hanya untuk hari ini atau kemarin, lalu menunda pertanyaan otomatis untuk sisa hari itu supaya lembar tutup hari tidak langsung muncul lagi. (`tutup-hari.ts`, `ui/layar/beranda.tsx`)
22. **Belanja sesudah tutup hari** (BRIEF P15): hanya catatan uang harian yang bertambah untuk tanggal tutup hari terakhir dengan `nominalDicelengin > 0`. Celengin baru = `min(lama, bisaDicelengin sesudah belanja)`, jadi belanja kecil hanya mengurangi celengin sebesar belanjanya dan jatah besok tetap; belanja yang melebihi celengin membuat celengin 0 dan sisanya tersebar ke hari berikutnya. Pilihan record ikut menyesuaikan (`celengin` bila masih > 0, `tambahan` bila sisa jatah masih positif, selain itu `konfirmasi`) supaya tetap lolos validasi backup. Bila pengurangan membuat celengan minus (misalnya sudah ditransfer), record tidak diubah dan kelebihan tersebar seperti sebelum P15. (`tutup-hari.ts`, `ui/lembar/catat.tsx`)

## Keterbatasan yang diketahui

- Hanya pengeluaran yang bisa diubah dan dihapus. Uang masuk tambahan dan transfer belum punya fungsi koreksi; tutup hari hanya bisa dibuka lagi untuk tutup hari terakhir (butir 21).
- P12 mengecilkan hasil hemat palsu tetapi belum menutup kekurangan pos harian. Contoh pasar kartu T-527 (pasar 200.000 tiap hari ke-1, 8, 15, 22, 29, belanja lain 19.200, total tepat 1.480.000) kini mencelengin 120.533 (sebelumnya 298.684), tetapi pos harian akhir masih -120.533 dan jatah hari ke-30 = 0. Kekurangan itu ditutup dari hasil hemat saat tutup periode (BRIEF P13), yang dikerjakan di kartu sesudah T-530.
- Record tutup hari yang disimpan dengan aturan lama (sebelum P12) tidak dihitung ulang.
- Dua tab dengan data basi: tab yang belum memuat ulang bisa menulis ulang record tutup hari lewat `sesuaikanTutupHari` sesudah tab lain membukanya lagi, sehingga hari itu tertutup lagi. Kemungkinannya kecil (satu pengguna, `BroadcastChannel`, dan muat ulang saat tab terlihat).
- Ikon di manifest masih placeholder (lihat DESIGN.md), bukan logo final.
- Uang masuk tambahan memakai langkah konfirmasi, dan tombol transfer serta tutup hari menyebut nominalnya, karena record-record itu belum bisa dikoreksi (tutup hari hanya bisa dibuka lagi yang terakhir).
- Service worker precache semua file `out/` dan melayani cache dulu. Payload RSC Next 16 untuk navigasi klien belum diuji offline; navigasi penuh (`index.html`) sudah dilayani dari cache.
