# Arah desain Uang Harian

Pegangan visual untuk landing page (`/`) dan aplikasi (`/app/`). Token warna ada di `src/app/globals.css`, sedangkan dokumen ini menjelaskan alasannya. Setiap keputusan punya alasan satu baris. Bila ingin mengubah keputusan, ubah alasannya juga.

Arah ini menggantikan gaya "buku catatan kertas" sebelumnya. Keputusannya diambil pemilik pada 1 Desember 2026 (P7 di BRIEF). Di hari yang sama palet dirapikan menjadi **arah A**: pink hanya untuk aksi dan maskot, dan setiap warna punya satu arti (P18 di BRIEF, audit warna kartu T-528).

Pada 2 Desember 2026 arah A dibuat **cerah** (P19 di BRIEF): netral jadi krem persik, kartu dan tombol mendapat bibir padat, dan landing mendapat label seksi dan blok malam.

Di hari yang sama arah itu diganti menjadi **arah lembut** (P21 di BRIEF). Alasannya: bibir padat, tepi tombol tebal, dan bingkai HP tebal terasa brutalist, latar persik di atas blok persik membuat semuanya terbaca satu warna, ikon garis tipis terasa generik, dan landing terlalu panjang (sekitar 19.000 px di HP). Aturan satu warna satu arti tetap. Yang berubah: latar krem hampir putih, bayangan lembut tanpa bibir, tombol kedua dan chip berupa pil krem, ilustrasi Fluent Emoji 3D, menu bawah berikon, dan landing 7 seksi. Daftar pustaka ada di halaman sendiri (`/sumber`) dan landing hanya menautkannya dari footer (P22).

## Design Read

Alat uang belanja yang manis dan lucu untuk perempuan pemegang uang rumah, baik yang sudah berkeluarga maupun yang belum. Kesannya lembut seperti celengan mainan dan stiker bergambar, bukan aplikasi bank. Warna datang dari ilustrasi, maskot, dan tombol, bukan dari latar. Dial: **ENERGY 2 / RHYTHM 2 / MOTION 2**.

- **ENERGY 2 (ceria tapi tidak ramai).** Maskot, ilustrasi 3D, stabilo pink, dan aksen pink membuat aplikasi terasa ramah. Angka utama tetap satu di setiap layar supaya pertanyaan "hari ini boleh belanja berapa" tidak tenggelam.
- **RHYTHM 2.** Landing page memakai satu blok krem untuk kalkulator, satu blok hijau untuk hasil hemat, dan satu blok malam gelap untuk ajakan penutup; sisanya di atas latar. Setiap seksi diawali label kecil yang menyebut topiknya. Satu seksi berisi satu pesan: judul, satu kalimat, lalu gambar atau ubin bergambar. Layar aplikasi tetap memakai pola daftar yang sama supaya mudah dipelajari.
- **MOTION 2.** Semua gerakan berhenti di `prefers-reduced-motion: reduce`, dan hanya memakai transform dan opacity supaya ringan.
  - **Koin terbang** (`src/ui/komponen/koin-terbang.tsx`). Koin emas bertuliskan "Rp" dilempar dari angka sisa jatah di contoh layar, melengkung sambil berputar pelan dengan jejak kilau, lalu masuk ke celah celengan. Saat koin masuk, celengan memantul kecil, percikan keluar dari celah, dan label "+Rp ... dicelengin" berdenyut. Di ajakan penutup dan layar pertama aplikasi, koin jatuh dari atas ke celengan. Celengannya sendiri diam. Animasi hanya berjalan saat terlihat di layar dan tab aktif, supaya hemat baterai.
  - **Berulang lainnya:** kilau di sekitar maskot dan bintang di blok malam berkedip, label melayang di contoh layar bergerak pelan, dan tombol "Catat belanja" di contoh layar berdenyut lembut.
  - **Cerita sehari** (`src/app/_landing/cerita-sehari.tsx`). Contoh layar HP memutar satu hari seperti video pendek: gajian, catat belanja dengan keypad, tutup hari dan celengin (koin terbang ke celengan), jatah besok, sampai tutup bulan. Angkanya dari `CONTOH_BULAN`. Alasan: pengunjung melihat alurnya sendiri sebelum mencoba, tanpa harus membaca langkah-langkah. Cerita hanya berjalan sendiri saat terlihat di layar dan tab aktif, punya tombol Jeda, dan bisa dipilih per adegan. Dengan kurangi gerakan, cerita tidak berjalan sendiri dan menampilkan keadaan akhir tiap adegan.
  - Kalender simulasi 30 hari dihapus pada P21 karena mengulang pesan kalkulator.
  - **Sekali:** stabilo judul tergambar dari kiri, lembar bawah naik, dan batang sisa memendek. Angka sisa jatah di layar Hari ini membesar sekejap (`gerak-angka`) hanya saat nilainya berubah, misalnya sesudah belanja disimpan, supaya terlihat bahwa catatan sudah masuk.
  - **Layar "Hari ini" sengaja tanpa animasi berulang** supaya angka jatah mudah dibaca. Animasi koin hanya muncul di layar pertama aplikasi dan di kartu "Disisihkan periode ini".

