# Arah desain Uang Harian

Pegangan visual untuk semua layar. Token warna ada di `src/app/globals.css`; dokumen ini menjelaskan alasannya. Setiap keputusan di bawah punya alasan satu baris. Bila ingin mengubah keputusan, ubah alasannya juga.

## Design Read

Utilitas rumah tangga di ponsel untuk satu orang yang memegang uang belanja keluarga, dengan gaya buku catatan belanja di atas kertas hangat. Dial: **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- **ENERGY 1 (tenang).** Aplikasi dibuka beberapa kali sehari untuk satu pertanyaan: hari ini boleh belanja berapa. Layar yang ramai membuat jawaban itu tenggelam.
- **RHYTHM 2 (konsisten dengan sedikit jeda).** Layar "Hari ini" punya komposisi sendiri dengan satu angka besar. Layar lain (amplop, celengan, pengaturan) memakai pola daftar yang sama supaya mudah dipelajari.
- **MOTION 1 (hampir diam).** Hanya lembar bawah yang naik dan perubahan warna tombol saat ditekan. Semua berhenti di `prefers-reduced-motion: reduce`.

## Pengguna dan apa yang terlihat pertama

- Pengguna: ibu rumah tangga, satu HP, sering memegang belanjaan dengan satu tangan, koneksi tidak selalu ada.
- Yang terlihat pertama di layar utama: **sisa jatah hari ini** dalam angka besar. Semua angka lain mengikuti di bawahnya dengan ukuran jauh lebih kecil.
- Langkah berikutnya selalu satu tombol: "Catat belanja", lebar penuh, di jangkauan jempol.

## Nada: tidak menghakimi

- Saat belanja hari ini melebihi jatah, layar **tidak** memakai merah, ikon peringatan, atau angka minus besar. Angka besar berubah menjadi Rp 0 dan kalimat di bawahnya menjelaskan: "Lebih Rp 20.667 dari jatah. Jatah hari berikutnya menyesuaikan sendiri." Alasan: kelebihan belanja itu wajar dan sudah ditangani rumus; tugas layar hanya memberi tahu, bukan menegur.
- Rose (warna brand) **tidak** dipakai untuk peringatan atau galat karena mudah terbaca sebagai merah "salah". Rose hanya untuk aksi utama.
- Pengingat (transfer celengan, backup) memakai latar kertas yang sedikit lebih gelap, bukan kuning atau merah. Alasan: pengingat itu ajakan, bukan alarm.

## Palet

Dua warna inti dari brand induk Humaira Labs (ink dan paper) ditambah satu aksen (rose). Warna lain adalah turunan netral dari keduanya.

| Token | Terang | Gelap | Dipakai untuk | Alasan |
|---|---|---|---|---|
| `latar` | `#F6F1E7` paper | `#1E1B2E` ink | Latar halaman | Kertas hangat membuat aplikasi terasa seperti buku catatan rumah, bukan aplikasi bank yang putih dingin |
| `permukaan` | `#FFFCF6` | `#26223A` | Kartu, lembar bawah, input | Sedikit lebih terang dari latar supaya kelompok terlihat tanpa garis tebal atau bayangan |
| `tinta` | `#1E1B2E` ink | `#F6F1E7` paper | Teks utama, angka | Pasangan brand, kontras tinggi di kedua tema |
| `redup` | `#5E5869` | `#B3ACBF` | Keterangan, label kecil | Turunan ink yang tetap lulus AA di latar dan permukaan |
| `garis` | `#DDD3C2` | `#3A3452` | Garis pemisah dekoratif (putus-putus) | Hanya hiasan pemisah, tidak membawa informasi |
| `garis-kuat` | `#8A8295` | `#7D7590` | Tepi input, tombol sekunder, chip | Komponen interaktif butuh kontras non-teks minimal 3:1 |
| `aksen` | `#C8324F` rose tua | `#EE5D77` rose terang | Tombol aksi utama, tautan, chip terpilih | Rose brand. Di tema terang digelapkan dari `#D63A5A` agar lulus AA juga sebagai teks di atas paper |
| `di-aksen` | `#FFFFFF` | `#1E1B2E` | Teks di atas tombol rose | Putih di rose tua, ink di rose terang: keduanya lulus AA |
| `catatan` | `#EFE6D3` | `#322D48` | Latar banner pengingat | Kertas lebih gelap: terlihat beda tanpa warna alarm |

### Rasio kontras

Dihitung dengan rumus WCAG 2.x (luminans relatif). Batas AA: 4,5:1 teks normal, 3:1 teks besar dan komponen non-teks.

