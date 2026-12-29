/**
 * Repairs a device that holds a missing or broken build file (typically right after a deploy), then reloads once.
 *
 * A plain reload is not enough: the service worker or the browser's own cache can keep answering with the bad copy.
 * So the bad copies are removed and every build file this page asked for is fetched again past the caches.
 */

const RELOAD_KEY = 'chunk-reload-at';
const RELOAD_GAP_MS = 30_000;
const REPAIR_LIMIT_MS = 8_000;

let recovering = false;

/** True while a repair + reload is on its way: the screen should say "updating", not "something went wrong". */
export function isRecovering(): boolean {
  return recovering;
}

export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|error loading dynamically|Loading chunk [\w-]+ failed|Unable to preload CSS|MIME type/i.test(msg);
}

function buildFileUrls(error: unknown): string[] {
  const urls = new Set<string>();
  const inMessage = error instanceof Error ? error.message.match(/https?:\/\/[^\s'"]+\.(?:js|css)/g) : null;
  inMessage?.forEach(u => urls.add(u));
  try {
    for (const entry of performance.getEntriesByType('resource')) {
      if (/\/assets\/[^?]+\.(?:js|css)$/.test(entry.name)) urls.add(entry.name);
    }
  } catch { /* no resource timing: the URL from the message is still repaired */ }
  return [...urls].filter(u => u.startsWith(`${window.location.origin}/`));
}

async function removeBadCopies(urls: string[]): Promise<void> {
  if (typeof caches === 'undefined') return;
  for (const name of await caches.keys()) {
    if (name.startsWith('sx-static-')) {
      const cache = await caches.open(name);
      for (const url of urls) {
        const hit = await cache.match(url);
        if (hit && (!hit.ok || (hit.headers.get('content-type') ?? '').includes('text/html'))) await cache.delete(url);
      }
    } else if (name.startsWith('sx-pages-')) {
      // Only this page's saved copy (it may point at files that are gone); other saved pages stay usable offline.
      await (await caches.open(name)).delete(window.location.href);
    }
  }
}

async function repair(error: unknown): Promise<void> {
  // Offline, the saved copies are all there is: touch nothing.
  if (!navigator.onLine) return;
  const urls = buildFileUrls(error);
  await removeBadCopies(urls);
  await Promise.allSettled(urls.map(url => fetch(url, { cache: 'reload' })));
}

/** Starts one repair + reload (at most once per 30 s, so a real outage cannot loop). False when not started. */
export function recoverFromChunkError(error?: unknown): boolean {
  if (recovering) return true;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_GAP_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { /* storage blocked: still try once */ }
  recovering = true;
  const limit = new Promise<void>(resolve => setTimeout(resolve, REPAIR_LIMIT_MS));
  void Promise.race([repair(error), limit])
    .catch(() => undefined)
    .then(() => window.location.reload());
  return true;
}
