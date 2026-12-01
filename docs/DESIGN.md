# Arah desain Uang Harian

Pegangan visual untuk landing page (`/`) dan aplikasi (`/app/`). Token warna ada di `src/app/globals.css`, sedangkan dokumen ini menjelaskan alasannya. Setiap keputusan punya alasan satu baris. Bila ingin mengubah keputusan, ubah alasannya juga.

Arah ini menggantikan gaya "buku catatan kertas" sebelumnya. Keputusannya diambil pemilik pada 1 Desember 2026 (P7 di BRIEF).

## Design Read

Alat uang belanja yang manis dan lucu untuk perempuan pemegang uang rumah, baik yang sudah berkeluarga maupun yang belum. Kesannya hangat seperti stiker dan celengan, bukan aplikasi bank. Dial: **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **ENERGY 2 (ceria tapi tidak ramai).** Warna pastel dan maskot membuat aplikasi terasa ramah. Angka utama tetap satu di setiap layar supaya pertanyaan "hari ini boleh belanja berapa" tidak tenggelam.
- **RHYTHM 2.** Landing page memakai blok pastel yang bergantian. Layar aplikasi tetap memakai pola daftar yang sama supaya mudah dipelajari.
- **MOTION 2.** Semua gerakan berhenti di `prefers-reduced-motion: reduce`, dan hanya memakai transform dan opacity supaya ringan.
  - **Koin terbang** (`src/ui/komponen/koin-terbang.tsx`). Koin emas bertuliskan "Rp" dilempar dari angka sisa jatah di contoh layar, melengkung sambil berputar pelan dengan jejak kilau, lalu masuk ke celah celengan. Saat koin masuk, celengan memantul kecil, percikan keluar dari celah, dan label "+Rp ... dicelengin" berdenyut. Di ajakan penutup dan layar pertama aplikasi, koin jatuh dari atas ke celengan. Celengannya sendiri diam. Animasi hanya berjalan saat terlihat di layar dan tab aktif, supaya hemat baterai.
  - **Berulang lainnya:** kilau di sekitar maskot berkedip, label melayang di contoh layar bergerak pelan, dan tombol "Catat belanja" di contoh layar berdenyut lembut.
  - **Cerita sehari** (`src/app/_landing/cerita-sehari.tsx`). Contoh layar HP memutar satu hari seperti video pendek: gajian, catat belanja dengan keypad, tutup hari dan celengin (koin terbang ke celengan), jatah besok, sampai tutup bulan. Angkanya sama dengan kartu "Contoh satu bulan". Alasan: pengunjung melihat alurnya sendiri sebelum mencoba, tanpa harus membaca langkah-langkah.
  - **Simulasi sebulan** (`src/app/_landing/sebulan.tsx`). Kalender 30 hari terisi satu hari per 0,6 detik dengan rumus aplikasi; koin untuk hari yang sisanya dicelengin, keranjang untuk hari yang belanjanya lebih (warna persik, bukan merah). Jalur "tanpa patokan harian" menunjukkan kapan tanggal tua dimulai, dan asumsinya ditulis di bawahnya. Alasan: efek "sedikit tiap malam jadi banyak sebulan" lebih terasa bila dilihat bertambah.
  - Keduanya hanya berjalan sendiri saat terlihat di layar dan tab aktif, punya tombol Jeda, dan bisa dipilih per adegan atau per tanggal. Dengan kurangi gerakan, keduanya tidak berjalan sendiri: cerita menampilkan keadaan akhir tiap adegan, simulasi langsung menampilkan hasil sebulan.
  - **Sekali:** stabilo judul tergambar dari kiri, lembar bawah naik, dan batang sisa memendek.
  - **Layar "Hari ini" sengaja tanpa animasi berulang** supaya angka jatah mudah dibaca. Animasi koin hanya muncul di layar pertama aplikasi dan di kartu "Disisihkan periode ini".

## Pengguna dan apa yang terlihat pertama

- Penggunanya ibu rumah tangga, ibu bekerja, pengantin baru, dan anak kos. Biasanya satu HP, sering memegang belanjaan dengan satu tangan.
- **Contoh angka di landing page:** uang masuk Rp 10.000.000, tagihan Rp 3.700.000, jajan anak Rp 25.000 × 22 hari, uang pribadi Rp 750.000, nabung di depan Rp 1.000.000. Sisanya uang harian Rp 4.000.000, jadi jatah Rp 133.333 per hari. Alasan: gaji besar dengan pengeluaran besar tetap terasa pas-pasan, dan hasil hemat sebulan terlihat cukup besar untuk dipakai sendiri. Sumbernya `CONTOH_BULAN` di `src/app/_landing/simulasi-bulan.ts`. Contoh BRIEF (Rp 3.000.000) tetap dipakai test mesin hitung.
- Di aplikasi, yang terlihat pertama adalah **sisa jatah hari ini** dalam angka besar.
- Di landing page, yang terlihat pertama adalah pertanyaan "Hari ini boleh belanja berapa?" dan tombol "Coba gratis sekarang". Simulasi "bulan ini bisa nyisihkan berapa" ada di bagian berikutnya, dengan angka besar.
- Di HP, setelah tombol di bagian atas terlewat, bilah "Coba gratis" menempel di bawah layar (`src/app/_landing/ajakan-melekat.tsx`). Bilah ini sembunyi saat ringkasan simulasi sebulan, ajakan penutup, atau footer terlihat, supaya tidak ada dua tombol yang sama di satu layar.

