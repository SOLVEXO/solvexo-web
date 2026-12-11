import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { Badge, Button, Input } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { manifestCsv } from './manifestCsv';
import {
  apiCreateDeparture, apiDecideDeparture, apiDeleteDeparture, apiDepartureManifest, apiListDepartures, apiUpdateDeparture,
  type BookableService, type ServiceDeparture,
} from '@/api/services/bookings';

const day = (iso: string) => String(iso).slice(0, 10);
const when = (d: ServiceDeparture) => (d.endDate && day(d.endDate) !== day(d.date) ? `${day(d.date)} to ${day(d.endDate)}` : day(d.date));

/**
 * The fixed dates of a service that sells seats (a trip, a class, a multi-day stay).
 * The seats left are counted from the live bookings, so a cancelled booking frees its seats by itself.
 */
export function DeparturesModal({ storeId, service, onClose }: { storeId: string; service: BookableService; onClose: () => void }) {
  const toast = useToast();
  const { data, error, retry } = useKeyedLoad<ServiceDeparture[]>(() => apiListDepartures(storeId, service._id), `dep:${service._id}`);
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [seats, setSeats] = useState('10');
  const [cutoff, setCutoff] = useState('24');
  const [label, setLabel] = useState('');
  const [price, setPrice] = useState('');
  const [minSeats, setMinSeats] = useState('');
  const [decideHours, setDecideHours] = useState('72');
  const [guide, setGuide] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function add() {
    if (!date) { setErr('Choose the first day.'); return; }
    if (endDate && endDate < date) { setErr('The last day cannot be before the first day.'); return; }
    const capacity = Math.floor(Number(seats));
    if (!(capacity >= 1)) { setErr('Seats must be 1 or more.'); return; }
    const unitPrice = price.trim() === '' ? null : Number(price);
    if (unitPrice !== null && !(unitPrice >= 0)) { setErr('Price must be 0 or more, or empty to use the service price.'); return; }
    const min = minSeats.trim() === '' ? 0 : Math.floor(Number(minSeats));
    if (!(min >= 0) || min > capacity) { setErr('Minimum travellers must be 0 (always runs) up to the number of seats.'); return; }
    setBusy(true); setErr('');
    try {
      await apiCreateDeparture(storeId, service._id, { date, ...(endDate ? { endDate } : {}), startTime: time, capacity, cutoffHours: Math.max(0, Math.floor(Number(cutoff) || 0)), label: label.trim(), price: unitPrice, minSeats: min, decideHoursBefore: Math.max(1, Math.floor(Number(decideHours) || 72)), guide: guide.trim(), vehicle: vehicle.trim() });
      toast.success('Date added');
      setDate(''); setEndDate(''); setLabel('');
      retry();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  async function setStatus(d: ServiceDeparture, status: 'open' | 'closed' | 'cancelled') {
    try { await apiUpdateDeparture(storeId, service._id, d._id, { status }); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }
  async function decide(d: ServiceDeparture, action: 'confirm' | 'cancel') {
    try { await apiDecideDeparture(storeId, service._id, d._id, action); toast.success(action === 'confirm' ? 'Trip confirmed. Travellers are being told.' : 'Trip cancelled. Travellers are being told.'); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }
  async function downloadManifest(d: ServiceDeparture) {
    try {
      const m = await apiDepartureManifest(storeId, service._id, d._id);
      const url = URL.createObjectURL(new Blob([manifestCsv(m)], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = `travellers-${day(d.date)}.csv`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { toast.error(errorMessage(e)); }
  }
  async function remove(d: ServiceDeparture) {
    try { await apiDeleteDeparture(storeId, service._id, d._id); toast.success('Date deleted'); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  return (
    <Modal title={`Dates and seats: ${service.name}`} onClose={onClose} width={640} footer={<Button variant="outline" size="sm" onClick={onClose}>Close</Button>}>
      <div className="flex flex-col gap-3 text-[13px]">
        <p className="m-0 text-slate">Add the dates this service runs on. Customers pick a date and book seats. Add a last day for a trip or stay that lasts several days.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Input label="First day" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label="Last day (optional)" type="date" value={endDate} min={date || undefined} onChange={(e) => setEndDate(e.target.value)} />
          <Input label="Starts at" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <Input label="Seats" type="number" min={1} value={seats} onChange={(e) => setSeats(e.target.value)} />
          <Input label="Booking closes (hours before)" type="number" min={0} value={cutoff} onChange={(e) => setCutoff(e.target.value)} />
          <Input label="Price for this date (optional)" type="number" min={0} value={price} placeholder="Service price" onChange={(e) => setPrice(e.target.value)} />
          <Input label="Minimum travellers (0 = always runs)" type="number" min={0} value={minSeats} placeholder="0" onChange={(e) => setMinSeats(e.target.value)} />
          <Input label="Decide the trip (hours before)" type="number" min={1} value={decideHours} onChange={(e) => setDecideHours(e.target.value)} />
          <Input label="Guide (optional)" value={guide} maxLength={80} onChange={(e) => setGuide(e.target.value)} />
          <Input label="Vehicle (optional)" value={vehicle} maxLength={80} onChange={(e) => setVehicle(e.target.value)} />
          <Input label="Name (optional)" value={label} maxLength={80} placeholder="e.g. Eid special" onChange={(e) => setLabel(e.target.value)} />
        </div>
        {err && <p role="alert" className="m-0 text-[12px] text-red-600">{err}</p>}
        <div><Button size="sm" loading={busy} onClick={() => void add()}>Add date</Button></div>

        {error ? <p className="m-0 text-red-600">{error} <button type="button" className="underline" onClick={retry}>Try again</button></p> : null}
        {!error && data && data.length === 0 && <p className="m-0 text-slate">No dates yet. Customers cannot book until you add one.</p>}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {(data ?? []).map((d) => (
            <li key={d._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-bone p-2">
              <div className="flex flex-col">
                <span className="font-medium text-carbon">{when(d)} · {d.startTime}{d.label ? ` · ${d.label}` : ''}</span>
                <span className="text-[12px] text-slate">{d.seatsTaken ?? 0} of {d.capacity} seats booked · {d.seatsLeft} left{(d.minSeats ?? 0) > 0 ? ` · needs ${d.minSeats}` : ''}{d.guide ? ` · guide ${d.guide}` : ''}{typeof d.price === "number" ? ` · price ${d.price}` : ""}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(d.minSeats ?? 0) > 0 && d.runDecision === 'pending' && <Badge color="orange" size="sm">Waiting for travellers</Badge>}
                {d.runDecision === 'confirmed' && <Badge color="green" size="sm">Will run</Badge>}
                {d.status === 'closed' && <Badge color="orange" size="sm">Closed</Badge>}
                {d.status === 'cancelled' && <Badge color="red" size="sm">Cancelled</Badge>}
                {d.seatsLeft === 0 && d.status === 'open' && <Badge color="gray" size="sm">Full</Badge>}
                <Button size="xs" variant="outline" onClick={() => void downloadManifest(d)}>Traveller list</Button>
                {(d.minSeats ?? 0) > 0 && d.runDecision === 'pending' && d.status === 'open' && <Button size="xs" variant="outline" onClick={() => void decide(d, 'confirm')}>Confirm now</Button>}
                {(d.minSeats ?? 0) > 0 && d.runDecision === 'pending' && d.status === 'open' && <Button size="xs" variant="outline" onClick={() => void decide(d, 'cancel')}>Cancel trip</Button>}
                {d.status === 'open' && <Button size="xs" variant="outline" onClick={() => void setStatus(d, 'closed')}>Stop bookings</Button>}
                {d.status !== 'open' && <Button size="xs" variant="outline" onClick={() => void setStatus(d, 'open')}>Reopen</Button>}
                {d.status !== 'cancelled' && <Button size="xs" variant="outline" onClick={() => void setStatus(d, 'cancelled')}>Cancel date</Button>}
                <Button size="xs" variant="outline" onClick={() => void remove(d)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
