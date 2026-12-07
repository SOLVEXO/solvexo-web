import { useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiPublicServiceSlots } from '@/api/services/bookings';

const todayIso = () => new Date().toISOString().slice(0, 10);
const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };

interface Props {
  storeId: string;
  serviceId: string;
  /** Called every time the choice changes (null = nothing chosen yet). */
  onChange: (pick: { date: string; startTime: string } | null) => void;
}

/** Day + free-time chooser used to MOVE an existing appointment (customer page and seller dashboard). Inherits colours from its parent. */
export function ReschedulePicker({ storeId, serviceId, onChange }: Props) {
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<{ startTime: string; endTime: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [start, setStart] = useState('');

  useEffect(() => {
    if (!date) return;
    let off = false;
    apiPublicServiceSlots(storeId, serviceId, date)
      .then((r) => { if (!off) { setSlots(r); setError(null); } })
      .catch((e) => { if (!off) { setSlots([]); setError(errorMessage(e, 'Could not load the free times')); } });
    return () => { off = true; };
  }, [storeId, serviceId, date]);

  const pickDay = (d: string) => { setDate(d); setSlots(null); setStart(''); onChange(null); };
  const pickSlot = (t: string) => { setStart(t); onChange({ date, startTime: t }); };

  return (
    <div className="flex flex-col gap-3 text-sm">
      <label className="flex flex-col gap-1">New day
        <input type="date" min={todayIso()} value={date} onChange={(e) => pickDay(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
      </label>
      <div>
        <p className="m-0 mb-2">Free times</p>
        {slots === null && <p className="m-0 opacity-70">Loading…</p>}
        {error && <p role="alert" className="m-0">{error}</p>}
        {slots?.length === 0 && !error && <p className="m-0 opacity-70">No free times on this day. Try another day.</p>}
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Free times">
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
