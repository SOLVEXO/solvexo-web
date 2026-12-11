import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiPublicServiceDepartures, type ServiceDeparture } from '@/api/services/bookings';
import { money } from '@/features/storefront-themes/core/booking/bookingUi';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const day = (iso: string) => String(iso).slice(0, 10);

/** Other open dates of the same trip / class, to move a booking to. The server only accepts a date that costs the same. */
export function DepartureReschedulePicker({ storeId, serviceId, currentId, currency, onChange }: { storeId: string; serviceId: string; currentId: string; currency: string; onChange: (departureId: string | null) => void }) {
  const [dates, setDates] = useState<ServiceDeparture[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState('');
  useEffect(() => {
    let off = false;
    apiPublicServiceDepartures(storeId, serviceId).then((d) => { if (!off) setDates(d.filter((x) => x._id !== currentId)); }).catch((e) => { if (!off) setError(errorMessage(e, ts('bkx.err_dates', 'Could not load the dates.'))); });
    return () => { off = true; };
  }, [storeId, serviceId, currentId]);
  if (error) return <p role="alert" className="m-0 text-sm">{error}</p>;
  if (!dates) return <p role="status" className="m-0 text-sm opacity-70">{ts('bk.loading_dates', 'Loading dates…')}</p>;
  if (!dates.length) return <p role="status" className="m-0 text-sm opacity-70">{ts('bkx.no_other_dates', 'There are no other open dates right now.')}</p>;
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={ts('bkx.pick_new_date', 'Choose the new date')}>
      <p className="m-0 text-xs opacity-70">{ts('bkx.same_price_note', 'You can move to a date with the same price.')}</p>
      {dates.map((d) => {
        const full = d.seatsLeft <= 0; const on = picked === d._id;
        return (
          <button key={d._id} type="button" role="radio" aria-checked={on} disabled={full}
            onClick={() => { setPicked(d._id); onChange(d._id); }}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-start text-sm disabled:cursor-not-allowed disabled:opacity-50"
            style={{ ...border, ...(on ? { borderColor: 'currentColor', fontWeight: 600 } : {}) }}>
            <span><bdi>{d.label || day(d.date)}</bdi>{d.label ? <span className="opacity-70" dir="ltr"> · {day(d.date)}</span> : null} <span className="opacity-70" dir="ltr">{d.startTime}</span></span>
            <span className="text-xs">{full ? ts('bk.full', 'Full') : typeof d.price === 'number' ? money(d.price, currency) : ts('bk.seats_left', '{{n}} seats left', { n: d.seatsLeft })}</span>
          </button>
        );
      })}
    </div>
  );
}
