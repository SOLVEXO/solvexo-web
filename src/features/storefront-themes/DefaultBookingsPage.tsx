import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '@/api/errorMessage';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { TokenStorage } from '@/api/services/auth';
import {
  apiBookAppointment, apiCancelMyBooking, apiMyBookings, apiPublicBookableServices, apiPublicServiceSlots,
  type LocationType, type MyBooking, type PublicBookableService,
} from '@/api/services/bookings';

const LOCATION_LABEL: Record<LocationType, string> = { virtual: 'Online', in_person: 'At the store', customer_address: 'At your address' };
const todayIso = () => new Date().toISOString().slice(0, 10);
const money = (n: number, c: string) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(n); } catch { return `${c} ${n}`; } };

/**
 * Theme-neutral "Book an appointment" page (route key `bookings`, address `/book`). Every theme renders this one, inheriting
 * the page fonts and colours. A visitor picks a service, a day and a free time slot. The price is paid at the appointment or by card,
 * as the seller chose for that service.
 */
export function DefaultBookingsPage() {
  const { store } = useStorefront();
  const storeId = store.storeId;
  const signedIn = !!TokenStorage.getToken();
  const [services, setServices] = useState<PublicBookableService[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PublicBookableService | null>(null);
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<{ startTime: string; endTime: string }[] | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('virtual');
  const [address, setAddress] = useState({ addressLine1: '', city: '', phone: '' });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [mine, setMine] = useState<MyBooking[]>([]);

  useEffect(() => {
    let off = false;
    apiPublicBookableServices(storeId).then((r) => { if (!off) setServices(r); }).catch((e) => { if (!off) { setServices([]); setLoadError(errorMessage(e, 'Could not load the services')); } });
    return () => { off = true; };
  }, [storeId]);

  const loadMine = useCallback(() => {
    if (!signedIn) return;
    apiMyBookings(storeId).then(setMine).catch(() => undefined);
  }, [signedIn, storeId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loadMine only sets state after the request answers
  useEffect(() => { loadMine(); }, [loadMine]);

  useEffect(() => {
    if (!picked || !date) return;
    let off = false;
    apiPublicServiceSlots(storeId, picked._id, date)
      .then((r) => { if (!off) { setSlots(r); setSlotError(null); } })
      .catch((e) => { if (!off) { setSlots([]); setSlotError(errorMessage(e, 'Could not load the free times')); } });
    return () => { off = true; };
  }, [picked, date, storeId]);

  function choose(s: PublicBookableService) {
    setPicked(s); setSlots(null); setSlotError(null); setStartTime(''); setMessage(null);
    setLocationType(s.locationTypes[0] ?? 'virtual');
  }

  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (!picked || !startTime) return;
    if (locationType === 'customer_address' && !(address.addressLine1.trim() && address.city.trim() && address.phone.trim())) {
      setMessage({ ok: false, text: 'Please fill in your address, city and phone.' }); return;
    }
    setBusy(true); setMessage(null);
    try {
      await apiBookAppointment(storeId, {
        serviceId: picked._id, date, startTime, locationType,
        ...(locationType === 'customer_address' ? { serviceAddress: { addressLine1: address.addressLine1.trim(), city: address.city.trim(), phone: address.phone.trim() } } : {}),
        ...(note.trim() ? { buyerNote: note.trim() } : {}),
      });
      setMessage({ ok: true, text: picked.paymentMode === 'pay_later' ? `Booked for ${date} at ${startTime}. You pay at the appointment.` : `Booked and paid for ${date} at ${startTime}.` });
      setPicked(null); setStartTime(''); setSlots(null); setNote('');
      loadMine();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err, 'We could not book this time. Please pick another.') });
    } finally { setBusy(false); }
  }

  async function cancel(id: string) {
    try { await apiCancelMyBooking(storeId, id); setMessage({ ok: true, text: 'Your booking was cancelled.' }); loadMine(); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, 'Could not cancel this booking') }); }
  }

  const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
  const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="m-0 mb-2 text-2xl font-semibold">Book an appointment</h1>
      <p className="m-0 mb-6 text-sm opacity-70">Choose a service, a day and a free time.</p>

      {message && <p role={message.ok ? 'status' : 'alert'} className="mb-4 rounded-lg border px-4 py-3 text-sm" style={border}>{message.text}</p>}
      {loadError && <p role="alert" className="mb-4 text-sm">{loadError}</p>}
      {services === null && <p className="text-sm opacity-70">Loading…</p>}
      {services?.length === 0 && !loadError && <p className="text-sm opacity-70">There are no services to book right now.</p>}

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {services?.map((s) => (
          <li key={s._id} className="rounded-xl border p-4" style={border}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 font-medium"><bdi>{s.name}</bdi></p>
                <p className="m-0 mt-1 text-sm opacity-70">{s.durationMinutes} min · {money(s.price, s.currency)} · {s.locationTypes.map((l) => LOCATION_LABEL[l]).join(', ')}</p>
                {s.description && <p className="m-0 mt-2 text-sm opacity-80"><bdi>{s.description}</bdi></p>}
              </div>
              <button type="button" className={btn} style={border} onClick={() => choose(s)} aria-expanded={picked?._id === s._id}>{picked?._id === s._id ? 'Selected' : 'Choose'}</button>
            </div>

            {picked?._id === s._id && (
              <form onSubmit={book} className="mt-4 flex flex-col gap-3 border-t pt-4" style={border}>
                <label className="flex flex-col gap-1 text-sm">Day
                  <input type="date" min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                </label>
                <div>
                  <p className="m-0 mb-2 text-sm">Free times</p>
                  {slots === null && <p className="m-0 text-sm opacity-70">Loading…</p>}
                  {slotError && <p role="alert" className="m-0 text-sm">{slotError}</p>}
                  {slots?.length === 0 && !slotError && <p className="m-0 text-sm opacity-70">No free times on this day. Try another day.</p>}
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Free times">
                    {slots?.map((sl) => (
                      <button key={sl.startTime} type="button" role="radio" aria-checked={startTime === sl.startTime} onClick={() => setStartTime(sl.startTime)} className="rounded-lg border px-3 py-1.5 text-sm" style={{ ...border, ...(startTime === sl.startTime ? { borderColor: 'currentColor', fontWeight: 600 } : {}) }}>{sl.startTime}</button>
                    ))}
                  </div>
                </div>
                {s.locationTypes.length > 1 && (
                  <label className="flex flex-col gap-1 text-sm">Where
                    <select value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      {s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}
                    </select>
                  </label>
                )}
                {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 text-sm opacity-80"><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
                {locationType === 'customer_address' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input aria-label="Address" placeholder="Address" value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                    <input aria-label="City" placeholder="City" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                    <input aria-label="Phone" placeholder="Phone" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                  </div>
                )}
                <label className="flex flex-col gap-1 text-sm">Note (optional)
                  <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-lg border bg-transparent px-3 py-2" style={border} />
                </label>
                <p className="m-0 text-sm opacity-80">{s.paymentMode === 'pay_later' ? `You pay ${money(s.price, s.currency)} at the appointment.` : `You pay ${money(s.price, s.currency)} by card now.`}</p>
                {signedIn
                  ? <button type="submit" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy || !startTime}>{busy ? 'Booking…' : 'Book this time'}</button>
                  : <p className="m-0 text-sm"><Link to="/login">Sign in</Link> to book this time.</p>}
              </form>
            )}
          </li>
        ))}
      </ul>

      {signedIn && mine.length > 0 && (
        <section className="mt-10" aria-label="Your bookings">
          <h2 className="m-0 mb-3 text-lg font-semibold">Your bookings</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {mine.map((b) => (
              <li key={b._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm" style={border}>
                <span><bdi>{b.service?.name ?? 'Service'}</bdi> · {new Date(b.date).toLocaleDateString()} {b.startTime} · {b.status.replace(/_/g, ' ')}
                  {b.meetingLink && b.status === 'confirmed' && <> · <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow">Join call</a></>}
                </span>
                {['confirmed', 'pending_payment'].includes(b.status) && <button type="button" className={btn} style={border} onClick={() => void cancel(b._id)}>Cancel</button>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
