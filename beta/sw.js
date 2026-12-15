// Hanpan service worker: lets the app open offline (vs the computer) and handles alert taps.
// Same-site files: network first (so updates show at once), cached copy when offline or slow.
// Google Fonts: cache first. Firebase traffic is never touched.
const CACHE = 'hanpan-v1';
const CORE = ['./', 'index.html', 'fb.js', 'config.js', 'hwatu.jpg', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hanpan-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const scopeUrl = new URL(self.registration.scope);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin){
    if (!u.pathname.startsWith(scopeUrl.pathname)) return;
    const rest = u.pathname.slice(scopeUrl.pathname.length);
    if (rest.includes('/')) return; // sub-sites such as beta/ keep their own copies
    e.respondWith(netFirst(req, req.mode === 'navigate' ? 'index.html' : null));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; })));
  }
});
async function netFirst(req, fallback){
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(r => { if (r.ok) cache.put(fallback || req, r.clone()); return r; });
  net.catch(() => {});
  const slow = new Promise(res => setTimeout(res, 4000));
  try {
    const r = await Promise.race([net, slow.then(async () => (await cache.match(fallback || req, { ignoreSearch: true })) || net)]);
    if (r) return r;
  } catch (err) {}
  const hit = await cache.match(fallback || req, { ignoreSearch: true });
  if (hit) return hit;
  return net;
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(c => c.url.startsWith(self.registration.scope));
    if (c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
