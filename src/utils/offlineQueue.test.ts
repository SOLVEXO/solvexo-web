import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enqueue, flushQueue, pendingCount, registerReplay } from './offlineQueue';
import { clearSavedReads, isCacheable, readSaved, saveRead } from './offlineReadCache';
import { getNetSnapshot } from './netStatus';

function jwt(sub: string): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256' })}.${b64({ sub })}.sig`;
}
function signIn(sub: string) { document.cookie = `accessToken=${jwt(sub)}; path=/`; }

const change = (key: string, label = 'Order status: shipped') => ({
  method: 'put' as const, url: '/api/orders/update-status', data: { orderId: 'o1', status: 'shipped' }, idempotencyKey: key, label,
});

beforeEach(() => {
  window.localStorage.clear();
  signIn('seller-a');
  registerReplay(async () => ({ ok: true, retry: false }));
});

describe('offline queue', () => {
  it('keeps a change for the signed-in person and counts it', () => {
    expect(enqueue(change('k1'))).toBe(true);
    expect(pendingCount()).toBe(1);
    expect(getNetSnapshot().pending).toBe(1);
  });

  it('does not stack the same action twice (same Idempotency-Key)', () => {
    enqueue(change('k1'));
    enqueue(change('k1'));
    expect(pendingCount()).toBe(1);
  });

  it('sends changes in order with their original key and clears the queue', async () => {
    const sent: string[] = [];
    registerReplay(async (c) => { sent.push(c.idempotencyKey); return { ok: true, retry: false }; });
    enqueue(change('k1'));
    enqueue(change('k2'));
    await flushQueue();
    expect(sent).toEqual(['k1', 'k2']);
    expect(pendingCount()).toBe(0);
  });

  it('stops at the first network failure and keeps the rest for later', async () => {
    let calls = 0;
    registerReplay(async () => { calls += 1; return calls === 1 ? { ok: true, retry: false } : { ok: false, retry: true }; });
    enqueue(change('k1'));
    enqueue(change('k2'));
    enqueue(change('k3'));
    await flushQueue();
    expect(calls).toBe(2);
    expect(pendingCount()).toBe(2);
  });

  it('drops a change the server really refused and tells the seller', async () => {
    const notices: string[] = [];
    registerReplay(async () => ({ ok: false, retry: false, message: 'Order already cancelled' }), (_v, m) => notices.push(m));
    enqueue(change('k1'));
    await flushQueue();
    expect(pendingCount()).toBe(0);
    expect(notices[0]).toContain('Order already cancelled');
  });

  it('never sends one person\'s changes as another person', async () => {
    enqueue(change('k1'));
    signIn('seller-b');
    const replay = vi.fn(async () => ({ ok: true, retry: false }));
    registerReplay(replay);
    expect(pendingCount()).toBe(0);
    await flushQueue();
    expect(replay).not.toHaveBeenCalled();
    signIn('seller-a');
    expect(pendingCount()).toBe(1);
  });

  it('refuses to save when nobody is signed in', () => {
    document.cookie = 'accessToken=; path=/; max-age=0';
    expect(enqueue(change('k1'))).toBe(false);
  });
});

describe('saved copy of dashboard reads', () => {
  it('returns the last good read for the same person and url', () => {
    saveRead('/api/orders/seller-orders/s1', { page: 1 }, { success: true, data: [1, 2] });
    expect(readSaved('/api/orders/seller-orders/s1', { page: 1 })).toEqual({ success: true, data: [1, 2] });
    expect(readSaved('/api/orders/seller-orders/s1', { page: 2 })).toBeUndefined();
  });

  it('is not readable by another person on the same device', () => {
    saveRead('/api/x', undefined, { a: 1 });
    signIn('seller-b');
    expect(readSaved('/api/x', undefined)).toBeUndefined();
  });

  it('is wiped when the session ends', async () => {
    saveRead('/api/x', undefined, { a: 1 });
    clearSavedReads();
    expect(readSaved('/api/x', undefined)).toBeUndefined();
  });

  it('skips sign-in, files and live counters', () => {
    expect(isCacheable('/api/auth/login')).toBe(false);
    expect(isCacheable('/api/orders/export-csv')).toBe(false);
    expect(isCacheable('/api/orders/seller-orders/s1')).toBe(true);
  });
});
