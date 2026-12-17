"""Wrap each app.html (written as an Artifact page body) into a full index.html for GitHub Pages: the root site and schaak/.
Also writes sw.js, the service worker that keeps a copy of everything on the device so the games work offline."""
import hashlib, json, os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
head = """<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{name}">
<link rel="apple-touch-icon" href="{icon}">
<link rel="icon" href="{icon}">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
"""
for folder, name, icon in [('', 'Pokéwereld', 'img/25.png'), ('schaak', 'Schaken', '../img/25.png')]:
    d = os.path.join(root, folder)
    body = open(os.path.join(d, 'app.html'), encoding='utf-8').read()
    page = head.replace('{name}', name).replace('{icon}', icon)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page + body + "\n</body>\n</html>\n")
    print(os.path.join(folder, 'index.html'), 'written')

# ---- sw.js: list every file the games need, with a version that changes whenever one of them changes ----
files = ['./', 'index.html', 'schaak/', 'schaak/index.html', 'voice.json', 'schaak/voice.json', 'klank-f.mp3', 'klank-ie.mp3']
files += ['img/' + f for f in sorted(os.listdir(os.path.join(root, 'img'))) if f.endswith('.png')]
digest = hashlib.sha1()
for f in files:
    if not f.endswith('/'):
        digest.update(open(os.path.join(root, f), 'rb').read())
fonts = []
for folder in ['', 'schaak']:
    fonts += re.findall(r'href="(https://fonts\.googleapis\.com/css2[^"]+)"', open(os.path.join(root, folder, 'app.html'), encoding='utf-8').read())
sw = """// Written by tools/build_pages.py. Keeps the whole site on the device, so the games work without internet.
const VERSION = '%s';
const CACHE = 'thiago-' + VERSION;
const FILES = %s;
const FONT_CSS = %s;

// the fonts come from Google: keep the style sheets and the font files they point to
const keepFonts = async cache => {
  for (const url of FONT_CSS) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const css = await res.clone().text();
      await cache.put(url, res);
      const fontUrls = [...css.matchAll(/url\\((https:[^)]+)\\)/g)].map(m => m[1]);
      await Promise.allSettled(fontUrls.map(u => fetch(u).then(r => r.ok && cache.put(u, r))));
    } catch (e) {}
  }
};

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // each file on its own, so one failed download does not undo the rest
    const done = await Promise.allSettled(FILES.map(f => cache.add(new Request(f, { cache: 'reload' }))));
    if (done.slice(0, 4).some(d => d.status === 'rejected')) throw new Error('pages not saved');
    await keepFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('thiago-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const timeout = ms => new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin, font = /fonts\\.(googleapis|gstatic)\\.com$/.test(url.hostname);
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
""" % (digest.hexdigest()[:12], json.dumps(files), json.dumps(fonts))
open(os.path.join(root, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('sw.js written,', len(files), 'files')

# The separate reading page shares images and recordings, but has its own offline cache.
folder = os.path.join(root, 'thiago_2')
worker = os.path.join(folder, 'sw.js')
with open(worker, encoding='utf-8') as f:
    script = f.read()
digest = hashlib.sha256()
for file in json.loads(re.search(r'^const FILES = (.*);$', script, re.M)[1]):
    if not file.endswith('/'):
        with open(os.path.join(folder, file), 'rb') as f:
            digest.update(f.read())
with open(worker, 'w', encoding='utf-8') as f:
    f.write(re.sub(r"const VERSION = '.*?';", "const VERSION = '%s';" % digest.hexdigest()[:12], script))
