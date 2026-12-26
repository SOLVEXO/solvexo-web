import { API_BASE_URL } from '@/api/client';
import { experimentIdentity } from '@/utils/storefrontAnalytics';

/** Search reports (Search & discovery): only for visitors who allowed analytics, and never allowed to break the page. */
export function trackSearchEvent(storeId: string, event: { query: string; results?: number; slug?: string }) {
  const identity = experimentIdentity(storeId);
  if (!identity || !API_BASE_URL || !event.query.trim()) return;
  void fetch(`${API_BASE_URL}/api/public/search-events/${encodeURIComponent(storeId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...event, sessionId: identity.sessionId }),
    keepalive: true,
    credentials: 'omit',
  }).catch(() => { /* analytics never breaks the storefront */ });
}

/** The product a clicked link leads to, or null. */
export function productSlugOfClick(target: EventTarget | null): string | null {
  const href = target instanceof Element ? target.closest('a')?.getAttribute('href') : null;
  const found = href?.match(/\/product\/([^/?#]+)/);
  return found ? decodeURIComponent(found[1]) : null;
}
