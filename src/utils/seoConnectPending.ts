/**
 * Google sends the person back to the app with only `code` and `state`; it does not say which store or which service (Search Console, GA4,
 * Merchant Center) the person was connecting. The "Connect" button saves that here (localStorage: the Google page opens in a new tab)
 * and the callback page reads it back. It expires after 30 minutes and is removed as soon as the connection is made.
 */
export interface PendingSeoConnect {
  scope: 'store' | 'admin';
  storeId?: string;
  provider: string;
  /** The exact address Google will send the person back to (the code can only be exchanged with the same one). */
  redirectUri: string;
  /** A suggested site address / id for the form. */
  defaultSite?: string;
  at: number;
}

const KEY = 'sx:seo-connect-pending';
const MAX_AGE_MS = 30 * 60 * 1000;

export function savePendingSeoConnect(pending: Omit<PendingSeoConnect, 'at'>): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...pending, at: Date.now() })); } catch { /* private mode: the page then asks to start again */ }
}

export function readPendingSeoConnect(now = Date.now()): PendingSeoConnect | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as PendingSeoConnect;
    if (!value || typeof value.provider !== 'string' || typeof value.redirectUri !== 'string' || typeof value.at !== 'number') return null;
    if (value.scope !== 'store' && value.scope !== 'admin') return null;
    if (value.scope === 'store' && !value.storeId) return null;
    if (now - value.at > MAX_AGE_MS) { localStorage.removeItem(KEY); return null; }
    return value;
  } catch {
    return null;
  }
}

export function clearPendingSeoConnect(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
