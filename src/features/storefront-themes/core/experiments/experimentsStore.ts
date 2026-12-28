import { useSyncExternalStore } from 'react';
import { apiExperimentAssignments, apiExperimentExposure, type ExperimentAssignment } from '@/api/services/experiments';
import { experimentIdentity } from '@/utils/storefrontAnalytics';
import { setRolloutTheme } from '@/utils/rolloutVisitor';
import type { Section } from '@/api/services/storefrontTypes';

/**
 * Rollouts on the storefront. Every visitor gets a version (like Shopify), kept in an essential cookie; only visitors who allowed
 * analytics are COUNTED. A counted visit reports "I joined test X" once; the server recomputes the variant. Failures never break the storefront.
 */
let state: { storeId: string; items: ExperimentAssignment[] } = { storeId: '', items: [] };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const reported = new Set<string>();

/** A preview link's token, kept for this browser tab so it survives moving between pages. */
function previewToken(): string | undefined {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('rollout_preview');
    if (fromUrl) window.sessionStorage.setItem('sx-rollout-preview', fromUrl);
    return fromUrl ?? window.sessionStorage.getItem('sx-rollout-preview') ?? undefined;
  } catch { return undefined; }
}

const BUCKET = 'sx_rollout';
let memoryBucket = '';
/** Which version this browser sees. Kept in an essential cookie so it never changes between visits (analytics consent not needed; results
 *  still count only visitors who allowed analytics). */
function bucketId(): string {
  try {
    const saved = /(?:^|;\s*)sx_rollout=([A-Za-z0-9-]{8,64})/.exec(document.cookie)?.[1];
    if (saved) return saved;
  } catch { /* cookies blocked */ }
  memoryBucket ||= (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
  return memoryBucket;
}
function rememberBucket(items: ExperimentAssignment[]): void {
  if (!items.some((i) => i.variant !== 'winner')) return;
  try { document.cookie = `${BUCKET}=${bucketId()}; path=/; max-age=${90 * 86_400}; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`; } catch { /* cookies blocked */ }
}

/** A theme test is a whole other theme: load the page again once, now asking for it (or for the live one when the test is over). */
function showTestTheme(items: ExperimentAssignment[]): void {
  const test = items.find((i) => i.kind === 'store' && i.themeId)?.experimentId ?? null;
  if (setRolloutTheme(test)) window.location.reload();
}

export function loadExperiments(storeId: string): void {
  if (!storeId) return;
  apiExperimentAssignments(storeId, bucketId(), previewToken())
    .then((items) => { state = { storeId, items: Array.isArray(items) ? items : [] }; rememberBucket(state.items); emit(); showTestTheme(state.items); })
    .catch(() => { /* the normal store is always the fallback */ });
}

export function useExperimentAssignments(): ExperimentAssignment[] {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => state.items, () => state.items);
}

/** Once per visit and test. The page view creates the visit first, so the first try waits a moment and retries once. */
export function reportExposure(storeId: string, experimentId: string): void {
  const key = `${storeId}:${experimentId}`;
  if (reported.has(key)) return;
  reported.add(key);
  const attempt = (n: number) => {
    const id = experimentIdentity(storeId);
    if (!id) { reported.delete(key); return; }
    apiExperimentExposure(storeId, { sessionId: id.sessionId, visitorId: id.visitorId, bucketId: bucketId(), experimentId })
      .then((r) => { if (!r.recorded && n === 0) setTimeout(() => attempt(1), 4000); })
      .catch(() => { /* ignore */ });
  };
  setTimeout(() => attempt(0), 1500);
}

/** Merges the overrides of the assigned section tests into the matching sections (never touches blocks, type or colours). */
export function applySectionOverrides(sections: Section[], items: ExperimentAssignment[]): Section[] {
  const bySection = new Map<string, Record<string, string | number | boolean>>();
  for (const a of items) if (a.kind === 'section' && a.sectionId && (a.variant === 'b' || a.variant === 'winner') && Object.keys(a.overrides).length) bySection.set(a.sectionId, a.overrides);
  if (bySection.size === 0) return sections;
  return sections.map((s) => { const o = bySection.get(String(s._id)); return o ? { ...s, settings: { ...(s.settings ?? {}), ...o } } : s; });
}
