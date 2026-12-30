/* B.E Beautiful – service worker (offline shell) */
const CACHE = 'be-beautiful-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets/css/style.css', './assets/js/data.js', './assets/js/api.js', './assets/js/app.js', './assets/logo.jpeg', './assets/icons/be-icon-192.png', './assets/einat.webp', './assets/einat-real.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.pathname.includes('/api/')) return; // API always live
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; }).catch(() => caches.match('./index.html'))));
});
