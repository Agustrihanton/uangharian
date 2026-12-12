# Uang Harian: brief produk

Project pertama Humaira Labs. Disusun 2026-12-01 dari diskusi pemilik dengan tech lead.

## Keputusan pemilik (2026-12-01)

- P1 Pengguna utama: istri, yang memegang uang belanja rumah. Satu HP, satu orang yang mencatat.
- P2 Sisa jatah harian: aplikasi bertanya setiap malam, "celengin atau jadi tambahan jatah besok" (diubah di P10).
- P3 Distribusi: dipakai sendiri di rumah dulu sebagai uji coba. Belum dibagikan ke publik, jadi belum perlu kebijakan privasi publik.
- P4 Ubah periode (2026-12-01): susunan periode yang sedang berjalan boleh diubah, termasuk tanggal mulai. Catatan belanja tidak berubah; jatah, termasuk jatah hari ini, dihitung ulang dari susunan baru.
- P5 Hosting (2026-12-01): dipasang di `https://uangharian.vercel.app` (rute diperbarui di P7). Kebijakan privasi publik perlu dibuat sebelum disebar luas.
- P6 Nama produk (2026-12-01): **Uang Harian**, sama dengan domain. Pengenal internal (database IndexedDB `jatah-harian`, kode backup `app: 'jatah-harian'`, prefix cache service worker, UID acara kalender) tidak diganti supaya data, backup lama, dan pengingat yang sudah terpasang tetap jalan.
- P7 Landing dan gaya (2026-12-01): `/` adalah landing page, aplikasi pindah ke `/app/` (`/tentang/` dialihkan ke `/`). Gaya diganti menjadi manis dan lucu (pastel pink, maskot celengan, huruf membulat) untuk pengguna perempuan pemegang uang rumah, sudah berkeluarga maupun belum.
- P8 Kirim ke WhatsApp (2026-12-01): ringkasan belanja hari ini bisa dibuka di WhatsApp lewat tautan `wa.me`. Pengguna sendiri yang memilih kontak dan menekan kirim; aplikasi tidak mengirim apa pun otomatis.
- P9 Sisa jatah untuk diri sendiri (2026-12-01): sisa jatah harian yang dicelengin diposisikan sebagai uang milik pemegang uang belanja (tabungan, skincare, jajan), supaya ia semangat berhemat dan tidak takut kekurangan. Landing page menyediakan pesan usulan siap kirim lewat WhatsApp untuk menyepakatinya dengan pasangan atau keluarga. Di landing page, nabung di depan disebut **tabungan keluarga** dan sisa jatah yang dicicil ke celengan tiap malam disebut **tabungan hasil hemat**, supaya jelas mana uang bersama dan mana hasil hemat pemegang uang belanja. Di aplikasi keduanya masih satu celengan.
- P10 Sisa jatah dipisah (2026-12-01, nominalnya dibatasi P12): sisa positif hari ini hanya bisa dicelengin. Sisa tiap hari terkumpul terpisah di celengan dan jatah besok tetap angka biasa, supaya pengguna tidak merasa "jatah besok jadi nambah" lalu terpancing belanja. Pilihan "jadi tambahan" tetap ada untuk hari yang sudah lewat, karena belanja hari itu mungkin ada yang lupa dicatat.
- P11 Konfirmasi lebih jatah (2026-12-01): belanja uang harian yang melebihi sisa jatah ditanyakan sekali sebelum disimpan, dengan jatah besok yang baru. Selama mengetik, sisa jatah sesudah belanja ikut ditampilkan.

Keputusan P12 sampai P17 lahir dari review alur bisnis (T-527). Masalah yang ditemukan: dengan P10, sisa hari hemat masuk celengan sedangkan kelebihan hari boros disebar ke hari berikutnya. Akibatnya belanja yang naik turun (misalnya pasar seminggu sekali) menghasilkan "hasil hemat" tanpa penghematan, dan dapur kurang di akhir periode. Contoh: pos harian 1.480.000 selama 30 hari, total belanja tepat 1.480.000 dengan pola pasar 200.000 seminggu sekali. Hasilnya sekitar 298.000 masuk celengan dan pos harian akhir minus sekitar 298.000.

