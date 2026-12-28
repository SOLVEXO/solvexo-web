import { useEffect, useState } from 'react';
import { apiSellerAnalyticsLive } from '@/api/services/analytics/analytics';

const REFRESH_MS = 10_000; // the server caches this figure for 10 seconds
/** The count means "visitors in the last 5 minutes", so a remembered one is never shown after that. */
const REMEMBER_MS = 5 * 60_000;

const keyFor = (storeId: string) => `sx:live-visitors:${storeId}`;

function remembered(storeId: string): number | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(keyFor(storeId)) ?? 'null') as { count: number; at: number } | null;
    return saved && Date.now() - saved.at < REMEMBER_MS ? saved.count : null;
  } catch {
    return null;
  }
}

/**
 * Visitors on the store right now. The last real count is returned at once, then refreshed every 10 seconds and when
 * the tab comes back. Null until there is a real answer: a number is never made up.
 */
export function useLiveVisitors(storeId: string, enabled: boolean): number | null {
  const [result, setResult] = useState<{ storeId: string; count: number | null } | null>(null);

  useEffect(() => {
    if (!enabled || !storeId) return;
    let cancelled = false;
    const load = () => {
      if (document.hidden) return;
      apiSellerAnalyticsLive(storeId)
        .then(r => {
          if (cancelled) return;
          try { sessionStorage.setItem(keyFor(storeId), JSON.stringify({ count: r.data.visitorsNow, at: Date.now() })); } catch { /* storage full or blocked */ }
          setResult({ storeId, count: r.data.visitorsNow });
        })
        .catch(() => { if (!cancelled) setResult({ storeId, count: null }); });
    };
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', load);
    return () => { cancelled = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', load); };
  }, [storeId, enabled]);

  if (!enabled) return null;
  return result?.storeId === storeId ? result.count : remembered(storeId);
}