## Pengguna dan apa yang terlihat pertama

- Penggunanya ibu rumah tangga, ibu bekerja, pengantin baru, dan anak kos. Biasanya satu HP, sering memegang belanjaan dengan satu tangan.
- **Contoh angka di landing page:** uang masuk Rp 10.000.000, tagihan Rp 3.700.000, jajan anak Rp 25.000 × 22 hari, uang pribadi Rp 750.000, nabung di depan Rp 1.000.000. Sisanya uang harian Rp 4.000.000, jadi jatah Rp 133.333 per hari. Alasan: gaji besar dengan pengeluaran besar tetap terasa pas-pasan, dan hasil hemat sebulan terlihat cukup besar untuk dipakai sendiri. Sumbernya `CONTOH_BULAN` di `src/app/_landing/simulasi-bulan.ts`. Contoh BRIEF (Rp 3.000.000) tetap dipakai test mesin hitung.
- Di aplikasi, yang terlihat pertama adalah **sisa jatah hari ini** dalam angka besar.
- Di landing page, yang terlihat pertama adalah pertanyaan "Hari ini boleh belanja berapa?", satu kalimat, dan tombol "Coba gratis". Kalkulator "bulan ini bisa nyisihkan berapa" ada sesudah cara kerja, dengan angka besar.
- Di HP, setelah tombol di bagian atas terlewat, bilah "Coba gratis" menempel di bawah layar (`src/app/_landing/ajakan-melekat.tsx`). Bilah ini sembunyi saat ajakan penutup atau footer terlihat, supaya tidak ada dua tombol yang sama di satu layar.

### Struktur landing

Tujuh seksi, masing-masing satu pesan. Alasan: menurut Nielsen Norman Group (2018), 74% waktu melihat halaman habis di dua layar pertama, jadi yang penting harus terbaca cepat dan sisanya tidak perlu panjang.

1. **Hero:** label kecil "Untuk yang pegang uang belanja rumah", judul, satu kalimat, tombol "Coba gratis" dan "Hitung punya saya", contoh layar HP.
2. **Cara kerja:** tiga ubin langkah bergambar (kunci tagihan, jatah harian, sisa malam dicelengin), lalu cerita sehari.
3. **Hitung sendiri:** kalkulator di blok krem.
4. **Hasil hemat:** blok hijau, empat ubin ide sisa jatah, dan pesan usulan ke pasangan.
5. **Aman dan praktis:** empat ubin (tanpa akun dan rekening, bisa tanpa internet, backup ke file, kirim ke WhatsApp).
6. **Tanya jawab:** enam pertanyaan dalam satu daftar, termasuk cara pasang di layar utama.
7. **Ajakan penutup:** blok malam.

Tautan **Traktir cendol** (hati `aksen`, P23) ada di header mulai layar `sm`. Di HP header tidak muat tiga isi, jadi tautan itu pindah ke bawah tombol hero.

**Footer** memuat satu kalimat kredit ("Cara kerjanya disusun dari penelitian ekonomi perilaku") dan tautan ke halaman **Daftar pustaka** (`/sumber`), kebijakan privasi, aplikasi, Trakteer, dan lisensi ilustrasi. Halaman Daftar pustaka berisi daftar gaya APA (data di `src/app/sumber/pustaka.ts`), lalu ringkasan temuan di bawahnya.

## Nada: manis dan tidak menghakimi

