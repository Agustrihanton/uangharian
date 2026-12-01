# Uang Harian

Aplikasi PWA offline untuk mengatur uang belanja rumah sampai gajian berikutnya: tagihan tetap dan amplop per orang dikunci dulu, sisanya dibagi menjadi jatah harian, dan sisa jatah tiap malam bisa dicelengin.

Live di https://uangharian.vercel.app (perkenalan di `/tentang/`). Folder dan pengenal internal (nama database, kode backup) masih memakai `jatah-harian`.

Brief produk: [docs/BRIEF.md](docs/BRIEF.md). Arsitektur dan API untuk membangun layar: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md). Arah visual dan token: [docs/DESIGN.md](docs/DESIGN.md).

Mencoba tanggal lain di mode dev: buka `http://localhost:3000/?tanggal=2026-12-02&jam=19:30`. Ikon sementara dibuat ulang dengan `node scripts/buat-ikon.mjs`.

```
npm install
npm run dev        # pengembangan
npm run typecheck
npm test
npm run build      # static export ke out/ + service worker
```
