// Generate out/sw.js after `next build`: precache every exported file so the app opens offline.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('out');
const PREFIX_CACHE = 'jatah-harian-';

async function daftarFile(dir) {
  const hasil = [];
  for (const entri of await readdir(dir, { withFileTypes: true })) {
    const lengkap = path.join(dir, entri.name);
    if (entri.isDirectory()) hasil.push(...(await daftarFile(lengkap)));
    else hasil.push(lengkap);
  }
  return hasil;
}

const file = (await daftarFile(OUT))
  .map((lengkap) => path.relative(OUT, lengkap).split(path.sep).join('/'))
  .filter((relatif) => relatif !== 'sw.js')
  // Halaman 404 tidak perlu offline; bila server membalasnya dengan status non-2xx, addAll gagal total.
  .filter((relatif) => !/^(404\.html|404\/|_not-found\/)/.test(relatif))
  .sort();

const hash = createHash('sha256');
for (const relatif of file) {
  hash.update(relatif);
  hash.update(await readFile(path.join(OUT, relatif)));
}
const namaCache = PREFIX_CACHE + hash.digest('hex').slice(0, 12);
const aset = file.map((relatif) => '/' + relatif);

const isi = `const CACHE = ${JSON.stringify(namaCache)};
const PREFIX = ${JSON.stringify(PREFIX_CACHE)};
const ASET = ${JSON.stringify(aset)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // cache: 'reload' melewati HTTP cache browser supaya yang tersimpan pasti versi build ini.
      .then((cache) => cache.addAll(ASET.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function halamanUntuk(pathname) {
  if (pathname.endsWith('.html')) return pathname;
  return pathname.endsWith('/') ? pathname + 'index.html' : pathname + '/index.html';
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const tersimpan = await cache.match(halamanUntuk(url.pathname));
        if (tersimpan) return tersimpan;
        try {
          return await fetch(req);
        } catch {
          // Offline dan halaman belum tersimpan: aplikasi untuk alamat di /app/, selain itu landing page.
          const cadangan = url.pathname.startsWith('/app') ? '/app/index.html' : '/index.html';
          return (await cache.match(cadangan)) || Response.error();
        }
      }),
    );
    return;
  }

  event.respondWith(caches.match(url.pathname).then((tersimpan) => tersimpan || fetch(req)));
});
`;

await writeFile(path.join(OUT, 'sw.js'), isi);
console.log(`sw.js: ${aset.length} file, cache ${namaCache}`);