- **Belanja melebihi jatah tidak ditampilkan dengan merah, ikon peringatan, atau angka minus besar.** Angka besar menjadi Rp 0 dan kotak lila dengan ikon keranjang di bawahnya menjelaskan apa yang terjadi (`KotakStatus`, `src/ui/komponen/kotak-status.tsx`). Alasan: kelebihan belanja itu wajar dan sudah ditangani rumus. Data keuangan berwarna merah terbukti membuat orang lebih pesimis dan menghindari risiko (Bazley, Cronqvist & Mormann, 2021, *Management Science*).
- **Hari yang sisanya sudah dicelengin juga menampilkan Rp 0, jadi dibedakan dengan kotak hijau** berikon bulatan bertitik: "Hari ini sudah ditutup. Rp ... masuk celengan." Alasan: tanpa kotak itu, hari yang hemat dan hari yang lebih belanja terlihat sama.
- **Sebelum belanja uang harian yang melebihi sisa jatah disimpan, aplikasi bertanya sekali** ("Yakin dicatat?") dan menyebut jatah besok yang baru, tanpa warna atau ikon peringatan. Selama mengetik nominal, kalimat kecil di bawah angka menyebut sisa jatah sesudahnya atau besar kelebihannya. Pertanyaan ini juga menahan salah ketik nominal.
- **Bahasa santai.** Landing page memakai "kamu", sedangkan aplikasi memakai kalimat tanpa sapaan. Halaman privasi memakai "Anda" karena isinya formal.
- **Pink aksen hanya untuk aksi dan pilihan aktif.** Pink itu tidak dipakai untuk galat, pengingat, atau uang tersisih, supaya tidak terbaca sebagai "salah" atau "hadiah".
- **Galat dibedakan lewat bentuk, bukan hue baru:** latar `permukaan`, tepi 2px `tinta`, teks tebal, dan `role="alert"` (`KOTAK_GALAT` di `src/ui/komponen/gaya.ts`). Pengingat dan info memakai `KOTAK_INFO` (latar `catatan`, tanpa tepi). Alasan: sebelumnya galat dan pengingat backup berwarna sama.

## Palet

**Satu warna, satu arti.** Warna yang membawa arti (`aksen`, `sisih`, `lebih`) tidak boleh dipakai sebagai hiasan, dan satu arti tidak boleh punya dua warna. Bila menambah token, tulis artinya di tabel ini, bukan hanya alasan estetikanya.

| Token | Terang | Gelap | Arti, dipakai untuk | Alasan |
|---|---|---|---|---|
| `latar` | `#FFFCF8` | `#1E1A1E` | Latar halaman | Krem hampir putih: tidak dingin seperti bank, tidak persik dan tidak blush supaya pink tombol paling menonjol |
| `permukaan` | `#FFFFFF` | `#2A232A` | Kartu, lembar, input, kotak galat, menu bawah, ubin ilustrasi | Putih bersih di atas latar krem; pemisahnya dibantu tepi tipis dan bayangan lembut |
| `tinta` | `#32262E` | `#F8F0F4` | Teks utama, angka, langkah stepper yang selesai, bingkai contoh HP | Angka uang netral: tidak terbaca "baik" atau "buruk" |
| `redup` | `#6C5C66` | `#CCBEC8` | Keterangan, label seksi landing, isi batang sisa dan batang kemajuan cerita | Lulus AA di semua latar, termasuk `sisih` dan `lebih`; sebagai batang tidak seberat `tinta` |
| `garis` | `#F1E6DC` | `#3A323A` | Pemisah dekoratif, lintasan batang sisa, tombol nonaktif | Hiasan, tidak membawa informasi |
| `garis-kuat` | `#8C7A86` | `#8F808C` | Tepi input 1,5px, bulatan stepper berikutnya, garis putus-putus nota | Kolom isian butuh batas terlihat dengan kontras non-teks minimal 3:1 |
| `aksen` / `aksen-tekan` | `#C7336A` / `#A9285A` | `#FF86AE` / `#FFA3C2` | Aksi: tombol utama, tautan, chip terpilih, ikon menu aktif, langkah aktif | Pink raspberry sebagai identitas; beda keluarga dengan hijau karena "Catat belanja" bukan hadiah |
| `aksen-bibir` | `#8F2049` | `#B3466F` | Warna bayangan lembut tombol utama (`shadow-tombol`) | Aksen yang digelapkan, bukan arti baru; namanya sisa gaya bibir P19 |
| `di-aksen` | `#FFFFFF` | `#1E1A1E` | Teks di atas tombol utama | Lulus AA di kedua tema |
| `catatan` | `#FBF0E4` | `#3B2C2E` | Pengingat, info, tombol kedua, chip yang belum dipilih, tombol keypad, blok kalkulator landing | Krem tipis: cukup terlihat di atas putih dan latar, tidak pink supaya pengingat dan tombol kedua tidak mirip aksi atau hadiah |
| `sorot` | `#FCE8EE` | `#3A2E37` | Hover dan tekan, pil menu aktif | Keadaan interaksi dipisah dari arti |
| `tepi` / `bayang` | `rgb(120 70 50 / .10)` / `rgb(110 60 50 / .20)` | `rgb(255 240 246 / .08)` / `rgb(0 0 0 / .55)` | Tepi 1px kartu (`kartu`, `stiker`); `bayang` adalah warna semua bayangan lembut: `shadow-kartu`, `shadow-ponsel`, `shadow-lembar` | Tembus pandang supaya warnanya ikut latar di bawahnya (krem, hijau, lila); hiasan, tidak membawa arti |
| `tirai` | `rgb(50 38 46 / .45)` | `rgb(0 0 0 / .6)` | Tirai gelap di belakang lembar bawah, juga di contoh layar landing | Meredupkan halaman supaya perhatian pindah ke lembar; keadaan, tidak membawa arti |
| `malam` / `di-malam` / `malam-redup` | `#3A2236` / `#FFF4EE` / `#DCC6D4` | `#140E15` / `#F8F0F4` / `#CCBEC8` | Blok ajakan penutup landing dan teksnya | Suasana tutup hari saat sisa jatah dicelengin; plum, bukan keluarga lila `lebih` |
| `sisih` / `sisih-kuat` | `#DCF2E6` / `#2E7555` | `#1C3A2D` / `#7DD2A8` | Uang tersisih: nabung di depan, sisa yang dicelengin, kartu "Disisihkan periode ini" | Di bursa Indonesia hijau berarti naik; satu warna untuk ketiganya karena aplikasi menjumlahkannya jadi satu angka |
| `lebih` / `lebih-kuat` | `#ECE8F7` / `#665A9B` | `#2D2844` / `#B4A8E8` | Belanja melebihi jatah atau isi amplop | Keluarga biru-ungu lembut; bukan merah dan bukan kuning peringatan |
| `pipi` | `#FFB3C8` | `#B0587A` | Stabilo kata kunci judul landing, garis kecil di label seksi | Hanya hiasan, satu-satunya pink yang bukan aksi |

