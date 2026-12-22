import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRunSeoAudit,
  apiGetLatestSeoAudit,
  apiGetSeoAuditHistory,
  apiGetSeoAuditStatus,
  type SeoAuditHistoryParams,
  type SeoAuditStatus,
} from '@/api/services/seo/seller/audit.service';
import { useAnalyticsQuery } from '@/hooks/useAnalyticsQuery';

export function useLatestSeoAudit(storeId: string) {
  return useAnalyticsQuery(
    (p: { storeId: string }) => apiGetLatestSeoAudit(p.storeId),
    { storeId },
  );
}

export function useSeoAuditHistory(storeId: string, params: SeoAuditHistoryParams) {
  return useAnalyticsQuery(
    (p: { storeId: string } & SeoAuditHistoryParams) => apiGetSeoAuditHistory(p.storeId, p),
    { storeId, ...params },
  );
}

export function useSeoAuditStatus(storeId: string) {
  return useAnalyticsQuery(
    (p: { storeId: string }) => apiGetSeoAuditStatus(p.storeId),
    { storeId },
  );
}

const POLL_MS = 2000;
const GIVE_UP_MS = 120_000;

export type AuditRunPhase = 'idle' | 'running' | 'failed' | 'slow';

/**
 * Starts an audit and waits for the real outcome: the run is queued on the server, so "queued" only means it was accepted.
 * We ask the server every 2 seconds until the run is finished (good or crashed), then tell the caller to reload the results.
 */
export function useRunSeoAudit(onFinished?: () => void) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<AuditRunPhase>('idle');
  const [failure, setFailure] = useState<string | null>(null);
  const alive = useRef(true);
  const finished = useRef(onFinished);
  useEffect(() => { finished.current = onFinished; });
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const runAudit = useCallback(async (storeId: string) => {
    setSubmitting(true);
    setError('');
    setFailure(null);
    try {
      await apiRunSeoAudit(storeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start SEO audit.');
      setSubmitting(false);
      return false;
    }
    setPhase('running');
    const started = Date.now();
    // Give the queue a moment to pick the job up before the first look.
    await new Promise((r) => setTimeout(r, 800));
    while (alive.current && Date.now() - started < GIVE_UP_MS) {
      let status: SeoAuditStatus | null = null;
      try { status = (await apiGetSeoAuditStatus(storeId)).data; } catch { /* a blip: ask again */ }
      if (status && status.state !== 'running') {
        if (!alive.current) break;
        if (status.state === 'failed') { setFailure(status.error || 'The audit could not finish.'); setPhase('failed'); }
        else setPhase('idle');
        setSubmitting(false);
        finished.current?.();
        return true;
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    if (alive.current) { setPhase('slow'); setSubmitting(false); }
    return true;
  }, []);

  return { runAudit, submitting, error, phase, failure };
}
