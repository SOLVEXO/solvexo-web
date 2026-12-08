import type { CSSProperties } from 'react';
import { ts } from '@/utils/tStatic';
import type { BookingFlow } from './useBookingFlow';

const day = (iso: string) => String(iso).slice(0, 10);

/**
 * The fixed dates of a service that sells seats (a trip, a class, a stay): pick one. Logic only: each theme gives the look
 * through `optionStyle` (called with whether the option is chosen) and `className`.
 */
export function DepartureList({ flow, className, optionStyle, mutedStyle }: {
  flow: BookingFlow;
  className?: string;
  optionStyle?: (on: boolean) => CSSProperties;
  mutedStyle?: CSSProperties;
}) {
  const { departures, departureId, pickDeparture } = flow;
  if (departures === null) return <p role="status" className="m-0 text-sm" style={mutedStyle}>{ts('bk.loading_dates', 'Loading dates…')}</p>;
  if (departures.length === 0) return <p role="status" className="m-0 text-sm" style={mutedStyle}>{ts('bk.no_dates', 'No dates are open for booking right now. Please check back soon.')}</p>;
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={ts('bk.pick_date', 'Choose a date')}>
      {departures.map((d) => {
        const on = departureId === d._id;
        const range = d.endDate && day(d.endDate) !== day(d.date) ? `${day(d.date)} → ${day(d.endDate)}` : day(d.date);
        const full = d.seatsLeft <= 0;
        return (
          <button
            key={d._id} type="button" role="radio" aria-checked={on} disabled={full} onClick={() => pickDeparture(d)}
            className={className ?? 'flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-4 py-2 text-start disabled:cursor-not-allowed disabled:opacity-50'}
            style={optionStyle?.(on)}
          >
            <span className="flex flex-col">
              <span className="text-sm font-medium"><bdi>{d.label || range}</bdi></span>
              <span className="text-xs opacity-70" dir="ltr">{d.label ? `${range} · ` : ''}{d.startTime}</span>
            </span>
            <span className="text-xs">{full ? ts('bk.full', 'Full') : ts('bk.seats_left', '{{n}} seats left', { n: d.seatsLeft })}</span>
          </button>
        );
      })}
    </div>
  );
}