Warna yang dihapus: `persik`, `mint`, `lila`, `mentega`. Keempatnya dulu dipakai bergiliran sebagai hiasan dan kadang membawa arti, kadang tidak. Mint berarti "dicelengin" di landing tetapi tidak pernah muncul di aplikasi.

Maskot celengan, ikon PWA, dan warna koin tidak diubah oleh arah A maupun arah lembut. Pengganti maskot masih menunggu uji pilihan (lihat laporan T-528).

**Warna di dalam gambar bukan token.** Maskot, koin, dan ilustrasi Fluent Emoji memakai warna gambarnya sendiri dan tidak membawa arti (P21). Contohnya, daun hijau di ilustrasi sayur tidak berarti uang tersisih. Aturan satu warna satu arti berlaku untuk warna antarmuka: latar, tombol, teks, kartu berwarna, dan status uang.

### Rasio kontras

Dihitung dengan rumus WCAG 2.x. Batas AA: 4,5:1 untuk teks normal, 3:1 untuk teks besar dan komponen non-teks.

| Pasangan | Terang | Gelap |
|---|---|---|
| tinta di latar / permukaan / catatan / sorot / sisih / lebih | 14,14 / 14,46 / 12,87 / 12,34 / 12,32 / 12,02 | 15,36 / 13,67 / 11,83 / 11,54 / 11,09 / 12,52 |
| redup di latar / permukaan / catatan / sorot / sisih / lebih | 6,11 / 6,25 / 5,56 / 5,33 / 5,32 / 5,19 | 9,63 / 8,57 / 7,42 / 7,24 / 6,95 / 7,85 |
| tombol nonaktif: redup di garis | 5,09 | 6,93 |
| di-aksen di aksen / aksen-tekan | 5,11 / 6,69 | 7,59 / 9,22 |
| aksen sebagai teks di latar / permukaan / catatan | 5,00 / 5,11 / 4,55 | 7,59 / 6,76 / 5,85 |
| sisih-kuat di permukaan / latar / sisih | 5,54 / 5,41 / 4,72 | 8,49 / 9,54 / 6,89 |
| lebih-kuat di permukaan / latar / lebih | 6,00 / 5,86 / 4,99 | 7,07 / 7,95 / 6,48 |
| permukaan di tinta (angka di bulatan stepper) | 14,46 | 13,67 |
| tinta di pipi (judul besar, cukup 3:1) | 8,63 | 4,15 |
| di-malam / malam-redup di malam | 13,29 / 8,94 | 17,00 / 10,66 |
| garis-kuat di latar / permukaan / catatan / sorot / sisih (non-teks) | 3,92 / 4,01 / 3,56 / 3,42 / 3,41 | 4,61 / 4,11 / 3,55 / 3,47 / 3,33 |
| batang redup di garis (non-teks) | 5,09 | 6,93 |

Tinta di `pipi` gelap hanya 4,15:1, jadi `pipi` hanya boleh di bawah judul besar, tidak untuk teks kecil.

