import { useSyncExternalStore } from 'react';

/**
 * One small store describing how healthy the visitor's connection is right now.
 * The API client feeds it (slow answers, retries, answers served from the saved copy),
 * the offline queue feeds `pending`, and `NetStatusBanner` shows it.
 */
export interface NetSnapshot {
  /** The browser says there is no network at all. */
  offline: boolean;
  /** Requests are taking long or had to be repeated. */
  slow: boolean;
  /** A request is being repeated right now. */
  retrying: boolean;
  /** The last read was answered from the copy saved on this device. */
  savedCopy: boolean;
  /** Changes waiting on this device until the network is back. */
  pending: number;
}

const SLOW_AFTER_MS = 8_000;
const SLOW_FOR_MS = 25_000;

let state: NetSnapshot = {
  offline: typeof navigator !== 'undefined' && navigator.onLine === false,
  slow: false,
  retrying: false,
  savedCopy: false,
  pending: 0,
};
const listeners = new Set<() => void>();
let slowTimer: ReturnType<typeof setTimeout> | undefined;
let savedTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

function set(patch: Partial<NetSnapshot>) {
  const next = { ...state, ...patch };
  if ((Object.keys(next) as (keyof NetSnapshot)[]).every(k => next[k] === state[k])) return;
  state = next;
  listeners.forEach(l => l());
}

export function getNetSnapshot(): NetSnapshot { return state; }

export function subscribeNet(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useNetStatus(): NetSnapshot {
  return useSyncExternalStore(subscribeNet, getNetSnapshot, getNetSnapshot);
}

/** A request finished (any outcome that reached the server counts as healthy). */
export function noteRequestDone(durationMs: number): void {
  if (durationMs >= SLOW_AFTER_MS) {
    set({ slow: true });
    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => set({ slow: false }), SLOW_FOR_MS);
  } else if (state.slow && durationMs < 2_500) {
    clearTimeout(slowTimer);
    set({ slow: false });
  }
  if (state.offline && typeof navigator !== 'undefined' && navigator.onLine) set({ offline: false });
}

/** A request is being repeated after a network problem. */
export function noteRetrying(): void {
  set({ retrying: true, slow: true });
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => set({ retrying: false }), 6_000);
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => set({ slow: false }), SLOW_FOR_MS);
}

/** A read was answered from the saved copy because the network failed. */
export function noteSavedCopy(): void {
  set({ savedCopy: true, retrying: false });
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => set({ savedCopy: false }), 60_000);
}

export function setPendingChanges(count: number): void { set({ pending: Math.max(0, count) }); }

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => set({ offline: true }));
  window.addEventListener('online', () => set({ offline: false, savedCopy: false }));
}

/** True when the visitor asked their phone to save data, or the connection is 2G / slow 3G. */
export function prefersLightData(): boolean {
  if (typeof navigator === 'undefined') return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return false;
  return c.saveData === true || c.effectiveType === 'slow-2g' || c.effectiveType === '2g' || c.effectiveType === '3g';
}

/** Marks the page so CSS can quiet animations on a slow connection (`html.sx-light-data`). */
export function applyLightDataClass(): void {
  if (typeof document === 'undefined') return;
  const apply = () => document.documentElement.classList.toggle('sx-light-data', prefersLightData());
  apply();
  const c = (navigator as Navigator & { connection?: EventTarget }).connection;
  c?.addEventListener?.('change', apply);
}
