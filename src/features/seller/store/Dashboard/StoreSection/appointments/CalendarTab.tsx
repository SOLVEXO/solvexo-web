import { useMemo, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiCancelSellerBooking, apiCompleteBooking, apiConfirmBooking, apiListBookableServices, apiListProviders, apiListSellerBookings,
  apiCancelBookingSeries, apiMarkBookingBalancePaid, apiMarkBookingNoShow, apiSellerRescheduleBooking,
  type BookableService, type BookingRow, type ServiceProvider,
} from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Input, Select, StatusBadge } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { money } from './money';

const HOUR_PX = 52;
const FIRST_HOUR = 7;
const LAST_HOUR = 21;
const SNAP = 15;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
/** Monday of the week that holds `d` (UTC calendar days, the same way bookings store their date). */
const mondayOf = (d: Date) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const w = (x.getUTCDay() + 6) % 7; return addDays(x, -w); };
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const LIVE = ['confirmed', 'pending_payment', 'completed', 'no_show'];
const TONE: Record<string, string> = {
  confirmed: 'border-green-600 bg-green-50 text-green-900', pending_payment: 'border-orange-500 bg-orange-50 text-orange-900',
  completed: 'border-slate-400 bg-slate-100 text-slate-700', no_show: 'border-red-500 bg-red-50 text-red-900',
};

import { AnswerValue } from './AnswerValue';

function BookingDetail({ storeId, b, onClose, onChanged }: { storeId: string; b: BookingRow; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [mode, setMode] = useState<'view' | 'move' | 'cancel'>('view');
  const [pick, setPick] = useState<{ date: string; startTime: string } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const open = ['confirmed', 'pending_payment'].includes(b.status);
  const started = new Date(`${b.date.slice(0, 10)}T00:00:00Z`).getTime() <= Date.now();
  const digits = (b.buyer?.phone ?? '').replace(/\D/g, '');
  const whatsapp = digits.length >= 8 ? `https://wa.me/${digits}?text=${encodeURIComponent(`Reminder: your ${b.serviceName} appointment is on ${b.date.slice(0, 10)} at ${b.startTime}.`)}` : '';

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast.success(ok); onChanged(); onClose(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={b.serviceName} onClose={onClose} width={480}
      footer={mode === 'move'
        ? <><Button variant="outline" size="sm" onClick={() => setMode('view')}>Back</Button><Button size="sm" loading={busy} disabled={!pick} onClick={() => pick && void run(() => apiSellerRescheduleBooking(storeId, b._id, pick), 'Appointment moved')}>Move appointment</Button></>
        : mode === 'cancel'
          ? <><Button variant="outline" size="sm" onClick={() => setMode('view')}>Back</Button><Button variant="danger" size="sm" loading={busy} onClick={() => void run(() => apiCancelSellerBooking(storeId, b._id, reason.trim() || undefined), 'Booking cancelled')}>Cancel booking</Button></>
          : <Button variant="outline" size="sm" onClick={onClose}>Close</Button>}>
      {mode === 'move' && b.serviceId ? <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setPick} />
        : mode === 'cancel' ? (
          <div className="flex flex-col gap-2 text-[13px]"><p className="m-0 text-slate">The client is told and the time becomes free.</p><Input label="Reason (the client sees it)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} /></div>
        ) : (
          <div className="flex flex-col gap-3 text-[13px]">
            <div className="grid grid-cols-[110px_1fr] gap-y-1.5">
              <span className="text-slate">When</span><span className="font-medium">{new Date(b.date).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })} · {b.startTime}-{b.endTime}</span>
              <span className="text-slate">Client</span><span>{b.buyer?.name || '—'} <span className="text-slate">{b.buyer?.email}</span></span>
              {b.providerName && <><span className="text-slate">With</span><span>{b.providerName}</span></>}
              <span className="text-slate">Status</span><span><StatusBadge status={b.status} size="sm" /></span>
              <span className="text-slate">Price</span><span>{money(b.price, b.currency)}{(b.balanceDue ?? 0) > 0 ? ` · ${money(b.balanceDue ?? 0, b.currency)} still to collect` : ''}</span>
              {b.buyer?.phone && <><span className="text-slate">Phone</span><span>{b.buyer.phone}</span></>}
              {(b.partySize ?? 1) > 1 && <><span className="text-slate">People</span><span>{b.priceLines?.length ? b.priceLines.map((l) => `${l.qty} × ${l.name}`).join(", ") : b.partySize}</span></>}
              {!!b.addons?.length && <><span className="text-slate">Extras</span><span>{b.addons.map((a) => a.name).join(', ')}</span></>}
              {b.answers?.map((a, i) => <span key={i} className="col-span-2"><span className="text-slate">{a.label}: </span><AnswerValue storeId={storeId} bookingId={b._id} answer={a.answer} /></span>)}
              {b.people?.map((p, pi) => p.answers.length > 0 && <span key={`p${pi}`} className="col-span-2"><b>Person {pi + 1}</b>: {p.answers.map((a) => `${a.label}: ${a.answer}`).join(' · ')}</span>)}
              {b.feeDue && <><span className="text-slate">Fee</span><span className="text-orange-700">A no-show / late-cancel fee is noted for you to collect</span></>}
              {b.refundStatus && <><span className="text-slate">Refund</span><span className={b.refundStatus === 'refunded' ? '' : 'text-orange-700'}>{b.refundStatus === 'refunded' ? `${money(b.refundedAmount ?? 0, b.currency)} returned to the client's card` : b.refundStatus === 'failed' ? 'The card refund failed: return the money to the client yourself' : 'Return the money to the client yourself (it was not paid to your own Stripe account)'}</span></>}
              {b.buyerNote && <><span className="text-slate">Note</span><span>{b.buyerNote}</span></>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {b.status === 'pending_payment' && <Button size="xs" loading={busy} onClick={() => void run(() => apiConfirmBooking(storeId, b._id), 'Booking confirmed')}>Confirm</Button>}
              {b.status === 'confirmed' && <Button size="xs" loading={busy} onClick={() => void run(() => apiCompleteBooking(storeId, b._id), 'Marked as completed')}>Mark completed</Button>}
              {['confirmed', 'completed'].includes(b.status) && started && <Button size="xs" variant="outline" loading={busy} onClick={() => void run(() => apiMarkBookingNoShow(storeId, b._id), 'Marked as no-show')}>No-show</Button>}
              {(b.balanceDue ?? 0) > 0 && ['confirmed', 'completed'].includes(b.status) && <Button size="xs" variant="outline" loading={busy} onClick={() => void run(() => apiMarkBookingBalancePaid(storeId, b._id), 'Balance marked as collected')}>Balance collected</Button>}
              {open && b.serviceId && !b.departureId && <Button size="xs" variant="outline" onClick={() => { setMode('move'); setPick(null); }}>Change time</Button>}
              {open && <Button size="xs" variant="outline" onClick={() => setMode('cancel')}>Cancel</Button>}
              {open && b.seriesId && <Button size="xs" variant="outline" loading={busy} onClick={() => void run(() => apiCancelBookingSeries(storeId, b._id), 'All upcoming repeats cancelled')}>Cancel all repeats</Button>}
              {open && whatsapp && <a className="inline-flex h-7 items-center rounded-lg border border-bone px-2 text-[12px] text-brand-orange" href={whatsapp} target="_blank" rel="noreferrer">Remind on WhatsApp</a>}
            </div>
          </div>
        )}
    </Modal>
  );
}