Aksen sebagai teks di `catatan` terang 4,55:1, tepat di atas batas AA, jadi hindari teks pink kecil di atas `catatan`. Tombol kedua dan chip berupa pil `catatan` tanpa tepi: kontras pil terhadap putih hanya 1,12:1, jadi tombol dikenali lewat labelnya, sama seperti tombol berlabel lain. Di tema terang, tombol pink di blok malam hanya 2,81:1 terhadap `malam`. Tombol tetap dikenali lewat labelnya, jadi jangan pakai tombol tanpa label di blok malam.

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
- **Target sentuh** minimal 44px, tombol utama 56px, dan tombol keypad 56px (48px di layar pendek, lihat Layout).
- **Kartu lembut.** Kartu putih memakai utilitas `kartu`: latar `permukaan`, tepi 1px `tepi`, dan bayangan lembut menyebar `shadow-kartu`. Kartu berwarna (`sisih`, `lebih`) memakai `stiker` (tepi dan bayangan saja). Alasan: latar dan kartu yang warnanya berdekatan butuh pemisah, dan bayangan lembut terasa ringan, sedangkan bibir padat P19 terasa brutalist.
- **Tombol tanpa bibir.** Tombol utama memakai bayangan lembut berwarna `aksen-bibir` (`shadow-tombol`). Tombol kedua, chip yang belum dipilih, dan tombol keypad berupa pil `catatan` tanpa tepi. Saat ditekan, tombol sedikit mengecil (`active:scale-[0.98]`). Tombol nonaktif tanpa bayangan. Tombol konfirmasi yang tidak bisa dibatalkan ("Ya, hapus semuanya", "Ya, buka lagi") diberi tepi 2px `tinta` supaya beda dari tombol Batal di sebelahnya.
- **Input** memakai tepi 1,5px `garis-kuat`, bukan 2px, supaya batasnya terlihat tanpa terasa tebal.
- **Contoh layar HP** di landing memakai bingkai tipis `tinta` (7px) seperti HP sungguhan dan bayangan `shadow-ponsel`, tanpa cincin putih di dalam bingkai.
- Semua bayangan memakai token `bayang` (atau `aksen-bibir` untuk tombol utama), bukan warna tulis tangan.

## Layout

Satu kode untuk HP dan komputer. Batasnya `lg` (1024px): di bawah itu tampilan HP, di atasnya tampilan komputer. Tablet tetap memakai tampilan HP di tengah layar.

- **HP: satu kolom sempit** (`KOLOM`, maksimal 30rem) dan menu di bawah. Alasan: dipegang satu tangan, jempol dekat menu.
- **Komputer: menu menjadi kolom kiri** (lebar 16rem) dengan maskot dan nama aplikasi. Isi memakai `KOLOM_LEBAR` (maksimal 68rem) dan dibagi dua kolom. Alasan: layar lebar kosong bila isinya tetap 30rem.
  - Hari ini: jatah dan tombol catat di kartu kiri, catatan hari ini dan "Sampai gajian" di kanan, keduanya di dalam kartu. Baris belanja yang bisa ditekan untuk diubah diberi panah kecil `garis-kuat` di kanan nominalnya; baris periode lama tidak punya panah. Pengingat (transfer celengan, backup, memori penuh) tampil sesudah kartu jatah di HP dan di atas kolom kanan di komputer, supaya angka jatah dan tombol Catat belanja tidak terdorong turun; saat periode belum mulai atau sudah berakhir pengingat tetap di bawah kepala layar. Di HP, jatah dan tombolnya juga berada di satu kartu yang sejajar dengan isi lain. Di layar 360px padding kartu 12px dan label tombol kedua 15px, supaya "Uang masuk lagi" dan "Tutup hari" tetap satu baris.
  - Catatan periode ini (BRIEF P27): total belanja dan rinciannya di kiri (menempel saat digulir), kartu per hari di kanan, terbaru di atas. Di HP keduanya bertumpuk. Keadaan jatah tiap hari memakai ikon `sisih-kuat` untuk yang dicelengin dan `lebih-kuat` untuk lebih belanja, teksnya tetap `redup`. Yang tampil lebih dulu 31 hari terbaru; hari yang lebih lama dimuat per 31 hari lewat tombol "Tampilkan ... hari sebelumnya", karena periode boleh sampai 366 hari dan menggambar semuanya sekaligus membuat HP tersendat. Di bawah ringkasan ada daftar Periode sebelumnya (P28); satu periode lama dibuka dengan susunan yang sama berjudul "Catatan periode lalu", tautan kembalinya "Periode ini", dan barisnya tidak bisa ditekan. Kartu hari yang ada belanjanya ditutup tombol teks "Kirim ke WhatsApp" dengan ikon gelembung chat (P31), dipisah garis putus seperti baris catatan. Rekap semua hari dikirim lewat tombol kedua lebar penuh di bawah ringkasan total.
  - Amplop: tagihan di kiri, amplop di kanan, masing-masing di kartu dengan ilustrasi di judulnya. Celengan: saldo di kiri, riwayat di kanan. Atur: periode, metode bayar, penyimpanan, backup, dan pulihkan di kiri; sembunyikan angka, pengingat, dan hapus di kanan. Setiap topik Atur ada di kartunya sendiri dengan ilustrasi kecil, dan langkah pasang kalender dilipat. Topik yang jarang dipakai (Pulihkan dari file backup, Pengingat tutup hari, Hapus semua data) berupa kartu terlipat yang dibuka dengan menekan judulnya; kartu Pengingat yang tertutup menulis jam sekarang. Pulihkan langsung terbuka selama HP belum punya data, karena saat itu orang datang untuk memulihkan.
  - Coretan (beta, BRIEF P25): daftar seperti Celengan, pengantar dan tombol Coretan baru di kiri, coretan tersimpan di kanan. Satu coretan dibuka tanpa menu seperti wizard: judul dan tanggal di atas (tanggal berupa kolom berikon kalender yang membuka popup pilihan yang sama dengan Catat belanja: Hari ini, Kemarin, Tanggal lain), isian di kiri, total dan tombol WhatsApp serta Selesai di kartu kanan; di HP bilah total menempel di bawah supaya total selalu terlihat saat mengetik. Tiap barang dua baris: nama dengan tombol hapus, lalu harga dengan tombol kurang dan tambah jumlah (pil `catatan` 44px). Subtotal `jumlah × harga` muncul bila jumlah lebih dari 1. Label Beta berupa pil `catatan` dengan teks `redup`, tanpa warna baru.
