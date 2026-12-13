// The app's service worker: the page works offline with the last data it saw.
// Network first for the page and the two data files (so a new build or new prices always win when online),
// the cached copy when offline; the chart library from the CDN is cached once.
// The website (root) and the trial copy (poc/) share one origin, so each clears only its OWN old caches (deals-live-).
const PRE = 'deals-live-', V = PRE + '7e78d38b5b';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== V).map(k => caches.delete(k))))
  .then(() => self.clients.claim())); });
const DATA = /\/contents\/poc\/dashboard-app\/deals\/(data|status)\.json$/;
function netFirst(req, key){
  return fetch(req).then(r => { if(r.ok){ const c = r.clone(); caches.open(V).then(x => x.put(key || req, c)); } return r; })
    .catch(() => caches.match(key || req).then(r => r || Promise.reject(new Error('offline'))));
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if(r.method !== 'GET') return;
  if(u.origin === location.origin) return e.respondWith(netFirst(r, u.pathname.endsWith('/') ? './index.html' : null));
  if(u.hostname === 'api.github.com' && DATA.test(u.pathname)) return e.respondWith(netFirst(r, u.origin + u.pathname));
  if(u.hostname === 'cdn.jsdelivr.net') return e.respondWith(caches.match(r).then(x => x || netFirst(r)));
});