/** Week (or single day on a phone) calendar of every appointment. Drag a booking to another day or time to move it; the server checks the new time is free. */
export function CalendarTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [start, setStart] = useState(() => mondayOf(new Date()));
  const [narrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches);
  const [day, setDay] = useState(() => isoDay(new Date()));
  const [providerId, setProviderId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [open, setOpen] = useState<BookingRow | null>(null);

  const days = useMemo(() => (narrow ? [day] : Array.from({ length: 7 }, (_, i) => isoDay(addDays(start, i)))), [narrow, day, start]);
  const from = days[0];
  const to = days[days.length - 1];
  const providers = useKeyedLoad<ServiceProvider[]>(() => apiListProviders(storeId), `cal-prov:${storeId}`);
  const services = useKeyedLoad<BookableService[]>(() => apiListBookableServices(storeId), `cal-svc:${storeId}`);
  const bookings = useKeyedLoad(
    () => apiListSellerBookings(storeId, { from, to, limit: 500, ...(providerId ? { providerId } : {}), ...(serviceId ? { serviceId } : {}) }),
    `cal:${storeId}:${from}:${to}:${providerId}:${serviceId}`,
  );

  const rows = (bookings.data?.bookings ?? []).filter((b) => LIVE.includes(b.status));
  const startHour = Math.min(FIRST_HOUR, ...rows.map((b) => Math.floor(toMin(b.startTime) / 60)));
  const endHour = Math.max(LAST_HOUR, ...rows.map((b) => Math.ceil(toMin(b.endTime) / 60)));
  const gridHeight = (endHour - startHour) * HOUR_PX;
  const shift = (n: number) => (narrow ? setDay(isoDay(addDays(new Date(`${day}T00:00:00Z`), n))) : setStart(addDays(start, n * 7)));
  const today = isoDay(new Date());

  async function drop(e: React.DragEvent<HTMLDivElement>, date: string) {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/booking');
    const b = rows.find((x) => x._id === id);
    if (!b) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = startHour * 60 + Math.round(((e.clientY - rect.top) / HOUR_PX) * 60 / SNAP) * SNAP;
    const startTime = toTime(Math.max(0, Math.min(23 * 60 + 45, minutes)));
    if (date === b.date.slice(0, 10) && startTime === b.startTime) return;
    try { await apiSellerRescheduleBooking(storeId, b._id, { date, startTime }); toast.success(`Moved to ${date} at ${startTime}`); bookings.retry(); }
    catch (err) { toast.error(errorMessage(err, 'That time is not free.')); }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="xs" variant="outline" onClick={() => shift(-1)} aria-label="Previous">‹</Button>
        <Button size="xs" variant="outline" onClick={() => { setStart(mondayOf(new Date())); setDay(today); }}>Today</Button>
        <Button size="xs" variant="outline" onClick={() => shift(1)} aria-label="Next">›</Button>
        <span className="text-[13px] font-medium text-carbon">{narrow ? day : `${from} to ${to}`}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {(providers.data?.length ?? 0) > 0 && (
            <Select aria-label="Filter by team member" value={providerId} onChange={(e) => setProviderId(e.target.value)}>
              <option value="">Everyone</option>
              {providers.data?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </Select>
          )}
          <Select aria-label="Filter by service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">All services</option>
            {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </div>
      </div>

      {bookings.error && <p role="alert" className="m-0 text-[13px] text-error">{bookings.error} <button className="underline" onClick={bookings.retry}>Retry</button></p>}
      <p className="m-0 text-[12px] text-slate">Click an appointment for details. On a computer you can drag it to another day or time.{bookings.loading ? ' Loading…' : ''}</p>

      <div className="overflow-x-auto rounded-xl border border-bone bg-white">
        <div className="grid min-w-[640px]" style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }}>
          <div className="border-b border-bone" />
          {days.map((d) => (
            <div key={d} className={`border-b border-l border-bone px-2 py-1.5 text-center text-[12px] font-medium ${d === today ? 'bg-orange-50 text-brand-orange' : 'text-carbon'}`}>
              {new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
          ))}
          <div className="relative" style={{ height: gridHeight }}>
            {Array.from({ length: endHour - startHour }, (_, i) => (
              <span key={i} className="absolute right-1 -translate-y-1/2 text-[10px] text-slate" style={{ top: i * HOUR_PX }}>{toTime((startHour + i) * 60)}</span>
            ))}
          </div>
          {days.map((d) => (
            <div key={d} className="relative border-l border-bone" style={{ height: gridHeight }}
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => void drop(e, d)}>
              {Array.from({ length: endHour - startHour }, (_, i) => <div key={i} className="absolute inset-x-0 border-t border-bone/70" style={{ top: i * HOUR_PX }} />)}
              {(() => {
                const dayRows = rows.filter((b) => b.date.slice(0, 10) === d);
                const lanes = laneLayout(dayRows, (b) => toMin(b.startTime), (b) => Math.max(toMin(b.endTime), toMin(b.startTime) + 30));
                return dayRows.map((b, idx) => ({ b, lane: lanes[idx] }));
              })().map(({ b, lane }) => {
                const top = ((toMin(b.startTime) - startHour * 60) / 60) * HOUR_PX;
                const height = Math.max(26, ((toMin(b.endTime) - toMin(b.startTime)) / 60) * HOUR_PX - 2);
                const movable = ['confirmed', 'pending_payment'].includes(b.status);
                return (
                  <button key={b._id} type="button" draggable={movable}
                    onDragStart={(e) => e.dataTransfer.setData('text/booking', b._id)}
                    onClick={() => setOpen(b)}
                    className={`absolute overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-left text-[11px] leading-tight ${TONE[b.status] ?? TONE.confirmed}`}
                    style={{ top, height, left: `calc(${(lane.index / lane.count) * 100}% + 2px)`, width: `calc(${100 / lane.count}% - 4px)` }} title={`${b.serviceName} · ${b.buyer?.name ?? ''}`}>
                    <b>{b.startTime}</b> {b.serviceName}
                    {(b.payments ?? []).some((p) => p.status === 'submitted') && <span className="ml-1 rounded bg-amber-500 px-1 text-[9px] font-semibold text-white" title="A receipt is waiting for your review">Receipt</span>}
                    <span className="block truncate opacity-80">{b.buyer?.name || b.buyer?.email}{b.providerName ? ` · ${b.providerName}` : ''}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {open && <BookingDetail storeId={storeId} b={open} onClose={() => setOpen(null)} onChanged={bookings.retry} />}
    </div>
  );
}

/** Appointments that overlap in time sit side by side instead of on top of each other. */
function laneLayout<T>(items: T[], startOf: (x: T) => number, endOf: (x: T) => number): { index: number; count: number }[] {
  const order = items.map((_, i) => i).sort((a, b) => startOf(items[a]) - startOf(items[b]) || endOf(items[a]) - endOf(items[b]));
  const out: { index: number; count: number }[] = items.map(() => ({ index: 0, count: 1 }));
  let group: number[] = [];
  let groupEnd = -1;
  const flush = () => {
    if (!group.length) return;
    const laneEnds: number[] = [];
    for (const i of group) {
      let lane = laneEnds.findIndex((e) => e <= startOf(items[i]));
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = endOf(items[i]);
      out[i].index = lane;
    }
    for (const i of group) out[i].count = laneEnds.length;
    group = [];
  };
  for (const i of order) {
    if (group.length && startOf(items[i]) >= groupEnd) { flush(); groupEnd = -1; }
    group.push(i);
    groupEnd = Math.max(groupEnd, endOf(items[i]));
  }
  flush();
  return out;
}