- **Lembar bawah** di komputer muncul sebagai kotak di tengah layar, bukan dari bawah. Sudutnya 1,5rem, sama dengan kartu. Lembar ikut tertutup bila layar di belakangnya berganti.
- **Lembar bernominal** (Catat belanja, Uang masuk lagi) disusun seperti kalkulator: angka yang diketik, satu baris akibatnya, keypad, dan tombol simpan berada dalam satu blok (`PapanNominal`, `src/ui/komponen/papan-nominal.tsx`) yang menempel di bawah lembar; isian lain bergulir di atasnya. Alasan: nominal adalah satu-satunya isian wajib, dan sebelumnya keypad terdorong ke bawah lipatan sehingga harus menggulir dulu di setiap catatan. Di layar yang tingginya di bawah 560px blok itu ikut bergulir, karena lebih tinggi dari lembarnya. Di layar pendek (di bawah sekitar 760px, `useLayarPendek`) lembarnya merapat supaya semua isian tetap terlihat di HP 360×640: label isian teks pindah ke placeholder, tombol keypad 48px dengan jarak 6px, dan lembar boleh setinggi 97% layar.
- **Pilihan ringkas** (`PilihanRingkas`, `src/ui/komponen/pilihan-ringkas.tsx`): di Catat belanja, sumber uang, metode bayar, dan tanggal diringkas jadi satu baris tombol `catatan` berisi label kecil, nilai sekarang, dan panah bawah seperti kolom pilihan (Dari, Bayar, Tanggal). Alasan: ketiganya jarang diganti, dan tiga kelompok chip yang selalu terbuka memakan sekitar 300px.
- **Popup pilihan** (`LembarPilihan`, `src/ui/komponen/lembar-pilihan.tsx`): menekan tombol pilihan ringkas membuka lembar kecil di atas lembar catat, berisi semua pilihan sebagai daftar ke bawah (baris 56px, keterangan `redup` di bawah label, misalnya sisa amplop). Pilihan yang berlaku diberi latar `sorot`, huruf tebal, dan centang `aksen`. Satu ketukan memilih dan menutup, lalu fokus kembali ke tombolnya. Popup tanggal berisi Hari ini, Kemarin, dan baris "Tanggal lain" yang membuka kalender bawaan HP. Alasan: chip yang digeser ke samping menyembunyikan sebagian pilihan, sedangkan daftar ke bawah memperlihatkan semuanya sekaligus; `<select>` bawaan tidak bisa memuat keterangan dan kalender, dan tampilannya berbeda di tiap HP.
- **Popup versi baru** (BRIEF P29, `src/app/daftar-sw.tsx`): kartu `kartu` di atas layar dengan ilustrasi kado, judul, satu kalimat, tombol pil `aksen` "Muat ulang", dan tautan "Nanti". Di atas, bukan di bawah, supaya tidak menutupi menu bawah dan bilah "Coba gratis" di landing. Tidak memakai tirai dan tidak memindah fokus, karena pengguna bisa sedang mengetik nominal.

