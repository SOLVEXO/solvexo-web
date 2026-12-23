import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { errorMessage } from '@/api/errorMessage';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { TokenStorage, isGuestUser, startAndSaveGuestSession, apiSetGuestContact } from '@/api/services/auth';
import {
  apiBookAppointment, apiCancelMyBooking, apiMyBookings, apiPublicBookableServices, apiPublicServiceSlots, apiPublicServiceDepartures,
  apiPublicServiceDetail, apiQuoteBooking, apiPublicBookingSettings, apiJoinWaitlist, apiMyPackages, apiPurchasePackage, apiRescheduleMyBooking,
  type BookingQuote, type LocationType, type MyBooking, type MyPackage, type PublicBookableService, type PublicBookingSettings, type PublicProvider, type PublicSlot, type ServicePackage, type ServiceDeparture,
} from '@/api/services/bookings';
import { calendarEventOf } from '@/components/comman/bookings/ManageBookingPanel';
import type { CalendarEvent } from '@/utils/calendarLinks';
import { todayIso } from './bookingUi';
import { ts } from '@/utils/tStatic';
import { useJsonLd } from '../hooks/useJsonLd';
import { servicesJsonLd } from '../seo/jsonLd';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';

/**
 * The whole "book an appointment" flow without any design: services, free times, questions, add-ons, guest sign-in, packages,
 * waiting list, my bookings. Every theme draws its own page from this one object, so the rules (and what the server is asked)
 * can never differ between themes.
 */
