import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiRent, apiRentalQuote, type PublicBookableService, type RentalQuote } from '@/api/services/bookings';
import type { BookingFlow } from '@/features/storefront-themes/core/booking/useBookingFlow';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const field = 'rounded-lg border bg-transparent px-3 py-2 text-sm';
const today = () => new Date().toISOString().slice(0, 10);

function RentalCard({ storeId, s }: { storeId: string; s: PublicBookableService & { rentalUnits?: number; rentalMinDays?: number; rentalMaxDays?: number; rentalDeposit?: number } }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [qty, setQty] = useState('1');
  const [f, setF] = useState({ customerName: '', customerEmail: '', customerPhone: '', note: '' });
  const [quote, setQuote] = useState<RentalQuote | null>(null);
  const [qerr, setQerr] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [pay, setPay] = useState<'card' | 'pickup'>('pickup');
  const units = s.rentalUnits ?? 1;

  useEffect(() => {
    setQuote(null); setQerr('');
    if (!open || !from || !to || to <= from) return;
    let off = false;
    const t = window.setTimeout(() => {
      apiRentalQuote(storeId, s._id, from, to, Math.max(1, Number(qty) || 1)).then((q) => { if (!off) setQuote(q); }).catch((e) => { if (!off) setQerr(errorMessage(e, ts('bkr2.err_quote', 'Those days are not available.'))); });
    }, 350);
    return () => { off = true; window.clearTimeout(t); };
  }, [open, from, to, qty, storeId, s._id]);

  async function rent() {
    setBusy(true); setErr('');
    try {
      const card = pay === 'card' && !!quote?.cardAvailable;
      const r = await apiRent(storeId, s._id, { from, to, quantity: Math.max(1, Number(qty) || 1), ...f, payment: card ? 'card' : 'pickup' });
      if (card && r.checkoutUrl) { window.location.assign(r.checkoutUrl); return; }
      setDone(window.location.pathname + '?manage=' + r.manageToken);
    } catch (e) { setErr(errorMessage(e, ts('bkr2.err_rent', 'Could not book this rental.'))); } finally { setBusy(false); }
  }

  return (
    <li className="rounded-xl border p-4" style={border}>
      <p className="m-0 font-semibold"><bdi>{s.name}</bdi></p>
      {s.description && <p className="m-0 mt-1 text-sm opacity-80">{s.description}</p>}
      <p className="m-0 mt-1 text-sm">{ts('bkr2.per_day', '{{price}} per day', { price: money(s.price, s.currency) })}{(s.rentalDeposit ?? 0) > 0 ? ' · ' + ts('bkr2.deposit', '{{amount}} refundable deposit', { amount: money(s.rentalDeposit ?? 0, s.currency) }) : ''}</p>
      {done ? (
        <p role="status" className="m-0 mt-3 text-sm">{ts('bkr2.done', 'Your rental is booked.')} <a href={done}>{ts('bkr2.view', 'See your booking')}</a></p>
      ) : !open ? (
        <button type="button" className="mt-3 rounded-lg border px-4 py-2 text-sm font-semibold" style={border} onClick={() => setOpen(true)}>{ts('bkr2.rent', 'Rent this')}</button>
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs">{ts('bkr2.from', 'Pick up on')}<input className={field} style={border} type="date" min={today()} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkr2.to', 'Bring back on')}<input className={field} style={border} type="date" min={from || today()} value={to} onChange={(e) => setTo(e.target.value)} /></label>
          {units > 1 && <label className="flex flex-col gap-1 text-xs">{ts('bkr2.qty', 'How many')}<input className={field} style={border} type="number" min={1} max={units} value={qty} onChange={(e) => setQty(e.target.value)} /></label>}
          <div className="col-span-full text-sm" aria-live="polite">
            {quote && <span>{ts('bkr2.total', '{{days}} day(s): {{price}}', { days: quote.days, price: money(quote.subtotal, quote.currency) })}{quote.deposit > 0 ? ' + ' + ts('bkr2.deposit_due', '{{amount}} deposit, returned when you bring it back', { amount: money(quote.deposit, quote.currency) }) : ''}</span>}
            {qerr && <span role="alert">{qerr}</span>}
          </div>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.name', 'Your name')}<input className={field} style={border} maxLength={100} value={f.customerName} onChange={(e) => setF({ ...f, customerName: e.target.value })} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkq2.email', 'Email')}<input className={field} style={border} type="email" maxLength={200} value={f.customerEmail} onChange={(e) => setF({ ...f, customerEmail: e.target.value })} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkr2.phone', 'Phone')}<input className={field} style={border} maxLength={30} value={f.customerPhone} onChange={(e) => setF({ ...f, customerPhone: e.target.value })} /></label>
          <label className="flex flex-col gap-1 text-xs">{ts('bkr2.note', 'Note (optional)')}<input className={field} style={border} maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          {quote?.cardAvailable && (
            <fieldset className="col-span-full m-0 flex flex-col gap-1 border-0 p-0 text-sm">
              <legend className="mb-1 text-xs">{ts('bkr3.pay', 'How do you want to pay?')}</legend>
              <label className="flex items-center gap-2"><input type="radio" name={'pay-' + s._id} checked={pay === 'card'} onChange={() => setPay('card')} />{ts('bkr3.card', 'Pay by card now')}</label>
              <label className="flex items-center gap-2"><input type="radio" name={'pay-' + s._id} checked={pay === 'pickup'} onChange={() => setPay('pickup')} />{ts('bkr3.pickup', 'Pay at pickup')}</label>
            </fieldset>
          )}
          {err && <p role="alert" className="col-span-full m-0 text-sm">{err}</p>}
          <button type="button" className="col-span-full rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50" style={border} disabled={busy || !quote} onClick={() => void rent()}>{pay === 'card' && quote?.cardAvailable ? ts('bkr3.go_pay', 'Continue to payment') : ts('bkr2.confirm', 'Confirm rental (you pay the store directly)')}</button>
        </div>
      )}
    </li>
  );
}

/** Items the store rents out by the day. Theme-neutral: it only uses the page's own text colour. */
export function RentalsSection({ flow }: { flow: BookingFlow }) {
  if (!flow.rentals.length) return null;
  return (
    <section className="mb-8" aria-label={ts('bkr2.title', 'Rentals')}>
      <h2 className="m-0 mb-3 text-lg font-semibold">{ts('bkr2.title', 'Rentals')}</h2>
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
        {flow.rentals.map((s) => <RentalCard key={s._id} storeId={flow.storeId} s={s as any} />)}
      </ul>
    </section>
  );
}
