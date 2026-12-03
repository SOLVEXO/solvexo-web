import { useSyncExternalStore } from 'react';
import { apiListPublicStorePages } from '@/api/services/storePages';
import { apiGetPublicCollections } from '@/api/services/collections';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { apiListPublicBlogPosts } from '@/api/services/storeBlog';

/**
 * "Save this store on this phone": opens the store's REAL pages (home, pages, collections, products, blog, FAQs) one after another
 * in hidden frames of the same site. Each frame is a normal visit, so the service worker (public/sw.js) keeps exactly what the
 * page needed: the page, its scripts and styles, the store data it asked for and its pictures. Offline, the store then looks and
 * works like it does online for everything that was saved (browsing, search of saved products, product pages, wishlist, blog).
 *
 * The frames carry a window name so analytics, pixels and product-view counters ignore them (see `offlineSyncFrame.ts`).
 * Nothing is sent to the server except the same public reads any visitor makes.
 */
export const OFFLINE_SYNC_FRAME_NAME = 'sx-offline-sync';
const SAVED_KEY = (host: string) => `sx:offline-saved:${host}`;
const MAX_PAGES = 60;
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;

export interface SyncProgress { done: number; total: number; path: string }
export interface SavedMarker { at: number; pages: number }

export function readSavedMarker(host: string = window.location.hostname): SavedMarker | null {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY(host));
    return raw ? (JSON.parse(raw) as SavedMarker) : null;
  } catch { return null; }
}

function writeSavedMarker(host: string, marker: SavedMarker) {
  try { window.localStorage.setItem(SAVED_KEY(host), JSON.stringify(marker)); } catch { /* storage blocked: it still works for this visit */ }
}

/** True when this device saved the store before and the copy is older than 12 hours. */
export function savedStoreNeedsRefresh(host: string = window.location.hostname): boolean {
  const m = readSavedMarker(host);
  return !!m && Date.now() - m.at > REFRESH_AFTER_MS;
}

const slugOf = (x: unknown): string => {
  const s = (x as { slug?: unknown } | null)?.slug;
  return typeof s === 'string' && /^[A-Za-z0-9._~%-]+$/.test(s) ? s : '';
};

/** The pages worth keeping, most important first: home, the seller's pages, collections, best sellers, blog. */
export async function listStorePaths(storeId: string): Promise<string[]> {
  const paths: string[] = ['/'];
  const [pages, collections, products, blog] = await Promise.allSettled([
    apiListPublicStorePages(storeId),
    apiGetPublicCollections(storeId),
    apiGetPublicStoreProducts(storeId, { page: 1, limit: 50, sort: 'best_selling' }),
    apiListPublicBlogPosts(storeId, undefined, 1, 8),
  ]);
  if (pages.status === 'fulfilled') for (const p of pages.value.data ?? []) { const s = slugOf(p); if (s) paths.push(`/${s}`); }
  paths.push('/collections');
  if (collections.status === 'fulfilled') for (const c of collections.value.data ?? []) { const s = slugOf(c); if (s) paths.push(`/collections/${s}`); }
  if (products.status === 'fulfilled') for (const p of products.value.data.products ?? []) { const s = slugOf(p); if (s) paths.push(`/product/${s}`); }
  paths.push('/blog', '/faqs');
  if (blog.status === 'fulfilled') for (const p of blog.value.data?.posts ?? []) { const s = slugOf(p); if (s) paths.push(`/blog/${s}`); }
  return [...new Set(paths)].slice(0, MAX_PAGES);
}

/** Pages that are never saved: they belong to one person or need the network (cart, checkout, account, sign-in...). */
const SKIP_PATH = /^\/(cart|checkout|login|register|account|orders|order-status|wishlist|messages|notifications|returns|forgot-password|verify-otp|new-password|offline-catalog|gift-cards\/view|cod-confirm|library|learn|licenses|memberships|search)(\/|$)/i;

/** Links on a saved page that lead to other pages of the same store (menus, categories, product cards): the real store decides what is worth keeping. */
function harvestLinks(doc: Document | null | undefined): string[] {
  if (!doc) return [];
  const found: string[] = [];
  doc.querySelectorAll('a[href]').forEach(a => {
    const href = a.getAttribute('href') ?? '';
    if (!href.startsWith('/') || href.startsWith('//') || href.includes('?') || href.includes('#')) return;
    if (SKIP_PATH.test(href)) return;
    found.push(href.replace(/\/+$/, '') || '/');
  });
  return found;
}

