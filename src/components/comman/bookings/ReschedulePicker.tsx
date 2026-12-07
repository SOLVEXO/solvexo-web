import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiPublicServiceSlots, type PublicSlot } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

const todayIso = () => new Date().toISOString().slice(0, 10);
const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };

interface Props {
  storeId: string;
  serviceId: string;
  /** Which team member's times to show (empty = anyone). */
  providerId?: string;
  /** Use a different source of free times (the owner's list ignores the customer-side booking limits). */
  loadSlots?: (date: string, providerId?: string) => Promise<PublicSlot[]>;
  /** Called every time the choice changes (null = nothing chosen yet). */
  onChange: (pick: { date: string; startTime: string } | null) => void;
}

/** Day + free-time chooser used to MOVE an existing appointment (customer page and seller dashboard). Inherits colours from its parent. */
export function ReschedulePicker({ storeId, serviceId, providerId, loadSlots, onChange }: Props) {
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<{ startTime: string; endTime: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [start, setStart] = useState('');

  useEffect(() => {
    if (!date) return;
    let off = false;
    (loadSlots ? loadSlots(date, providerId) : apiPublicServiceSlots(storeId, serviceId, date, providerId))
      .then((r) => { if (!off) { setSlots(r); setError(null); } })
      .catch((e) => { if (!off) { setSlots([]); setError(errorMessage(e, ts('bkx.err_slots', 'Could not load the free times'))); } });
    return () => { off = true; };
  }, [storeId, serviceId, date, providerId, loadSlots]);

  const pickDay = (d: string) => { setDate(d); setSlots(null); setStart(''); onChange(null); };
  const pickSlot = (t: string) => { setStart(t); onChange({ date, startTime: t }); };

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1">{ts('bkx.new_day', 'New day')}
        <input type="date" min={todayIso()} value={date} onChange={(e) => pickDay(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
      </label>
      <div>
        <p className="m-0 mb-2">{ts('bkx.free_times', 'Free times')}</p>
        {slots === null && <p className="m-0 opacity-70">{ts('bkx.loading', 'Loading…')}</p>}
        {error && <p role="alert" className="m-0">{error}</p>}
        {slots?.length === 0 && !error && <p className="m-0 opacity-70">{ts('bkx.no_times', 'No free times on this day. Try another day.')}</p>}
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ts('bkx.free_times', 'Free times')}>
          {slots?.map((sl) => (
            <button key={sl.startTime} type="button" role="radio" aria-checked={start === sl.startTime} onClick={() => pickSlot(sl.startTime)}
              className="rounded-lg border px-3 py-1.5" style={{ ...border, ...(start === sl.startTime ? { borderColor: 'currentColor', fontWeight: 600 } : {}) }}>
              {sl.startTime}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