export function useBookingFlow() {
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
  const [allServices, setServices] = useState<PublicBookableService[] | null>(null);
  const services = allServices ? allServices.filter((x) => x.bookingMode !== 'rental') : allServices;
  const rentals = (allServices ?? []).filter((x) => x.bookingMode === 'rental');
  // Structured data for search engines: the services and their prices (only on the real page, never inside the editor preview or an embed).
  useJsonLd('booking-services', allServices && allServices.length && !new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search).get('embed')
    ? servicesJsonLd({ storeName: (store as any)?.name ?? '', url: siteOrigin() + sitePathname(), origin: siteOrigin(), services: allServices.map((x) => ({ id: x._id, name: x.name, description: x.description, images: (x as any).images, price: x.price, currency: x.currency })) })
    : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PublicBookableService | null>(null);
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<PublicSlot[] | null>(null);
  // A service that sells seats on fixed dates: the dates the seller added (null = still loading) and the one the customer chose.
  const [departures, setDepartures] = useState<ServiceDeparture[] | null>(null);
  const [departureId, setDepartureId] = useState('');
  const [params, setParams] = useSearchParams();
  const manageToken = params.get('manage');
  // /book/<serviceId> (a link to one service) or the older /book?service=<id>
  const routeParams = useParams<{ serviceId?: string }>();
  const wantedService = routeParams.serviceId ?? params.get('service');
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
  // Answers about each person (name, age, passport...) when the service asks them: one { questionId: answer } object per person.
  const [people, setPeople] = useState<Record<string, string>[]>([]);
  const setPersonAnswer = (i: number, qid: string, v: string) => setPeople((prev) => { const next = [...prev]; while (next.length <= i) next.push({}); next[i] = { ...next[i], [qid]: v }; return next; });
  // Services with price options (Adult / Child ...): how many of each. An option nobody touched starts at its minimum, or 1 for the first one.
  const [optionQty, setOptionQtyState] = useState<Record<string, number>>({});
  const qtyOf = (s: PublicBookableService, o: { id?: string; min: number }): number => {
    const id = o.id ?? '';
    if (id in optionQty) return optionQty[id];
    if (o.min > 0) return o.min;
    return s.priceOptions?.[0]?.id === id ? 1 : 0;
  };
  const setOptionQty = (s: PublicBookableService, id: string, n: number) => {
    const o = s.priceOptions?.find((x) => x.id === id);
    if (!o) return;
    setOptionQtyState((q) => ({ ...q, [id]: Math.min(o.max, Math.max(o.min, Math.floor(n) || 0)) }));
  };
  const peopleFor = (s: PublicBookableService): number => (s.priceOptions?.length ? (s.priceOptions ?? []).reduce((n, o) => n + qtyOf(s, o), 0) : Math.max(1, party));
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [agentCode, setAgentCode] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [repeatEvery, setRepeatEvery] = useState<'week' | 'biweek' | 'month'>('week');
  const [roomQty, setRoomQtyState] = useState<Record<string, number>>({});
  const setRoomQty = (id: string, n: number) => setRoomQtyState((q) => ({ ...q, [id]: Math.min(20, Math.max(0, Math.floor(n) || 0)) }));
  const roomsFor = (s: PublicBookableService | null) => (s?.roomTypes ?? []).map((r) => ({ id: r.id ?? '', qty: roomQty[r.id ?? ''] ?? 0 })).filter((r) => r.qty > 0);
  const [repeatWeeks, setRepeatWeeks] = useState(0);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [waitMsg, setWaitMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [mine, setMine] = useState<MyBooking[]>([]);
  // The seller's own rules: may a visitor book without an account, which details are asked. Unknown until loaded = not allowed.
  const [rules, setRules] = useState<PublicBookingSettings | null>(null);
  useEffect(() => {
    let off = false;
    apiPublicBookingSettings(storeId).then((r) => { if (!off) setRules(r); }).catch(() => { if (!off) setRules({ allowGuest: false, fields: { name: 'required', phone: 'optional', email: 'required', note: 'optional' }, closedDays: [] }); });
    return () => { off = true; };
  }, [storeId]);
  const guestOk = (s: PublicBookableService) => !!rules?.allowGuest && s.paymentMode === 'pay_later';
  /** Must this person sign in before booking this service? (a guest session counts as not signed in) */
  const mustSignIn = (s: PublicBookableService) => (guest || !signedIn) && !guestOk(s);
  /** Show the name / email boxes for a visitor with no account. */
  const showGuestForm = (s: PublicBookableService) => !signedIn && guestOk(s);
  /** The phone box moves into the guest details (and out of the optional "for reminders" spot) when the seller requires it. */
  const guestPhoneRequired = (s: PublicBookableService) => showGuestForm(s) && rules?.fields.phone === 'required';
  const guestNameRule = rules?.fields.name ?? 'required';

  useEffect(() => {
    let off = false;
    apiPublicBookableServices(storeId).then((r) => { if (!off) setServices(r); }).catch((e) => { if (!off) { setServices([]); setLoadError(errorMessage(e, ts('bkx.err_services', 'Could not load the services'))); } });
    return () => { off = true; };
  }, [storeId]);

  // A link from the home page ("Book now" on one service) opens that service straight away.
  useEffect(() => {
    if (!wantedService || !services || picked) return;
    const s = services.find((x) => x._id === wantedService);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once, when the services arrive
    if (s) choose(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedService, services]);

  const loadMine = useCallback(() => {
    if (!signedIn) return;
    apiMyBookings(storeId).then(setMine).catch(() => undefined);
    if (!isGuestUser()) apiMyPackages(storeId).then(setMyPkgs).catch(() => undefined);
  }, [signedIn, storeId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loadMine only sets state after the request answers
  useEffect(() => { loadMine(); }, [loadMine]);

  useEffect(() => {
    if (!picked || !date || picked.bookingMode === 'departures') return;
    let off = false;
    apiPublicServiceSlots(storeId, picked._id, date, providerId || undefined)
      .then((r) => { if (!off) { setSlots(r); setSlotError(null); } })
      .catch((e) => { if (!off) { setSlots([]); setSlotError(errorMessage(e, ts('bkx.err_slots', 'Could not load the free times'))); } });
    return () => { off = true; };
  }, [picked, date, storeId, providerId]);

  useEffect(() => {
    if (!picked || picked.bookingMode !== 'departures') return;
    let off = false;
    apiPublicServiceDepartures(storeId, picked._id)
      .then((r) => { if (!off) setDepartures(r); })
      .catch((e) => { if (!off) { setDepartures([]); setSlotError(errorMessage(e, ts('bkx.err_dates', 'Could not load the dates'))); } });
    return () => { off = true; };
  }, [picked, storeId]);

  /** Choosing a fixed date also sets the day and time the rest of the flow works with. */
  function pickDeparture(d: ServiceDeparture) {
    setDepartureId(d._id); setDate(String(d.date).slice(0, 10)); setStartTime(d.startTime); setMessage(null);
  }

  function choose(s: PublicBookableService) {
    setDepartures(null); setDepartureId('');
    setPicked(s); setSlots(null); setSlotError(null); setStartTime(''); setMessage(null);
    setLocationType(s.locationTypes[0] ?? 'virtual');
    setUsePkg(''); setPkgs([]); setProviders([]); setProviderId(''); setBooked(null);
    setAnswers({}); setAccept(false); setParty(1); setAddonIds([]); setRepeatWeeks(0); setExtraIds([]); setWaitMsg('');
    apiPublicServiceDetail(storeId, s._id).then((d) => { setPkgs((d.packages ?? []).filter((p) => p.status === 'active')); setProviders(d.providers ?? []); }).catch(() => undefined);
  }

  async function buyPackage(p: ServicePackage) {
    setBusy(true); setMessage(null);
    try {
      await apiPurchasePackage(storeId, p._id);
      setMessage({ ok: true, text: p.paysLater ? ts('bkx.pkg_reserved', 'Package "{{name}}" reserved. Pay the store, and it is unlocked as soon as they confirm your payment.', { name: p.name }) : ts('bkx.pkg_bought', 'Package "{{name}}" bought. Pick a time below and tick "Use a session from my package".', { name: p.name }) });
      loadMine();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, ts('bkx.err_purchase', 'We could not complete this purchase.')) }); }
    finally { setBusy(false); }
  }

  async function doMove(b: MyBooking) {
    if (!movePick) return;
    try {
      await apiRescheduleMyBooking(storeId, b._id, movePick);
      setMessage({ ok: true, text: ts('bkx.moved', 'Your appointment moved to {{date}} at {{time}}.', { date: movePick.date, time: movePick.startTime }) });
      setMoving(null); setMovePick(null); loadMine();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, ts('bkx.err_move', 'Could not move this appointment.')) }); }
  }

  async function joinWaitlist() {
    if (!picked) return;
    if (!signedIn && !/^\S+@\S+\.\S+$/.test(guestForm.email.trim())) { setWaitMsg(ts('bkx.wait_email', 'Enter your email above first so we can tell you.')); return; }
    try {
      if (!signedIn) {
        await startAndSaveGuestSession(storeId);
        await apiSetGuestContact({ email: guestForm.email.trim(), name: guestForm.name.trim() || undefined });
        setSignedIn(true);
      }
      await apiJoinWaitlist(storeId, { serviceId: picked._id, date, ...(providerId ? { providerId } : {}) });
      setWaitMsg(ts('bkx.wait_done', 'Done. We will email you if a time opens on this day.'));
    } catch (err) { setWaitMsg(errorMessage(err, ts('bkx.err_wait', 'Could not add you to the waiting list.'))); }
  }

  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (!picked || !startTime) return;
    const missing = (picked.questions ?? []).find((q) => q.required && !(answers[q.id ?? ''] ?? '').trim());
    if (missing) { setMessage({ ok: false, text: ts('bkx.answer_q', 'Please answer: {{label}}', { label: missing.label }) }); return; }
    for (let i = 0; i < (picked.personQuestions?.length ? peopleFor(picked) : 0); i++) {
      const gap = (picked.personQuestions ?? []).find((q) => q.required && !(people[i]?.[q.id ?? ''] ?? '').trim());
      if (gap) { setMessage({ ok: false, text: ts('bkx.answer_person', 'Person {{n}}: please answer {{label}}', { n: i + 1, label: gap.label }) }); return; }
    }
    if (picked.cancellationPolicy && !accept) { setMessage({ ok: false, text: ts('bkx.accept_policy', 'Please accept the cancellation policy to book.') }); return; }
    if (locationType === 'customer_address' && !(address.addressLine1.trim() && address.city.trim() && address.phone.trim())) {
      setMessage({ ok: false, text: ts('bkx.fill_address', 'Please fill in your address, city and phone.') }); return;
    }
    if (mustSignIn(picked)) {
      setMessage({ ok: false, text: picked.paymentMode !== 'pay_later' ? ts('bkx.sign_in_card', 'Please sign in to pay by card.') : ts('bkx.sign_in_to_book', 'Please sign in to book.') });
      return;
    }
    if (!signedIn) {
      if (guestNameRule === 'required' && !guestForm.name.trim()) { setMessage({ ok: false, text: ts('bkx.need_name', 'Please enter your name.') }); return; }
      if (!/^\S+@\S+\.\S+$/.test(guestForm.email.trim())) { setMessage({ ok: false, text: ts('bkx.valid_email', 'Enter a valid email so we can send your confirmation.') }); return; }
      if (rules?.fields.phone === 'required' && !phone.trim()) { setMessage({ ok: false, text: ts('bkx.need_phone', 'Please enter your phone number.') }); return; }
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
        ...(picked.bookingMode === 'departures' ? { departureId } : {}),
        ...(usePkg ? { packagePurchaseId: usePkg } : {}),
        ...(providerId ? { providerId } : {}),
        ...(locationType === 'customer_address' ? { serviceAddress: { addressLine1: address.addressLine1.trim(), city: address.city.trim(), phone: address.phone.trim() } } : {}),
        ...(note.trim() ? { buyerNote: note.trim() } : {}),
        ...(Object.keys(answers).length ? { answers } : {}),
        ...(picked.cancellationPolicy ? { acceptPolicy: accept } : {}),
        ...(picked.priceOptions?.length ? { options: picked.priceOptions.map((o) => ({ id: o.id ?? '', qty: qtyOf(picked, o) })) } : party > 1 ? { partySize: party } : {}),
        ...(picked.personQuestions?.length ? { people: Array.from({ length: peopleFor(picked) }, (_, i) => people[i] ?? {}) } : {}),
        ...(addonIds.length ? { addonIds } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        ...(agentCode.trim() ? { agentCode: agentCode.trim() } : {}),
        ...(couponCode.trim() && !usePkg ? { couponCode: couponCode.trim() } : {}),
        ...(picked.roomTypes?.length && !usePkg ? { rooms: roomsFor(picked) } : {}),
        ...(repeatWeeks > 1 && picked.paymentMode === 'pay_later' ? { repeatWeeks, repeatEvery } : {}),
        ...(extraIds.length && picked.paymentMode === 'pay_later' && !usePkg && peopleFor(picked) === 1 ? { extraServiceIds: extraIds } : {}),
      });
      // A booking that waits for an advance: open its own page (the same one the e-mail links to) where the customer sees what to send and uploads the receipt.
      if (res?.data?.awaitingAdvance && res.data.manageToken) {
        setPicked(null); setStartTime(''); setSlots(null); setNote(''); setDepartures(null); setDepartureId('');
        setMessage({ ok: true, text: ts('bkp.held', 'Your time is held. Send the advance below and upload the receipt to confirm it.') });
        loadMine();
        setParams((prev) => { const n = new URLSearchParams(prev); n.set('manage', res.data.manageToken as string); n.delete('service'); return n; });
        return;
      }
      setMessage({ ok: true, text: usePkg ? ts('bkx.booked_pkg', 'Booked for {{date}} at {{time}} using your package.', { date, time: startTime }) : picked.paymentMode === 'pay_later' ? ts('bkx.booked_later', 'Booked for {{date}} at {{time}}. You pay at the appointment.', { date, time: startTime }) : ts('bkx.booked_paid', 'Booked and paid for {{date}} at {{time}}.', { date, time: startTime }) });
      const endTime = slots?.find((sl) => sl.startTime === startTime)?.endTime ?? startTime;
      const who = providerId ? providers.find((p) => p._id === providerId)?.name : undefined;
      setBooked({ id: `${picked._id}-${date}-${startTime}`, event: calendarEventOf({ serviceName: picked.name + (who ? ` ${ts('bkx.with_inline', 'with {{name}}', { name: who })}` : ''), storeName: store.name, date, startTime, endTime, timeZone: picked.timeZone, locationType }) });
      setPicked(null); setStartTime(''); setSlots(null); setNote(''); setDepartures(null); setDepartureId('');
      if (res?.data?.repeats?.skipped?.length) setMessage((m) => ({ ok: true, text: `${m?.text ?? ''} ${ts('bkx.repeat_skipped', 'These repeat weeks were not free and were skipped: {{weeks}}.', { weeks: res.data.repeats?.skipped.join(', ') })}` }));
      if (res?.data?.extras?.booked?.length) setMessage((m) => ({ ok: true, text: `${m?.text ?? ''} ${ts('bkx.extra_booked', 'Also booked right after: {{names}}.', { names: res.data.extras?.booked.join(', ') })}` }));
      if (res?.data?.extras?.skipped?.length) setMessage((m) => ({ ok: true, text: `${m?.text ?? ''} ${ts('bkx.extra_skipped', 'Could not add (no free time right after): {{names}}.', { names: res.data.extras?.skipped.join(', ') })}` }));
      loadMine();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err, ts('bkx.err_book', 'We could not book this time. Please pick another.')) });
    } finally { setBusy(false); }
  }

  async function cancel(id: string) {
    try { await apiCancelMyBooking(storeId, id); setMessage({ ok: true, text: ts('bkx.cancelled_booking', 'Your booking was cancelled.') }); loadMine(); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, ts('bkx.err_cancel', 'Could not cancel this booking')) }); }
  }

  // The exact price from the server (weekend / season / evening / last-minute rules, a trip date's own price) for the choice on screen.
  const [quote, setQuote] = useState<{ key: string; data: BookingQuote } | null>(null);
  const quoteKey = picked && !usePkg && (picked.bookingMode === 'departures' ? departureId : date && startTime)
    ? JSON.stringify([picked._id, picked.bookingMode === 'departures' ? departureId : date, picked.bookingMode === 'departures' ? '' : startTime, party, addonIds, picked.priceOptions?.map((o) => [o.id, qtyOf(picked, o)]), roomsFor(picked), couponCode.trim()])
    : '';
  useEffect(() => {
    if (!quoteKey || !picked) return undefined;
    let live = true;
    const t = setTimeout(() => {
      apiQuoteBooking(storeId, picked._id, {
        ...(picked.bookingMode === 'departures' ? { departureId } : { date, startTime }),
        partySize: party, addonIds,
        ...(picked.priceOptions?.length ? { options: picked.priceOptions.map((o) => ({ id: o.id ?? '', qty: qtyOf(picked, o) })) } : {}),
        ...(picked.roomTypes?.length ? { rooms: roomsFor(picked) } : {}),
        ...(couponCode.trim() ? { couponCode: couponCode.trim() } : {}),
      }).then((data) => { if (live) setQuote({ key: quoteKey, data }); }).catch(() => { if (live) setQuote(null); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // qtyOf/picked are rebuilt each render: the key already captures everything the request depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, storeId]);
  const liveQuote = quote && quote.key === quoteKey && picked ? quote.data : null;

  const totalFor = (s: PublicBookableService) => {
    if (liveQuote && picked && s._id === picked._id) return liveQuote.total;
    const extras = (s.addons ?? []).filter((a) => addonIds.includes(a.id ?? '')).reduce((n, a) => n + a.price, 0);
    if (s.priceOptions?.length) return s.priceOptions.reduce((n, o) => n + o.price * qtyOf(s, o), 0) + extras * peopleFor(s);
    return (s.price + extras) * Math.max(1, party);
  };

  return { quote: liveQuote, departures, departureId, pickDeparture, people, setPersonAnswer, qtyOf, setOptionQty, peopleFor, rules, guestOk, mustSignIn, showGuestForm, guestPhoneRequired, guestNameRule, storeId, store, rentals, signedIn, guest, guestForm, setGuestForm, pkgs, myPkgs, usePkg, setUsePkg, moving, setMoving, movePick, setMovePick, services, loadError, picked, date, setDate, slots, setSlots, manageToken, providers, providerId, setProviderId, booked, slotError, startTime, setStartTime, locationType, setLocationType, address, setAddress, note, setNote, answers, setAnswers, accept, setAccept, party, setParty, addonIds, setAddonIds, phone, setPhone, agentCode, setAgentCode, couponCode, setCouponCode, repeatEvery, setRepeatEvery, roomQty, setRoomQty, repeatWeeks, setRepeatWeeks, extraIds, setExtraIds, waitMsg, busy, message, mine, choose, buyPackage, doMove, joinWaitlist, book, cancel, totalFor };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