- P12 Celengin hanya surplus nyata (2026-12-01, mengubah P10): yang dicelengin saat tutup hari = min(sisa jatah hari itu, saldo akhir hari dikurangi garis rencana sesudah hari itu), paling kecil 0. Garis rencana adalah uang harian yang seharusnya masih ada bila belanja tepat rencana. Sisa jatah yang tidak dicelengin tetap di uang harian supaya jatah pulih ke angka biasa, dan jatah besok tidak pernah melebihi jatah biasa. Tidak ada amplop khusus belanja pasar; aturan ini yang menanganinya.
- P13 Kelebihan belanja ditanggung hasil hemat (2026-12-01): saat tutup periode, kekurangan pos harian dan kekurangan tiap amplop ditutup dari hasil hemat periode itu (sisa jatah yang dicelengin saat tutup hari), sehingga celengan turun. Bila hasil hemat tidak cukup, sisa kekurangan dibawa sebagai pengurang uang harian periode baru. Tabungan keluarga (nabung di depan, uang masuk ke celengan) tidak dipakai. Tidak ada sisa minus yang hilang diam-diam.
- P14 Amplop dipisah secara fisik (2026-12-01): uang amplop dipegang terpisah dari uang dapur. Sisa amplop yang positif tidak dipakai menutup kekurangan uang harian. Saat tutup periode, sisa amplop yang tidak dicelengin pindah ke amplop yang sama di periode baru, bukan ke uang harian. Bila amplop itu tidak ada lagi di periode baru, sisanya masuk uang harian.
- P15 Tutup hari ikut jam pengingat dan bisa dibatalkan (2026-12-01): pertanyaan tutup hari otomatis muncul mulai jam pengingat (bawaan 21.00), bukan 19.00. Tutup hari terakhir boleh dibatalkan selama hari sesudahnya belum ditutup. Belanja yang dicatat untuk hari terakhir yang sudah ditutup lebih dulu mengurangi celengin hari itu.
- P16 Tanggal gajian ditentukan pengguna (2026-12-01): tanggal gajian berikutnya adalah perkiraan yang diisi pengguna. Gaji yang cair lebih awal atau telat ditangani dengan mengubah tanggal itu lewat ubah periode. Tidak ada fitur khusus gaji maju atau telat.
- P17 Tagihan adalah perkiraan pengguna (2026-12-01): nominal tagihan diisi pengguna sebagai perkiraan dan dianggap sudah final. Aplikasi tidak mencatat nominal nyata, selisih, atau tunggakan tagihan.
- P18 Palet arah A, satu warna satu arti (2026-12-01, merapikan P7): pink tetap jadi identitas tetapi hanya untuk aksi, pilihan aktif, dan maskot. Latar tidak lagi blush. Hijau hanya untuk uang tersisih (nabung di depan, sisa dicelengin, kartu Disisihkan), lila hanya untuk belanja yang melebihi jatah atau isi amplop, galat dibedakan lewat tepi tinta tanpa hue baru. Pastel hiasan (persik, mint, lila, mentega) dihapus. Dasarnya audit warna T-528. Maskot belum diganti; penggantinya menunggu uji pilihan.
- P19 Palet arah A dibuat cerah (2026-12-02, melanjutkan P18): pemilik menilai landing dan aplikasi terasa kusam. Netral `catatan` diganti krem persik dan latar dibuat lebih hangat; kartu memakai tepi dan bibir stiker; tombol punya bibir yang hilang saat ditekan. Landing mendapat label seksi, stabilo di kata kunci judul, ikon stiker, angka temuan di kartu penelitian, dan blok malam untuk ajakan penutup. Aturan satu warna satu arti dari P18 tetap berlaku. Rinciannya di DESIGN.md.
- P20 Sembunyikan angka (2026-12-02): pemilik minta opsi untuk menyembunyikan nominal. Tombol mata di atas layar Hari ini, Amplop, dan Celengan, di kepala lembar Tutup hari dan Catat, serta kotak centang di Atur, menyamarkan saldo dan jatah menjadi `Rp •••` dengan panjang tetap. Pilihannya tersimpan di HP dan tetap berlaku saat aplikasi dibuka lagi, tetapi tidak ikut file backup. Yang tidak disamarkan: angka yang sedang diketik, lembar Uang masuk dan Transfer (nominal awal transfer adalah saldo celengan itu sendiri), wizard periode (buat, ubah, tutup), dan teks ringkasan WhatsApp yang dikirim sendiri. Bar meter sisa jatah tetap tampil karena hanya menunjukkan perbandingan. Tidak ada PIN: di PWA, PIN hanya menutup tampilan tanpa mengenkripsi data, jadi pengaman utamanya tetap kunci layar HP.
- P21 Arah lembut dan imut (2026-12-02, mengganti gaya bibir dari P19): pemilik ingin tampilan yang lucu dan rapi, tidak brutalist, dan landing dengan sedikit teks yang tetap menjual. Latar menjadi krem hampir putih dengan panel krem tipis; bibir padat di kartu dan tombol diganti bayangan lembut; tombol kedua dan chip menjadi pil krem tanpa tepi tebal. Ikon garis di ubin miring diganti ilustrasi Fluent Emoji 3D dari Microsoft (lisensi MIT), dan warna di dalam ilustrasi tidak dihitung sebagai warna arti. Menu bawah aplikasi mendapat ikon. Landing dipangkas dari 13 menjadi 8 seksi (sekitar 19.000 px menjadi 9.200 px di HP): seksi Cocok untuk, Tanggal tua, Contoh satu bulan, Simulasi 30 hari, Lapor WhatsApp, Privasi, dan Pasang aplikasi dihapus atau digabung, dan enam kartu penelitian diganti daftar pustaka. Ringkasan temuannya pindah ke halaman `/sumber`. Aturan satu warna satu arti dari P18 tetap berlaku. Rinciannya di DESIGN.md.
- P22 Daftar pustaka di halaman sendiri (2026-12-02, melanjutkan P21): daftar pustaka tidak lagi tampil di landing. Halaman `/sumber` berganti judul menjadi Daftar pustaka dan memuat daftar sumber lalu ringkasan temuan. Landing hanya memberi kredit di footer: satu kalimat bahwa cara kerjanya disusun dari penelitian ekonomi perilaku, dan tautan Daftar pustaka. Landing menjadi 7 seksi.
- P23 Traktir cendol (2026-12-02): pemilik minta tautan Trakteer `https://teer.id/lintangmap`, halaman yang sama dengan Lociverse dan Cilomatika. Nadanya menawarkan, tidak meminta: "Kalau bermanfaat, boleh traktir cendol untuk pembuatnya", tanpa persentase atau target nominal. Tautannya ada di header landing (layar lebar), di bawah tombol hero (HP), di footer landing, dan di layar Atur. Sesudah tutup hari ke-3 (dihitung lintas periode, tutup hari yang dibuka lagi tidak dihitung) aplikasi menampilkan pesan terima kasih dengan tautan itu sekali. Tanda sudah tampil tersimpan di HP dan tidak ikut file backup. Tidak ada fitur yang dikunci.
- P24 Cloudflare Web Analytics (2026-12-02): pemilik memasang Cloudflare Web Analytics untuk menghitung kunjungan. Skripnya dimuat di semua halaman (landing dan aplikasi) hanya di build production. Layanan ini tanpa cookie dan tanpa penyimpanan di HP; catatan keuangan tidak ikut terkirim. CSP mengizinkan `static.cloudflareinsights.com` (skrip) dan `cloudflareinsights.com` (kirim data). Kebijakan privasi bagian Data teknis diperbarui.
- P25 Coretan, fitur beta (2026-12-04): pemilik minta tempat corat-coret untuk merinci belanja barusan tanpa memakai uang rumah. Menu Coretan (berlabel Beta) ada di menu utama tanpa kode aktivasi. Satu coretan berisi judul (boleh kosong) dan daftar barang: nama, harga satuan, dan jumlah, dengan subtotal per barang dan total yang selalu terlihat. Baris tanpa harga tidak ikut dihitung. Tidak ada kolom uang dibawa atau sisa: yang dibutuhkan hanya rincian dan totalnya. Coretan bisa dikirim ke WhatsApp lewat `wa.me` seperti P8, tersimpan otomatis sampai dihapus, dan bisa dihapus kapan saja. Modelnya terpisah dari data utama: database IndexedDB sendiri, tidak mengubah jatah, amplop, atau celengan, tidak ikut file backup, dan tidak terhapus lewat Hapus semua data.
- P26 Pengguna lama langsung ke aplikasi (2026-12-04): HP yang sudah punya catatan (minimal satu periode) tidak lagi berhenti di landing page; membuka `/` langsung pindah ke `/app/`. Aplikasi menyimpan tanda ada-catatan di localStorage dan landing membacanya lewat skrip sebaris sebelum halaman tergambar. Pengguna dari sebelum tanda ini ada dicek sekali lewat database yang sudah ada. Landing yang dibuka lewat tautan dari situs sendiri (misalnya Tentang Uang Harian di Atur) tidak dialihkan. Hapus semua data mencabut tandanya. Kebijakan privasi menyebut tanda ini.

