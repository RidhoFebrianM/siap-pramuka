// Naikkan angka versi setiap kali berkas aplikasi diubah, supaya HP mengambil versi baru.
const VERSI = 'siap-2';
const BERKAS = ['./', 'index.html', 'gaya.css', 'data.js', 'ekspor.js', 'aplikasi.js', 'manifest.webmanifest',
  'huruf/jakarta-400.woff2', 'huruf/jakarta-500.woff2', 'huruf/jakarta-600.woff2', 'huruf/jakarta-700.woff2',
  'huruf/bitter-700.woff2', 'huruf/bitter-800.woff2', 'pustaka/jspdf.js', 'pustaka/autotable.js',
  'ikon/ikon-192.png', 'ikon/ikon-512.png', 'ikon/apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('siap-') && n !== VERSI).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSI);
    const ada = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await c.match('index.html'));
    return ada || fetch(r);
  })());
});
