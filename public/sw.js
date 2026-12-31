/* Solvexo service worker: makes stores and the seller dashboard open fast and keep working on a weak or dropped connection.
 *
 * What it does (all on the visitor's own device):
 *   - build files (/assets, /fonts): cache first, they never change under the same name
 *   - page loads: network first with a short wait, then the copy from the last visit (so a store opens offline)
 *   - public store data from the API (products, pages, theme...): network first with a wait, then the last copy
 *   - product / store images: cache first, refreshed in the background
 *
 * What it never touches: anything with an Authorization header (the dashboard keeps its own per-person copy),
 * anything that is not a GET, payment and analytics hosts, and the API's own non-public routes.
 */
const VERSION = 'v2';
const STATIC = 'sx-static-' + VERSION;
const PAGES = 'sx-pages-' + VERSION;
const DATA = 'sx-data-' + VERSION;
const IMAGES = 'sx-images-' + VERSION;
const ALL = [STATIC, PAGES, DATA, IMAGES];

const TRACKER_HOST = /(facebook|fbcdn|google-analytics|googletagmanager|doubleclick|analytics|tiktok|hotjar|clarity\.ms|pinterest|snapchat)/i;
const MAX_STATIC = 400;
const MAX_PAGES = 140;
const MAX_DATA = 700;
const MAX_IMAGES = 900;
const DATA_MAX_AGE_MS = 21 * 24 * 60 * 60 * 1000;
const PAGE_WAIT_MS = 3500;
const DATA_WAIT_MS = 6000;

const params = new URL(self.location.href).searchParams;
let API_ORIGIN = '';
try { API_ORIGIN = new URL(params.get('api') || '').origin; } catch (e) { API_ORIGIN = ''; }

// Public, visitor-independent reads only. Everything else on the API goes straight to the network.
const PUBLIC_API = /^\/api\/(public\/|store\/public\/|products\/(getProductById|getVariantById|store)\/|categories\/|collections\/public|store-markets\/public|storefront-seo\/|rating\/)/;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.indexOf('sx-') === 0 && ALL.indexOf(n) === -1).map((n) => caches.delete(n)));
    await purgeBrokenFiles();
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CACHE_SHELL') event.waitUntil(cacheShell());
  if (data.type === 'CLEAR') event.waitUntil(Promise.all(ALL.map((n) => caches.delete(n))));
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

function stamped(response) {
  // Remember when the copy was saved so very old copies are not shown.
  const headers = new Headers(response.headers);
  headers.set('x-sx-saved-at', String(Date.now()));
  return response.blob().then((body) => new Response(body, { status: response.status, statusText: response.statusText, headers }));
}

function cacheable(response) {
  if (!response || !response.ok || response.type === 'opaque') return false;
  const cc = (response.headers.get('cache-control') || '').toLowerCase();
  if (cc.indexOf('no-store') !== -1 || cc.indexOf('private') !== -1) return false;
  if (response.headers.get('set-cookie')) return false;
  return true;
}

/* ── build files: cache first ── */

/* A build file that is missing can come back as the app's HTML page, or as an error: neither may be kept or used as the file. */
function isBrokenFile(res) {
  return !res.ok || (res.headers.get('content-type') || '').indexOf('text/html') !== -1;
}

/* Removes broken files an earlier version of this worker saved. Saved pages, data and pictures are left alone. */
async function purgeBrokenFiles() {
  const cache = await caches.open(STATIC);
  const keys = await cache.keys();
  await Promise.all(keys.map(async (key) => {
    const res = await cache.match(key);
    if (res && isBrokenFile(res)) await cache.delete(key);
  }));
}

async function staticFirst(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit && !isBrokenFile(hit)) return hit;
  if (hit) await cache.delete(request);
  let res = await fetch(request);
  // The browser's own cache may hold the broken answer: ask the server once more, past it.
  if (res.type !== 'opaque' && isBrokenFile(res)) res = await fetch(request, { cache: 'reload' });
  if (res.type === 'opaque') return res;
  if (isBrokenFile(res)) return new Response('', { status: 404, headers: { 'cache-control': 'no-store' } });
  cache.put(request, res.clone()).then(() => trim(STATIC, MAX_STATIC));
  return res;
}

/* The bare app (no page data in it): lets a page that was never opened before still start offline. */
async function cacheShell() {
  try {
    const res = await fetch('/index.html', { cache: 'reload' });
    if (res.ok && (res.headers.get('content-type') || '').indexOf('text/html') !== -1) {
      const cache = await caches.open(PAGES);
      await cache.put(new Request(self.location.origin + '/__shell'), res);
    }
  } catch (e) { /* offline right now: the next save tries again */ }
}

/* ── page loads: network first, short wait, then the last copy ── */
async function page(request) {
  const cache = await caches.open(PAGES);
  const key = new Request(request.url, { method: 'GET' });
  try {
    const res = await withTimeout(fetch(request), PAGE_WAIT_MS);
    if (res.ok && (res.headers.get('content-type') || '').indexOf('text/html') !== -1 && cacheable(res)) {
      cache.put(key, res.clone()).then(() => trim(PAGES, MAX_PAGES));
    }
    return res;
  } catch (e) {
    const hit = await cache.match(key);
    if (hit) {
      // The network may still answer: let it refresh the copy for next time.
      fetch(request).then((res) => { if (res.ok && cacheable(res)) cache.put(key, res); }).catch(() => {});
      return hit;
    }
    // A page never opened before: the shell of any earlier page still starts the app (it loads its own data).
    const shell = await cache.match(new Request(new URL('/__shell', request.url).href));
    if (shell) return shell;
    const any = await cache.match(new Request(new URL('/', request.url).href));
    if (any) return any;
    // Last resort: try the network without a wait (a very slow connection may still make it).
    try { return await fetch(request); } catch (err) { return offlinePage(); }
  }
}