- P27 Catatan periode ini (2026-12-05): pemilik melaporkan catatan belanja hari pertama seperti hilang setelah seminggu mencatat, karena layar utama hanya memuat catatan hari ini. Datanya tetap tersimpan. Layar baru Catatan periode ini (`#catatan`) dibuka lewat tautan "Lihat catatan hari-hari sebelumnya" di bawah Catatan hari ini, dan lewat "Lihat catatan periode ini" saat hari gajian tiba. Isinya total belanja sejak hari pertama dengan rincian per pos (uang harian, amplop, celengan) dan uang masuk tambahan, lalu satu kartu per hari: tanggal, total belanja, jatah hari itu dengan sisa, lebih, atau yang dicelengin, dan catatannya. Hari tanpa catatan tetap tampil. Menu utama tidak bertambah; layar ini menandai Hari ini.

- P28 Arsip periode dan info penyimpanan (2026-12-05): pemilik minta catatan bulan lama tidak hilang dan bisa dilihat sebagai arsip, dan pengguna tahu bila penyimpanan HP hampir habis. Tutup periode memang tidak pernah menghapus catatan; periode lama hanya ditandai ditutup. Layar Catatan periode ini kini memuat daftar Periode sebelumnya (tiga terbaru, sisanya lewat tombol), dan satu periode lama dibuka di `#catatan/<id>` dengan rekap yang sama, hanya untuk dilihat. Layar Atur punya bagian Penyimpanan: jumlah periode dan catatan, ukuran file backup, dan ruang browser yang terpakai dari kuotanya (`navigator.storage.estimate()`, hanya dibaca di HP, tidak dikirim ke mana pun). Bila ruang terpakai 80% kuota atau sisanya di bawah 50 MB, Atur dan layar Hari ini mengajak simpan file backup lalu mengosongkan memori HP; pengingat di Hari ini bisa ditunda sampai besok.