## Nada: manis dan tidak menghakimi

- **Belanja melebihi jatah tidak ditampilkan dengan merah, ikon peringatan, atau angka minus besar.** Angka besar menjadi Rp 0 dan kalimat di bawahnya menjelaskan apa yang terjadi. Alasan: kelebihan belanja itu wajar dan sudah ditangani rumus.
- **Sebelum belanja uang harian yang melebihi sisa jatah disimpan, aplikasi bertanya sekali** ("Yakin dicatat?") dan menyebut jatah besok yang baru, tanpa warna atau ikon peringatan. Selama mengetik nominal, kalimat kecil di bawah angka menyebut sisa jatah sesudahnya atau besar kelebihannya. Pertanyaan ini juga menahan salah ketik nominal.
- **Bahasa santai.** Landing page memakai "kamu", sedangkan aplikasi memakai kalimat tanpa sapaan. Halaman privasi memakai "Anda" karena isinya formal.
- **Pink aksen hanya untuk aksi utama dan tautan.** Pink itu tidak dipakai untuk galat, supaya tidak terbaca sebagai "salah".

## Palet

| Token | Terang | Gelap | Dipakai untuk | Alasan |
|---|---|---|---|---|
| `latar` | `#FFF4F6` | `#2A1A2E` | Latar halaman | Blush lembut: hangat dan feminin tanpa menyilaukan |
| `permukaan` | `#FFFFFF` | `#36223B` | Kartu, lembar, input | Putih bersih di atas blush membuat kartu "mengambang" |
| `tinta` | `#3D2342` | `#FFF0F5` | Teks utama, angka | Plum tua lebih lembut daripada hitam, kontras tetap tinggi |
| `redup` | `#765A74` | `#D8BDD0` | Keterangan | Turunan plum yang lulus AA di semua latar pastel |
| `garis` | `#F6DBE3` | `#4B3150` | Pemisah dekoratif, lintasan batang sisa | Hiasan, tidak membawa informasi |
| `garis-kuat` | `#A8728C` | `#A07A9A` | Tepi input, tombol kedua | Komponen interaktif butuh kontras non-teks minimal 3:1 |
| `aksen` | `#C7336A` | `#FF86AE` | Tombol utama, tautan, chip terpilih | Pink raspberry, digelapkan supaya teks putih lulus AA |
| `di-aksen` | `#FFFFFF` | `#2A1A2E` | Teks di atas tombol utama | Lulus AA di kedua tema |
| `catatan` | `#FFE6EE` | `#45294B` | Banner pengingat, kartu lembut | Pink muda: terlihat beda tanpa warna alarm |
| `persik`, `mint`, `lila`, `mentega` | pastel | versi redup | Latar kartu dan blok hiasan | Variasi warna supaya terasa ceria; teks di atasnya tetap `tinta`/`redup` |
| `pipi` | `#FFB3C8` | `#B0587A` | Stabilo judul, hiasan | Hanya hiasan |

### Rasio kontras

Dihitung dengan rumus WCAG 2.x. Batas AA: 4,5:1 untuk teks normal, 3:1 untuk teks besar dan komponen non-teks.

| Pasangan | Rasio |
|---|---|
| tinta di latar (terang) | 12,9:1 |
| redup di latar / permukaan / catatan | 5,6 / 6,0 / 5,1:1 |
| redup di persik / mint / lila | 4,9 / 5,1 / 4,9:1 |
| putih di aksen `#C7336A` | 5,1:1 |
| aksen sebagai teks di latar | 4,8:1 |
| garis-kuat `#A8728C` di latar / catatan (non-teks) | 3,6 / 3,3:1 |
| tombol nonaktif: redup di garis (terang / gelap) | 4,6 / 5,3:1 |
| tinta di latar (gelap) | 14,8:1 |
| plum gelap di aksen `#FF86AE` (gelap) | 7,2:1 |
| redup di permukaan / catatan (gelap) | 8,4 / 7,2:1 |
| garis-kuat di permukaan (gelap, non-teks) | 4,0:1 |

Warna yang **gagal** dan tidak dipakai: `garis-kuat` `#C38AA2` hanya 2,6:1 di latar, jadi diganti `#A8728C`.

Fokus keyboard memakai garis 2px warna `tinta` dengan jarak 2px.

## Tipografi

- **Nunito** untuk isi dan angka. Hurufnya membulat dan ramah, tetap jelas di ukuran kecil, dan mendukung `tabular-nums`.
- **Fredoka** untuk judul (`h1`–`h3`, `font-judul`). Bentuknya bulat dan lucu.
- **Font disimpan di repo** (`src/app/fonts`, subset latin, lisensi OFL) dan dimuat lewat `next/font/local`. Alasan: build tidak butuh internet, tidak ada request ke Google (aman untuk CSP dan privasi), dan font ikut tersimpan untuk offline.
- **Angka rupiah selalu `tabular-nums`.** "Rp" di angka fokus ditulis lebih kecil.
- **Ukuran:**
  - Angka fokus: `clamp(2.75rem, 14vw, 4rem)`.
  - Judul landing: `clamp(2.5rem, 8vw, 4.25rem)`.
  - Teks isi minimal 16px, supaya iOS tidak memperbesar input.

