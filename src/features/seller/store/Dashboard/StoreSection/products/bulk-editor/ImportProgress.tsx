import { inStoreZone } from '@/utils/storeTimeZone';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from 'lucide-react';
import {
  apiListProductImportJobs, apiGetProductImportJob, apiRetryProductImportJob,
  type ImportJob,
} from '@/api/services/bulkEditor';

interface Props {
  storeId: string;
  /** The job currently being imported (null = none). */
  activeJobId: string | null;
  /** Called when a job reaches a terminal state so the list can refresh. */
  onSettled?: (job: ImportJob) => void;
  /** Bumped by the page to force a history reload. */
  refreshKey?: number;
}

const POLL_MS = 1500;

/** Background import progress + history + retry (jobs run server-side). */
export function ImportProgress({ storeId, activeJobId, onSettled, refreshKey = 0 }: Props) {
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(false);
  const settledRef = useRef<Set<string>>(new Set());

  const loadHistory = useCallback(() => {
    setLoading(true);
    apiListProductImportJobs(storeId, 20)
      .then(res => setJobs(res.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [storeId]);

  useEffect(() => { loadHistory(); }, [loadHistory, refreshKey]);

  // Poll while a job is active.
  useEffect(() => {
    if (!activeJobId) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const res = await apiGetProductImportJob(storeId, activeJobId);
        if (cancelled) return;
        const job = res.data;
        setJobs(cur => {
          const i = cur.findIndex(j => j.jobId === job.jobId);
          if (i < 0) return [job, ...cur];
          const next = cur.slice(); next[i] = job; return next;
        });
        if ((job.status === 'done' || job.status === 'failed') && !settledRef.current.has(job.jobId)) {
          settledRef.current.add(job.jobId);
          onSettled?.(job);
        }
      } catch { /* keep polling */ }
    };
    const t = setInterval(tick, POLL_MS);
    tick();
    return () => { cancelled = true; clearInterval(t); };
  }, [storeId, activeJobId, onSettled]);

  const retry = (id: string) => {
    apiRetryProductImportJob(storeId, id)
      .then(() => loadHistory())
      .catch(() => {});
  };

  if (jobs.length === 0 && !activeJobId) return null;

  return (
    <div className="border border-bone rounded-[10px] overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-cream border-b border-bone">
        <p className="text-[13px] font-semibold text-charcoal flex items-center gap-1.5">
          <Clock size={14} /> Import history
        </p>
        <button type="button" onClick={loadHistory} className="text-[12px] text-brand-orange underline cursor-pointer bg-transparent border-0 flex items-center gap-1">
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>
      <div className="max-h-[240px] overflow-y-auto divide-y divide-bone">
        {jobs.map(j => (
          <div key={j.jobId} className="px-3 py-2 flex items-center gap-3">
            <StatusIcon status={j.status} />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] text-charcoal truncate">
                {j.fileName || 'products.csv'} · {new Date(j.createdAt).toLocaleString(undefined, inStoreZone(j.createdAt))}
              </p>
              <p className="text-[11px] text-slate">
                {j.status === 'processing' || j.status === 'queued'
                  ? `${j.processed}/${j.total} processed…`
                  : j.status === 'done'
                    ? `${j.created} added · ${j.updated} updated · ${j.skipped} unchanged${j.failedCount ? ` · ${j.failedCount} failed` : ''}`
                    : j.error || 'Import failed'}
              </p>
              {(j.status === 'processing' || j.status === 'queued') && (
                <div className="mt-1 h-1.5 bg-bone rounded-full overflow-hidden">
                  <div className="h-full bg-brand-orange transition-all" style={{ width: `${j.total ? Math.round((j.processed / j.total) * 100) : 0}%` }} />
                </div>
              )}
            </div>
            {(j.status === 'failed' || j.status === 'done') && (
              <button type="button" onClick={() => retry(j.jobId)} className="text-[12px] text-brand-orange underline cursor-pointer bg-transparent border-0 shrink-0">
                Retry
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: ImportJob['status'] }) {
  if (status === 'done') return <CheckCircle2 size={16} className="text-success shrink-0" />;
  if (status === 'failed') return <XCircle size={16} className="text-error shrink-0" />;
  return <Loader2 size={16} className="text-brand-orange shrink-0 animate-spin" />;
}