function loadInFrame(path: string, signal?: AbortSignal): Promise<string[]> {
  return new Promise(resolve => {
    if (signal?.aborted) { resolve([]); return; }
    const frame = document.createElement('iframe');
    frame.name = OFFLINE_SYNC_FRAME_NAME;
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    // Inside the visible area (so pictures that load lazily do load) but invisible and untouchable.
    frame.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:3200px;border:0;opacity:0;pointer-events:none;z-index:-1';
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(cap);
      let links: string[] = [];
      try { links = harvestLinks(frame.contentDocument); } catch { /* the frame was not readable: nothing to add */ }
      frame.remove();
      resolve(links);
    };
    const cap = setTimeout(done, 8_000);
    frame.addEventListener('load', () => {
      // The page's own scripts and data requests start after `load`. Finish as soon as the page stopped asking for new files
      // (about 0.7 s of quiet), instead of always waiting the full time.
      const started = Date.now();
      let last = -1;
      let quiet = 0;
      const poll = setInterval(() => {
        if (finished) { clearInterval(poll); return; }
        let count = last;
        try { count = frame.contentWindow?.performance.getEntriesByType('resource').length ?? last; } catch { /* not readable: fall back to the cap */ }
        quiet = count === last ? quiet + 1 : 0;
        last = count;
        if ((quiet >= 3 && Date.now() - started > 900) || Date.now() - started > 6000) { clearInterval(poll); done(); }
      }, 250);
    });
    signal?.addEventListener('abort', done, { once: true });
    frame.src = path;
    document.body.appendChild(frame);
  });
}

/** The service worker must be in control of this page before pages are visited, or nothing would be kept. False = this browser cannot save a store (or it is the dev server). */
export async function serviceWorkerReady(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>(r => setTimeout(() => r(undefined), 12_000))]);
    if (!reg) return false;
    for (let i = 0; i < 40 && !navigator.serviceWorker.controller; i++) await new Promise(r => setTimeout(r, 250));
    return !!navigator.serviceWorker.controller;
  } catch { return false; }
}

/** Keeps the app shell (used for any page that was not opened before) next to the pages. */
async function keepShell(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.ready;
    reg?.active?.postMessage({ type: 'CACHE_SHELL' });
  } catch { /* no service worker: the store still works online as always */ }
}

/** Live state of a save in progress: one at a time per page, shared by the "Offline store" page and the small chip inside the store. */
export interface SaveState { running: boolean; done: number; total: number; finishedAt: number | null; failed: boolean }
let state: SaveState = { running: false, done: 0, total: 0, finishedAt: null, failed: false };
const listeners = new Set<() => void>();
const setState = (patch: Partial<SaveState>) => { state = { ...state, ...patch }; listeners.forEach(l => l()); };
export const getSaveState = () => state;
export const subscribeSave = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useOfflineSave(): SaveState { return useSyncExternalStore(subscribeSave, getSaveState, getSaveState); }

let current: Promise<{ pages: number }> | null = null;

async function run(storeId: string, onProgress?: (p: SyncProgress) => void, signal?: AbortSignal): Promise<{ pages: number }> {
  if (!(await serviceWorkerReady())) throw new Error('NO_SERVICE_WORKER');
  await keepShell();
  const paths = await listStorePaths(storeId);
  // The queue grows as pages show more links (menus, categories, product cards), up to MAX_PAGES.
  const queue = [...paths];
  const seen = new Set(queue);
  let done = 0;
  const report = (path: string) => { setState({ done, total: queue.length }); onProgress?.({ done, total: queue.length, path }); };
  report(queue[0] ?? '/');
  // Three frames at a time: faster, and still gentle on a weak connection.
  let next = 0;
  const worker = async () => {
    while (next < queue.length && !signal?.aborted) {
      const path = queue[next++];
      const links = await loadInFrame(path, signal);
      for (const l of links) if (queue.length < MAX_PAGES && !seen.has(l)) { seen.add(l); queue.push(l); }
      done += 1;
      report(path);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  writeSavedMarker(window.location.hostname, { at: Date.now(), pages: queue.length });
  return { pages: queue.length };
}

/** Saves the whole store on this device. Asked twice at once, both callers share the one running save. */
export function saveStoreForOffline(args: { storeId: string; onProgress?: (p: SyncProgress) => void; signal?: AbortSignal }): Promise<{ pages: number }> {
  if (current) return current;
  setState({ running: true, done: 0, total: 0, failed: false });
  current = run(args.storeId, args.onProgress, args.signal)
    .then(r => { setState({ running: false, finishedAt: Date.now(), failed: false }); return r; })
    .catch(err => { setState({ running: false, failed: true }); throw err; })
    .finally(() => { current = null; });
  return current;
}

/** True when the store was added to the home screen and is opened like an app. */
export function isInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  try { return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true; } catch { return false; }
}

/**
 * Called from inside the store: a device that installed the store (or saved it before) keeps the whole copy complete and fresh by itself,
 * whichever single page it opened first. Ordinary visitors in a browser tab are never made to download the store.
 */
export function autoSaveStoreIfWanted(storeId: string): void {
  if (typeof navigator === 'undefined' || !navigator.onLine) return;
  const marker = readSavedMarker();
  const wants = isInstalledApp() || !!marker;
  if (!wants) return;
  if (marker && !savedStoreNeedsRefresh()) return;
  void saveStoreForOffline({ storeId }).catch(() => undefined);
}