### Form periode bertahap (stepper)

Atur uang sampai gajian, ubah periode, dan tutup periode diisi per langkah: Uang masuk, Tagihan, Amplop, Nabung, lalu Cek dan simpan. Tutup periode punya satu langkah di depan: Sisa uang. Alasan: satu layar panjang berisi semua isian terasa berat di HP.

- Satu langkah, satu judul `h1`. Nama alurnya ditulis kecil di atas judul.
- **Lanjut nonaktif** selama isian langkah itu belum lengkap, dan alasannya tertulis tepat di atas tombol. Baris yang sama sekali kosong boleh dilewati.
- **Jatah per hari selalu terlihat**: di HP di bilah bawah yang menempel, di komputer di kartu kanan bersama ringkasan sementara.
- **Stepper**: di HP berupa bulatan bernomor di atas judul; di komputer berupa daftar bernama di kolom kanan yang ikut bergulir. Langkah yang sudah lewat, dan langkah berikutnya yang isian sebelumnya sudah lengkap, bisa diketuk untuk pindah ke sana.
- Tombol kembali HP mundur satu langkah, sama dengan tombol Kembali di layar.

### Layar Penasihat (BRIEF P34)

- **Grafik memakai token yang sudah ada, tanpa palet kategori baru.** Netral aplikasi gagal sebagai palet kategori (validator dataviz: pita terang dan batas kroma), jadi tidak ada grafik yang membedakan banyak seri lewat warna. Pembagian uang masuk tetap daftar meter per baris (nama, batang, persen), bukan donat.
- **Belanja uang harian dibanding jatah** (`src/ui/penasihat/grafik.tsx`, recharts): kolom `tinta`, kolom hari yang lebih jatah `lebih-kuat` (arti yang sama dengan kotak lila), jatah hari itu garis tangga putus-putus `garis-kuat` karena garis itu batas. Pasangan `tinta`/`lebih-kuat` lolos validator di dua tema (beda warna normal 23,9 terang, 21,6 gelap); `garis-kuat`/`lebih-kuat` tidak lolos di tema terang (12,5), jadi tidak dipakai berdampingan sebagai kolom. Posisi kolom terhadap garis jatah tetap jadi penanda utama, ikon keranjang di legenda dan tooltip jadi penanda kedua.
- **Belanja per hari dalam minggu:** satu warna `garis-kuat`, hari terbesar ditekankan `tinta` (bentuk penekanan, beda 31,4 terang dan 34,6 gelap).
- Grid `garis`, sumbu dan teks `redup`, sorot saat disentuh `sorot`. Setiap grafik punya "Lihat sebagai tabel", jadi angka tidak hanya bisa dibaca lewat warna atau tooltip. Mode sembunyikan angka menyembunyikan label sumbu rupiah dan menyamarkan tooltip dan tabel.
- Skor audit adalah angka utama: Nunito tebal tanpa `tabular-nums`, bukan Fredoka.
- **Stepper mengaudit** (`src/ui/penasihat/stepper-audit.tsx`) memakai warna stepper wizard: langkah aktif cincin berputar `aksen`, langkah selesai bulatan `tinta` bercentang, langkah berikutnya bulatan bertepi `garis-kuat`. Maskot melayang dan koinnya masuk celengan selama audit berjalan. Dengan kurangi gerakan, cincin tidak berputar dan maskot diam; teks langkah tetap berganti.
- "Dari mana jatah harian?" (`src/ui/penasihat/istilah.tsx`) ditulis seperti nota (`garis-nota`): uang masuk dikurangi tagihan, amplop, dan nabung menjadi uang harian, lalu dibagi hari menjadi jatah. Alasan: pengguna bingung membedakan uang harian dan jatah harian.

## Motif identitas