- P29 Versi dan popup versi baru (2026-12-05): rilis memakai nomor versi mulai 0.x, dimulai dari 0.1.0, dan dicatat di `CHANGELOG.md` serta tag git `vX.Y.Z`. Nomor versi tampil di bawah layar Atur. Saat versi baru siap, aplikasi menampilkan popup kartu di atas layar dengan tombol Muat ulang dan Nanti, menggantikan bilah tipis sebelumnya yang mudah terlewat. Popup tidak merebut fokus dan tidak memuat ulang sendiri.

- P30 Tanggal dan metode bayar saat mencatat (2026-12-06): pemilik sering baru sempat mencatat belanja besoknya, jadi tanggal belanja bisa dipilih (hari ini, kemarin, atau tanggal lain di periode lewat kalender), juga saat mengubah catatan. Pemilik juga minta tiap belanja bisa diberi metode bayar (tunai, transfer bank, DANA, ShopeePay, dan lainnya) yang daftarnya diatur sendiri. Metode bayar hanya label dan total per metode di layar Catatan; jatah, saldo, dan celengan tidak dihitung per dompet. Daftar awal berisi contoh siap pakai yang bisa diubah atau dihapus, kecuali Tunai.

- P31 Kirim catatan per hari ke WhatsApp (2026-12-09): pemilik minta catatan hari-hari sebelumnya juga bisa dikirim ke WhatsApp, tidak hanya hari ini. Tiap kartu hari di layar Catatan (periode ini dan arsip) yang ada belanjanya punya tombol "Kirim ke WhatsApp" dengan teks ringkasan yang sama seperti P8. Untuk hari yang sudah lewat, teksnya menyebut jatah hari itu tanpa sisa uang sampai gajian. Di bawah ringkasan ada tombol "Kirim rekap semua hari ke WhatsApp": total belanja dan rinciannya, lalu tiap hari yang ada catatannya urut dari hari pertama beserta daftar belanjanya, dan untuk periode yang berjalan sisa uang harian sampai gajian. Hari tanpa catatan dilewati supaya teksnya tidak terlalu panjang untuk tautan `wa.me`.