| Pasangan | Rasio | Hasil |
|---|---|---|
| tinta `#1E1B2E` di latar `#F6F1E7` | 14,8:1 | Lulus |
| redup `#5E5869` di latar `#F6F1E7` | 6,1:1 | Lulus |
| redup `#5E5869` di catatan `#EFE6D3` | 5,5:1 | Lulus |
| putih di aksen `#C8324F` | 5,2:1 | Lulus |
| aksen `#C8324F` sebagai teks di latar `#F6F1E7` | 4,6:1 | Lulus |
| garis-kuat `#8A8295` di latar `#F6F1E7` (non-teks) | 3,3:1 | Lulus |
| tinta `#F6F1E7` di latar `#1E1B2E` (gelap) | 14,8:1 | Lulus |
| tinta `#F6F1E7` di permukaan `#26223A` | 13,6:1 | Lulus |
| redup `#B3ACBF` di permukaan `#26223A` | 7,0:1 | Lulus |
| ink di aksen `#EE5D77` (gelap) | 5,1:1 | Lulus |
| aksen `#EE5D77` sebagai teks di permukaan `#26223A` | 4,7:1 | Lulus |
| garis-kuat `#7D7590` di permukaan `#26223A` (non-teks) | 3,5:1 | Lulus |

Pasangan yang **gagal** dan karena itu tidak dipakai:

- Rose brand asli `#D63A5A` sebagai teks di paper: 4,0:1. Diganti `#C8324F`.
- Putih di `#D63A5A`: 4,55:1, lulus tipis sekali. Diganti `#C8324F` (5,2:1) supaya ada ruang aman.
- Rose `#EE5D77` sebagai teks di banner gelap `#322D48`: 4,0:1. Di dalam banner, tautan memakai warna tinta bergaris bawah, bukan rose.

Fokus keyboard memakai garis 2px warna `tinta` dengan jarak 2px dari elemen (14,8:1 terhadap latar di kedua tema).

## Tipografi

- **Satu keluarga huruf: font sistem** (`system-ui`, Roboto di Android, SF di iPhone). Alasan: tanpa unduhan font di koneksi lambat, build tidak butuh internet, dan angka di Roboto/SF sudah jelas dibaca. Plus Jakarta Sans (studio Indonesia) tetap kandidat untuk nanti bila identitas perlu dipertegas; menambahkannya lewat `next/font/google` membuat build butuh jaringan, jadi ditunda.
- Semua angka rupiah memakai `tabular-nums` supaya digit tidak bergeser saat nilai berubah di keypad dan daftar sejajar rapi.
- Skala (tegas, rasio sekitar 1,25 di teks dan lompatan besar di angka fokus):

| Peran | Ukuran | Berat | Alasan |
|---|---|---|---|
| Angka fokus | `clamp(2.75rem, 14vw, 4rem)` | 700 | Satu-satunya hal yang harus terbaca sekilas; `clamp` menjaga Rp 999.999.999 tetap muat di 360px |
| Angka keypad | `clamp(2.25rem, 11vw, 3rem)` | 700 | Konfirmasi visual nominal yang sedang diketik |
| Judul layar (`h1`) | 1.375rem / 22px | 700 | Cukup jelas tanpa bersaing dengan angka fokus |
| Judul bagian (`h2`) | 1.0625rem / 17px | 700 | Membagi daftar tanpa huruf kapital berjarak lebar |
| Isi | 1rem / 16px | 400 | Ukuran minimum agar iOS tidak memperbesar input |
| Keterangan | 0.875rem / 14px | 400 | Info pendukung, warna `redup` |

- "Rp" di angka fokus ditulis lebih kecil (sekitar 45%) dan berat normal. Alasan: mata langsung ke angka; "Rp" tetap ada untuk kejelasan.
- Tidak ada label huruf kapital dengan spasi lebar, tidak ada font monospace.

## Layout

- **Satu kolom, lebar maksimal 30rem (480px), di tengah.** Alasan: aplikasi ini dipakai di HP; di layar 1280px kolom tetap sempit agar panjang baris nyaman dan tombol tidak melebar tanpa arti. Latar kertas mengisi sisa layar.
- **Navigasi bawah** berisi empat tujuan nyata: Hari ini, Amplop, Celengan, Atur. Tinggi 56px, label teks tanpa ikon. Alasan: empat kata pendek lebih jelas daripada ikon yang harus ditebak, dan jempol menjangkau bagian bawah.
- **Lembar bawah (`<dialog>`)** untuk catat, uang masuk, tutup hari, transfer, dan konfirmasi. Alasan: pengguna tidak kehilangan layar "Hari ini" di belakangnya. Di layar lebar lembar menjadi kotak di tengah dengan lebar yang sama.
- Ruang: kelipatan 4px. Antarbagian 32px, dalam kelompok 12px, padding kartu 16px. Alasan: jarak besar antarbagian menjadi pemisah, jadi tidak perlu garis atau kotak di setiap bagian.