- **Maskot celengan babi** dengan koin bergambar hati (`src/ui/komponen/maskot.tsx`), digambar sebagai SVG inline. Maskot muncul di header landing, contoh layar, tanya jawab, ajakan penutup, layar pertama aplikasi, layar memuat ("Membuka catatan…", muncul sesudah jeda 200 ms supaya tidak berkedip), kepala layar Hari ini di HP (diam), ikon PWA, dan gambar berbagi. Maskot ini selalu dekoratif (`aria-hidden`).
- **Ilustrasi** (`Ilustrasi` dan `UbinIlustrasi`, `src/ui/komponen/ilustrasi.tsx`): Fluent Emoji gaya 3D dari Microsoft, lisensi MIT, disimpan sebagai WebP 96px di `public/ilustrasi/` bersama `LISENSI.txt` (sekitar 60 KB untuk 24 gambar, ikut di-cache untuk offline). Dipakai di ubin landing (langkah, ide sisa jatah, aman dan praktis), keadaan kosong Hari ini, pilihan cepat Catat belanja (`ilustrasiCatatan` di `src/ui/label.ts`), judul kartu Amplop, dan judul kartu Atur. Di dalam kartu putih, gambarnya tampil tanpa ubin; `UbinIlustrasi` hanya untuk di atas latar atau blok berwarna. Selalu dekoratif (`alt=""`). Menambah gambar: unduh versi 3D dari repo Fluent Emoji, perkecil ke WebP 96px, lalu tambahkan namanya ke `NamaIlustrasi`.
- **Menu bawah berikon** (`src/ui/komponen/nav-utama.tsx`): lima tujuan (Hari ini, Amplop, Celengan, Coretan, Atur), ikon garis 2px sederhana dengan label teks. Coretan memakai ikon pensil di atas garis. Yang aktif diberi pil `sorot` dan ikon `aksen`. Ilustrasi berwarna tidak dipakai di menu supaya menu tetap rapi.
- **Stabilo pink** (`Stabilo`, `src/app/_landing/hias.tsx`) di bawah kata kunci judul landing: hero, kalkulator, hasil hemat, dan aman dan praktis. Hanya di hero stabilonya tergambar saat halaman dibuka. Tidak dipakai di blok malam karena teks terang di atas `pipi` tidak terbaca.
- **Label seksi** (`LabelSeksi`) di atas judul seksi landing: huruf kapital kecil `redup` dengan garis pendek `pipi`. Isinya menyebut topik seksi, bukan nomor urut, karena urutan seksi tidak membawa arti. Nomor hanya dipakai di ubin "Langkah 1–3" karena urutannya memang urutan pemakaian.
- **Ringkasan penelitian** ada di halaman `/sumber` (`src/app/sumber/penelitian.tsx`), dengan satu angka temuan yang ditonjolkan bila ada (10–15%, 81%, 69,57%), diambil apa adanya dari teks temuan, di bawah daftar pustaka. Landing hanya menautkan halaman itu dari footer.
- **Blok malam** untuk ajakan penutup: latar `malam` dengan bintang kecil yang berkedip (`LangitMalam`), maskot, dan koin jatuh. Alasan: ajakan terakhir memakai suasana tutup hari, saat sisa jatah dicelengin.
- **Bulatan krem** di belakang contoh layar HP di hero, sebagai kedalaman tanpa gradien. Label melayang di contoh layar memakai warna artinya: hijau untuk "+Rp ... dicelengin", putih untuk "Terkirim ke WhatsApp".
- **Contoh usulan ke pasangan** memakai gelembung `catatan`. Alasan: hijau WhatsApp akan bentrok dengan arti `sisih` (uang tersisih).
- **Garis putus-putus** tipis seperti nota di antara baris rincian.
- **Batang sisa** di bawah angka sisa jatah dan di setiap amplop, berisi `redup` di lintasan `garis`. Batang ini memendek saat uang terpakai, dan saat lebih belanja menjadi kosong tanpa warna peringatan.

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
- Rupiah selalu ditulis lewat `formatRupiah`, contoh `Rp 49.333`. Di layar dan lembar yang ikut mode sembunyikan angka (BRIEF P20), saldo dan jatah ditulis lewat `rp` dari `useSamar()` dan angka besar memakai `AngkaRupiah samar={samar}`, supaya menjadi `Rp •••`. Angka yang sedang diketik tetap memakai `formatRupiah`.
- Tombol mata (`TombolSamar`) memakai ikon kolom password: mata dicoret untuk "Sembunyikan", mata terbuka untuk "Tampilkan". Di kepala layar ikonnya berlabel kata; di kepala lembar hanya ikon di kiri tombol Tutup, dengan `aria-label`.
- Tombol menyebut aksinya, contoh: "Catat belanja", "Celengin Rp 12.000", "Kirim catatan hari ini ke WhatsApp".

## Hal yang dihindari

- Merah atau kuning untuk keadaan belanja berlebih.
- Gaya brutalist: bibir padat di bawah kartu dan tombol, tepi tombol tebal, dan bingkai tebal (P21).
- Teks panjang di landing: satu seksi, satu pesan. Penjelasan panjang pindah ke tanya jawab atau `/sumber`.
- Gradien mencolok, glow, dan glassmorphism. Blok polos sudah cukup.
- Kesan aplikasi bank: biru, putih dingin, dan grafik saham.
- Klaim hasil yang tidak bisa dibuktikan, testimoni karangan, dan jumlah pengguna palsu.
