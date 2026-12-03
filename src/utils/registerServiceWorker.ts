/**
 * Registers /sw.js (see public/sw.js) so stores and the seller dashboard open fast and keep working on a weak connection.
 * Production builds only: a service worker in `vite dev` would serve stale files while developing.
 * The API's address is passed in the URL so the worker only ever touches that origin's public routes.
 */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;
  const { protocol, hostname, search } = window.location;
  if (protocol !== 'https:' && hostname !== 'localhost' && !hostname.endsWith('.localhost')) return;
  // The Customize preview and test switches must always see the live page.
  if (search.includes('__ssr=') || window.self !== window.top) return;

  let apiOrigin = '';
  try { apiOrigin = new URL(import.meta.env.VITE_API_URL as string).origin; } catch { apiOrigin = ''; }

  const start = () => {
    navigator.serviceWorker
      .register(`/sw.js?api=${encodeURIComponent(apiOrigin)}`, { scope: '/' })
      .catch(() => { /* the site works exactly as before without it */ });
  };
  // After the page is done loading, so it never competes with the first paint.
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', () => { (window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 1500)))(start); }, { once: true });
}
