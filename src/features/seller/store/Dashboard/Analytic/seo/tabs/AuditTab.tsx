import { inStoreZone } from '@/utils/storeTimeZone';
import { Play, History, AlertTriangle, Loader2 } from 'lucide-react';
import { Card } from '@/components/comman/ui/Card';
import { Button } from '@/components/comman/ui/Button';
import { TableCardSkeleton } from '@/components/comman/analytics/AnalyticsSkeletons';
import { ScoreCircle, SeoIssueList } from '@/components/comman/seo';
import type { BulkSeoFocus } from './BulkSeoTab';
import { useLatestSeoAudit, useSeoAuditHistory, useRunSeoAudit, useSeoAuditStatus, type AuditRunPhase } from '@/hooks/seller/seo/useSeoAudit';

interface AuditTabProps {
  storeId: string;
  onNavigateTab?: (tabId: string) => void;
  /** Opens the bulk editor on the one page an issue is about. */
  onFix?: (focus: BulkSeoFocus) => void;
}


/** What the last run did: still going, crashed (with the reason), or taking longer than expected. */
function RunNote({ phase, failure, startError }: { phase: AuditRunPhase; failure: string | null; startError: string }) {
  if (startError) return <p role="alert" className="text-[12px] text-red-600">{startError}</p>;
  if (phase === 'running') return <p role="status" className="text-[12px] text-slate flex items-center gap-[6px]"><Loader2 size={13} className="animate-spin" /> The audit is running. This can take a minute.</p>;
  if (phase === 'slow') return <p role="status" className="text-[12px] text-slate">The audit is taking longer than usual. It keeps running; check back in a minute.</p>;
  if (failure) return <p role="alert" className="text-[12px] text-red-600 flex items-start gap-[6px]"><AlertTriangle size={14} className="mt-[1px] shrink-0" /> The last audit could not finish: {failure}</p>;
  return null;
}

export function AuditTab({ storeId, onNavigateTab, onFix }: AuditTabProps) {
  const { data: latest, loading, error, refetch } = useLatestSeoAudit(storeId);
  const { data: history, loading: historyLoading, refetch: refetchHistory } = useSeoAuditHistory(storeId, { page: 1, limit: 10 });
  const { data: status, refetch: refetchStatus } = useSeoAuditStatus(storeId);
  const { runAudit, submitting, error: startError, phase, failure } = useRunSeoAudit(() => { refetch(); refetchHistory(); refetchStatus(); });

  const handleRun = async () => { await runAudit(storeId); };
  // A run the seller did not start (the daily one) can also have crashed: say so until a good run follows.
  const shownFailure = failure ?? (status?.state === 'failed' ? (status.error || 'The audit could not finish.') : null);
  const note = <RunNote phase={phase} failure={shownFailure} startError={startError} />;

  if (error && !loading) {
    return (
      <div className="flex flex-col gap-4">
        <Card className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[15px] font-bold text-carbon mb-1">SEO Audit</p>
            <p className="text-[12px] text-slate">No audit has been run for this store yet.</p>
            <div className="mt-2">{note}</div>
          </div>
          <Button variant="primary" size="sm" icon={<Play size={13} />} loading={submitting} onClick={handleRun}>
            Run Audit
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            {loading ? (
              <div className="w-[84px] h-[84px] rounded-full bg-bone animate-pulse shrink-0" />
            ) : (
              <ScoreCircle score={latest?.score ?? 0} />
            )}
            <div>
              <p className="text-[15px] font-bold text-carbon mb-1">Latest Audit Score</p>
              <p className="text-[12px] text-slate">
                {latest?.runAt ? `Run on ${new Date(latest.runAt).toLocaleString(undefined, inStoreZone(latest.runAt))}` : 'Not run yet'}
              </p>
              <p className="text-[12px] text-slate mt-1">
                Checklist completion: {latest?.checklistCompletionPercent ?? 0}%
              </p>
              <div className="mt-2">{note}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" icon={<Play size={13} />} loading={submitting} onClick={handleRun}>
            Run New Audit
          </Button>
        </div>
      </Card>

      <Card>
        <p className="text-[13px] font-semibold text-carbon mb-3">Issues Found</p>
        <SeoIssueList
          issues={latest?.issues ?? []}
          loading={loading}
          onOpen={onNavigateTab ? (i => {
            if (i.entityType === 'store') onNavigateTab('store');
            else if (i.entityId && i.entityType) onFix?.({ type: i.entityType as BulkSeoFocus['type'], id: i.entityId });
          }) : undefined}
        />
      </Card>

      <Card>
        <p className="text-[13px] font-semibold text-carbon mb-3 flex items-center gap-[6px]">
          <History size={14} /> Audit History
        </p>
        {historyLoading ? (
          <TableCardSkeleton rows={4} />
        ) : (
          <div className="flex flex-col gap-2">
            {(history?.items ?? []).map(item => (
              <div key={item._id} className="flex items-center justify-between py-2 border-b border-[#f0eee6] last:border-b-0">
                <span className="text-[12px] text-slate">{new Date(item.runAt).toLocaleString(undefined, inStoreZone(item.runAt))}</span>
                <span className="text-[13px] font-semibold text-carbon">{item.score}/100</span>
              </div>
            ))}
            {(history?.items ?? []).length === 0 && (
              <p className="text-[12px] text-slate py-4 text-center">No audit history yet.</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
