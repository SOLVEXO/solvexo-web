import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiManageSubmitPaymentProof, type PublicPaymentRequest } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '');

/**
 * The advance (and later the balance) a customer sends to the store by bank / wallet transfer: how much, where to, by when, and a box
 * to upload the receipt. The store checks the receipt and confirms; nothing is charged here. Theme-neutral (inherits colours).
 */
export function BookingPaymentPanel({ token, payments, currency, holdExpiresAt, onChanged, submit }: {
  token: string; payments: PublicPaymentRequest[]; currency: string; holdExpiresAt?: string | null; onChanged: () => void;
  /** Another way to send the receipt (a group member's own link); the booking's manage link is used when missing. */
  submit?: (paymentId: string, body: { file?: File | null; reference?: string; senderName?: string }) => Promise<unknown>;
}) {
  const open = payments.filter((p) => p.status !== 'void');
  if (open.length === 0) return null;
  return (
    <div className="mt-3 flex flex-col gap-3" aria-label={ts('bkp.title', 'Payment')}>
      {open.filter((p) => !(p.kind === 'share' && !submit)).map((p) => <Request key={p.id} p={p} token={token} currency={currency} holdExpiresAt={p.kind === 'advance' ? holdExpiresAt : null} onChanged={onChanged} submit={submit} />)}
    </div>
  );
}

function Request({ p, token, currency, holdExpiresAt, onChanged, submit }: { p: PublicPaymentRequest; token: string; currency: string; holdExpiresAt?: string | null; onChanged: () => void; submit?: (paymentId: string, body: { file?: File | null; reference?: string; senderName?: string }) => Promise<unknown> }) {
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState('');
  const [sender, setSender] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const amount = money(p.amount, currency);
  const heading = p.kind === 'advance' ? ts('bkp.advance_title', 'Advance: {{amount}}', { amount }) : p.kind === 'share' ? ts('bks.share_title', 'Your share: {{amount}}', { amount }) : ts('bkp.balance_title', 'Balance: {{amount}}', { amount });

  async function send() {
    if (!file && !reference.trim()) { setError(ts('bkp.need_proof', 'Add a photo of the receipt or the transaction reference.')); return; }
    setBusy(true); setError('');
    try {
      const body = { file, reference: reference.trim(), senderName: sender.trim() };
      if (submit) await submit(p.id, body); else await apiManageSubmitPaymentProof(token, p.id, body);
      setFile(null); setReference(''); setSender('');
      onChanged();
    } catch (e) { setError(errorMessage(e, ts('bkp.err_send', 'We could not send your receipt. Please try again.'))); } finally { setBusy(false); }
  }

  return (
    <section className="rounded-xl border p-3 text-sm" style={border}>
      <h3 className="m-0 text-base font-semibold">{heading}</h3>

      {p.status === 'paid' && <p role="status" className="m-0 mt-1">{ts('bkp.paid', 'Received. Thank you.')}</p>}

      {p.status === 'submitted' && <p role="status" className="m-0 mt-1">{ts('bkp.submitted', 'Your receipt was sent. The store will check it and confirm shortly.')}</p>}

      {(p.status === 'awaiting' || p.status === 'rejected') && (
        <>
          {p.kind === 'advance' && holdExpiresAt && <p className="m-0 mt-1">{ts('bkp.held_until', 'Your time is held until {{when}}. After that it is released.', { when: when(holdExpiresAt) })}</p>}
          {p.kind === 'balance' && p.dueAt && <p className="m-0 mt-1">{ts('bkp.due_by', 'Please pay by {{when}}.', { when: when(p.dueAt) })}</p>}
          {p.status === 'rejected' && (
            <p role="alert" className="m-0 mt-2 rounded-lg border px-3 py-2" style={border}>
              {ts('bkp.rejected', 'The store could not accept your receipt: {{reason}}', { reason: p.rejectionReason ?? '' })}
            </p>
          )}
          <p className="m-0 mt-2 font-medium">{ts('bkp.send_to', 'Send {{amount}} to:', { amount })}</p>
          {p.instructions.length === 0 ? <p className="m-0">{ts('bkp.no_details', 'Contact the store for payment details.')}</p> : (
            <ul className="m-0 mt-1 flex list-none flex-col gap-2 p-0">
              {p.instructions.map((i, n) => (
                <li key={n} className="rounded-lg border px-3 py-2" style={border}>
                  <b><bdi>{i.label}</bdi></b>
                  <span className="block whitespace-pre-line"><bdi>{i.details}</bdi></span>
                </li>
              ))}
            </ul>
          )}

          {p.submissionsLeft > 0 ? (
            <div className="mt-3 flex flex-col gap-2 border-t pt-3" style={border}>
              <p className="m-0 font-medium">{ts('bkp.upload_title', 'Then send your receipt')}</p>
              <label className="flex flex-col gap-1">
                {ts('bkp.receipt_file', 'Receipt (photo or PDF)')}
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <label className="flex flex-col gap-1">
                {ts('bkp.reference', 'Transaction reference (optional if you add a photo)')}
                <input value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} className="rounded-lg border bg-transparent p-2" style={border} />
              </label>
              <label className="flex flex-col gap-1">
                {ts('bkp.sender', 'Name on the account you paid from (optional)')}
                <input value={sender} maxLength={100} onChange={(e) => setSender(e.target.value)} className="rounded-lg border bg-transparent p-2" style={border} />
              </label>
              {error && <p role="alert" className="m-0">{error}</p>}
              <div><button type="button" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy} onClick={() => void send()}>{busy ? ts('bkp.sending', 'Sending…') : ts('bkp.send', 'Send receipt')}</button></div>
            </div>
          ) : <p className="m-0 mt-2">{ts('bkp.too_many', 'Too many attempts. Please contact the store.')}</p>}
        </>
      )}
    </section>
  );
}
