'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

/**
 * Lembar bawah berbasis `<dialog>` native: fokus terkunci di dalam, Escape menutup, klik tirai menutup,
 * dan fokus kembali ke tombol pemicu. Render komponen ini hanya saat lembar perlu terbuka.
 */
export function Lembar({
  judul,
  onTutup,
  children,
  keterangan,
  aksi,
  onKeyDown,
}: {
  judul: string;
  onTutup: () => void;
  children: ReactNode;
  keterangan?: ReactNode;
  /** Tombol kecil di kiri tombol Tutup, misalnya `TombolSamar ringkas`. */
  aksi?: ReactNode;
  /** Dipasang di seluruh dialog, termasuk tombol Tutup yang mendapat fokus pertama. */
  onKeyDown?: (e: KeyboardEvent<HTMLDialogElement>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tombolTutup = useRef<HTMLButtonElement>(null);
  const idJudul = useId();
  const tutupRef = useRef(onTutup);
  tutupRef.current = onTutup;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const pemicu = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    // Fokus pertama tetap di Tutup walau ada tombol `aksi` sebelumnya, supaya Enter tidak memicu aksi itu.
    tombolTutup.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      pemicu?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="lembar"
      aria-labelledby={idJudul}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        tutupRef.current();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) tutupRef.current();
      }}
    >
      <div className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 pt-2">
            <h2 id={idJudul} className="text-[1.25rem] leading-tight font-bold">
              {judul}
            </h2>
            {keterangan ? <p className="mt-1 text-sm text-redup">{keterangan}</p> : null}
          </div>
          <div className="-mr-2 flex shrink-0 items-center">
            {aksi}
            <button
              ref={tombolTutup}
              type="button"
              onClick={() => tutupRef.current()}
              className="transisi-tekan inline-flex size-11 shrink-0 items-center justify-center rounded-full text-tinta hover:bg-sorot active:bg-sorot"
              aria-label="Tutup"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}
