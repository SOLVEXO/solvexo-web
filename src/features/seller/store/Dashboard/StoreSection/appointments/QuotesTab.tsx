import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { errorMessage } from '@/api/errorMessage';
import { apiCloseQuote, apiCreateQuoteBooking, apiListQuotes, apiMarkQuoteLine, apiSendQuote, type QuoteLine, type QuoteRow } from '@/api/services/bookings';
import { Badge, Button, Input, Modal } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { money } from './money';

const STATUSES = [{ id: '', label: 'All' }, { id: 'requested', label: 'New' }, { id: 'quoted', label: 'Sent' }, { id: 'accepted', label: 'Accepted' }, { id: 'declined', label: 'Declined' }, { id: 'cancelled', label: 'Closed' }];
const COLOR: Record<string, 'gray' | 'green' | 'orange' | 'red'> = { requested: 'orange', quoted: 'gray', accepted: 'green', declined: 'red', expired: 'red', cancelled: 'gray' };

interface Row { id?: string; label: string; amount: string }
const rowsFrom = (q: QuoteRow): Row[] => (q.lines.length ? q.lines.map((l) => ({ id: l.id, label: l.label, amount: String(l.amount) })) : [{ label: '', amount: '' }]);

/** Answer a price request: lines (a project can have a deposit and later steps), a message, how long it stays open. */
function SendModal({ storeId, quote, onClose, onDone }: { storeId: string; quote: QuoteRow; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>(rowsFrom(quote));
  const [message, setMessage] = useState(quote.message ?? '');
  const [days, setDays] = useState('14');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (i: number, p: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  async function send() {
    const lines: QuoteLine[] = [];
    for (const r of rows) {
      if (!r.label.trim() && !r.amount.trim()) continue;
      const amount = Number(r.amount);
      if (!r.label.trim()) { setErr('Give every price line a name.'); return; }
      if (!Number.isFinite(amount) || amount < 0) { setErr('"' + r.label + '": enter an amount of 0 or more.'); return; }
      lines.push({ ...(r.id ? { id: r.id } : {}), label: r.label.trim(), amount });
    }
    if (!lines.length) { setErr('Add at least one price line.'); return; }
    setBusy(true); setErr('');
    try { await apiSendQuote(storeId, quote._id, { lines, message, validDays: Math.floor(Number(days) || 14) }); toast.success('Price sent to ' + quote.customerEmail); onDone(); onClose(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Modal title={'Send a price to ' + quote.customerName} onClose={onClose} width={560}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void send()}>Send price</Button></>}>
      <div className="flex flex-col gap-3 text-[13px]">
        <p className="m-0 whitespace-pre-wrap rounded-lg bg-bone/50 p-2">{quote.details}</p>
        {rows.map((r, i) => (
          <div key={r.id ?? i} className="grid grid-cols-[1fr_120px_auto] items-end gap-2">
            <Input label={i === 0 ? 'Price line (e.g. Deposit, Final payment)' : ''} aria-label={'Line ' + (i + 1) + ' name'} maxLength={120} value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
            <Input label={i === 0 ? 'Amount (' + quote.currency + ')' : ''} aria-label={'Line ' + (i + 1) + ' amount'} type="number" min={0} step="0.01" value={r.amount} onChange={(e) => set(i, { amount: e.target.value })} />
            <Button size="xs" variant="outline" aria-label={'Remove line ' + (i + 1)} onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : rows)}><Trash2 size={14} /></Button>
          </div>
        ))}
        {rows.length < 20 && <Button size="xs" variant="outline" onClick={() => setRows([...rows, { label: '', amount: '' }])}><Plus size={14} /> Add a line</Button>}
        <label className="flex flex-col gap-1 text-[12px]">Message to the customer (what is included, when you can start)
          <textarea rows={3} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-lg border border-bone px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-brand-orange/30" />
        </label>
        <Input label="Offer stays open (days, 1 to 90)" type="number" min={1} max={90} value={days} onChange={(e) => setDays(e.target.value)} />
        {err && <p role="alert" className="m-0 text-red-600">{err}</p>}
      </div>
    </Modal>
  );
}

function BookModal({ storeId, quote, onClose, onDone }: { storeId: string; quote: QuoteRow; onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    if (!date || !time) { setErr('Pick the day and the time.'); return; }
    setBusy(true); setErr('');
    try { await apiCreateQuoteBooking(storeId, quote._id, { date, startTime: time }); onDone(); onClose(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Modal title={'Book ' + quote.customerName} onClose={onClose} width={420}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void go()}>Create booking</Button></>}>
      <div className="flex flex-col gap-3 text-[13px]">
        <p className="m-0 text-slate">The booking uses the accepted price ({money(quote.total, quote.currency)}) and the customer's details.</p>
        {quote.preferredWhen && <p className="m-0 rounded-lg bg-bone/50 p-2">Customer asked for: {quote.preferredWhen}</p>}
        <Input label="Day" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input label="Start time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        {err && <p role="alert" className="m-0 text-red-600">{err}</p>}
      </div>
    </Modal>
  );
}

