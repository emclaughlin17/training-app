/* Keeps the app on the device so it opens with no internet. Pages come from the internet first, so updates still arrive right away. */
const APP = 'training-app', V = new URL(location).searchParams.get('v');
const SDK = ['app', 'auth', 'database'].map(n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(APP).then(c => Promise.all([c.add('./'), ...SDK.map(u => c.add(u).catch(() => {}))]))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (r.mode === 'navigate') return e.respondWith((async () => {
    const c = await caches.open(APP), old = await c.match('./');
    const net = fetch(u.origin + u.pathname, { cache: 'no-cache' }).then(x => { if (x.ok) c.put('./', x.clone()); return x; });
    if (!old) return net;
    net.catch(() => {});
    return Promise.race([net.then(x => x.ok ? x : old, () => old), new Promise(done => setTimeout(done, 4000, old))]);   // a weak signal never leaves him waiting
  })());
  const pic = u.origin === location.origin && u.pathname.includes('/images/'), sdk = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
  if (!pic && !sdk) return;
  e.respondWith((async () => {
    const c = await caches.open(APP), old = await c.match(r.url);
    if (old && sdk) return old;
    const net = fetch(r.url, pic ? { cache: 'no-cache' } : {}).then(x => { if (x.ok) c.put(r.url, x.clone()); return x; });
    if (!old) return net;
    e.waitUntil(net.catch(() => {})); return old;
  })());
});
