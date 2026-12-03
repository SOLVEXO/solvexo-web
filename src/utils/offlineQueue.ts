import { getAuthCookie } from '@/utils/authCookie';
import { setPendingChanges } from '@/utils/netStatus';

/**
 * Changes a seller made while the network was down. They are kept on this phone / computer and sent when the
 * connection is back, each with the SAME Idempotency-Key it was first sent with, so a change that did reach the
 * server before the connection dropped is never applied twice.
 *
 * Only calls that opt in (`queueOffline: true`) are queued, and only plain JSON ones: the call must be safe to send
 * later (setting an order's status), never one that moves money.
 *
 * Privacy: the queue is per signed-in person. Another person who signs in on the same device never sends it.
 */
export interface QueuedChange {
  id: string;
  method: 'post' | 'put' | 'patch' | 'delete';
  url: string;
  data?: unknown;
  params?: unknown;
  idempotencyKey: string;
  label: string;
  createdAt: number;
}

export type Replay = (change: QueuedChange) => Promise<{ ok: boolean; retry: boolean; message?: string }>;

const PREFIX = 'sx:oq:';
const MAX_ITEMS = 100;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

let replay: Replay | null = null;
let flushing = false;
let notify: ((variant: 'success' | 'error', message: string) => void) | null = null;

export function registerReplay(fn: Replay, notifier?: (variant: 'success' | 'error', message: string) => void): void {
  replay = fn;
  notify = notifier ?? null;
}

function store(): Storage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

function personKey(): string | null {
  const token = getAuthCookie('accessToken');
  if (!token) return null;
  try {
    const part = token.split('.')[1];
    const p = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string; id?: string; userId?: string };
    return String(p.sub ?? p.id ?? p.userId ?? '') || null;
  } catch { return null; }
}

function read(): QueuedChange[] {
  const s = store();
  const who = personKey();
  if (!s || !who) return [];
  try {
    const list = JSON.parse(s.getItem(PREFIX + who) ?? '[]') as QueuedChange[];
    return Array.isArray(list) ? list.filter(c => Date.now() - c.createdAt < MAX_AGE_MS) : [];
  } catch { return []; }
}

function write(list: QueuedChange[]): boolean {
  const s = store();
  const who = personKey();
  if (!s || !who) return false;
  try {
    if (list.length === 0) s.removeItem(PREFIX + who); else s.setItem(PREFIX + who, JSON.stringify(list));
    setPendingChanges(list.length);
    return true;
  } catch { return false; }
}

export function pendingCount(): number { return read().length; }

export function newKey(): string {
  const c = typeof crypto !== 'undefined' ? crypto : undefined;
  if (c && 'randomUUID' in c) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Saves a change. Returns false when it could not be saved (no signed-in person, storage full). */
export function enqueue(change: Omit<QueuedChange, 'id' | 'createdAt'>): boolean {
  const list = read();
  if (list.length >= MAX_ITEMS) return false;
  // Pressing the same action twice while offline must not stack two copies.
  if (list.some(c => c.idempotencyKey === change.idempotencyKey)) return true;
  list.push({ ...change, id: newKey(), createdAt: Date.now() });
  return write(list);
}

/** Sends the saved changes in the order they were made. Stops at the first network failure and tries again later. */
export async function flushQueue(): Promise<void> {
  if (flushing || !replay) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  flushing = true;
  try {
    let list = read();
    let sent = 0;
    let dropped = 0;
    while (list.length > 0) {
      const next = list[0];
      const res = await replay(next);
      if (!res.ok && res.retry) break;
      list = list.slice(1);
      write(list);
      if (res.ok) sent += 1;
      else { dropped += 1; notify?.('error', `"${next.label}" could not be saved: ${res.message ?? 'the server refused it'}.`); }
    }
    if (sent > 0) notify?.('success', sent === 1 ? 'Your offline change was saved.' : `${sent} offline changes were saved.`);
    void dropped;
  } finally {
    flushing = false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { void flushQueue(); });
  // Opening the app (or a person signing in) with changes still waiting: tell the banner and try to send them.
  window.setTimeout(() => { setPendingChanges(read().length); void flushQueue(); }, 2500);
  window.setInterval(() => { if (read().length > 0) void flushQueue(); }, 60_000);
}
