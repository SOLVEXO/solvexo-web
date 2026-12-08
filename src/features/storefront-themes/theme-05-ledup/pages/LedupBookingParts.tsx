import { useState } from 'react';
import { CalendarDays, Clock } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import type { BookingFlow } from '../../core/booking/useBookingFlow';
import { todayIso } from '../../core/booking/bookingUi';
import { ledupTheme as t } from '../theme.config';
import { PillButton, StatusPill } from '../ui/ledupForm';

const INK = '#4b423b';

/** Soft round pill used for days and times: filled brown when chosen, calm grey otherwise. */
export function SoftPill({ on, children, onClick, label, role = 'radio' }: { on: boolean; children: React.ReactNode; onClick: () => void; label?: string; role?: string }) {
  return (
    <button type="button" role={role} aria-checked={on} aria-label={label} onClick={onClick}
      className="min-h-11 shrink-0 cursor-pointer rounded-full border px-5 text-sm transition-colors"
      style={{ background: on ? INK : '#f7f6f5', color: on ? '#fff' : INK, borderColor: on ? INK : '#ebe8e5', fontFamily: t.fonts.body, fontWeight: on ? 500 : 300 }}>
      {children}
    </button>
  );
}

/** Numbered step heading: a small round number and a light title. */
export function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4" aria-label={title}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full text-sm text-white" style={{ background: INK }}>{n}</span>
        <h2 className="m-0 text-[22px] font-light" style={{ fontFamily: t.fonts.display, color: INK }}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Scrollable strip of the next 14 days as round cards (weekday over day number). */
export function DayStrip({ date, onPick }: { date: string; onPick: (iso: string) => void }) {
  const start = todayIso();
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i));
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={ts('book.day', 'Day')} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {days.map((iso) => {
          const d = new Date(`${iso}T00:00:00`);
          const on = iso === date;
          return (
            <button key={iso} type="button" role="radio" aria-checked={on} onClick={() => onPick(iso)} aria-label={d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
              className="flex min-h-[72px] w-[64px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[24px] border"
              style={{ background: on ? INK : '#f7f6f5', color: on ? '#fff' : INK, borderColor: on ? INK : '#ebe8e5' }}>
              <span className="text-[11px] font-light uppercase opacity-80">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <span className="text-xl font-light">{d.getDate()}</span>
            </button>
          );
        })}
      </div>
      <label className="flex items-center gap-2 text-[13px]" style={{ color: t.colors.inkMuted }}>
        <CalendarDays size={16} aria-hidden /> {ts('book.otherDay', 'Another day')}
        <input type="date" min={start} value={date} onChange={(e) => e.target.value && onPick(e.target.value)} className="min-h-11 rounded-full border px-4" style={{ background: '#f7f6f5', borderColor: '#ebe8e5', color: INK }} />
      </label>
    </div>
  );
}

/** "Your bookings": soft rounded rows, change time and cancel as pills. */
export function MyBookings({ flow }: { flow: BookingFlow }) {
  const { mine, moving, setMoving, setMovePick, movePick, doMove, cancel, storeId } = flow;
  const [open, setOpen] = useState(true);
  if (mine.length === 0) return null;
  return (
    <section aria-label={ts('book.yourBookings', 'Your bookings')} className="mt-8 rounded-[28px] bg-white p-6 sm:rounded-[50px] sm:p-10" style={{ boxShadow: '0 8px 40px rgba(75,66,59,.06)' }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="m-0 text-[22px] font-light" style={{ fontFamily: t.fonts.display, color: INK }}>{ts('book.yourBookings', 'Your bookings')}</h2>
        <PillButton variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? ts('book.hide', 'Hide') : ts('book.show', 'Show')}</PillButton>
      </div>
      {open && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {mine.map((b) => {
            const live = ['confirmed', 'pending_payment'].includes(b.status);
            return (
              <li key={b._id} className="rounded-[24px] p-4 sm:p-5" style={{ background: '#f7f6f5' }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 text-sm" style={{ color: INK }}>
                    <p className="m-0 font-medium"><bdi>{b.service?.name ?? ts('book.service', 'Service')}</bdi></p>
                    <p className="m-0 mt-1 flex items-center gap-1.5 font-light" style={{ color: t.colors.inkMuted }}><Clock size={14} aria-hidden /> {new Date(b.date).toLocaleDateString()} {b.startTime}</p>
                    {b.meetingLink && b.status === 'confirmed' && <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-block underline">{ts('book.joinCall', 'Join call')}</a>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={b.status === 'confirmed' ? 'good' : live ? 'warn' : 'neutral'}>{b.status.replace(/_/g, ' ')}</StatusPill>
                    {live && b.serviceId && !b.departureId && <PillButton variant="outline" onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('book.changeTime', 'Change time')}</PillButton>}
                    {live && <PillButton variant="outline" onClick={() => void cancel(b._id)}>{ts('book.cancel', 'Cancel')}</PillButton>}
                  </div>
                </div>
                {moving?._id === b._id && b.serviceId && (
                  <div className="mt-4 rounded-[20px] bg-white p-4" style={{ color: INK }}>
                    <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                    <PillButton className="mt-4" disabled={!movePick} onClick={() => void doMove(b)}>{ts('book.moveIt', 'Move my appointment')}</PillButton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
