import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiAcceptQuote, apiDeclineQuote, apiRequestQuote, apiViewQuote, type PublicQuote } from '@/api/services/bookings';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const field = 'rounded-lg border bg-transparent px-3 py-2 text-sm';
export const isQuoteToken = (t: string) => /^q_[0-9a-f]{24}$/.test(t);

/** "Need a custom price?": the customer describes the job and the store answers with a price by email. */
export function QuoteRequestBox({ storeId, serviceId }: { storeId: string; serviceId?: string }) {
  const [f, setF] = useState({ customerName: '', customerEmail: '', customerPhone: '', details: '', budget: '', preferredWhen: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  async function send() {
    setBusy(true); setErr('');
    try { await apiRequestQuote(storeId, { ...f, ...(serviceId ? { serviceId } : {}) }); setDone(true); } catch (e) { setErr(errorMessage(e, ts('bkq2.err', 'Could not send your request.'))); } finally { setBusy(false); }
  }
  return (
    <details className="col-span-full rounded-lg border p-3 text-sm" style={border}>
      <summary className="cursor-pointer font-medium">{ts('bkq2.title', 'Need a custom price? Ask for a quote')}</summary>
      {done ? <p role="status" className="m-0 mt-3">{ts('bkq2.done', 'Thank you. The store will send the price to your email.')}</p> : (
        <div className="mt-3 flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.name', 'Your name')}<input className={field} style={border} maxLength={100} value={f.customerName} onChange={set('customerName')} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.email', 'Email')}<input className={field} style={border} type="email" maxLength={200} value={f.customerEmail} onChange={set('customerEmail')} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.phone', 'Phone (optional)')}<input className={field} style={border} maxLength={30} value={f.customerPhone} onChange={set('customerPhone')} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.details', 'What do you need?')}<textarea className={field} style={border} rows={4} maxLength={3000} value={f.details} onChange={set('details')} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.budget', 'Budget (optional)')}<input className={field} style={border} maxLength={60} value={f.budget} onChange={set('budget')} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.when', 'When do you need it? (optional)')}<input className={field} style={border} maxLength={120} value={f.preferredWhen} onChange={set('preferredWhen')} /></label>
          {err && <p role="alert" className="m-0 text-xs">{err}</p>}
          <button type="button" className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50" style={border} disabled={busy} onClick={() => void send()}>{ts('bkq2.send', 'Send request')}</button>
        </div>
      )}
    </details>
  );
}

/** The page behind the "See the price" link: the price lines, the store's message, accept or decline. */
export function QuoteViewPanel({ token }: { token: string }) {
  const raw = token.replace(/^q_/, '');
  const [q, setQ] = useState<PublicQuote | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const load = () => { apiViewQuote(raw).then(setQ).catch((e) => setErr(errorMessage(e, ts('bkq2.err_load', 'This link is not valid any more.')))); };
  useEffect(load, [raw]); // eslint-disable-line react-hooks/exhaustive-deps
  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setErr('');
    try { await fn(); load(); } catch (e) { setErr(errorMessage(e, ts('bkq2.err_act', 'Could not save your answer.'))); } finally { setBusy(false); }
  }
  if (!q) return <p className="m-0 text-sm" role={err ? 'alert' : 'status'}>{err || ts('common.loading', 'Loading…')}</p>;
  return (
    <section className="mb-8 rounded-xl border p-4" style={border} aria-label={ts('bkq2.price_title', 'Your price')}>
      <h2 className="m-0 mb-1 text-lg font-semibold">{ts('bkq2.price_title', 'Your price')}</h2>
      <p className="m-0 text-sm opacity-80"><bdi>{q.storeName}</bdi>{q.serviceName ? ' · ' + q.serviceName : ''}</p>
      <p className="m-0 mt-2 whitespace-pre-wrap text-sm opacity-80">{q.details}</p>
      {q.lines.length > 0 && (
        <ul className="m-0 mt-3 list-none p-0 text-sm">
          {q.lines.map((l) => <li key={l.id} className="flex justify-between gap-3 border-b py-1.5" style={border}><span><bdi>{l.label}</bdi>{l.paid ? ' ✓' : ''}</span><b>{money(l.amount, q.currency)}</b></li>)}
          <li className="flex justify-between gap-3 pt-2 text-base"><b>{ts('bkq2.total', 'Total')}</b><b>{money(q.total, q.currency)}</b></li>
        </ul>
      )}
      {q.message && <p className="m-0 mt-3 whitespace-pre-wrap rounded-lg border p-3 text-sm" style={border}>{q.message}</p>}
      {err && <p role="alert" className="mt-3 mb-0 text-sm">{err}</p>}
      {q.status === 'requested' && <p className="m-0 mt-3 text-sm">{ts('bkq2.waiting', 'The store has not sent a price yet. You will get an email.')}</p>}
      {q.status === 'quoted' && (
        <div className="mt-3 flex flex-col gap-2">
          {q.validUntil && <p className="m-0 text-xs opacity-80">{ts('bkq2.valid', 'Open until {{date}}', { date: new Date(q.validUntil).toLocaleDateString() })}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50" style={border} disabled={busy} onClick={() => void act(() => apiAcceptQuote(raw))}>{ts('bkq2.accept', 'Accept this price')}</button>
          </div>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.reason', 'Not for you? Tell the store why (optional)')}<input className={field} style={border} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className="self-start rounded-lg border px-4 py-2 text-sm disabled:opacity-50" style={border} disabled={busy} onClick={() => void act(() => apiDeclineQuote(raw, reason))}>{ts('bkq2.decline', 'Decline')}</button>
        </div>
      )}
      {q.status === 'accepted' && <p role="status" className="m-0 mt-3 text-sm font-medium">{ts('bkq2.accepted', 'You accepted this price. The store will contact you to arrange the work and payment.')}</p>}
      {q.status === 'declined' && <p className="m-0 mt-3 text-sm">{ts('bkq2.declined', 'You declined this price.')}</p>}
      {q.status === 'expired' && <p className="m-0 mt-3 text-sm">{ts('bkq2.expired', 'This offer has expired. Please ask the store for a new price.')}</p>}
      {q.status === 'cancelled' && <p className="m-0 mt-3 text-sm">{ts('bkq2.closed', 'The store closed this request.')}</p>}
    </section>
  );
}
