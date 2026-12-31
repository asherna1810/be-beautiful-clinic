/* B.E Beautiful – service worker (offline shell) */
const CACHE = 'be-beautiful-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets/css/style.css', './assets/js/data.js', './assets/js/api.js', './assets/js/app.js', './assets/logo.jpeg', './assets/icons/be-icon-192.png', './assets/einat.webp', './assets/einat-real.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.pathname.includes('/api/')) return; // API always live
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html'))));
});

self.addEventListener('push', e => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { try { d = { body: e.data ? e.data.text() : '' }; } catch (__) {} } const title = d.title || 'B.E Beautiful'; const opts = { body: d.body || '', icon: d.icon || './assets/icons/be-icon-192.png', badge: d.badge || './assets/icons/be-icon-192.png', tag: d.tag || 'be-update', dir: 'rtl', lang: 'he', data: { url: d.url || './#/personal' } }; e.waitUntil(self.registration.showNotification(title, opts)); });
self.addEventListener('notificationclick', e => { e.notification.close(); const target = new URL((e.notification.data && e.notification.data.url) || './#/personal', self.registration.scope).href; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) { if (c.url === target) return c.focus(); } if (cs[0]) return cs[0].focus().then(c => { if (c && 'navigate' in c) return c.navigate(target); return c; }); return self.clients.openWindow(target); })); });