- P32 Lembar catat seperti kalkulator (2026-12-09): pemilik minta tampilan dibuat senyaman mungkin tanpa mengubah data tersimpan. Di lembar Catat belanja keypad terdorong ke bawah lipatan oleh pilihan sumber uang, metode bayar, dan tanggal, jadi nominal baru bisa diketik sesudah menggulir. Sekarang angka, keypad, dan tombol simpan menempel di bawah lembar (juga di Uang masuk lagi), dan ketiga pilihan itu diringkas jadi satu baris yang dibuka saat perlu. Hanya tampilan yang berubah: skema IndexedDB, isi record, dan file backup tetap sama. Rinciannya di DESIGN.md, Layout.

- P33 Tanggal coretan bisa dipilih (2026-12-09): pemilik minta tanggal di Coretan juga bisa dipilih, tidak selalu tanggal saat coretan dibuat. Editor coretan punya kolom Tanggal yang membuka popup yang sama dengan Catat belanja (Hari ini, Kemarin, Tanggal lain lewat kalender), boleh mundur atau maju setahun. Yang berubah hanya nilai kolom `tanggal` yang sudah ada di record coretan; bentuk record dan database coretan tetap.

- P34 Penasihat keuangan AI (2026-12-12, beta): pemilik minta AI lewat Groq Cloud dengan dua fungsi. **Audit**: penasihat menilai pengelolaan uang untuk satu hari, periode ini, atau rentang tanggal pilihan, lalu memberi skor 0 sampai 100, nilai per bagian (belanja harian, tabungan, tagihan, amplop, kebiasaan mencatat), yang sudah bagus, yang bisa diperbaiki beserta buktinya dan saran, tiga langkah untuk besok, dan satu pelajaran literasi keuangan. Atas masukan pemilik (2026-12-12), audit tidak hanya menilai pola belanja: tabungan (porsi yang disisihkan dibanding pegangan 10 sampai 20 persen, asal uang tersisih, uang yang diambil dari celengan, celengan setara berapa bulan pengeluaran dibanding pegangan dana darurat 3 sampai 6 bulan, dan periode sebelumnya) dan tagihan (porsi dari uang masuk, rincian, yang belum dibayar) ikut dinilai. Angka kunci (persen hari sesuai jatah, jatah terpakai, uang harian terpakai dibanding waktu berjalan, porsi tagihan, amplop, nabung, dan uang harian dari uang masuk, tabungan dan celengan, tagihan, belanja per keterangan) dihitung aplikasi dari mesin hitung, bukan oleh AI, supaya angka yang tampil selalu tepat; AI hanya menafsirkan. **Tanya**: chat dengan penasihat keuangan rumah tangga yang membaca ringkasan periode ini dan membantu memperbaiki literasi keuangan. Batasnya 6 audit dan 15 pertanyaan per HP per hari, dihitung di localStorage dan kembali penuh saat tanggal berganti. Ini mengubah janji "tanpa server": catatan tetap hanya di HP, tetapi ringkasan dikirim lewat fungsi Vercel `/api/ai` ke Groq (model `openai/gpt-oss-120b`) hanya sesudah pengguna menyetujui pemberitahuan sekali dan menekan tombolnya sendiri. Kunci API hanya di server (env `GROQ_API_KEY`). Hasil audit dan percakapan tidak disimpan di HP maupun server. Hasil audit punya grafik belanja uang harian dibanding jatah per hari dan belanja per hari dalam minggu (recharts), masing-masing dengan tabel. Selama audit berjalan, stepper menampilkan bagian yang sedang diperiksa beserta faktanya. Sebelum audit, layar menampilkan lima bagian yang dinilai, dan penjelasan "Dari mana jatah harian?" serta arti istilah (uang harian, jatah harian, amplop, dan lainnya), karena pemilik melaporkan uang harian dan jatah harian membingungkan. Layar Penasihat (`#penasihat`, `#penasihat/tanya`) dibuka dari kartu di layar Hari ini dan tautan di layar Catatan; menu bawah tidak bertambah. Skema IndexedDB, bentuk record, dan file backup tidak berubah. Jawaban AI tidak disamarkan oleh mode sembunyikan angka.

