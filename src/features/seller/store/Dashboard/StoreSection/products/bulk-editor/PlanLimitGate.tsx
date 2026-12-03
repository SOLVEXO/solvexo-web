import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { apiGetProductPlanLimit, type PlanLimit } from '@/api/services/bulkEditor';

interface Props {
  storeId: string;
  /** Called with the current limit so the page can gate the Import button. */
  onLimit: (limit: PlanLimit | null) => void;
}

/**
 * Pre-flight plan check: reads the store's maxProducts entitlement so the editor
 * can refuse BEFORE importing (never a silent partial import). -1 = unlimited.
 */
export function PlanLimitGate({ storeId, onLimit }: Props) {
  const [limit, setLimit] = useState<PlanLimit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tryN, setTryN] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    apiGetProductPlanLimit(storeId)
      .then(l => { if (!cancelled) { setLimit(l); onLimit(l); } })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Could not check your plan.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, tryN, onLimit]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-slate">
        <Loader2 size={14} className="animate-spin" /> Checking your plan limits…
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 text-[13px] text-error">
        <AlertTriangle size={14} /> {error}
        <button type="button" onClick={() => setTryN(n => n + 1)} className="flex items-center gap-1 underline cursor-pointer bg-transparent border-0 text-error">
          <RefreshCw size={11} /> Retry
        </button>
      </div>
    );
  }
  if (!limit) return null;

  const unlimited = limit.limit < 0;
  const remaining = unlimited ? Infinity : Math.max(0, limit.limit - limit.used);
  const full = !unlimited && remaining <= 0;

  return (
    <div className={`flex items-center gap-2 text-[13px] ${full ? 'text-error' : 'text-slate'}`}>
      <AlertTriangle size={14} className={full ? 'text-error' : 'text-slate'} />
      {unlimited
        ? `${limit.used} products used · unlimited on your plan`
        : full
          ? `Plan limit reached (${limit.used}/${limit.limit} products). Upgrade your plan or archive products before importing.`
          : `${limit.used}/${limit.limit} products used · ${remaining} more can be added`}
    </div>
  );
}