## Bentuk

- **Tombol berbentuk pil** (`rounded-full`), input `rounded-2xl`, dan kartu `rounded-3xl`. Alasan: sudut bulat besar terasa lembut dan lucu.
- **Target sentuh** minimal 44px, tombol utama 56px, dan tombol keypad 56px.
- **Bayangan lembut** hanya pada tombol utama landing, contoh layar HP, dan lembar bawah.

## Layout

Satu kode untuk HP dan komputer. Batasnya `lg` (1024px): di bawah itu tampilan HP, di atasnya tampilan komputer. Tablet tetap memakai tampilan HP di tengah layar.

- **HP: satu kolom sempit** (`KOLOM`, maksimal 30rem) dan menu di bawah. Alasan: dipegang satu tangan, jempol dekat menu.
- **Komputer: menu menjadi kolom kiri** (lebar 16rem) dengan maskot dan nama aplikasi. Isi memakai `KOLOM_LEBAR` (maksimal 68rem) dan dibagi dua kolom. Alasan: layar lebar kosong bila isinya tetap 30rem.
  - Hari ini: jatah dan tombol catat di kartu kiri, catatan hari ini dan "Sampai gajian" di kanan.
  - Amplop: tagihan di kiri, amplop di kanan. Celengan: saldo di kiri, riwayat di kanan. Atur: backup di kiri, pengingat dan hapus di kanan.
- **Lembar bawah** di komputer muncul sebagai kotak di tengah layar, bukan dari bawah.

### Form periode bertahap (stepper)

Atur uang sampai gajian, ubah periode, dan tutup periode diisi per langkah: Uang masuk, Tagihan, Amplop, Nabung, lalu Cek dan simpan. Tutup periode punya satu langkah di depan: Sisa uang. Alasan: satu layar panjang berisi semua isian terasa berat di HP.

- Satu langkah, satu judul `h1`. Nama alurnya ditulis kecil di atas judul.
- **Lanjut nonaktif** selama isian langkah itu belum lengkap, dan alasannya tertulis tepat di atas tombol. Baris yang sama sekali kosong boleh dilewati.
- **Jatah per hari selalu terlihat**: di HP di bilah bawah yang menempel, di komputer di kartu kanan bersama ringkasan sementara.
- **Stepper**: di HP berupa bulatan bernomor di atas judul; di komputer berupa daftar bernama di kolom kanan yang ikut bergulir. Langkah yang sudah lewat, dan langkah berikutnya yang isian sebelumnya sudah lengkap, bisa diketuk untuk pindah ke sana.
- Tombol kembali HP mundur satu langkah, sama dengan tombol Kembali di layar.

## Motif identitas

- **Maskot celengan babi** dengan koin bergambar hati (`src/ui/komponen/maskot.tsx`), digambar sebagai SVG inline. Maskot muncul di header landing, contoh layar, ajakan penutup, layar pertama aplikasi, ikon PWA, dan gambar berbagi. Maskot ini selalu dekoratif (`aria-hidden`).
- **Stabilo pink** di bawah kata kunci judul landing.
- **Chip pastel** untuk "Cocok untuk" dan label melayang di contoh layar.
- **Garis putus-putus** seperti nota di antara baris rincian.
- **Batang sisa** di bawah angka sisa jatah dan di setiap amplop. Batang ini memendek saat uang terpakai, dan saat lebih belanja menjadi kosong tanpa warna peringatan.

## Ikon aplikasi

Ikonnya maskot celengan di atas latar pink `#FFE6EE`.

- **Sumber:** `public/ikon.svg` (favicon).
- **Turunan PNG:**
  - 192 dan 512 dibuat dari SVG itu dengan Playwright;
  - versi maskable memakai latar penuh dan maskot di dalam zona aman tengah;
  - `apple-touch-icon` berukuran 180.
- **Gambar berbagi:** dibuat dari `scripts/og.html`, ukuran 1200×630.

## Teks UI

- Bahasa Indonesia sehari-hari, tanpa istilah akuntansi. Contoh: "uang harian", "Celengin", "Uang masuk lagi".
- Rupiah selalu ditulis lewat `formatRupiah`, contoh `Rp 49.333`.
- Tombol menyebut aksinya, contoh: "Catat belanja", "Celengin Rp 12.000", "Kirim catatan hari ini ke WhatsApp".

## Hal yang dihindari

- Merah atau kuning untuk keadaan belanja berlebih.
- Gradien mencolok, glow, dan glassmorphism. Blok pastel polos sudah cukup ceria.
- Kesan aplikasi bank: biru, putih dingin, dan grafik saham.
- Klaim hasil yang tidak bisa dibuktikan, testimoni karangan, dan jumlah pengguna palsu.