## Masalah

Uang belanja satu periode gajian sering habis sebelum gajian berikutnya. Membagi rata (3 juta dibagi 30 hari = 100 ribu per hari) menipu karena tagihan tetap dan jatah per orang ikut terhitung. Aplikasi ini menjawab satu pertanyaan: hari ini boleh belanja berapa.

## Aturan hitung

Semua nominal disimpan sebagai bilangan bulat rupiah. Tidak ada float.

### Periode

- Periode dimulai pada tanggal mulai dan berakhir sehari sebelum tanggal gajian berikutnya.
- Saat membuat periode baru, pengguna mengisi: uang masuk, tanggal gajian berikutnya.
- Periode baru boleh menyalin susunan tagihan dan amplop dari periode sebelumnya.

### Alokasi di awal periode

Dari uang masuk, dikurangi berurutan:

1. Tagihan tetap: daftar nama + nominal (listrik, SPP, cicilan, pulsa). Masing-masing bisa ditandai "sudah dibayar". Tidak masuk jatah harian.
2. Amplop per orang: nama + aturan nominal, salah satu dari:
   - nominal per periode (misal jajan ibu 300.000), atau
   - nominal per hari x jumlah hari yang berlaku (misal jajan anak 10.000 x hari Senin sampai Jumat di periode itu). Jumlah hari dihitung otomatis dari kalender periode.
3. Nabung di depan (opsional): langsung masuk celengan saat periode dibuat.

Sisanya menjadi pos harian (belanja dapur, bensin, dan pengeluaran harian lain).

Bila total alokasi melebihi uang masuk, tampilkan peringatan dan jangan izinkan periode disimpan sampai alokasi dikurangi.

Contoh: uang masuk 3.000.000, 30 hari. Tagihan 800.000, jajan anak 10.000 x 22 hari sekolah = 220.000, jajan ibu 300.000, nabung di depan 200.000. Pos harian = 1.480.000. Jatah hari pertama = 1.480.000 / 30 = 49.333.

### Jatah hari ini

- Jatah hari ini = saldo pos harian di awal hari / sisa hari periode (termasuk hari ini), dibulatkan ke bawah ke rupiah.
- Angka jatah dikunci untuk hari itu. Pengeluaran hari ini mengurangi "sisa jatah hari ini", bukan menghitung ulang jatah.
- Bila hari ini melebihi jatah, kelebihan otomatis tersebar ke hari-hari berikutnya lewat rumus yang sama. Contoh: hari pertama belanja 70.000, jatah besok = (1.480.000 - 70.000) / 29 = 48.620.
- Bila saldo pos harian habis atau minus, jatah hari ini = 0 dan tampilkan pesan yang jelas (bukan angka minus sebagai jatah).

### Tutup hari (setiap malam)