function offlinePage() {
  const platform = /^((www|seller|superadmin)\.)?solvexo\.store$/.test(self.location.hostname) || self.location.hostname === 'localhost';
  const accent = platform ? '#D97757' : '#222';
  const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><style>'
    + 'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FAF9F5;color:#141413;font-family:system-ui,sans-serif;padding:24px;box-sizing:border-box}'
    + 'main{width:min(900px,100%);display:flex;flex-wrap:wrap-reverse;align-items:center;justify-content:center;gap:32px}'
    + 'section{flex:1 1 300px;text-align:left;animation:u .55s cubic-bezier(.16,1,.3,1) both}'
    + 'h1{margin:0 0 12px;font-size:clamp(28px,6vw,46px);letter-spacing:-.03em;line-height:1.12}p{margin:0 0 24px;color:#706D65;font-size:16px;line-height:1.6;max-width:420px}'
    + 'button{height:48px;padding:0 28px;border:0;border-radius:12px;background:' + accent + ';color:#fff;font-size:15px;font-weight:700;cursor:pointer}'
    + 'i{flex:0 0 auto;width:min(46vw,240px);aspect-ratio:1;border-radius:50%;border:1px dashed #D9D5C9;display:grid;place-items:center;animation:u .7s cubic-bezier(.16,1,.3,1) .1s both}'
    + 'i svg{width:42%;height:42%;color:' + accent + '}'
    + '@keyframes u{from{opacity:0;transform:translateY(28px)}}@media (max-width:640px){section{text-align:center}p{margin-left:auto;margin-right:auto}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}'
    + '</style><body><main><section><h1>You\u2019re offline</h1>'
    + '<p>This page was not saved on your device yet. Connect once to open it, and it will work offline next time.</p>'
    + '<button onclick="location.reload()">Try again</button></section>'
    + '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 9a14 14 0 0118 0M6.5 13a9 9 0 0111 0M10 16.5a4 4 0 014 0M4 4l16 16"/></svg></i></main></body></html>';
  return new Response(html, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

/* ── public store data: network first with a wait, then the last copy ── */
async function data(request) {
  const cache = await caches.open(DATA);
  // The same public read asked again within 90 s (every saved page asks for the store, theme and menus) is answered from the copy:
  // far fewer requests, and a salesman's phone never trips the server's per-address request limit while saving a whole store.
  const recent = await cache.match(request);
  if (recent && Date.now() - Number(recent.headers.get('x-sx-saved-at') || 0) < 90_000) return recent;
  try {
    let res = await withTimeout(fetch(request), DATA_WAIT_MS);
    // The server limits how many reads one address may make per minute (saving a whole store makes many): wait and ask again.
    for (let tries = 0; res.status === 429 && tries < 3; tries++) {
      await new Promise((r) => setTimeout(r, 2500 * (tries + 1)));
      res = await withTimeout(fetch(request), DATA_WAIT_MS);
    }
    if (cacheable(res)) {
      stamped(res.clone()).then((copy) => cache.put(request, copy)).then(() => trim(DATA, MAX_DATA)).catch(() => {});
    }
    return res;
  } catch (e) {
    const hit = await cache.match(request);
    if (hit) {
      const savedAt = Number(hit.headers.get('x-sx-saved-at') || 0);
      if (!savedAt || Date.now() - savedAt < DATA_MAX_AGE_MS) {
        // Keep trying in the background so the next load is fresh.
        fetch(request).then((res) => { if (cacheable(res)) return stamped(res).then((copy) => cache.put(request, copy)); }).catch(() => {});
        return hit;
      }
    }
    return fetch(request);
  }
}

/* ── images: cache first, refreshed in the background ── */
async function image(request) {
  const cache = await caches.open(IMAGES);
  const hit = await cache.match(request.url);
  const refresh = (async () => {
    try {
      // Asking again with CORS gives a readable (small) copy; an image host without CORS is simply not saved.
      const res = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
      if (res.ok) { await cache.put(request.url, res.clone()); trim(IMAGES, MAX_IMAGES); }
      return res;
    } catch (e) { return null; }
  })();
  if (hit) { refresh.catch(() => {}); return hit; }
  const fresh = await refresh;
  if (fresh) return fresh;
  return fetch(request);
}

/* ── Google Fonts used by store themes: cache first (a readable copy through CORS, so it stays small) ── */
async function font(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  try {
    const res = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
    if (res.ok) { cache.put(request.url, res.clone()).then(() => trim(STATIC, MAX_STATIC)); return res; }
  } catch (e) { /* offline */ }
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  if (request.headers.has('authorization')) return;
  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname.indexOf('.localhost') === -1) return;

  const sameOrigin = url.origin === self.location.origin;

  if (request.mode === 'navigate') {
    if (url.search.indexOf('__ssr=') !== -1 || url.pathname.indexOf('/api/') === 0 || url.pathname.indexOf('/r/') === 0) return;
    event.respondWith(page(request));
    return;
  }

  if (sameOrigin) {
    if (url.pathname.indexOf('/assets/') === 0 || url.pathname.indexOf('/fonts/') === 0 || url.pathname.indexOf('/brand/') === 0) {
      event.respondWith(staticFirst(request));
    }
    return;
  }

  if (API_ORIGIN && url.origin === API_ORIGIN) {
    if (PUBLIC_API.test(url.pathname)) event.respondWith(data(request));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(font(request));
    return;
  }

  // Store pictures from any host (Cloudinary, Pexels, ...). Trackers are never kept.
  if (request.destination === 'image' && !TRACKER_HOST.test(url.hostname)) {
    event.respondWith(image(request));
  }
});