## Bentuk

- Radius: kartu dan lembar 16px, tombol dan input 12px, chip pilihan bulat penuh. Alasan: chip bulat membedakan "pilihan" dari "tombol aksi" dalam sekali lihat.
- Bayangan hanya pada lembar bawah, sebagai penanda lapisan di atas layar. Kartu tidak berbayangan.
- Target sentuh minimal 44px; tombol utama 56px; tombol keypad 64px.

## Motif identitas

- **Angka rupiah besar dengan "Rp" kecil** di layar utama, celengan, dan keypad.
- **Garis putus-putus** seperti nota belanja di antara baris riwayat dan rincian alokasi. Alasan: mengingatkan pada buku catatan belanja, dan membedakan aplikasi ini dari tabel aplikasi keuangan.
- **Batang sisa** tipis di bawah angka sisa jatah dan di tiap amplop: memendek saat uang terpakai, warna tinta di atas `garis`. Alasan: sisa terbaca sekilas tanpa membaca angka. Ini bukan grafik: satu batang, tanpa sumbu, angkanya tetap ditulis sebagai teks, dan saat lebih belanja batang kosong tanpa warna peringatan.
- **Kartu "Sampai gajian"** di bawah catatan hari ini: uang harian, sisa amplop, dan celengan dalam satu nota kecil. Alasan: pengguna tidak perlu pindah layar untuk melihat gambaran periode, tetapi angkanya kecil supaya tidak bersaing dengan sisa jatah.
- **Disisihkan periode ini** di layar Celengan (angka sedang di atas kertas `catatan`) dan satu baris di kartu "Sampai gajian". Alasan: hasil menabung terlihat setiap hari, bukan hanya di akhir periode. Perkiraan sampai gajian baru muncul setelah 3 hari supaya satu hari hemat tidak menghasilkan janji berlebihan.
- Tidak ada ikon dekoratif. Ikon hanya yang berfungsi (hapus angka di keypad, tutup lembar), digambar sebagai SVG inline, selalu dengan nama aksesibel.

## Gerak

- Lembar bawah naik 180ms saat dibuka. Tombol berubah warna saat ditekan. Batang sisa memendek 240ms setelah belanja dicatat. Tidak ada animasi masuk lain.
- Di `prefers-reduced-motion: reduce` semua transisi dimatikan.

## Teks UI

- Bahasa Indonesia sehari-hari, sapaan netral, tanpa istilah akuntansi. Contoh: "uang harian" bukan "pos harian", "Celengin" bukan "alokasikan ke tabungan", "Uang masuk lagi" bukan "pemasukan tambahan".
- Rupiah selalu `Rp 49.333` lewat `formatRupiah` (spasi tak-putus, titik ribuan).
- Tanggal ditulis "Selasa, 1 Desember"; tahun hanya bila berbeda dari tahun ini.
- Tombol menyebut aksinya: "Catat belanja", "Simpan", "Celengin Rp 12.000", "Sudah saya transfer".

## Ikon aplikasi (sementara)

Ikon PWA berupa lingkaran rose tua dengan celah koin berbentuk kapsul di sepertiga atas, di atas kotak paper, tanpa huruf. **Ini placeholder, bukan logo final.** Logo final dibuat terpisah oleh pemilik.

- Celah koin ditambahkan karena lingkaran merah polos di atas latar terang terbaca seperti bendera Jepang.
- File: `public/ikon.svg` (favicon) dan PNG 192, 512, maskable 512, serta `apple-touch-icon.png` 180 yang dibuat ulang dengan `node scripts/buat-ikon.mjs`.
- Jari-jari lingkaran 28% sisi, masih di dalam zona aman ikon maskable.

## Hal yang dihindari

- Gradien, glow, glassmorphism, pola latar.
- Merah atau kuning untuk keadaan belanja berlebih.
- Kartu seragam berderet dengan ikon di setiap judul.
- Grafik dan statistik (di luar lingkup MVP).
- Kesan aplikasi bank: biru, putih dingin, angka saldo besar di setiap layar.
