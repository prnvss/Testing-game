// Keeps the tablet board opening when the shop wifi drops. It never touches the rest of the site.
const C = 'bx-board-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = e.request.url;
  if (e.request.method !== 'GET' || u.includes('/wp-json/') || u.includes('rest_route')) return;
  if (!u.includes('bx_board=') && !u.includes('/barberx-bookings/assets/')) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); if (r.ok) caches.open(C).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
