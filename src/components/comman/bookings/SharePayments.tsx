import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiManageCreateShares, apiManageVoidShare, apiShareGet, apiShareSubmitProof,
  type PublicPaymentRequest, type SharePublicView,
} from '@/api/services/bookings';
import { BookingPaymentPanel } from './BookingPaymentPanel';
import { ts } from '@/utils/tStatic';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const btn = 'rounded-lg border px-3 py-2 text-sm disabled:opacity-50';
export const isShareToken = (t: string) => /^share_[0-9a-f]{32}$/.test(t);

const linkFor = (shareToken: string) => `${window.location.origin}${window.location.pathname}?manage=${shareToken}`;

interface Row { name: string; email: string; amount: string }

/** The group leader asks other people to pay their own part: each gets a link with their amount. Nothing about the price changes. */
export function SharePaymentsPanel({ token, payments, balanceDue, currency, onChanged }: {
  token: string; payments: PublicPaymentRequest[]; balanceDue: number; currency: string; onChanged: () => void;
}) {
  const open = payments.filter((p) => ['awaiting', 'submitted', 'rejected'].includes(p.status)).reduce((s, p) => s + p.amount, 0);
  const remaining = Math.max(0, Math.round((balanceDue - open) * 100) / 100);
  const shares = payments.filter((p) => p.kind === 'share' && p.status !== 'void');
  const [rows, setRows] = useState<Row[]>([{ name: '', email: '', amount: '' }]);
  const [equal, setEqual] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  if (remaining <= 0 && shares.length === 0) return null;

  const patch = (i: number, p: Partial<Row>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...p } : r)));
  async function create() {
    setBusy(true); setError('');
    try {
      await apiManageCreateShares(token, rows.map((r) => ({ name: r.name, email: r.email, ...(equal ? {} : { amount: Number(r.amount) }) })));
      setRows([{ name: '', email: '', amount: '' }]); onChanged();
    } catch (e) { setError(errorMessage(e, ts('bks.err_create', 'Could not create the payment links.'))); } finally { setBusy(false); }
  }
  async function copy(shareToken: string) {
    const url = linkFor(shareToken);
    try { await navigator.clipboard.writeText(url); setCopied(shareToken); } catch { window.prompt(ts('bks.copy_manual', 'Copy this link'), url); }
  }
  async function cancel(id: string) {
    try { await apiManageVoidShare(token, id); onChanged(); } catch (e) { setError(errorMessage(e)); }
  }

  return (
    <section className="mt-3 rounded-xl border p-3 text-sm" style={border} aria-label={ts('bks.title', 'Split the cost')}>
      <h3 className="m-0 text-base font-semibold">{ts('bks.title', 'Split the cost')}</h3>
      <p className="m-0 mt-1 opacity-80">{ts('bks.intro', 'Booked for a group? Send each person a link to pay their own part. You do not pay it again.')}</p>
      {shares.length > 0 && (
        <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
          {shares.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2" style={border}>
              <span><b><bdi>{s.payerName || ts('bks.person', 'Person')}</bdi></b> · {money(s.amount, currency)} · {s.status === 'paid' ? ts('bks.paid', 'Paid') : s.status === 'submitted' ? ts('bks.checking', 'Receipt sent, being checked') : ts('bks.waiting', 'Waiting for payment')}</span>
              {s.status !== 'paid' && s.shareToken && (
                <span className="flex gap-2">
                  <button type="button" className={btn} style={border} onClick={() => void copy(s.shareToken!)}>{copied === s.shareToken ? ts('bks.copied', 'Copied') : ts('bks.copy', 'Copy link')}</button>
                  {s.status === 'awaiting' && <button type="button" className={btn} style={border} onClick={() => void cancel(s.id)}>{ts('bks.cancel', 'Cancel')}</button>}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 && (
        <div className="mt-3 flex flex-col gap-2 border-t pt-3" style={border}>
          <p className="m-0 font-medium">{ts('bks.left', 'Still to pay: {{amount}}', { amount: money(remaining, currency) })}</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={equal} onChange={(e) => setEqual(e.target.checked)} /> {ts('bks.equal', 'Split equally')}</label>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input aria-label={ts('bks.name', 'Name')} placeholder={ts('bks.name', 'Name')} value={r.name} maxLength={100} onChange={(e) => patch(i, { name: e.target.value })} className="rounded-lg border bg-transparent p-2" style={border} />
              <input aria-label={ts('bks.email', 'E-mail (optional)')} placeholder={ts('bks.email', 'E-mail (optional)')} value={r.email} maxLength={200} onChange={(e) => patch(i, { email: e.target.value })} className="rounded-lg border bg-transparent p-2" style={border} />
              {!equal && <input aria-label={ts('bks.amount', 'Amount')} placeholder={ts('bks.amount', 'Amount')} type="number" min={0} value={r.amount} onChange={(e) => patch(i, { amount: e.target.value })} className="rounded-lg border bg-transparent p-2" style={border} />}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} style={border} disabled={rows.length >= 20} onClick={() => setRows([...rows, { name: '', email: '', amount: '' }])}>{ts('bks.add_person', 'Add a person')}</button>
            <button type="button" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy} onClick={() => void create()}>{busy ? ts('bks.creating', 'Creating…') : ts('bks.create', 'Create payment links')}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="m-0 mt-2">{error}</p>}
    </section>
  );
}

/** The page a group member opens from the leader's link: their amount, where to pay, and the receipt box. */
export function SharePayerPanel({ shareToken }: { shareToken: string }) {
  const [v, setV] = useState<SharePublicView | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    apiShareGet(shareToken).then((r) => { setV(r); setError(''); }).catch((e) => setError(errorMessage(e, ts('bkx.link_invalid', 'This link is not valid any more.'))));
  }, [shareToken]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load only sets state after the request answers
  useEffect(() => { load(); }, [load]);
  if (error) return <p role="alert" className="mb-6 rounded-lg border px-4 py-3 text-sm" style={border}>{error}</p>;
  if (!v) return <p className="mb-6 text-sm opacity-70">{ts('bkx.loading_appt', 'Loading your appointment…')}</p>;
  const closed = !['confirmed', 'completed'].includes(v.bookingStatus);
  return (
    <section className="mb-8 rounded-xl border p-4" style={border} aria-label={ts('bks.your_share', 'Your share')}>
      <h2 className="m-0 mb-1 text-lg font-semibold">{ts('bks.your_share', 'Your share')}</h2>
      <p className="m-0 text-sm"><b><bdi>{v.serviceName}</bdi></b> · <bdi>{v.storeName}</bdi> · {new Date(v.date).toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })} · {v.startTime}</p>
      {v.leaderName && <p className="m-0 mt-1 text-sm opacity-80">{ts('bks.asked_by', '{{name}} asked you to pay your part of this booking.', { name: v.leaderName })}</p>}
      {closed ? <p role="alert" className="m-0 mt-3 text-sm">{ts('bks.closed', 'This booking is closed, so nothing is due.')}</p> : (
        <BookingPaymentPanel token={shareToken} payments={[v.payment]} currency={v.currency} onChanged={load}
          submit={(_id, body) => apiShareSubmitProof(shareToken, body).then(() => undefined)} />
      )}
    </section>
  );
}