/** Price requests from customers: answer them, follow what was accepted, tick each payment as it arrives. */
export function QuotesTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState<QuoteRow[] | null>(null);
  const [err, setErr] = useState('');
  const [send, setSend] = useState<QuoteRow | null>(null);
  const [book, setBook] = useState<QuoteRow | null>(null);
  const load = useCallback(() => { apiListQuotes(storeId, status || undefined).then((r) => { setRows(r); setErr(''); }).catch((e) => { setErr(errorMessage(e)); setRows([]); }); }, [storeId, status]);
  useEffect(() => { setRows(null); load(); }, [load]);

  async function run(fn: () => Promise<unknown>, done: string) { try { await fn(); toast.success(done); load(); } catch (e) { toast.error(errorMessage(e)); } }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter requests">
        {STATUSES.map((s) => <Button key={s.id} size="xs" variant={status === s.id ? 'primary' : 'outline'} onClick={() => setStatus(s.id)}>{s.label}</Button>)}
      </div>
      {err && <p role="alert" className="m-0 text-[13px] text-red-600">{err} <Button size="xs" variant="outline" onClick={load}>Retry</Button></p>}
      {rows === null && <p className="m-0 text-[13px] text-slate">Loading…</p>}
      {rows && !rows.length && !err && <p className="m-0 text-[13px] text-slate">No price requests yet. Customers can ask for one from your booking page.</p>}
      {rows?.map((q) => (
        <div key={q._id} className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 font-medium">{q.customerName} <span className="font-normal text-slate">{q.customerEmail}{q.customerPhone ? ' · ' + q.customerPhone : ''}</span></p>
            <Badge color={COLOR[q.state] ?? 'gray'}>{q.state === 'requested' ? 'New' : q.state}</Badge>
          </div>
          {q.serviceName && <p className="m-0 text-slate">{q.serviceName}</p>}
          <p className="m-0 whitespace-pre-wrap">{q.details}</p>
          {(q.budget || q.preferredWhen) && <p className="m-0 text-[12px] text-slate">{q.budget && 'Budget: ' + q.budget}{q.budget && q.preferredWhen ? ' · ' : ''}{q.preferredWhen && 'When: ' + q.preferredWhen}</p>}
          {q.lines.length > 0 && (
            <ul className="m-0 list-none p-0">
              {q.lines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2 border-b border-bone py-1">
                  <span>{l.label}{l.paid ? ' (received)' : ''}</span>
                  <span className="flex items-center gap-2"><b>{money(l.amount, q.currency)}</b>
                    {q.state === 'accepted' && <Button size="xs" variant="outline" onClick={() => void run(() => apiMarkQuoteLine(storeId, q._id, l.id!, !l.paid), l.paid ? 'Marked as not received' : 'Marked as received')}>{l.paid ? 'Undo' : 'Mark received'}</Button>}
                  </span>
                </li>
              ))}
              <li className="flex justify-between pt-1"><span>Total</span><b>{money(q.total, q.currency)}</b></li>
            </ul>
          )}
          {q.state === 'declined' && q.declineReason && <p className="m-0 text-[12px] text-slate">Reason: {q.declineReason}</p>}
          {q.state === 'accepted' && <p className="m-0 text-[12px] text-slate">{q.bookingId ? 'A booking was made for this quote. See the Bookings tab.' : 'Accepted. Pick a day to turn it into a booking.'}</p>}
          {q.state === 'accepted' && !q.bookingId && <div><Button size="xs" onClick={() => setBook(q)}>Create booking</Button></div>}
          <div className="flex flex-wrap gap-2">
            {['requested', 'quoted', 'expired'].includes(q.state) && <Button size="xs" onClick={() => setSend(q)}>{q.state === 'requested' ? 'Send price' : 'Send a new price'}</Button>}
            {['requested', 'quoted', 'expired'].includes(q.state) && <Button size="xs" variant="outline" onClick={() => void run(() => apiCloseQuote(storeId, q._id), 'Request closed')}>Close</Button>}
          </div>
        </div>
      ))}
      {book && <BookModal storeId={storeId} quote={book} onClose={() => setBook(null)} onDone={() => { toast.success('Booking created'); load(); }} />}
      {send && <SendModal storeId={storeId} quote={send} onClose={() => setSend(null)} onDone={load} />}
    </div>
  );
}