- Mulai jam pengingat (bawaan 21.00, diatur di layar Atur), bila hari itu belum ditutup, aplikasi menampilkan pertanyaan tutup hari saat dibuka (P15). Ada juga tombol "Tutup hari" manual yang boleh dipakai kapan saja.
- Yang dicelengin hanya surplus nyata (P12): min(sisa jatah, saldo akhir hari dikurangi garis rencana), paling kecil 0. Garis rencana adalah uang harian yang seharusnya masih ada sesudah hari itu bila belanja tepat rencana: pos harian awal dan tiap uang masuk ke pos harian dibagi rata sampai akhir periode, dibulatkan ke atas. Sisa jatah yang tidak dicelengin tetap di pos harian untuk menutup belanja lebih sebelumnya, dan aplikasi menulis alasannya, misalnya "Rp 24.937 dipakai menutup belanja lebih di hari sebelumnya, jadi jatahmu pulih ke angka biasa."
- Bila sisa jatah hari ini positif dan ada surplus, surplus itu dicelengin: dipindah dari pos harian ke celengan. Tidak ada pilihan lain untuk hari ini (P10). Bila tidak ada surplus, hari ini cukup ditutup tanpa celengin.
- Bila sisa jatah hari yang sudah lewat positif, pilihan:
  - Jadi tambahan hari berikutnya (pilihan utama): sisa tetap di pos harian dan dibagi rata ke sisa hari lewat rumus, jadi jatah tiap hari hanya naik sedikit. Contoh: sisa 30.000 dengan 29 hari tersisa menaikkan jatah sekitar 1.034 per hari, bukan 30.000.
  - Celengin: surplusnya dipindah dari pos harian ke celengan. Hanya tersedia bila ada surplus.
- Bila sisa nol atau minus, tutup hari cukup konfirmasi tanpa pilihan.
- Bila aplikasi tidak dibuka di malam hari, saat dibuka berikutnya tanyakan hari-hari yang belum ditutup (paling lama 7 hari ke belakang). Hari yang lebih lama otomatis dianggap "jadi tambahan".
- Tutup hari terakhir bisa dibuka lagi (P15) selama tanggalnya paling lama 7 hari lalu dan hari sesudahnya belum ditutup. Yang dicelengin hari itu kembali ke pos harian. Ditolak bila celengan jadi minus, misalnya uangnya sudah ditandai ditransfer. Di layar utama tombol "Buka lagi" muncul untuk hari ini atau kemarin.
- PWA tidak bisa memberi notifikasi terjadwal tanpa server. Sebagai pengingat, sediakan unduhan file kalender (.ics) acara berulang harian pukul 21.00 "Tutup hari di Uang Harian". Jam bisa diubah.

### Catat pengeluaran

- Target: selesai di bawah 5 detik. Layar utama punya tombol catat besar. Isi nominal dengan keypad angka, pilih pos (default pos harian), catatan opsional, simpan.
- Pos yang bisa dipilih: pos harian, salah satu amplop, atau celengan (untuk pengeluaran darurat).
- Metode bayar (P30) bawaannya Tunai. Pilihan "Bayar pakai apa?" muncul bila daftar metode berisi metode selain Tunai. Daftarnya diatur di layar Atur: tambah, ubah nama, dan hapus (Tunai tidak bisa dihapus). Metode yang dihapus tidak ditawarkan lagi, tetapi catatan lama tetap menulis namanya. Layar Catatan menampilkan total belanja per metode bila ada belanja yang tidak tunai.
- Tanggal belanja bawaannya hari ini. Chip "Kemarin" dan "Tanggal lain" (kalender bawaan HP) memungkinkan memilih tanggal mana pun dari hari pertama periode sampai hari ini, untuk belanja yang baru sempat dicatat belakangan. Saat mengubah catatan, tanggalnya juga bisa dipindah dengan cara yang sama. Tanggal di masa depan atau di luar periode tidak bisa dipilih.
- Untuk pos harian di hari yang belum ditutup, selama mengetik tampil sisa jatah sesudah belanja itu, atau besar kelebihannya. Bila melebihi sisa jatah, simpan ditanyakan sekali ("Yakin dicatat?") beserta jatah besok yang baru (P11).
- Belanja pos harian yang dicatat (atau dinaikkan) untuk hari terakhir yang sudah ditutup lebih dulu mengurangi yang dicelengin hari itu (P15), sampai sebesar surplus yang tersisa sesudah belanja itu. Kalau masih lebih, sisanya mengurangi jatah hari-hari berikutnya. Celengin tidak pernah naik karena catatan dihapus atau diturunkan. Bila celengin hari itu sudah terpakai atau ditransfer, celengin tidak dikurangi dan seluruh kelebihannya mengurangi jatah hari-hari berikutnya. Selama mengetik, aplikasi menulis akibatnya.
- Riwayat hari ini tampil di layar utama. Pengeluaran bisa diubah atau dihapus.
- Catatan hari-hari sebelumnya tidak hilang (P27): layar Catatan periode ini memuat total belanja periode dan semua catatan per hari, dari hari ini sampai hari pertama. Pengeluaran di sana juga bisa diubah atau dihapus.

