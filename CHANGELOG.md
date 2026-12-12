# Catatan rilis

Format versi: `MAJOR.MINOR.PATCH`. Selama masih 0.x, versi minor naik untuk fitur baru dan versi patch untuk perbaikan.
Nomor versi diambil dari `version` di `package.json` dan tampil di layar Atur.

## Belum dirilis

- Penasihat keuangan AI (beta) dari kartu di layar Hari ini. **Audit** menilai satu hari, periode ini, atau tanggal pilihan, tidak hanya belanja tetapi juga tabungan, tagihan, amplop, dan kebiasaan mencatat: skor keseluruhan dan per bagian, yang sudah bagus, yang bisa diperbaiki beserta bukti dan sarannya, langkah untuk besok, dan pelajaran singkat. Angka kunci seperti persen hari sesuai jatah, porsi uang masuk, tabungan, dana darurat, dan tagihan dihitung aplikasi sendiri. Ringkasan yang dikirim bisa dilihat dulu, dan saran bisa langsung ditanyakan ke penasihat. Hasil audit dilengkapi grafik belanja dibanding jatah dan belanja per hari dalam minggu. Saat mengaudit, tiap bagian yang diperiksa tampil satu per satu. Ada juga penjelasan dari mana jatah harian berasal dan arti istilah seperti uang harian, jatah harian, dan amplop. **Tanya** untuk bertanya soal atur uang rumah, dijawab dengan angka dari catatan periode ini. Batas 6 audit dan 15 pertanyaan per hari. Ringkasan catatan baru dikirim ke layanan AI sesudah disetujui dan tombolnya ditekan; kebijakan privasi diperbarui.
- Tanggal belanja bisa dipilih saat mencatat dan dipindah saat mengubah catatan: hari ini, kemarin, atau tanggal lain di periode lewat kalender. Cocok untuk belanja yang baru sempat dicatat belakangan.
- Metode bayar: tiap belanja bisa diberi label Tunai, Transfer bank, DANA, ShopeePay, GoPay, OVO, atau metode lain yang ditambah sendiri di Atur. Layar Catatan menampilkan total per metode. Daftar metode ikut file backup (skema 3).
- Catatan hari-hari sebelumnya bisa dikirim ke WhatsApp dari tiap kartu hari di layar Catatan, juga untuk periode lama.
- Rekap semua hari satu periode (total, rincian, dan belanja per hari) bisa dikirim ke WhatsApp dari layar Catatan.
- Catat belanja dan Uang masuk lagi lebih cepat: angka dan keypad selalu terlihat di bawah lembar tanpa menggulir. Sumber uang, metode bayar, dan tanggal diringkas jadi satu baris; menekannya membuka popup daftar pilihan, dan satu ketukan memilih lalu menutupnya.
- Angka sisa jatah membesar sekejap sesudah belanja disimpan, catatan hari ini tampil di dalam kartu, dan baris belanja yang bisa diubah diberi panah kecil.
- Lembar yang terbuka ikut tertutup saat pindah layar lewat tombol kembali.
- Pengingat di layar Hari ini pindah ke bawah kartu jatah, jadi angka jatah dan tombol Catat belanja selalu di atas.
- Layar Atur lebih pendek: Pulihkan dari file backup, Pengingat tutup hari, dan Hapus semua data dilipat sampai judulnya ditekan.
- Di HP berlayar pendek, lembar Catat belanja merapat supaya pilihan Dari, Bayar, dan Tanggal terlihat tanpa menggulir.
- Layar memuat menampilkan maskot.
- Tanggal coretan bisa dipilih: hari ini, kemarin, atau tanggal lain lewat kalender.

## 0.1.0 (2026-12-05)

Rilis pertama Uang Harian di https://uangharian.vercel.app.

### Mengatur uang sampai gajian
- Isi uang masuk dan tanggal gajian berikutnya. Tagihan, amplop per orang, dan nabung di depan disisihkan dulu, sisanya dibagi rata menjadi jatah harian.
- Catat belanja dengan keypad dan pilihan cepat. Selama mengetik terlihat sisa jatah hari ini, dan belanja yang melebihi jatah ditanyakan sekali.
- Tutup hari setiap malam: sisa jatah yang benar-benar lebih bisa dicelengin, atau jadi tambahan hari berikutnya. Tutup hari terakhir bisa dibuka lagi.
- Uang masuk tambahan ke uang harian atau langsung ke celengan.
- Celengan memisahkan uang yang masih di rumah dan yang sudah ditransfer ke bank, dengan pengingat transfer.
- Tutup periode saat gajian: sisa uang dan amplop bisa dicelengin atau dibawa, dan kekurangan ditutup dari hasil hemat dulu.
- Periode yang sedang berjalan bisa diubah tanpa menghapus catatan.

### Melihat catatan
- Layar Catatan periode ini: total belanja dan rinciannya, lalu catatan per hari dari hari ini sampai hari pertama, lengkap dengan jatah tiap hari.
- Arsip periode lama: catatan bulan-bulan sebelumnya tidak pernah dihapus dan bisa dibuka lagi.
- Kirim catatan hari ini ke WhatsApp.
- Coretan (beta) untuk merinci belanja di luar uang rumah.

### Data dan privasi
- Semua catatan hanya di HP ini, tanpa akun dan tanpa server. Bisa dipakai offline dan dipasang ke layar utama.
- Backup ke file dan pulihkan dari file, dengan pengingat backup.
- Info penyimpanan di Atur dan pengingat saat memori HP hampir penuh.
- Mode sembunyikan angka untuk membuka aplikasi di depan orang lain.
- Popup saat versi baru siap, dengan pilihan muat ulang sekarang atau nanti.
