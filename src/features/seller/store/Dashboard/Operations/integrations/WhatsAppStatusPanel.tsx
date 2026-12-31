import { useEffect, useState } from 'react';
import { Button, SkeletonBox } from '@/components/comman/ui';
import { inStoreZone } from '@/utils/storeTimeZone';
import { apiFinishWhatsAppSetup, apiGetWhatsAppStatus, type WhatsAppStatusView } from '@/api/services/integrations';

const LABELS: Record<string, string> = {
  order_confirmed: 'Order confirmation',
  order_cancelled: 'Order cancelled',
  order_refunded: 'Refund issued',
  order_shipped: 'Order shipped',
  order_delivered: 'Order delivered',
  cod_confirmation: 'Cash on delivery confirmation',
  booking_reminder: 'Appointment reminder',
  review_request: 'Review request',
};
const TEMPLATE: Record<string, { text: string; tone: string }> = {
  APPROVED: { text: 'Approved', tone: 'text-success' },
  PENDING: { text: 'Waiting for WhatsApp', tone: 'text-warning' },
  IN_APPEAL: { text: 'Waiting for WhatsApp', tone: 'text-warning' },
  REJECTED: { text: 'Rejected', tone: 'text-error' },
  MISSING: { text: 'Not created', tone: 'text-slate' },
};

const when = (iso: string) => new Date(iso).toLocaleString(undefined, inStoreZone(iso, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));
const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Where the WhatsApp connection stands: setup problems, each template's review and what happened to recent messages. */
export function WhatsAppStatusPanel({ storeId }: { storeId: string }) {
  const [data, setData] = useState<WhatsAppStatusView | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiGetWhatsAppStatus(storeId)
      .then(res => { if (!cancelled) { setError(''); setData(res.data); } })
      .catch(err => { if (!cancelled) setError(message(err, 'Could not load the WhatsApp status.')); });
    return () => { cancelled = true; };
  }, [storeId, reload]);

  async function finish() {
    setBusy(true);
    setError('');
    try {
      setData((await apiFinishWhatsAppSetup(storeId)).data);
    } catch (err) {
      setError(message(err, 'Could not finish the setup.'));
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return error ? (
      <p className="m-0 text-[12px] text-error">
        {error} <button type="button" onClick={() => setReload(n => n + 1)} className="cursor-pointer border-none bg-transparent font-semibold text-error underline">Try again</button>
      </p>
    ) : <SkeletonBox height={96} rounded="10px" />;
  }

  const incomplete = !data.setup || !data.setup.registered || !data.setup.subscribed || data.events.some(e => e.templateStatus === 'MISSING');

  return (
    <div className="flex flex-col gap-3">
      {data.phone && <p className="m-0 text-[12px] text-slate">Sending from {data.phone}</p>}
      <p className="m-0 text-[12px] text-slate">Order messages go only to buyers who tick the WhatsApp box at checkout. Their replies appear in Messages, on the WhatsApp tab.</p>
      {incomplete && (
        <div className="rounded-lg border border-bone bg-cream px-3 py-2">
          <p className="m-0 text-[12.5px] text-carbon">Setup is not finished.</p>
          {data.setup?.problems.map(p => <p key={p} className="m-0 mt-1 text-[12px] text-error">{p}</p>)}
          <div className="mt-2"><Button size="xs" loading={busy} onClick={finish}>Finish setup</Button></div>
        </div>
      )}
      {error && <p role="alert" className="m-0 text-[12px] text-error">{error}</p>}

      <ul className="m-0 list-none p-0">
        {data.events.map(e => {
          const t = TEMPLATE[e.templateStatus] ?? { text: e.templateStatus.toLowerCase(), tone: 'text-slate' };
          return (
            <li key={e.event} className="flex items-start justify-between gap-2 border-b border-bone py-1.5 text-[12px]">
              <span className="text-carbon">{LABELS[e.event] ?? e.event}</span>
              <span className={`text-right ${t.tone}`}>
                {t.text}{e.templateStatus === 'APPROVED' ? (e.enabled ? ' · On' : ' · Off') : ''}
                {e.rejectedReason && <span className="block text-[11px]">{e.rejectedReason}</span>}
              </span>
            </li>
          );
        })}
      </ul>

      <div>
        <p className="m-0 mb-1 text-[12.5px] font-semibold text-carbon">Recent messages</p>
        {data.messages.length === 0 && <p className="m-0 text-[12px] text-slate">No messages sent yet.</p>}
        <ul className="m-0 list-none p-0">
          {data.messages.map(m => (
            <li key={m._id} className="flex items-start justify-between gap-2 py-1 text-[12px]">
              <span className="min-w-0 flex-1 truncate text-carbon">{LABELS[m.event] ?? m.event} · {m.to}</span>
              <span className={`shrink-0 text-right ${m.status === 'failed' ? 'text-error' : 'text-slate'}`}>
                {m.status} · {when(m.createdAt)}
                {m.error && <span className="block max-w-[220px] truncate" title={m.error}>{m.error}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
