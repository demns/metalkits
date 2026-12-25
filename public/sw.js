// GitHub Pages lets browsers keep files for only 10 minutes. This keeps the font for good.
// Changed a font file? Raise the number, and browsers fetch it again.
const CACHE = 'fonts-1';

addEventListener('install', e => {
  skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.add('/fonts/archivo.woff2')));
});

addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('fonts-') && name !== CACHE) await caches.delete(name);
  await clients.claim();
})()));

// Everything except the font files goes to the network as usual.
addEventListener('fetch', e => {
  const { origin, pathname } = new URL(e.request.url);
  if (origin !== location.origin || !/^\/fonts\/.+\.woff2$/.test(pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const kept = await c.match(pathname);
    if (kept) return kept;
    const res = await fetch(e.request);
    if (res.ok) e.waitUntil(c.put(pathname, res.clone()));
    return res;
  }));
});