### Uang masuk tambahan

Tombol "Uang masuk tambahan" (bonus, THR, kiriman). Pengguna memilih: tambah ke pos harian (jatah naik) atau langsung ke celengan.

### Celengan

- Saldo celengan bertambah dari nabung di depan, sisa harian yang dicelengin, uang masuk tambahan, dan sisa uang harian atau amplop yang dicelengin di akhir periode.
- Saldo celengan berkurang oleh pengeluaran dari celengan, dan oleh hasil hemat yang diambil untuk menutup belanja lebih saat periode ditutup (P13).
- Aplikasi tidak bisa memindahkan uang di rekening bank. Alurnya: pengguna transfer sendiri, lalu menandai "Sudah ditransfer ke bank Rp X". Aplikasi memisahkan saldo "belum ditransfer" dan "sudah ditransfer".
- Bila saldo belum ditransfer lebih dari 0 dan transfer terakhir lebih dari 7 hari lalu, tampilkan pengingat di layar utama.

### Akhir periode

Saat tanggal gajian tiba, aplikasi meminta menutup periode, lalu membuat periode baru. Tidak ada sisa minus yang hilang diam-diam (P13, P14).

- **Kekurangan** = minus uang harian ditambah minus tiap amplop. Sisa uang harian atau amplop yang positif tidak dipakai menutupnya.
- Kekurangan ditutup dari **hasil hemat periode itu**, yaitu sisa jatah yang dicelengin saat tutup hari, sehingga celengan turun. Nabung di depan, uang masuk ke celengan, dan sisa yang dicelengin saat tutup periode tidak termasuk hasil hemat.
- Yang diambil tidak boleh membuat celengan minus di titik mana pun. Contohnya bila hasil hemat sudah dipakai lewat pengeluaran dari celengan, atau sudah ditransfer ke bank di hari gajian.
- Sisa kekurangan yang tidak tertutup mengurangi uang harian periode baru sejak hari pertama, jadi jatah per hari ikut turun. Pengurang ini bukan belanja hari pertama dan tidak memicu pertanyaan lebih jatah.
- Sisa uang harian dan sisa amplop yang positif ditawarkan untuk dicelengin. Sisa uang harian yang tidak dicelengin masuk uang harian periode baru. Sisa amplop yang tidak dicelengin pindah ke amplop bernama sama di periode baru; bila amplop itu tidak ada lagi, sisanya masuk uang harian.
- Layar tutup periode menyebut semua angka ini sebelum disimpan, termasuk jatah per hari periode baru dengan dan tanpa kekurangan.

Contoh: uang harian minus 169.333 dan hasil hemat periode itu 29.333. Hasil hemat diambil semua sehingga celengan turun 29.333, lalu 140.000 mengurangi uang harian periode baru. Dengan uang harian 1.680.000 untuk 31 hari, jatah hari pertama turun dari 54.193 menjadi (1.680.000 - 140.000) / 31 = 49.677.

## Data dan privasi

- Semua data hanya di perangkat (IndexedDB). Tidak ada akun, server penyimpan data, atau login bank. Satu-satunya yang keluar dari HP adalah ringkasan untuk penasihat AI, hanya atas permintaan pengguna (P34).
- Minta penyimpanan persisten (`navigator.storage.persist()`).
- Backup: ekspor ke file JSON dan impor kembali. Pengingat backup bila backup terakhir lebih dari 14 hari lalu.
- Catatan tidak pernah terhapus otomatis, termasuk catatan periode yang sudah ditutup (P28). Data hilang hanya lewat Hapus semua data, Pulihkan dari file backup (mengganti semua data), atau bila browser membersihkan data situs.
- Pengingat memori hampir penuh di Atur dan Hari ini (P28).

## Di luar lingkup MVP

Sinkron suami-istri, akun, grafik, kategori detail, scan struk, push notification, multi-mata uang.

## Pertanyaan terbuka (untuk setelah uji coba)

- Apakah perlu batas mingguan selain harian.
