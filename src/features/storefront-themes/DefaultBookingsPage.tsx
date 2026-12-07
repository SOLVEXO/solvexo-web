import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { errorMessage } from '@/api/errorMessage';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { TokenStorage, isGuestUser, startAndSaveGuestSession, apiSetGuestContact } from '@/api/services/auth';
import {
  apiBookAppointment, apiCancelMyBooking, apiMyBookings, apiPublicBookableServices, apiPublicServiceSlots,
  apiPublicServiceDetail, apiJoinWaitlist, apiMyPackages, apiPurchasePackage, apiRescheduleMyBooking,
  type LocationType, type MyBooking, type MyPackage, type PublicBookableService, type PublicProvider, type PublicSlot, type ServicePackage,
} from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { AddToCalendar, ManageBookingPanel, calendarEventOf } from '@/components/comman/bookings/ManageBookingPanel';
import type { CalendarEvent } from '@/utils/calendarLinks';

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
  const [signedIn, setSignedIn] = useState(!!TokenStorage.getToken());
  const guest = signedIn && isGuestUser();
  const [guestForm, setGuestForm] = useState({ name: '', email: '' });
  const [pkgs, setPkgs] = useState<ServicePackage[]>([]);
  const [myPkgs, setMyPkgs] = useState<MyPackage[]>([]);
  const [usePkg, setUsePkg] = useState('');
  const [moving, setMoving] = useState<MyBooking | null>(null);
  const [movePick, setMovePick] = useState<{ date: string; startTime: string } | null>(null);
  const [services, setServices] = useState<PublicBookableService[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PublicBookableService | null>(null);
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<PublicSlot[] | null>(null);
  const [params] = useSearchParams();
  const manageToken = params.get('manage');
  const [providers, setProviders] = useState<PublicProvider[]>([]);
  const [providerId, setProviderId] = useState('');
  const [booked, setBooked] = useState<{ id: string; event: CalendarEvent } | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('virtual');
  const [address, setAddress] = useState({ addressLine1: '', city: '', phone: '' });
  const [note, setNote] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [accept, setAccept] = useState(false);
  const [party, setParty] = useState(1);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [waitMsg, setWaitMsg] = useState('');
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
    if (!isGuestUser()) apiMyPackages(storeId).then(setMyPkgs).catch(() => undefined);
  }, [signedIn, storeId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loadMine only sets state after the request answers
  useEffect(() => { loadMine(); }, [loadMine]);

  useEffect(() => {
    if (!picked || !date) return;
    let off = false;
    apiPublicServiceSlots(storeId, picked._id, date, providerId || undefined)
      .then((r) => { if (!off) { setSlots(r); setSlotError(null); } })
      .catch((e) => { if (!off) { setSlots([]); setSlotError(errorMessage(e, 'Could not load the free times')); } });
    return () => { off = true; };
  }, [picked, date, storeId, providerId]);

  function choose(s: PublicBookableService) {
    setPicked(s); setSlots(null); setSlotError(null); setStartTime(''); setMessage(null);
    setLocationType(s.locationTypes[0] ?? 'virtual');
    setUsePkg(''); setPkgs([]); setProviders([]); setProviderId(''); setBooked(null);
    setAnswers({}); setAccept(false); setParty(1); setAddonIds([]); setRepeatWeeks(0); setWaitMsg('');
    apiPublicServiceDetail(storeId, s._id).then((d) => { setPkgs((d.packages ?? []).filter((p) => p.status === 'active')); setProviders(d.providers ?? []); }).catch(() => undefined);
  }

  async function buyPackage(p: ServicePackage) {
    setBusy(true); setMessage(null);
    try {
      await apiPurchasePackage(storeId, p._id);
      setMessage({ ok: true, text: `Package "${p.name}" bought. Pick a time below and tick "Use a session from my package".` });
      loadMine();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, 'We could not complete this purchase.') }); }
    finally { setBusy(false); }
  }

  async function doMove(b: MyBooking) {
    if (!movePick) return;
    try {
      await apiRescheduleMyBooking(storeId, b._id, movePick);
      setMessage({ ok: true, text: `Your appointment moved to ${movePick.date} at ${movePick.startTime}.` });
      setMoving(null); setMovePick(null); loadMine();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, 'Could not move this appointment.') }); }
  }

  async function joinWaitlist() {
    if (!picked) return;
    if (!signedIn && !/^\S+@\S+\.\S+$/.test(guestForm.email.trim())) { setWaitMsg('Enter your email above first so we can tell you.'); return; }
    try {
      if (!signedIn) {
        await startAndSaveGuestSession(storeId);
        await apiSetGuestContact({ email: guestForm.email.trim(), name: guestForm.name.trim() || undefined });
        setSignedIn(true);
      }
      await apiJoinWaitlist(storeId, { serviceId: picked._id, date, ...(providerId ? { providerId } : {}) });
      setWaitMsg('Done. We will email you if a time opens on this day.');
    } catch (err) { setWaitMsg(errorMessage(err, 'Could not add you to the waiting list.')); }
  }

  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (!picked || !startTime) return;
    const missing = (picked.questions ?? []).find((q) => q.required && !(answers[q.id ?? ''] ?? '').trim());
    if (missing) { setMessage({ ok: false, text: `Please answer: ${missing.label}` }); return; }
    if (picked.cancellationPolicy && !accept) { setMessage({ ok: false, text: 'Please accept the cancellation policy to book.' }); return; }
    if (locationType === 'customer_address' && !(address.addressLine1.trim() && address.city.trim() && address.phone.trim())) {
      setMessage({ ok: false, text: 'Please fill in your address, city and phone.' }); return;
    }
    if (!signedIn) {
      if (picked.paymentMode !== 'pay_later') { setMessage({ ok: false, text: 'Please sign in to pay by card.' }); return; }
      if (!/^\S+@\S+\.\S+$/.test(guestForm.email.trim())) { setMessage({ ok: false, text: 'Enter a valid email so we can send your confirmation.' }); return; }
    }
    setBusy(true); setMessage(null);
    try {
      if (!signedIn) {
        await startAndSaveGuestSession(storeId);
        await apiSetGuestContact({ email: guestForm.email.trim(), name: guestForm.name.trim() || undefined });
        setSignedIn(true);
      }
      const res = await apiBookAppointment(storeId, {
        serviceId: picked._id, date, startTime, locationType,
        ...(usePkg ? { packagePurchaseId: usePkg } : {}),
        ...(providerId ? { providerId } : {}),
        ...(locationType === 'customer_address' ? { serviceAddress: { addressLine1: address.addressLine1.trim(), city: address.city.trim(), phone: address.phone.trim() } } : {}),
        ...(note.trim() ? { buyerNote: note.trim() } : {}),
        ...(Object.keys(answers).length ? { answers } : {}),
        ...(picked.cancellationPolicy ? { acceptPolicy: accept } : {}),
        ...(party > 1 ? { partySize: party } : {}),
        ...(addonIds.length ? { addonIds } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(repeatWeeks > 1 && picked.paymentMode === 'pay_later' ? { repeatWeeks } : {}),
      });
      setMessage({ ok: true, text: usePkg ? `Booked for ${date} at ${startTime} using your package.` : picked.paymentMode === 'pay_later' ? `Booked for ${date} at ${startTime}. You pay at the appointment.` : `Booked and paid for ${date} at ${startTime}.` });
      const endTime = slots?.find((sl) => sl.startTime === startTime)?.endTime ?? startTime;
      const who = providerId ? providers.find((p) => p._id === providerId)?.name : undefined;
      setBooked({ id: `${picked._id}-${date}-${startTime}`, event: calendarEventOf({ serviceName: picked.name + (who ? ` with ${who}` : ''), storeName: store.name, date, startTime, endTime, timeZone: picked.timeZone, locationType }) });
      setPicked(null); setStartTime(''); setSlots(null); setNote('');
      if (res?.data?.repeats?.skipped?.length) setMessage((m) => ({ ok: true, text: `${m?.text ?? ''} These repeat weeks were not free and were skipped: ${res.data.repeats?.skipped.join(', ')}.` }));
      loadMine();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err, 'We could not book this time. Please pick another.') });
    } finally { setBusy(false); }
  }

  async function cancel(id: string) {
    try { await apiCancelMyBooking(storeId, id); setMessage({ ok: true, text: 'Your booking was cancelled.' }); loadMine(); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, 'Could not cancel this booking') }); }
  }

  const totalFor = (s: PublicBookableService) => (s.price + (s.addons ?? []).filter((a) => addonIds.includes(a.id ?? '')).reduce((n, a) => n + a.price, 0)) * Math.max(1, party);
  const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
  const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="m-0 mb-2 text-2xl font-semibold">Book an appointment</h1>
      <p className="m-0 mb-6 text-sm opacity-70">Choose a service, a day and a free time.</p>

      {manageToken && <ManageBookingPanel token={manageToken} />}
      {message && <p role={message.ok ? 'status' : 'alert'} className="mb-4 rounded-lg border px-4 py-3 text-sm" style={border}>{message.text}</p>}
      {booked && <div className="mb-4 flex flex-col gap-2 text-sm"><span>Add it to your calendar:</span><AddToCalendar event={booked.event} uid={booked.id} /></div>}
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
                {providers.length > 0 && (
                  <label className="flex flex-col gap-1 text-sm">With
                    <select value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value="">Anyone who is free</option>
                      {providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </select>
                  </label>
                )}
                <label className="flex flex-col gap-1 text-sm">Day
                  <input type="date" min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                </label>
                <div>
                  <p className="m-0 mb-2 text-sm">Free times</p>
                  {slots === null && <p className="m-0 text-sm opacity-70">Loading…</p>}
                  {slotError && <p role="alert" className="m-0 text-sm">{slotError}</p>}
                  {slots?.length === 0 && !slotError && (
                    <div className="flex flex-col items-start gap-2">
                      <p className="m-0 text-sm opacity-70">No free times on this day. Try another day, or ask us to tell you when one opens.</p>
                      <button type="button" className={btn} style={border} onClick={() => void joinWaitlist()}>Notify me if a time opens</button>
                      {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                    </div>
                  )}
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
                {(s.maxPartySize ?? 1) > 1 && (
                  <label className="flex flex-col gap-1 text-sm">How many people (up to {s.maxPartySize})
                    <input type="number" min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                  </label>
                )}
                {(s.addons?.length ?? 0) > 0 && (
                  <fieldset className="flex flex-col gap-1 text-sm">
                    <legend className="mb-1">Extras</legend>
                    {s.addons?.map((a) => (
                      <label key={a.id} className="flex items-center gap-2"><input type="checkbox" checked={addonIds.includes(a.id ?? '')} onChange={() => setAddonIds(addonIds.includes(a.id ?? '') ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id ?? ''])} /> <bdi>{a.name}</bdi> (+{money(a.price, s.currency)})</label>
                    ))}
                  </fieldset>
                )}
                {s.questions?.map((q) => (
                  <label key={q.id} className="flex flex-col gap-1 text-sm"><bdi>{q.label}{q.required ? ' *' : ''}</bdi>
                    {q.type === 'longtext' ? <textarea rows={2} value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="rounded-lg border bg-transparent px-3 py-2" style={border} />
                      : q.type === 'choice' ? <select value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">Choose…</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                      : q.type === 'yesno' ? <select value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">Choose…</option><option value="Yes">Yes</option><option value="No">No</option></select>
                      : <input value={answers[q.id ?? ''] ?? ''} maxLength={300} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border} />}
                  </label>
                ))}
                <label className="flex flex-col gap-1 text-sm">Phone (optional, for reminders)
                  <input type="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                </label>
                {s.paymentMode === 'pay_later' && !usePkg && (
                  <label className="flex flex-col gap-1 text-sm">Repeat
                    <select value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value={0}>Just this once</option>
                      {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>Same time every week for {n} weeks</option>)}
                    </select>
                  </label>
                )}
                <label className="flex flex-col gap-1 text-sm">Note (optional)
                  <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-lg border bg-transparent px-3 py-2" style={border} />
                </label>
                {!guest && signedIn && myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active').length > 0 && (
                  <label className="flex flex-col gap-1 text-sm">Pay with a package
                    <select value={usePkg} onChange={(e) => setUsePkg(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value="">No, pay normally</option>
                      {myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active').map((p) => <option key={p._id} value={p._id}>Use a session ({p.sessionsRemaining} left)</option>)}
                    </select>
                  </label>
                )}
                {!signedIn && s.paymentMode === 'pay_later' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input aria-label="Your name" placeholder="Your name" value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                    <input aria-label="Your email" type="email" placeholder="Your email" value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                  </div>
                )}
                {s.cancellationPolicy && (
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} /> <span>I accept the cancellation policy: <bdi>{s.cancellationPolicy}</bdi></span></label>
                )}
                <p className="m-0 text-sm opacity-80">{usePkg ? 'This uses one session from your package. Nothing more to pay.' : s.paymentMode === 'pay_later' ? `You pay ${money(totalFor(s), s.currency)} at the appointment.` : `You pay ${money(totalFor(s), s.currency)}${(s.depositPercent ?? 0) > 0 ? ` (a ${s.depositPercent}% deposit now, the rest at the appointment)` : ' by card now'}.`}</p>
                {(guest || !signedIn) && s.paymentMode !== 'pay_later'
                  ? <p className="m-0 text-sm"><Link to="/login">Sign in</Link> to pay by card and book this time.</p>
                  : <button type="submit" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy || !startTime}>{busy ? 'Booking…' : 'Book this time'}</button>}
                {pkgs.length > 0 && (
                  <div className="mt-2 border-t pt-3" style={border}>
                    <p className="m-0 mb-2 text-sm font-medium">Save with a package</p>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {pkgs.map((p) => (
                        <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span><bdi>{p.name}</bdi> · {p.sessionsCount} sessions · {money(p.price, p.currency)} · valid {p.validityDays} days</span>
                          {signedIn && !guest
                            ? <button type="button" className={btn} style={border} disabled={busy} onClick={() => void buyPackage(p)}>Buy by card</button>
                            : <Link to="/login">Sign in to buy</Link>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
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
                {['confirmed', 'pending_payment'].includes(b.status) && (
                  <span className="flex gap-2">
                    {b.serviceId && <button type="button" className={btn} style={border} onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>Change time</button>}
                    <button type="button" className={btn} style={border} onClick={() => void cancel(b._id)}>Cancel</button>
                  </span>
                )}
                {moving?._id === b._id && b.serviceId && (
                  <div className="w-full border-t pt-3" style={border}>
                    <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                    <button type="button" className={btn + ' mt-3'} style={{ ...border, borderColor: 'currentColor' }} disabled={!movePick} onClick={() => void doMove(b)}>Move my appointment</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
