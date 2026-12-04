import { afterEach, describe, expect, it, vi } from 'vitest';
import { KUNCI_ADA_DATA, SKRIP_ALIHKAN, tandaiAdaData } from '@/ui/penanda-data';

function penyimpananPalsu(awal: Record<string, string> = {}) {
  const isi = new Map(Object.entries(awal));
  return {
    getItem: (k: string) => isi.get(k) ?? null,
    setItem: (k: string, v: string) => void isi.set(k, v),
    removeItem: (k: string) => void isi.delete(k),
  };
}

/** Jalankan skrip sebaris dengan lingkungan browser buatan; kembalikan tujuan `location.replace`, atau `null`. */
function jalankanSkrip({
  referrer = '',
  terpasang = false,
  adaData = false,
  hash = '',
}: { referrer?: string; terpasang?: boolean; adaData?: boolean; hash?: string }): string | null {
  let tujuan: string | null = null;
  const location = { origin: 'https://uangharian.vercel.app', hash, replace: (u: string) => (tujuan = u) };
  const penyimpanan = penyimpananPalsu(adaData ? { [KUNCI_ADA_DATA]: '1' } : {});
  const jalankan = new Function('document', 'location', 'matchMedia', 'navigator', 'localStorage', SKRIP_ALIHKAN);
  jalankan({ referrer }, location, () => ({ matches: terpasang }), {}, penyimpanan);
  return tujuan;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SKRIP_ALIHKAN', () => {
  it('membawa pengguna yang sudah punya catatan ke aplikasi, hash ikut', () => {
    expect(jalankanSkrip({ adaData: true })).toBe('/app/');
    expect(jalankanSkrip({ adaData: true, referrer: 'https://www.google.com/' })).toBe('/app/');
    expect(jalankanSkrip({ adaData: true, hash: '#celengan' })).toBe('/app/#celengan');
  });

  it('membawa aplikasi terpasang ke aplikasi walau belum ada penanda', () => {
    expect(jalankanSkrip({ terpasang: true })).toBe('/app/');
  });

  it('pengunjung baru tetap di landing', () => {
    expect(jalankanSkrip({})).toBeNull();
  });

  it('tautan dari situs sendiri tidak dialihkan, supaya landing tetap bisa dibaca', () => {
    expect(jalankanSkrip({ adaData: true, referrer: 'https://uangharian.vercel.app/app/' })).toBeNull();
    expect(jalankanSkrip({ terpasang: true, referrer: 'https://uangharian.vercel.app/app/#atur' })).toBeNull();
  });
});

describe('tandaiAdaData', () => {
  it('memasang dan mencabut penanda', () => {
    const penyimpanan = penyimpananPalsu();
    vi.stubGlobal('localStorage', penyimpanan);
    tandaiAdaData(true);
    expect(penyimpanan.getItem(KUNCI_ADA_DATA)).toBe('1');
    tandaiAdaData(false);
    expect(penyimpanan.getItem(KUNCI_ADA_DATA)).toBeNull();
  });

  it('diam saja bila localStorage ditolak', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('SecurityError');
      },
    });
    expect(() => tandaiAdaData(true)).not.toThrow();
  });
});
