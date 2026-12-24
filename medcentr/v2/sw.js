// Сайт объекта как приложение (TECH-OM HH DESIGN): сначала сеть, без сети — что уже открывали.
// Кэш — по версии сборки: новая сборка удаляет старый.
const PRE = 'hh-site-MDRmedcentrv2-', CACHE = PRE + '202612241540';      // свой кэш у каждого варианта сайта (v2/ — подпапка)
const V = '?v=202612241540', CDN = 'https://cdn.jsdelivr.net';
self.addEventListener('install', e => {                         // оболочка страницы — сразу: со значка откроется без сети и после первого захода
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(['./', ...['app.js', 'work.js', 'walk.js', 'skin.css', 'skin.js', 'site.json', 'web.json'].map(f => f + V)].map(u => c.add(u)))));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hh-site-') && k !== CACHE && (k.startsWith(PRE) || !/^hh-site-\w+-\d+$/.test(k))) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  const o = new URL(r.url).origin;
  if (r.method !== 'GET' || o !== location.origin && o !== CDN || r.headers.has('range') || r.cache === 'no-store') return;                // финансы и план работ — мимо кэша
  const net = r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r);   // страницу — всегда свежую
  e.respondWith(net.then(res => {
    if (res.ok && (res.type === 'basic' || o === CDN && res.type === 'cors') && !/no-store|private/.test(res.headers.get('cache-control') || '')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => { }); }
    return res;
  }).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
