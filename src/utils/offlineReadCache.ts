import { getAuthCookie } from '@/utils/authCookie';

/**
 * Saved copy of the dashboard's last successful reads, kept on this device only.
 * When the network fails the dashboard shows the last data it had instead of an error.
 *
 * Privacy rules: entries are keyed by the signed-in person (taken from their token), so another person on the same
 * phone never reads them; everything is wiped when the session ends (`clearAuthCookie('accessToken')`).
 */
const PREFIX = 'sx:oc:';
const MAX_ENTRIES = 60;
const MAX_CHARS = 150_000;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface Entry { t: number; d: unknown }

function storage(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

function personKey(): string | null {
  const token = getAuthCookie('accessToken');
  if (!token) return null;
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const p = JSON.parse(json) as { sub?: string; id?: string; userId?: string; sid?: string };
    return String(p.sub ?? p.id ?? p.userId ?? '') || null;
  } catch { return null; }
}

function keyFor(url: string, params: unknown): string | null {
  const who = personKey();
  if (!who) return null;
  let q: string;
  try { q = params && typeof params === 'object' ? JSON.stringify(params) : ''; } catch { q = ''; }
  return `${PREFIX}${who}:${url}${q ? `?${q}` : ''}`;
}

/** Reads that are never worth saving: sign-in, files, live counters. */
export function isCacheable(url: string | undefined): boolean {
  if (!url) return false;
  const path = url.split('?')[0];
  if (/\/api\/(auth|2fa)\b/.test(path)) return false;
  if (/(export|download|upload|invoice|label|print|stream|realtime|presence|typing|heartbeat)/i.test(path)) return false;
  return true;
}

export function saveRead(url: string, params: unknown, data: unknown): void {
  const s = storage();
  const key = keyFor(url, params);
  if (!s || !key || data === null || typeof data !== 'object') return;
  try {
    const text = JSON.stringify({ t: Date.now(), d: data } satisfies Entry);
    if (text.length > MAX_CHARS) return;
    s.setItem(key, text);
    trim(s);
  } catch { /* storage full or blocked: the saved copy is optional */ }
}

export function readSaved(url: string, params: unknown): unknown | undefined {
  const s = storage();
  const key = keyFor(url, params);
  if (!s || !key) return undefined;
  try {
    const raw = s.getItem(key);
    if (!raw) return undefined;
    const e = JSON.parse(raw) as Entry;
    if (!e || Date.now() - e.t > MAX_AGE_MS) { s.removeItem(key); return undefined; }
    return e.d;
  } catch { return undefined; }
}

function trim(s: Storage): void {
  const items: { k: string; t: number }[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (!k || !k.startsWith(PREFIX)) continue;
    try { items.push({ k, t: (JSON.parse(s.getItem(k) ?? '{}') as Entry).t ?? 0 }); } catch { items.push({ k, t: 0 }); }
  }
  if (items.length <= MAX_ENTRIES) return;
  items.sort((a, b) => a.t - b.t).slice(0, items.length - MAX_ENTRIES).forEach(i => s.removeItem(i.k));
}

export function clearSavedReads(): void {
  const s = storage();
  if (!s) return;
  const doomed: string[] = [];
  for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith(PREFIX)) doomed.push(k); }
  doomed.forEach(k => s.removeItem(k));
}
