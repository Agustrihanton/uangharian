'use client';

import { useEffect, useId, useRef } from 'react';

interface Titik {
  x: number;
  y: number;
}

/** Titik tengah elemen, relatif terhadap wadah. */
function pusat(el: Element, dasar: DOMRect): Titik {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - dasar.left, y: r.top + r.height / 2 - dasar.top };
}

/** Percepatan halus: pelan saat dilempar, cepat di tengah, melambat sedikit sebelum masuk celah. */
function halus(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** Kurva Bezier kuadrat: lengkung lemparan dari `a` lewat `k` ke `b`. */
function titikKurva(a: Titik, k: Titik, b: Titik, u: number): Titik {
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * k.x + u * u * b.x, y: v * v * a.y + 2 * v * u * k.y + u * u * b.y };
}

/** Koin emas dengan tepi tebal, cincin, tulisan "Rp", dan kilau. Gradien dipakai lewat id bersama. */
function svgKoin(idGradien: string, ukuran: number): string {
  return `<svg viewBox="0 0 40 42" width="${ukuran}" height="${ukuran * 1.05}" aria-hidden="true">
    <circle cx="20" cy="22.5" r="17" fill="#c9861a"/>
    <circle cx="20" cy="20" r="17" fill="url(#${idGradien})"/>
    <circle cx="20" cy="20" r="12.6" fill="none" stroke="#e2a024" stroke-width="1.7"/>
    <text x="20" y="24.6" text-anchor="middle" font-size="12.5" font-weight="700" fill="#b0700c"
      style="font-family: var(--font-fredoka), var(--font-nunito), sans-serif">Rp</text>
    <path d="M9.6 14.2a12 12 0 0 1 8.4-6.4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".85"/>
    <circle cx="29.5" cy="11" r="1.4" fill="#fff" opacity=".9"/>
  </svg>`;
}

const WARNA_PERCIK = ['#ffd24d', '#ff9fbe', '#ffffff', '#c7336a', '#ffd24d'];

/**
 * Koin yang terbang masuk ke celengan, berulang. Dua mode:
 * - `asal` diisi: koin dilempar dari elemen itu (misalnya angka sisa jatah di contoh layar) menuju `tujuan`.
 * - `asal` kosong: koin jatuh dari atas `tujuan` seperti hujan koin.
 * Saat koin masuk, `celengan` memantul kecil, percikan keluar dari celah, dan `sorot` (bila ada) berdenyut.
 * Hanya berjalan saat wadah terlihat di layar dan pengguna tidak memilih kurangi gerakan.
 * Komponen ini harus diletakkan di dalam wadah `position: relative` yang memuat `asal` dan `tujuan`.
 */
