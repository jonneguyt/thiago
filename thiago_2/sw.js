// Scoped offline copy of the reading game from 9f52ee4e29e0c8ff8144d36f31972752a59693a3.
const VERSION = '062b90f06f27';
const CACHE = 'thiago2-' + VERSION;
const FILES = ["./", "index.html", "../voice.json", "klank-f.mp3", "klank-ie.mp3", "../img/1.png", "../img/104.png", "../img/113.png", "../img/12.png", "../img/129.png", "../img/130.png", "../img/131.png", "../img/132.png", "../img/133.png", "../img/134.png", "../img/135.png", "../img/136.png", "../img/143.png", "../img/144.png", "../img/145.png", "../img/146.png", "../img/147.png", "../img/149.png", "../img/150.png", "../img/151.png", "../img/152.png", "../img/155.png", "../img/158.png", "../img/172.png", "../img/175.png", "../img/183.png", "../img/196.png", "../img/197.png", "../img/2.png", "../img/216.png", "../img/245.png", "../img/249.png", "../img/25.png", "../img/250.png", "../img/252.png", "../img/255.png", "../img/258.png", "../img/26.png", "../img/3.png", "../img/300.png", "../img/35.png", "../img/37.png", "../img/382.png", "../img/383.png", "../img/384.png", "../img/39.png", "../img/393.png", "../img/4.png", "../img/445.png", "../img/447.png", "../img/448.png", "../img/470.png", "../img/471.png", "../img/5.png", "../img/50.png", "../img/52.png", "../img/54.png", "../img/58.png", "../img/59.png", "../img/6.png", "../img/63.png", "../img/658.png", "../img/7.png", "../img/700.png", "../img/722.png", "../img/725.png", "../img/728.png", "../img/77.png", "../img/778.png", "../img/79.png", "../img/8.png", "../img/810.png", "../img/813.png", "../img/816.png", "../img/9.png", "../img/906.png", "../img/909.png", "../img/912.png", "../img/94.png", "../img/95.png"];
const FONT_CSS = ["https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Baloo+2:wght@500;700;800&display=swap"];

// the fonts come from Google: keep the style sheets and the font files they point to
const keepFonts = async cache => {
  for (const url of FONT_CSS) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const css = await res.clone().text();
      await cache.put(url, res);
      const fontUrls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.allSettled(fontUrls.map(u => fetch(u).then(r => r.ok && cache.put(u, r))));
    } catch (e) {}
  }
};

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // each file on its own, so one failed download does not undo the rest
    const done = await Promise.allSettled(FILES.map(f => cache.add(new Request(f, { cache: 'reload' }))));
    if (done.slice(0, 5).some(d => d.status === 'rejected')) throw new Error('pages not saved');
    await keepFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('thiago2-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const timeout = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !font) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: own });
    // pages: the newest version when there is internet (within 3 seconds), otherwise the saved copy
    if (own && req.mode === 'navigate') {
      try {
        const res = await Promise.race([fetch(req), timeout(hit ? 3000 : 20000)]);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) { if (hit) return hit; throw err; }
    }
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  })());
});
