import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiGetServiceAvailabilityFull, apiSaveServiceAvailability,
  type AvailabilityConflict, type AvailabilityException, type BookableService, type ServiceAvailabilityData,
} from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Select } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Days off and special hours for one service (holidays, a half day, a lunch-free day). Weekly hours are kept exactly as saved.
 * Appointments that already sit on a closed day are listed afterwards: they are not changed, the seller moves or cancels them.
 */
export function ClosedDaysModal({ storeId, service, onClose, onSaved }: { storeId: string; service: BookableService; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const load = useKeyedLoad<ServiceAvailabilityData>(() => apiGetServiceAvailabilityFull(storeId, service._id), `closed:${service._id}`);
  const [draft, setDraft] = useState<AvailabilityException[] | null>(null);
  const [date, setDate] = useState(todayIso());
  const [type, setType] = useState<'closed' | 'custom'>('closed');
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('14:00');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [conflicts, setConflicts] = useState<AvailabilityConflict[] | null>(null);

  const list = draft ?? load.data?.exceptions ?? null;
  const upcoming = (list ?? []).filter((e) => e.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date));

  function add() {
    if (!list) return;
    if (!date) { setErr('Pick a date.'); return; }
    if (type === 'custom' && end <= start) { setErr('The end time must be after the start time.'); return; }
    setErr('');
    const next: AvailabilityException = type === 'closed' ? { date, type } : { date, type, customStart: start, customEnd: end };
    setDraft([...list.filter((e) => e.date !== date), next]); // one rule per day
  }

  async function save() {
    if (!load.data || !list) return;
    setBusy(true); setErr('');
    try {
      const found = await apiSaveServiceAvailability(storeId, service._id, { weeklyRules: load.data.weeklyRules, exceptions: list });
      toast.success('Days off saved');
      onSaved();
      if (found.length) setConflicts(found); else onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={`Days off: ${service.name}`} onClose={onClose} width={520}
      footer={conflicts
        ? <Button size="sm" onClick={onClose}>Done</Button>
        : <><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} disabled={!list || draft === null} onClick={() => void save()}>Save</Button></>}>
      {load.error ? <p role="alert" className="m-0 text-[13px] text-error">{load.error} <button className="underline" onClick={load.retry}>Retry</button></p> : !list ? <p className="m-0 text-[13px] text-slate">Loading…</p> : conflicts ? (
        <div className="flex flex-col gap-2 text-[13px]">
          <p role="alert" className="m-0 font-medium text-error">Saved, but some of these days already have appointments:</p>
          <ul className="m-0 list-disc pl-5">{conflicts.map((c) => <li key={c.date}>{c.date}: {c.count} appointment{c.count === 1 ? '' : 's'}</li>)}</ul>
          <p className="m-0 text-slate">They were not changed. Open the Bookings tab to move or cancel them (use "Change time").</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 text-[13px]">
          <p className="m-0 text-slate">On a day off nobody can book this service. "Special hours" replaces the normal weekly hours for that one day.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="flex flex-col gap-1 text-[12px]">Date
              <input type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-bone px-2" />
            </label>
            <label className="flex flex-col gap-1 text-[12px]">What
              <Select value={type} onChange={(e) => setType(e.target.value as 'closed' | 'custom')}>
                <option value="closed">Closed all day</option>
                <option value="custom">Special hours</option>
              </Select>
            </label>
            <Button size="sm" variant="outline" onClick={add}>Add</Button>
          </div>
          {type === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Special hours start" type="time" value={start} onChange={(e) => setStart(e.target.value)} className="h-9 rounded-lg border border-bone px-2" />
              <input aria-label="Special hours end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="h-9 rounded-lg border border-bone px-2" />
            </div>
          )}
          {err && <p role="alert" className="m-0 text-error">{err}</p>}
          {upcoming.length === 0
            ? <p className="m-0 text-slate">No days off added yet.</p>
            : (
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {upcoming.map((e) => (
                  <li key={e.date} className="flex items-center justify-between gap-2 rounded-lg border border-bone px-3 py-2">
                    <span><b>{e.date}</b> · {e.type === 'closed' ? 'Closed all day' : `Special hours ${e.customStart}-${e.customEnd}`}</span>
                    <Button size="xs" variant="outline" onClick={() => setDraft((list ?? []).filter((x) => x.date !== e.date))}>Remove</Button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}
    </Modal>
  );
}
