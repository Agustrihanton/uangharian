import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { metaBerbagi } from '../seo';

const JUDUL = 'Kebijakan privasi';
const DESKRIPSI = 'Uang Harian tidak mengumpulkan data keuangan Anda. Semua catatan tersimpan di HP Anda sendiri.';

export const metadata: Metadata = {
  title: JUDUL,
  description: DESKRIPSI,
  alternates: { canonical: '/privasi/' },
  ...metaBerbagi(`${JUDUL} · Uang Harian`, DESKRIPSI, '/privasi/'),
};

/** Tanggal berlaku kebijakan; ubah setiap kali isinya berubah. */
const BERLAKU = '12 Desember 2026';

function Bagian({ judul, id, children }: { judul: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-6">
      <h2 className="text-[1.25rem] font-bold">{judul}</h2>
      <div className="mt-3 grid gap-3 leading-relaxed">{children}</div>
    </section>
  );
}

export default function HalamanPrivasi() {
  return (
    <main className="mx-auto w-full max-w-[42rem] px-4 pt-6 pb-20 sm:px-6">
      <a
        href="/"
        className="inline-flex min-h-11 items-center font-semibold underline decoration-garis-kuat decoration-2 underline-offset-4 hover:decoration-tinta"
      >
        Uang Harian
      </a>
      <h1 className="mt-6 text-[clamp(1.875rem,6vw,2.5rem)] leading-tight font-bold">{JUDUL}</h1>
      <p className="mt-2 text-redup">Berlaku sejak {BERLAKU}.</p>

      <p className="mt-6 text-lg leading-relaxed">
        Singkatnya: Uang Harian tidak mengirim catatan keuangan Anda ke mana pun, kecuali ringkasan yang Anda kirim sendiri
        ke penasihat AI. Kami tidak bisa melihat uang masuk, belanja, tagihan, amplop, atau celengan Anda.
      </p>

      <Bagian judul="Data yang Anda catat">
        <p>
          Semua yang Anda isi di aplikasi disimpan di penyimpanan browser (IndexedDB) di HP Anda sendiri. Data itu tidak
          dikirim ke server kami atau pihak lain, kecuali ringkasan untuk penasihat AI yang dijelaskan di bawah. Tidak ada
          akun, login, atau sambungan ke rekening bank.
        </p>
        <p>
          Aplikasi juga menyimpan satu tanda di penyimpanan browser (localStorage) bahwa HP ini sudah punya catatan, supaya
          halaman depan langsung membuka aplikasi. Tanda itu tidak berisi catatan apa pun dan tidak dikirim ke mana pun.
        </p>
        <p>
          Karena data hanya ada di HP Anda, kami tidak bisa memulihkannya bila HP hilang, rusak, data browser dihapus,
          atau aplikasi dihapus dari HP. Simpan file backup secara berkala lewat menu Atur.
        </p>
      </Bagian>

      <Bagian judul="File backup dan pengingat kalender">
        <p>
          File backup (.json) dan file pengingat kalender (.ics) dibuat langsung di HP Anda dan diunduh ke HP Anda. Ke
          mana file itu disimpan atau dibagikan, misalnya Google Drive atau WhatsApp, sepenuhnya pilihan Anda dan
          mengikuti kebijakan layanan tersebut.
        </p>
      </Bagian>

      <Bagian judul="Kirim ke WhatsApp">
        <p>
          Tombol &ldquo;Kirim catatan hari ini ke WhatsApp&rdquo; membuka WhatsApp dengan ringkasan belanja hari itu yang
          sudah terisi. Tidak ada yang terkirim sampai Anda sendiri memilih kontak dan menekan kirim. Pesan yang dikirim
          mengikuti kebijakan privasi WhatsApp, dan kami tidak menerima salinannya.
        </p>
      </Bagian>

      <Bagian judul="Penasihat AI (beta)" id="penasihat">
        <p>
          Penasihat keuangan di aplikasi memakai AI. Sebelum dipakai pertama kali, aplikasi meminta persetujuan Anda.
          Sesudah itu, ringkasan catatan hanya dikirim saat Anda sendiri menekan tombol Audit atau Kirim.
        </p>
        <p>
          Yang dikirim: angka periode yang sedang dinilai (uang masuk, tagihan, amplop, nabung di depan, jatah, dan belanja
          per hari), keterangan belanja yang sudah dipendekkan, nama amplop, dan pertanyaan yang Anda ketik. Tidak ada nama,
          nomor HP, akun, atau isi coretan.
        </p>
        <p>
          Ringkasan itu melewati server Uang Harian di Vercel lalu diteruskan ke Groq, penyedia layanan AI di Amerika
          Serikat, untuk dijawab. Kami tidak menyimpan ringkasan, pertanyaan, maupun jawabannya; server hanya mencatat data
          teknis seperti di bagian di bawah. Pemrosesan di Groq mengikuti kebijakan privasi Groq.
        </p>
        <p>
          Hasil audit dan percakapan hanya ada di memori aplikasi dan hilang saat aplikasi ditutup. Di penyimpanan browser
          (localStorage) aplikasi hanya menyimpan tanda bahwa Anda sudah setuju dan jumlah pemakaian hari itu, untuk batas
          6 audit dan 15 pertanyaan per hari.
        </p>
      </Bagian>

      <Bagian judul="Tautan Trakteer">
        <p>
          Tautan &ldquo;Traktir cendol&rdquo; membuka halaman Trakteer pembuat aplikasi di tab baru. Tidak ada catatan Anda
          yang ikut terkirim. Traktiran bersifat sukarela, dan pembayaran di sana mengikuti kebijakan privasi Trakteer.
        </p>
        <p>
          Setelah hari ketiga ditutup, aplikasi menampilkan pesan terima kasih dengan tautan itu satu kali. Hitungannya
          dilakukan di HP Anda dan tidak dikirim ke mana pun.
        </p>
      </Bagian>

      <Bagian judul="Data teknis saat membuka situs">
        <p>
          Situs ini dihosting di Vercel. Seperti hampir semua situs, server hosting mencatat data teknis permintaan
          halaman, misalnya alamat IP, jenis browser, dan waktu akses, untuk keamanan dan menjaga layanan tetap berjalan.
          Catatan ini dikelola Vercel sesuai kebijakan privasi Vercel dan tidak berisi catatan keuangan Anda.
        </p>
        <p>
          Untuk menghitung jumlah kunjungan, situs ini memakai Cloudflare Web Analytics. Layanan ini tidak memakai cookie
          dan tidak menyimpan apa pun di perangkat Anda. Yang tercatat hanya data kunjungan umum, misalnya halaman yang
          dibuka, situs asal, negara, jenis browser, dan kecepatan muat halaman. Catatan keuangan Anda tidak ikut terkirim.
          Data ini dikelola Cloudflare sesuai kebijakan privasi Cloudflare.
        </p>
        <p>
          Kami tidak memasang iklan, pelacak lain, atau cookie. Bila hal ini berubah, halaman ini akan diperbarui lebih
          dulu.
        </p>
      </Bagian>

      <Bagian judul="Penyimpanan offline">
        <p>
          Supaya aplikasi bisa dibuka tanpa internet, browser menyimpan salinan file aplikasi (bukan catatan Anda) lewat
          service worker. Salinan ini diperbarui otomatis saat ada versi baru.
        </p>
      </Bagian>

      <Bagian judul="Menghapus data">
        <p>
          Anda bisa menghapus semua catatan kapan saja lewat menu Atur, lalu Hapus semua data. Menghapus data situs dari
          pengaturan browser juga menghapus semua catatan.
        </p>
        <p>
          Coretan disimpan terpisah dari catatan belanja dan tidak ikut terhapus lewat Hapus semua data. Hapus coretan satu
          per satu dari menu Coretan, atau hapus data situs dari pengaturan browser.
        </p>
      </Bagian>

      <Bagian judul="Bukan nasihat keuangan">
        <p>
          Uang Harian adalah alat bantu mencatat dan membagi uang belanja. Angka yang ditampilkan dihitung dari data yang
          Anda isi sendiri dan bukan nasihat keuangan, investasi, atau hukum. Skor, penilaian, dan saran dari penasihat AI
          dibuat otomatis, bisa keliru, dan hanya bahan pertimbangan. Untuk keputusan besar seperti utang atau investasi,
          bicarakan dengan perencana keuangan bersertifikat.
        </p>
      </Bagian>

      <Bagian judul="Perubahan kebijakan">
        <p>
          Bila kebijakan ini berubah, tanggal berlaku di atas ikut diperbarui. Perubahan yang mengubah cara data Anda
          diperlakukan akan diumumkan di halaman ini sebelum berlaku.
        </p>
      </Bagian>
    </main>
  );
}
