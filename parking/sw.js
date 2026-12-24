// Сайт объекта как приложение (TECH-OM HH DESIGN): сначала сеть, без сети — что уже открывали.
// Кэш — по версии сборки: новая сборка удаляет старый.
const PRE = 'hh-site-PACparking-', CACHE = PRE + '202612241400';      // свой кэш у каждого варианта сайта (v2/ — подпапка)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hh-site-') && k !== CACHE && (k.startsWith(PRE) || !/^hh-site-\w+-\d+$/.test(k))) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.headers.has('range') || r.cache === 'no-store') return;                // финансы и план работ — мимо кэша
  const net = r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r);   // страницу — всегда свежую
  e.respondWith(net.then(res => {
    if (res.ok && res.type === 'basic' && !/no-store|private/.test(res.headers.get('cache-control') || '')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => { }); }
    return res;
  }).catch(async () => (await caches.match(r)) || (r.mode === 'navigate' ? caches.match('./') : Response.error())));
});
