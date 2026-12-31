import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Button, Card, Select, SkeletonBox, Toggle } from '@/components/comman/ui';
import { inStoreZone } from '@/utils/storeTimeZone';
import {
  apiGetAutoReviews, apiListReviewRequests, apiSaveAutoReviews,
  type AutoReviewSettings, type AutoReviewState, type ReviewRequestList, type ReviewRequestRow,
} from '@/api/services/autoReviews';

const DELAYS = [1, 2, 3, 5, 7, 10, 14, 21, 30];
const STATUS: Record<ReviewRequestRow['status'], string> = {
  scheduled: 'Waiting', sending: 'Sending', sent: 'Sent', reviewed: 'Reviewed', skipped: 'Not sent', failed: 'Failed',
};

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, inStoreZone(iso, { day: 'numeric', month: 'short' }));

/** "Automatic review requests": the seller switches it on once; the server does the rest. */
export function AutoReviewsCard() {
  const { storeId } = useStoreWorkspace();
  const [state, setState] = useState<AutoReviewState | null>(null);
  const [list, setList] = useState<ReviewRequestList | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiGetAutoReviews(storeId)
      .then(res => { if (!cancelled) { setError(''); setState(res.data); } })
      .catch(err => { if (!cancelled) setError(message(err, 'Could not load automatic review requests.')); });
    return () => { cancelled = true; };
  }, [storeId, reload]);

  useEffect(() => {
    let cancelled = false;
    apiListReviewRequests(storeId, page)
      .then(res => { if (!cancelled) setList(res.data); })
      .catch(() => { if (!cancelled) setList(null); });
    return () => { cancelled = true; };
  }, [storeId, page, reload]);

  async function save(patch: Partial<AutoReviewSettings>) {
    setSaving(true);
    setSaveError('');
    try {
      setState((await apiSaveAutoReviews(storeId, patch)).data);
    } catch (err) {
      setSaveError(message(err, 'Could not save. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  const s = state?.settings;
  const channel = (key: 'email' | 'whatsapp' | 'sms', label: string, ready: boolean, setup: { to: string; text: string } | null) => (
    <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-graphite">
      <Toggle checked={!!s?.[key] && ready} onChange={v => save({ [key]: v })} disabled={saving || !ready} size="sm" ariaLabel={`Send by ${label}`} />
      <span>{label}</span>
      {!ready && setup && <Link to={setup.to} className="text-[11.5px] font-semibold text-brand-orange">{setup.text}</Link>}
    </div>
  );
  const select = (label: string, value: number, key: 'delayDays' | 'reminderDays' | 'shippedDays', options: number[]) => (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-graphite">
      <span>{label}</span>
      <Select aria-label={label} value={value} disabled={saving} onChange={e => save({ [key]: Number(e.target.value) })}>
        {[...new Set([...options, value])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n} {n === 1 ? 'day' : 'days'}</option>)}
      </Select>
    </div>
  );

  return (
    <Card padding="md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-[14px] font-semibold text-carbon">Automatic review requests</h3>
          <p className="m-0 mt-1 text-[12px] leading-[1.5] text-slate">
            Customers get a review link after delivery, an appointment or an in-store sale. No account needed.
          </p>
        </div>
        {s && (
          <label className="flex shrink-0 items-center gap-2 text-[12.5px] text-graphite">
            <Toggle checked={s.enabled} onChange={v => save({ enabled: v })} disabled={saving} size="sm" ariaLabel="Ask for reviews automatically" />
            {s.enabled ? 'On' : 'Off'}
          </label>
        )}
      </div>

      {!state && !error && <div className="mt-4"><SkeletonBox height={96} rounded="10px" /></div>}
      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-[13px] text-error">
          <span>{error}</span>
          <button type="button" onClick={() => { setError(''); setReload(n => n + 1); }} className="shrink-0 cursor-pointer border-none bg-transparent text-[12px] font-semibold text-error underline">Try again</button>
        </div>
      )}
      {saveError && <p role="alert" className="m-0 mt-2 text-[12px] text-error">{saveError}</p>}

      {s && s.enabled && state && (
        <div className="mt-3 flex flex-col gap-3">
          {!state.link.linkOn && <p className="m-0 text-[12px] text-warning">Your review link is off, so nothing is sent. Switch it on below.</p>}
          {state.link.linkOn && !state.link.pagePublished && <p className="m-0 text-[12px] text-warning">Your review page is not published, so nothing is sent.</p>}
          {select('Ask after delivery', s.delayDays, 'delayDays', DELAYS)}
          {select('If never marked delivered, after shipping', s.shippedDays, 'shippedDays', [5, 7, 10, 14, 21, 30])}
          <div className="flex items-center justify-between gap-2 text-[12.5px] text-graphite">
            <span>Remind once if no review</span>
            <Toggle checked={s.reminder} onChange={v => save({ reminder: v })} disabled={saving} size="sm" ariaLabel="Send one reminder" />
          </div>
          {s.reminder && select('Reminder after', s.reminderDays, 'reminderDays', [3, 5, 7, 10, 14])}
          <div className="flex items-center justify-between gap-2 text-[12.5px] text-graphite">
            <span>Publish verified buyers' reviews without approval</span>
            <Toggle checked={s.autoPublishVerified} onChange={v => save({ autoPublishVerified: v })} disabled={saving} size="sm" ariaLabel="Publish verified reviews at once" />
          </div>
          <div className="flex flex-col gap-2 border-t border-bone pt-3">
            {channel('email', 'Email', true, null)}
            {channel('whatsapp', 'WhatsApp', state.channels.whatsappReady, { to: `/store/${storeId}/integrations`, text: state.channels.whatsappConnected ? 'Turn on the review_request template' : 'Connect WhatsApp' })}
            {channel('sms', 'SMS', state.channels.smsReady, { to: `/store/${storeId}/marketing/messaging`, text: 'Set up SMS' })}
          </div>
        </div>
      )}

      {list && list.total > 0 && (
        <div className="mt-3 border-t border-bone pt-3">
          <p className="m-0 text-[12px] text-slate">
            {list.stats.sent} sent · {list.stats.reviewed} reviewed · {list.stats.waiting} waiting{list.stats.failed ? ` · ${list.stats.failed} failed` : ''}
          </p>
          <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
            {list.items.map(r => (
              <li key={r._id} className="flex items-start justify-between gap-2 text-[12px]">
                <span className="min-w-0 flex-1 truncate text-carbon">{r.label || r.source} {r.customerName && `· ${r.customerName}`}</span>
                <span className="shrink-0 text-right text-slate" title={r.reason ?? undefined}>
                  {STATUS[r.status]} {r.status === 'scheduled' ? day(r.dueAt) : r.sentAt ? day(r.sentAt) : ''}
                  {r.reason && (r.status === 'skipped' || r.status === 'failed') && <span className="block max-w-[180px] truncate">{r.reason}</span>}
                </span>
              </li>
            ))}
          </ul>
          {list.total > list.limit && (
            <div className="mt-2 flex justify-end gap-1.5">
              <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <Button size="xs" variant="outline" disabled={page * list.limit >= list.total} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