export function KoinTerbang({
  tujuan,
  asal,
  celengan,
  sorot,
  jeda = 1700,
  ukuran = 44,
  tinggiHujan = 150,
}: {
  /** Selector celah koin di dalam wadah. */
  tujuan: string;
  asal?: string;
  celengan?: string;
  sorot?: string;
  /** Jeda antar-koin dalam milidetik. */
  jeda?: number;
  ukuran?: number;
  /** Mode hujan: seberapa tinggi di atas celah koin mulai jatuh. */
  tinggiHujan?: number;
}) {
  const lapisan = useRef<HTMLDivElement>(null);
  const idGradien = `koin${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    const el = lapisan.current;
    const wadah = el?.parentElement;
    if (!el || !wadah) return;
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)');
    let terlihat = false;
    let pewaktu: number | undefined;
    let terbang = 0;
    const sisa: Animation[] = [];

    const bolehJalan = () => terlihat && !kurangiGerak.matches && document.visibilityState === 'visible';

    function percik(titik: Titik) {
      for (let i = 0; i < 6; i++) {
        const s = document.createElement('span');
        const sudut = -Math.PI / 2 + (i - 2.5) * 0.5 + (Math.random() - 0.5) * 0.3;
        const jauh = 22 + Math.random() * 16;
        const besar = 5 + Math.random() * 4;
        s.style.cssText = `position:absolute;left:${titik.x - besar / 2}px;top:${titik.y - besar / 2}px;width:${besar}px;height:${besar}px;border-radius:9999px;background:${WARNA_PERCIK[i % WARNA_PERCIK.length]};pointer-events:none`;
        el!.appendChild(s);
        const a = s.animate(
          [
            { transform: 'translate(0,0) scale(0.3)', opacity: 1 },
            { transform: `translate(${Math.cos(sudut) * jauh}px, ${Math.sin(sudut) * jauh}px) scale(1)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${Math.cos(sudut) * jauh * 1.2}px, ${Math.sin(sudut) * jauh * 1.2 + 6}px) scale(0.2)`, opacity: 0 },
          ],
          { duration: 560, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        );
        a.onfinish = () => s.remove();
      }
    }

    function masuk(titik: Titik) {
      const babi = celengan ? wadah!.querySelector<HTMLElement | SVGElement>(celengan) : null;
      if (babi) {
        babi.style.transformOrigin = '50% 92%';
        babi.animate(
          [
            { transform: 'scale(1, 1)' },
            { transform: 'scale(1.07, 0.92)', offset: 0.3 },
            { transform: 'scale(0.97, 1.04)', offset: 0.65 },
            { transform: 'scale(1, 1)' },
          ],
          { duration: 420, easing: 'ease-out' },
        );
      }
      const label = sorot ? wadah!.querySelector<HTMLElement>(sorot) : null;
      label?.animate([{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], { duration: 380, easing: 'ease-out' });
      percik(titik);
    }

    function lempar() {
      if (terbang >= 3) return;
      const dasar = wadah!.getBoundingClientRect();
      const target = wadah!.querySelector(tujuan);
      if (!target) return;
      const akhir = pusat(target, dasar);
      const sumber = asal ? wadah!.querySelector(asal) : null;
      let awal: Titik;
      let kontrol: Titik;
      if (sumber) {
        const p = pusat(sumber, dasar);
        awal = { x: p.x + (Math.random() - 0.5) * 50, y: p.y + (Math.random() - 0.5) * 14 };
        // Titik kendali di atas-samping celengan: koin melambung keluar dulu, lalu jatuh tegak ke celah.
        kontrol = {
          x: akhir.x - 20 + (Math.random() - 0.5) * 40,
          y: Math.min(awal.y, akhir.y) - 50 - Math.random() * 40,
        };
      } else {
        awal = { x: akhir.x + (Math.random() - 0.5) * 120, y: akhir.y - tinggiHujan - Math.random() * 30 };
        kontrol = { x: (awal.x + akhir.x) / 2, y: awal.y + 10 };
      }

      const koin = document.createElement('div');
      koin.innerHTML = svgKoin(idGradien, ukuran);
      koin.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;filter:drop-shadow(0 4px 4px rgb(61 35 66 / 0.25))';
      el!.appendChild(koin);
      terbang++;

      const langkah = 40;
      const lemparan = Boolean(sumber);
      const durasi = lemparan ? 1350 : 1050;
      const frame: Keyframe[] = [];
      const posisiPada = (f: number) => titikKurva(awal, kontrol, akhir, lemparan ? halus(f) : f * f);
      for (let i = 0; i <= langkah; i++) {
        const f = i / langkah;
        const t = posisiPada(f);
        // Muncul dengan membesar, lalu mengecil saat masuk celah. Putaran pelan (dipipihkan ke samping)
        // supaya tulisan "Rp" tetap terbaca hampir sepanjang lintasan.
        const skala = f < 0.12 ? 0.45 + (f / 0.12) * 0.6 : f < 0.2 ? 1.05 - ((f - 0.12) / 0.08) * 0.05 : 1 - 0.5 * ((f - 0.2) / 0.8) ** 2;
        const putar = Math.max(Math.abs(Math.cos(f * Math.PI * 2)), 0.3);
        const opasitas = f < 0.06 ? f / 0.06 : f > 0.93 ? Math.max(0, (1 - f) / 0.07) : 1;
        frame.push({
          transform: `translate(${t.x - ukuran / 2}px, ${t.y - ukuran / 2}px) scale(${skala * putar}, ${skala})`,
          opacity: opasitas,
          offset: f,
        });
      }
      // Waktu animasi linear; percepatan sudah ada di posisi tiap frame, jadi jejak kilau bisa ditempatkan tepat.
      const animasi = koin.animate(frame, { duration: durasi, easing: 'linear', fill: 'forwards' });
      for (let j = 1; j <= 7; j++) {
        const f = 0.1 + j * 0.1;
        if (f > 0.85) break;
        window.setTimeout(() => {
          if (!koin.isConnected) return;
          const t = posisiPada(f);
          const d = document.createElement('span');
          const besar = 7 - j * 0.5;
          d.style.cssText = `position:absolute;left:${t.x - besar / 2}px;top:${t.y - besar / 2}px;width:${besar}px;height:${besar}px;border-radius:9999px;background:#ffd24d;box-shadow:0 0 6px #ffe28a;pointer-events:none`;
          el!.appendChild(d);
          const a = d.animate(
            [
              { opacity: 0.85, transform: 'scale(1)' },
              { opacity: 0, transform: 'scale(0.2)' },
            ],
            { duration: 480, easing: 'ease-out' },
          );
          a.onfinish = () => d.remove();
        }, durasi * f);
      }
      sisa.push(animasi);
      animasi.onfinish = () => {
        koin.remove();
        terbang--;
        sisa.splice(sisa.indexOf(animasi), 1);
        if (bolehJalan()) masuk(akhir);
      };
    }

    function jadwalkan(segera = false) {
      window.clearTimeout(pewaktu);
      if (!bolehJalan()) return;
      pewaktu = window.setTimeout(
        () => {
          lempar();
          jadwalkan();
        },
        segera ? 500 : jeda + Math.random() * 300,
      );
    }

    const pengamat = new IntersectionObserver(
      ([e]) => {
        terlihat = Boolean(e?.isIntersecting);
        jadwalkan(true);
      },
      { threshold: 0.25 },
    );
    pengamat.observe(wadah);
    const saatGanti = () => jadwalkan(true);
    document.addEventListener('visibilitychange', saatGanti);
    kurangiGerak.addEventListener('change', saatGanti);

    return () => {
      window.clearTimeout(pewaktu);
      pengamat.disconnect();
      document.removeEventListener('visibilitychange', saatGanti);
      kurangiGerak.removeEventListener('change', saatGanti);
      for (const a of sisa) a.cancel();
      el.replaceChildren();
    };
  }, [tujuan, asal, celengan, sorot, jeda, ukuran, tinggiHujan, idGradien]);

  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={idGradien} cx="35%" cy="28%" r="78%">
            <stop offset="0" stopColor="#fff4b8" />
            <stop offset="0.45" stopColor="#ffd24d" />
            <stop offset="1" stopColor="#eaa21c" />
          </radialGradient>
        </defs>
      </svg>
      <div ref={lapisan} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" />
    </>
  );
}
