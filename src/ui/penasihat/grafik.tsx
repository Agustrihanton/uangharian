'use client';

// Grafik audit penasihat (recharts). Dimuat lewat `React.lazy` dari layar Penasihat, supaya recharts tidak
// ikut dimuat di layar lain. Warna hanya token (DESIGN.md, Grafik): kolom belanja `tinta`, hari lebih jatah
// `lebih-kuat`, garis jatah dan kolom biasa `garis-kuat`, grid `garis`. Setiap grafik punya tabel di bawahnya,
// jadi angka tidak hanya bisa dibaca lewat warna atau tooltip.
import { useSyncExternalStore, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TooltipContentProps } from 'recharts';
import type { MetrikAudit } from '@/lib/penasihat';
import { useSamar } from '../data/samar';
import { NAMA_HARI, formatTanggal, formatTanggalPendek } from '../format';
import { IkonLebih } from '../komponen/kotak-status';

function langgananGerak(ubah: () => void): () => void {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)');
  m.addEventListener('change', ubah);
  return () => m.removeEventListener('change', ubah);
}

function useKurangiGerak(): boolean {
  return useSyncExternalStore(
    langgananGerak,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => true,
  );
}

/** `49333` menjadi `49rb`, `1480000` menjadi `1,5jt`; hanya untuk label sumbu. */
export function ringkasRupiah(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${(Math.round(a / 100_000) / 10).toString().replace('.', ',')}jt`;
  if (a >= 1_000) return `${Math.round(a / 1_000)}rb`;
  return String(a);
}

const SUMBU = { fontSize: 12, fill: 'var(--redup)' } as const;

function KotakTooltip({ children }: { children: ReactNode }) {
  return <div className="kartu rounded-xl px-3 py-2 text-sm leading-snug shadow-kartu">{children}</div>;
}

function Bingkai({ judul, keterangan, legenda, tabel, children }: { judul: string; keterangan: string; legenda?: ReactNode; tabel: ReactNode; children: ReactNode }) {
  return (
    <figure className="kartu mt-3 rounded-2xl p-4">
      <figcaption>
        <span className="block font-semibold">{judul}</span>
        <span className="block text-sm leading-snug text-redup">{keterangan}</span>
      </figcaption>
      {legenda ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">{legenda}</div> : null}
      <div className="mt-2 -ml-2">{children}</div>
      <details className="mt-1">
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold text-redup">Lihat sebagai tabel</summary>
        <div className="max-h-72 overflow-auto">{tabel}</div>
      </details>
    </figure>
  );
}

function Legenda({ tanda, children }: { tanda: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {tanda}
      {children}
    </span>
  );
}

const KOTAK = 'inline-block size-3 rounded-[3px]';

interface BarisHari {
  label: string;
  tanggal: string;
  belanja: number;
  jatah: number | null;
  lebih: boolean;
}

/** Belanja uang harian per hari dibanding jatah hari itu. Satu sumbu rupiah; jatah garis tangga putus-putus (batas). */
function GrafikJatah({ m }: { m: MetrikAudit }) {
  const { samar, rp } = useSamar();
  const gerak = !useKurangiGerak();
  const data: BarisHari[] = m.hari.map((h) => ({
    label: formatTanggalPendek(h.tanggal).split(' ')[0]!,
    tanggal: h.tanggal,
    belanja: h.belanjaHarian,
    jatah: h.saldoHabis ? null : h.jatah,
    lebih: !h.saldoHabis && h.sisaJatah < 0,
  }));
  const hariDinilai = m.hariSesuaiJatah + m.hariLebihJatah;

  return (
    <Bingkai
      judul="Belanja uang harian dibanding jatah"
      keterangan={
        hariDinilai > 0
          ? `${m.hariSesuaiJatah} dari ${hariDinilai} hari belanja di bawah atau pas jatah. Kolom di atas garis berarti lebih jatah.`
          : 'Belum ada hari yang bisa dinilai.'
      }
      legenda={
        <>
          <Legenda tanda={<span className={`${KOTAK} bg-tinta`} />}>Belanja</Legenda>
          <Legenda tanda={<IkonLebih className="size-3.5 text-lebih-kuat" />}>Lebih jatah</Legenda>
          <Legenda tanda={<span className="inline-block w-4 border-t-2 border-dashed border-garis-kuat" />}>Jatah hari itu</Legenda>
        </>
      }
      tabel={
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-redup">
              <th className="py-1 font-semibold">Tanggal</th>
              <th className="py-1 text-right font-semibold">Jatah</th>
              <th className="py-1 text-right font-semibold">Belanja</th>
            </tr>
          </thead>
          <tbody className="angka">
            {data.map((d) => (
              <tr key={d.tanggal} className="border-t border-garis">
                <td className="py-1">{formatTanggalPendek(d.tanggal)}</td>
                <td className="py-1 text-right">{d.jatah === null ? 'habis' : rp(d.jatah)}</td>
                <td className="py-1 text-right">
                  {rp(d.belanja)}
                  {d.lebih ? <span className="sr-only"> (lebih jatah)</span> : null}
                  {d.lebih ? <IkonLebih className="ml-1 inline size-3.5 align-[-0.15em] text-lebih-kuat" /> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div aria-hidden="true">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="20%">
            <CartesianGrid vertical={false} stroke="var(--garis)" />
            <XAxis dataKey="label" tick={SUMBU} tickLine={false} axisLine={{ stroke: 'var(--garis)' }} interval="preserveStartEnd" minTickGap={8} />
            <YAxis
              tick={samar ? false : SUMBU}
              tickFormatter={ringkasRupiah}
              tickLine={false}
              axisLine={false}
              width={samar ? 8 : 44}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--sorot)' }}
              content={(p: TooltipContentProps) => {
                const d = p.active ? (p.payload?.[0]?.payload as BarisHari | undefined) : undefined;
                if (!d) return null;
                return (
                  <KotakTooltip>
                    <p className="font-bold">{formatTanggal(d.tanggal, m.hariIni)}</p>
                    <p>Belanja uang harian {rp(d.belanja)}</p>
                    <p className="text-redup">{d.jatah === null ? 'Uang harian sudah habis' : `Jatah ${rp(d.jatah)}`}</p>
                    {d.jatah !== null ? (
                      d.lebih ? (
                        <p className="mt-0.5 flex items-center gap-1">
                          <IkonLebih className="size-3.5 text-lebih-kuat" />
                          Lebih {rp(d.belanja - d.jatah)}
                        </p>
                      ) : (
                        <p className="mt-0.5">Sisa {rp(d.jatah - d.belanja)}</p>
                      )
                    ) : null}
                  </KotakTooltip>
                );
              }}
            />
            <Bar dataKey="belanja" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={gerak}>
              {data.map((d) => (
                <Cell key={d.tanggal} fill={d.lebih ? 'var(--lebih-kuat)' : 'var(--tinta)'} />
              ))}
            </Bar>
            <Line
              dataKey="jatah"
              type="step"
              stroke="var(--garis-kuat)"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={false}
              connectNulls={false}
              isAnimationActive={gerak}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Bingkai>
  );
}

const URUTAN = [1, 2, 3, 4, 5, 6, 0] as const;

/** Total belanja (semua pos) per hari dalam minggu, Senin dulu. Satu warna; hari terbesar ditekankan `tinta`. */
function GrafikHariMinggu({ m }: { m: MetrikAudit }) {
  const { samar, rp } = useSamar();
  const gerak = !useKurangiGerak();
  const data = URUTAN.map((i) => ({ hari: NAMA_HARI[i].slice(0, 3), nama: NAMA_HARI[i], total: m.perHariMinggu[i] ?? 0 }));
  const maks = Math.max(...data.map((d) => d.total));
  const terbesar = data.find((d) => d.total === maks);

  return (
    <Bingkai
      judul="Belanja menurut hari dalam minggu"
      keterangan={terbesar ? `Paling besar hari ${terbesar.nama}: ${rp(terbesar.total)}, dari semua pos.` : ''}
      tabel={
        <table className="w-full text-sm">
          <tbody className="angka">
            {data.map((d) => (
              <tr key={d.hari} className="border-t border-garis first:border-t-0">
                <td className="py-1">{d.nama}</td>
                <td className="py-1 text-right">{rp(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div aria-hidden="true">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke="var(--garis)" />
            <XAxis dataKey="hari" tick={SUMBU} tickLine={false} axisLine={{ stroke: 'var(--garis)' }} />
            <YAxis tick={samar ? false : SUMBU} tickFormatter={ringkasRupiah} tickLine={false} axisLine={false} width={samar ? 8 : 44} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: 'var(--sorot)' }}
              content={(p: TooltipContentProps) => {
                const d = p.active ? (p.payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                return (
                  <KotakTooltip>
                    <p className="font-bold">{d.nama}</p>
                    <p>{rp(d.total)}</p>
                  </KotakTooltip>
                );
              }}
            />
            <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={gerak}>
              {data.map((d) => (
                <Cell key={d.hari} fill={d.total === maks && maks > 0 ? 'var(--tinta)' : 'var(--garis-kuat)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Bingkai>
  );
}

/** Semua grafik audit. Grafik per hari baru berarti mulai dua hari; satu kolom cukup dibaca sebagai angka. */
export default function GrafikAudit({ m }: { m: MetrikAudit }) {
  const hariAdaBelanja = m.perHariMinggu.filter((n) => n > 0).length;
  return (
    <>
      {m.hari.length >= 2 ? <GrafikJatah m={m} /> : null}
      {hariAdaBelanja >= 2 ? <GrafikHariMinggu m={m} /> : null}
    </>
  );
}
