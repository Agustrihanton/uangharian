// Penanda "HP ini sudah punya catatan" (BRIEF P26): pengunjung landing page yang sudah memakai aplikasi
// langsung dibawa ke /app/. Isinya hanya tanda ada atau tidak, tanpa catatan apa pun. Disimpan di
// localStorage (bukan IndexedDB) supaya landing bisa membacanya secara sinkron sebelum halaman tergambar.

export const KUNCI_ADA_DATA = 'uang-harian-ada-data';

/** Dipanggil aplikasi setiap kali isi data berubah. Mode privat bisa menolak localStorage; abaikan saja. */
export function tandaiAdaData(ada: boolean): void {
  try {
    if (ada) localStorage.setItem(KUNCI_ADA_DATA, '1');
    else localStorage.removeItem(KUNCI_ADA_DATA);
  } catch {
    // Tanpa penanda, landing hanya tidak mengalihkan; aplikasi tetap jalan.
  }
}

/**
 * Skrip sebaris di awal landing page: pindah ke /app/ bila aplikasi terpasang (start_url lama masih `/`)
 * atau HP ini sudah punya catatan. Halaman yang dibuka lewat tautan dari situs ini sendiri (misalnya
 * "Tentang Uang Harian" di Atur) tidak dialihkan, supaya landing tetap bisa dibaca.
 */
export const SKRIP_ALIHKAN = `(function(){try{var r=document.referrer,s=false;try{s=!!r&&new URL(r).origin===location.origin}catch(e){}if(s)return;var t=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(t||localStorage.getItem('${KUNCI_ADA_DATA}')==='1')location.replace('/app/'+location.hash)}catch(e){}})();`;
