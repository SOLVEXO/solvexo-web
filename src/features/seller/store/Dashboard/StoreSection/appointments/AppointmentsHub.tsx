import { inStoreZone } from '@/utils/storeTimeZone';
import { useCallback, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiArchiveBookableService, apiCancelSellerBooking, apiCompleteBooking, apiConfirmBooking, apiCreateBookableService,
  apiGetServiceAvailabilityFull, apiListBookableServices, apiListSellerBookings, apiSetBookingMeetingLink, apiSaveServiceAvailability,
  apiUpdateBookableService, apiListServicePackages, apiCreateServicePackage, apiUpdateServicePackage, apiArchiveServicePackage,
  apiSellerRescheduleBooking, apiMarkBookingNoShow, apiMarkBookingBalancePaid, apiBookingRefundReturned, apiListProviders, apiCalendarFeedLink, apiListResources, apiSetBookingTip,
  type ServiceResource, type BookableService, type BookingRow, type LocationType, type PaymentMode, type ServiceInput, type ServiceStatus,
  type ServiceAvailabilityData, type ServicePackage, type PackageInput, type PackagePayMode, type BookingMode,
} from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { DepartureReschedulePicker } from '@/components/comman/bookings/DepartureReschedulePicker';
import { ClosedDaysModal } from './ClosedDaysModal';
import { StaffTab } from './StaffTab';
import { HoursEditor } from './HoursEditor';
import { money } from './money';
import { rowsFromRules, rulesFromRows, validateRows, type DayRow } from './hoursRows';
import { CalendarTab } from './CalendarTab';
import { ClientsTab } from './ClientsTab';
import { NewBookingModal } from './NewBookingModal';
import { WaitlistTab } from './WaitlistTab';
import { PackagePurchasesTab } from './PackagePurchasesTab';
import { ReportsTab } from './ReportsTab';
import { SettingsTab } from './SettingsTab';
import { ReviewsTab } from './ReviewsTab';
import { StarterSetup } from './StarterSetup';
import { DeparturesModal } from './DeparturesModal';
import { ServiceImagesField } from './ServiceImagesField';
import { PersonQuestionsField, personRowsFrom, personQuestionsFrom, type PersonQuestionRow } from './PersonQuestionsField';
import { PriceOptionsField, rowsFromOptions, optionsFromRows, type PriceOptionRow } from './PriceOptionsField';
import { RoomTypesField, roomRowsFrom, roomTypesFrom, type RoomRow } from './RoomTypesField';
import { ServiceAreasField, areaRowsFrom, areasFrom, type AreaRow } from './ServiceAreasField';
import { JobModal } from './JobModal';
import { TodayTab } from './TodayTab';
import { apiSetRentalDeposit } from '@/api/services/bookings';
import { QuotesTab } from './QuotesTab';
import { StaffAssignFields, BLANK_STAFF_ASSIGN, staffAssignFrom, staffAssignInput, type StaffAssignValue } from './StaffAssignFields';
import { ServicePaymentFields } from './ServicePaymentFields';
import { PriceRulesField } from './PriceRulesField';
import { TourContentFields } from './TourContentFields';
import { BLANK_TOUR, tourFrom, tourInput, type TourContent } from './tourContent';
import { rowsToRules, rulesToRows, type PriceRuleRow } from './priceRules';
import { BLANK_PAYMENT_FIELDS, paymentFieldsFrom, paymentFieldsInput, type PaymentFieldsValue } from './paymentFields';
import { BookingPaymentsModal } from './BookingPaymentsModal';
import { CheckInBox } from './CheckInBox';
import { ServiceExtrasFields, BLANK_EXTRAS, extrasFrom, extrasInput, type Extras } from './ServiceExtrasFields';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useUrlTab } from '@/hooks/useUrlTab';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { Badge, Button, Card, Input, Select, StatusBadge, TabBar, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';

const PAGE_SIZE = 20;
const LOCATIONS: { id: LocationType; label: string }[] = [
  { id: 'virtual', label: 'Online (video call / phone)' },
  { id: 'in_person', label: 'At your place' },
  { id: 'customer_address', label: "At the customer's address" },
];

function ErrorLine({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-lg border border-error-border bg-error-bg px-4 py-3 text-[13px] text-error">
      <span className="flex-1">{message}</span>
      <Button size="xs" variant="outline" onClick={onRetry}>Retry</Button>
    </div>
  );
}

// ── Service form ─────────────────────────────────────────────────────────────

interface FormState {
  name: string; description: string; durationMinutes: string; price: string; capacityPerSlot: string; cancellationWindowHours: string;
  locationTypes: LocationType[]; addressLine1: string; city: string; phone: string; paymentMode: PaymentMode; status: ServiceStatus;
  reminderHours: string; bufferMinutes: string; minNoticeHours: string; maxAdvanceDays: string; depositPercent: string;
  travelMinutes: string; resourceIds: string[];
}
const BLANK: FormState = {
  name: '', description: '', durationMinutes: '60', price: '', capacityPerSlot: '1', cancellationWindowHours: '24',
  locationTypes: ['virtual'], addressLine1: '', city: '', phone: '', paymentMode: 'pay_later', status: 'draft', reminderHours: '24',
  bufferMinutes: '0', minNoticeHours: '0', maxAdvanceDays: '90', depositPercent: '0', travelMinutes: '0', resourceIds: [],
};
const fromService = (s: BookableService): FormState => ({
  name: s.name, description: s.description ?? '', durationMinutes: String(s.durationMinutes), price: String(s.price),
  capacityPerSlot: String(s.capacityPerSlot), cancellationWindowHours: String(s.cancellationWindowHours), locationTypes: [...s.locationTypes],
  addressLine1: s.inPersonAddress?.addressLine1 ?? '', city: s.inPersonAddress?.city ?? '', phone: s.inPersonAddress?.phone ?? '',
  paymentMode: s.paymentMode ?? 'online', status: s.status, reminderHours: String(s.reminderHours ?? 24),
  bufferMinutes: String(s.bufferMinutes ?? 0), minNoticeHours: String(s.minNoticeHours ?? 0), maxAdvanceDays: String(s.maxAdvanceDays ?? 90), depositPercent: String(s.depositPercent ?? 0),
  travelMinutes: String(s.travelMinutes ?? 0), resourceIds: [...(s.resourceIds ?? [])],
});

/** Returns an error message, or the API payload. */
function buildInput(f: FormState, currency: string): { error: string } | { input: ServiceInput } {
  if (!f.name.trim()) return { error: 'Give the service a name.' };
  const duration = Number(f.durationMinutes);
  const price = Number(f.price);
  if (!Number.isInteger(duration) || duration < 5) return { error: 'Duration must be a whole number of minutes (at least 5).' };
  if (!(price >= 0)) return { error: 'Enter a price (0 for a free service).' };
  if (!f.locationTypes.length) return { error: 'Choose where the appointment happens.' };
  const needsAddress = f.locationTypes.includes('in_person');
  if (needsAddress && (!f.addressLine1.trim() || !f.city.trim() || !f.phone.trim())) return { error: 'Add the address, city and phone for appointments at your place.' };
  return {
    input: {
      name: f.name.trim(), description: f.description.trim(), durationMinutes: duration, price, currency,
      capacityPerSlot: Math.max(1, Number(f.capacityPerSlot) || 1), cancellationWindowHours: Math.max(0, Number(f.cancellationWindowHours) || 0),
      locationTypes: f.locationTypes, paymentMode: price === 0 ? 'pay_later' : f.paymentMode, status: f.status,
      reminderHours: Math.min(72, Math.max(0, Math.floor(Number(f.reminderHours) || 0))),
      bufferMinutes: Math.min(120, Math.max(0, Math.floor(Number(f.bufferMinutes) || 0))),
      travelMinutes: Math.min(180, Math.max(0, Math.floor(Number(f.travelMinutes) || 0))),
      resourceIds: f.resourceIds,
      minNoticeHours: Math.min(720, Math.max(0, Math.floor(Number(f.minNoticeHours) || 0))),
      maxAdvanceDays: Math.min(365, Math.max(1, Math.floor(Number(f.maxAdvanceDays) || 90))),
      ...(needsAddress ? { inPersonAddress: { addressLine1: f.addressLine1.trim(), city: f.city.trim(), phone: f.phone.trim() } } : {}),
    },
  };
}

function ServiceModal({ storeId, currency, service, onClose, onSaved }: { storeId: string; currency: string; service: BookableService | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState<FormState>(service ? fromService(service) : BLANK);
  const [extras, setExtras] = useState<Extras>(service ? extrasFrom(service) : BLANK_EXTRAS);
  const [optRows, setOptRows] = useState<PriceOptionRow[]>(service ? rowsFromOptions(service.priceOptions) : []);
  const [personRows, setPersonRows] = useState<PersonQuestionRow[]>(service ? personRowsFrom(service.personQuestions) : []);
  const [roomRows, setRoomRows] = useState<RoomRow[]>(service ? roomRowsFrom(service.roomTypes) : []);
  const [areaRows, setAreaRows] = useState<AreaRow[]>(areaRowsFrom(service?.serviceAreas));
  const [windowText, setWindowText] = useState(String(service?.arrivalWindowMinutes ?? 0));
  const [staffAssign, setStaffAssign] = useState<StaffAssignValue>(service ? staffAssignFrom(service) : BLANK_STAFF_ASSIGN);
  const [mode, setMode] = useState<BookingMode>(service?.bookingMode ?? 'slots');
  const [rent, setRent] = useState({ units: String(service?.rentalUnits ?? 1), min: String(service?.rentalMinDays ?? 1), max: String(service?.rentalMaxDays ?? 30), deposit: String(service?.rentalDeposit ?? 0) });
  const [payFields, setPayFields] = useState<PaymentFieldsValue>(service ? paymentFieldsFrom(service) : BLANK_PAYMENT_FIELDS);
  const [tour, setTour] = useState<TourContent>(service ? tourFrom(service) : BLANK_TOUR);
  const [ruleRows, setRuleRows] = useState<PriceRuleRow[]>(service ? rulesToRows(service.priceRules) : []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const resources = useKeyedLoad(() => apiListResources(storeId).catch(() => [] as ServiceResource[]), `svc-res:${storeId}`);
  const visitOnly = f.locationTypes.length > 0 && f.locationTypes.every((l) => l === 'customer_address');
  const toggleRes = (id: string) => setF({ ...f, resourceIds: f.resourceIds.includes(id) ? f.resourceIds.filter((x) => x !== id) : [...f.resourceIds, id] });
  const toggleLoc = (id: LocationType) => setF({ ...f, locationTypes: f.locationTypes.includes(id) ? f.locationTypes.filter((x) => x !== id) : [...f.locationTypes, id] });

  async function save() {
    const r = buildInput(f, service?.currency ?? currency);
    if ('error' in r) { setErr(r.error); return; }
    const x = extrasInput(extras);
    if ('error' in x) { setErr(x.error); return; }
    const pq = personQuestionsFrom(personRows);
    if ('error' in pq) { setErr(pq.error); return; }
    const o = optionsFromRows(optRows);
    if ('error' in o) { setErr(o.error); return; }
    // With price options the service's own price is the lowest one that costs something (shown as "from"); all-free options make it a free service.
    const paid = o.options.map((q) => q.price).filter((v) => v > 0);
    const base = o.options.length ? { price: paid.length ? Math.min(...paid) : 0, paymentMode: paid.length ? f.paymentMode : ('pay_later' as const) } : {};
    const effectiveMode = (base as { paymentMode?: PaymentMode }).paymentMode ?? r.input.paymentMode ?? 'pay_later';
    const effectivePrice = (base as { price?: number }).price ?? r.input.price;
    const pf = paymentFieldsInput(payFields, effectiveMode, effectivePrice);
    if ('error' in pf) { setErr(pf.error); return; }
    const pr = rowsToRules(ruleRows);
    if ('error' in pr) { setErr(pr.error); return; }
    const tc = tourInput(tour);
    if ('error' in tc) { setErr(tc.error); return; }
    const rt = roomTypesFrom(roomRows);
    if ('error' in rt) { setErr(rt.error); return; }
    const sa = staffAssignInput(staffAssign);
    if ('error' in sa) { setErr(sa.error); return; }
    let rentalFields: Partial<ServiceInput> = {};
    if (mode === 'rental') {
      const u = Math.floor(Number(rent.units)); const mn = Math.floor(Number(rent.min)); const mx = Math.floor(Number(rent.max)); const dep = Number(rent.deposit || 0);
      if (!(u >= 1 && u <= 1000)) { setErr('Items to rent out: 1 to 1000.'); return; }
      if (!(mn >= 1) || !(mx >= mn) || mx > 365) { setErr('Days: the minimum is at least 1 and the maximum is at least the minimum (365 at most).'); return; }
      if (!Number.isFinite(dep) || dep < 0) { setErr('The deposit must be 0 or more.'); return; }
      rentalFields = { rentalUnits: u, rentalMinDays: mn, rentalMaxDays: mx, rentalDeposit: dep };
    }
    const ar = areasFrom(areaRows);
    if ('error' in ar) { setErr(ar.error); return; }
    const win = Math.floor(Number(windowText || 0));
    if (!Number.isFinite(win) || win < 0 || win > 480) { setErr('Arrival window: 0 to 480 minutes.'); return; }
    const payload = { ...r.input, ...sa.input, serviceAreas: ar.areas, arrivalWindowMinutes: win, roomTypes: rt.rooms, priceRules: pr.rules, ...tc.input, ...x.input, ...base, ...pf.input, priceOptions: o.options, personQuestions: pq.questions, bookingMode: mode, ...rentalFields };
    setBusy(true); setErr('');
    try {
      if (service) await apiUpdateBookableService(storeId, service._id, payload);
      else await apiCreateBookableService(storeId, payload);
      toast.success(service ? 'Service updated' : 'Service created');
      onSaved(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={service ? 'Edit service' : 'Add a service'} onClose={onClose} width={560}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void save()}>Save service</Button></>}>
      <div className="flex flex-col gap-3">
        <Input label="Name" maxLength={120} value={f.name} onChange={set('name')} placeholder="e.g. 60-minute consultation" />
        <label className="flex flex-col gap-1 text-[12px]">Description
          <textarea value={f.description} maxLength={2000} rows={3} onChange={set('description')} className="rounded-lg border border-bone px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-brand-orange/30" />
        </label>
        <label className="flex flex-col gap-1 text-[12px]">How do clients book?
          <select value={mode} onChange={(e) => setMode(e.target.value as BookingMode)} className="h-9 rounded-lg border border-bone bg-white px-2 text-[13px]">
            <option value="slots">Pick a free time (appointments, visits, sessions)</option>
            <option value="departures">Book seats on a fixed date (trips, classes, events, stays)</option>
            <option value="rental">Rent an item for several days (cameras, cars, dresses, tools)</option>
          </select>
          {mode === 'departures' && <span className="text-slate">After saving, press "Dates and seats" on the service to add the dates. Weekly hours are not used.</span>}
        </label>
        {mode === 'rental' && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-bone p-3 text-[12px]">
            <p className="col-span-2 m-0 text-slate">The price below is the price per day. Customers pay you directly; you record the deposit on the Bookings tab.</p>
            <Input label="Items you can rent out at once" type="number" min={1} max={1000} value={rent.units} onChange={(e) => setRent({ ...rent, units: e.target.value })} />
            <Input label={`Deposit per item (${service?.currency ?? currency}, refundable)`} type="number" min={0} step="0.01" value={rent.deposit} onChange={(e) => setRent({ ...rent, deposit: e.target.value })} />
            <Input label="Shortest rental (days)" type="number" min={1} value={rent.min} onChange={(e) => setRent({ ...rent, min: e.target.value })} />
            <Input label="Longest rental (days)" type="number" min={1} max={365} value={rent.max} onChange={(e) => setRent({ ...rent, max: e.target.value })} />
          </div>
        )}
        <ServiceImagesField storeId={storeId} value={extras.images} onChange={(images) => setExtras({ ...extras, images })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Duration (minutes)" type="number" min={5} step={5} value={f.durationMinutes} onChange={set('durationMinutes')} />
          <Input label={`Price (${service?.currency ?? currency})`} type="number" min={0} step="0.01" value={f.price} onChange={set('price')} />
          <Input label="Clients per time slot" type="number" min={1} value={f.capacityPerSlot} onChange={set('capacityPerSlot')} />
          <Input label="Free cancellation until (hours before)" type="number" min={0} value={f.cancellationWindowHours} onChange={set('cancellationWindowHours')} />
        </div>
        <PriceOptionsField rows={optRows} onChange={setOptRows} currency={service?.currency ?? currency} />
        <StaffAssignFields value={staffAssign} onChange={setStaffAssign} />
        {f.locationTypes.includes('customer_address') && <ServiceAreasField rows={areaRows} onChange={setAreaRows} windowText={windowText} onWindow={setWindowText} currency={service?.currency ?? currency} />}
        <RoomTypesField rows={roomRows} onChange={setRoomRows} currency={service?.currency ?? currency} />
        <PersonQuestionsField rows={personRows} onChange={setPersonRows} />
        <fieldset className="flex flex-col gap-1.5 text-[12px]">
          <legend className="mb-1 font-medium">Where does it happen?</legend>
          {LOCATIONS.map((l) => (
            <label key={l.id} className="flex items-center gap-2"><input type="checkbox" checked={f.locationTypes.includes(l.id)} onChange={() => toggleLoc(l.id)} /> {l.label}</label>
          ))}
        </fieldset>
        {f.locationTypes.includes('in_person') && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Address" value={f.addressLine1} onChange={set('addressLine1')} />
            <Input label="City" value={f.city} onChange={set('city')} />
            <Input label="Phone" value={f.phone} onChange={set('phone')} />
          </div>
        )}
        <label className="flex flex-col gap-1 text-[12px]">How do clients pay?
          <Select value={f.paymentMode} onChange={set('paymentMode')}>
            <option value="pay_later">Pay the store directly (cash, bank transfer, wallet; an advance with a receipt is optional)</option>
            <option value="online">Card when booking (needs your connected Stripe account)</option>
          </Select>
        </label>
        <ServicePaymentFields mode={f.paymentMode} value={payFields} onChange={setPayFields} free={Number(f.price) === 0 && optRows.length === 0} />
        {mode === 'departures' && <TourContentFields value={tour} onChange={setTour} />}
        <PriceRulesField rows={ruleRows} onChange={setRuleRows} currency={currency} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Gap after each appointment (minutes)" type="number" min={0} max={120} value={f.bufferMinutes} onChange={set('bufferMinutes')} />
          <Input label="Book at least (hours ahead)" type="number" min={0} max={720} value={f.minNoticeHours} onChange={set('minNoticeHours')} />
          <Input label="Book at most (days ahead)" type="number" min={1} max={365} value={f.maxAdvanceDays} onChange={set('maxAdvanceDays')} />
        </div>
        {visitOnly && <Input label="Travel time after each visit (minutes)" type="number" min={0} max={180} value={f.travelMinutes} onChange={set('travelMinutes')} />}
        <fieldset className="m-0 flex flex-col gap-1.5 rounded-lg border border-bone p-3">
          <legend className="px-1 text-[12px] font-medium">Room or equipment this service needs (optional)</legend>
          {(resources.data ?? []).length === 0 ? <p className="m-0 text-[12px] text-slate">No rooms or equipment yet. Add them under Team → Rooms &amp; equipment. A time is only bookable while one of the ticked ones is free.</p>
            : (resources.data ?? []).filter((r) => r.status === 'active' || f.resourceIds.includes(r._id)).map((r) => <label key={r._id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={f.resourceIds.includes(r._id)} onChange={() => toggleRes(r._id)} /> {r.name}</label>)}
        </fieldset>
        <Input label="Remind the client (hours before, 0 = no reminder)" type="number" min={0} max={72} value={f.reminderHours} onChange={set('reminderHours')} />
        <ServiceExtrasFields value={extras} onChange={setExtras} />
        <label className="flex flex-col gap-1 text-[12px]">Status
          <Select value={f.status} onChange={set('status')}>
            <option value="draft">Draft (not visible)</option>
            <option value="active">Active (clients can book)</option>
            <option value="inactive">Paused</option>
          </Select>
        </label>
        {err && <p role="alert" className="m-0 text-[12.5px] text-error">{err}</p>}
      </div>
    </Modal>
  );
}

// ── Weekly hours ─────────────────────────────────────────────────────────────

function HoursModal({ storeId, service, onClose, onSaved }: { storeId: string; service: BookableService; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const loaded = useKeyedLoad<ServiceAvailabilityData>(() => apiGetServiceAvailabilityFull(storeId, service._id), `hours:${service._id}`);
  const [days, setDays] = useState<DayRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // Fill the form once from the saved rules (or sensible Monday-Friday hours for a new service).
  const rows: DayRow[] | null = days ?? (loaded.data ? rowsFromRules(loaded.data.weeklyRules) : null);

  async function save() {
    if (!rows) return;
    const problem = validateRows(rows);
    if (problem) { setErr(problem); return; }
    setBusy(true); setErr('');
    try {
      // The server replaces weekly hours AND days off together, so days off are sent back unchanged.
      await apiSaveServiceAvailability(storeId, service._id, { weeklyRules: rulesFromRows(rows), exceptions: loaded.data?.exceptions ?? [] });
      toast.success('Weekly hours saved');
      onSaved(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={`Weekly hours: ${service.name}`} onClose={onClose} width={560}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} disabled={!rows} onClick={() => void save()}>Save hours</Button></>}>
      {loaded.error ? <ErrorLine message={loaded.error} onRetry={loaded.retry} /> : !rows ? <p className="m-0 text-[13px] text-slate">Loading…</p> : (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-[12px] text-slate">Clients can book only inside these hours. Slots follow the service duration. Need a lunch or prayer break? Use "Add a second time".</p>
          <HoursEditor rows={rows} onChange={setDays} />
          {err && <p role="alert" className="m-0 text-[12.5px] text-error">{err}</p>}
        </div>
      )}
    </Modal>
  );
}

// ── Packages (bundles of sessions) ───────────────────────────────────────────

function PackagesModal({ storeId, service, onClose }: { storeId: string; service: BookableService; onClose: () => void }) {
  const toast = useToast();
  const { data, error, retry } = useKeyedLoad<ServicePackage[]>(() => apiListServicePackages(storeId, service._id), `pk:${service._id}`);
  const [editing, setEditing] = useState<ServicePackage | 'new' | null>(null);
  const [name, setName] = useState('');
  const [sessions, setSessions] = useState('5');
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('90');
  const [payMode, setPayMode] = useState<'' | PackagePayMode>('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const open = (p: ServicePackage | 'new') => {
    setEditing(p); setErr('');
    if (p === 'new') { setName(''); setSessions('5'); setPrice(''); setDays('90'); setPayMode(''); }
    else { setName(p.name); setSessions(String(p.sessionsCount)); setPrice(String(p.price)); setDays(String(p.validityDays)); setPayMode(p.paymentMode ?? ''); }
  };

  async function save() {
    const body: PackageInput = { name: name.trim(), sessionsCount: Number(sessions), price: Number(price), validityDays: Number(days), ...(payMode ? { paymentMode: payMode } : {}) };
    if (!body.name) { setErr('Give the package a name.'); return; }
    if (!Number.isInteger(body.sessionsCount) || body.sessionsCount < 2) { setErr('A package needs at least 2 sessions.'); return; }
    if (!(body.price > 0)) { setErr('Enter a price above 0.'); return; }
    if (!Number.isInteger(body.validityDays) || body.validityDays < 1) { setErr('Validity must be at least 1 day.'); return; }
    setBusy(true); setErr('');
    try {
      if (editing && editing !== 'new') await apiUpdateServicePackage(storeId, service._id, editing._id, body);
      else await apiCreateServicePackage(storeId, service._id, body);
      toast.success('Package saved'); setEditing(null); retry();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  async function archive(p: ServicePackage) {
    try { await apiArchiveServicePackage(storeId, service._id, p._id); toast.success('Package archived'); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  const shown = (data ?? []).filter((p) => p.status === 'active');
  return (
    <Modal title={`Packages: ${service.name}`} onClose={onClose} width={540}
      footer={<Button size="sm" variant="outline" onClick={onClose}>Close</Button>}>
      {error ? <ErrorLine message={error} onRetry={retry} /> : (
        <div className="flex flex-col gap-3 text-[13px]">
          <p className="m-0 text-slate">A package sells several sessions at one price. Clients pay once (by card, or to you directly when you choose that below), then book each session from the package.</p>
          {editing ? (
            <div className="flex flex-col gap-2 rounded-lg border border-bone p-3">
              <Input label="Package name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. 5 sessions" />
              <div className="grid grid-cols-3 gap-2">
                <Input label="Sessions" type="number" min={2} value={sessions} onChange={(e) => setSessions(e.target.value)} />
                <Input label={`Price (${service.currency})`} type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
                <Input label="Valid (days)" type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} />
              </div>
              <label className="flex flex-col gap-1 text-[12px] text-slate">How does the client pay?<Select value={payMode} onChange={(e) => setPayMode(e.target.value as '' | PackagePayMode)}><option value="">Same as this service</option><option value="online">By card online (needs a connected card account)</option><option value="pay_later">At the store / bank transfer: I mark it paid</option></Select></label>
              {payMode === 'pay_later' && <p className="m-0 text-[12px] text-slate">The client reserves the package, pays you directly, and you press Mark as paid in the Packages tab. Only then can the client use the sessions. Solvexo never touches this money.</p>}
              {err && <p role="alert" className="m-0 text-error">{err}</p>}
              <div className="flex gap-2"><Button size="sm" loading={busy} onClick={() => void save()}>Save package</Button><Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button></div>
            </div>
          ) : <div><Button size="sm" onClick={() => open('new')}>Add package</Button></div>}
          {shown.length === 0 && !editing && <p className="m-0 text-slate">No packages yet.</p>}
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {shown.map((p) => (
              <li key={p._id} className="flex items-center justify-between gap-2 rounded-lg border border-bone px-3 py-2">
                <span><b>{p.name}</b> · {p.sessionsCount} sessions · {money(p.price, p.currency)} · valid {p.validityDays} days</span>
                <span className="flex gap-1.5"><Button size="xs" variant="outline" onClick={() => open(p)}>Edit</Button><Button size="xs" variant="outline" onClick={() => void archive(p)}>Archive</Button></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

// ── Services tab ─────────────────────────────────────────────────────────────

function ServicesTab({ storeId, currency }: { storeId: string; currency: string }) {
  const toast = useToast();
  const { data, error, loading, retry } = useKeyedLoad<BookableService[]>(() => apiListBookableServices(storeId), `services:${storeId}`);
  const [editing, setEditing] = useState<BookableService | 'new' | null>(null);
  const [hours, setHours] = useState<BookableService | null>(null);
  const [archive, setArchive] = useState<BookableService | null>(null);
  const [daysOff, setDaysOff] = useState<BookableService | null>(null);
  const [packages, setPackages] = useState<BookableService | null>(null);
  const [dates, setDates] = useState<BookableService | null>(null);

  async function doArchive(s: BookableService) {
    try { await apiArchiveBookableService(storeId, s._id); toast.success('Service archived'); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  const columns: TableColumn<BookableService>[] = [
    { key: 'name', header: 'Service', render: (s) => <span className="font-medium text-carbon">{s.name}</span> },
    { key: 'price', header: 'Price', render: (s) => `${s.currency} ${s.price} · ${s.durationMinutes} min` },
    { key: 'pay', header: 'Payment', render: (s) => (s.paymentMode === 'pay_later' ? <Badge color="gray" size="sm">At the appointment</Badge> : <Badge color="green" size="sm">Card</Badge>) },
    { key: 'hours', header: 'Hours', render: (s) => (s.bookingMode === 'departures' ? <Badge color="blue" size="sm">Fixed dates</Badge> : s.hasAvailability ? <Badge color="green" size="sm">Set</Badge> : <Badge color="orange" size="sm">Not set: nobody can book</Badge>) },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} size="sm" /> },
    { key: 'a', header: 'Actions', align: 'right', render: (s) => (
      <div className="flex flex-wrap justify-end gap-1.5">
        {s.bookingMode === 'departures'
          ? <Button size="xs" variant="outline" onClick={() => setDates(s)}>Dates and seats</Button>
          : <><Button size="xs" variant="outline" onClick={() => setHours(s)}>Hours</Button><Button size="xs" variant="outline" onClick={() => setDaysOff(s)}>Days off</Button></>}
        <Button size="xs" variant="outline" onClick={() => setPackages(s)}>Packages</Button>
        <Button size="xs" variant="outline" onClick={() => setEditing(s)}>Edit</Button>
        <Button size="xs" variant="outline" onClick={() => setArchive(s)}>Archive</Button>
      </div>
    ) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card padding="md">
        <p className="m-0 text-[13px] text-carbon">Services are what clients book: a consultation, a coaching session, a repair visit. Set the weekly hours, switch the service to Active, and it appears on your store at <b>/book</b>. Clients choose a free time slot and you see each booking under Bookings.</p>
      </Card>
      {!loading && !error && (data ?? []).length === 0 && <StarterSetup storeId={storeId} onApplied={retry} />}
      <div className="flex flex-wrap items-center gap-2"><Button size="sm" onClick={() => setEditing('new')}>Add service</Button>{(data ?? []).length > 0 && <StarterSetup storeId={storeId} onApplied={retry} compact />}</div>
      {error ? <ErrorLine message={error} onRetry={retry} /> : (
        <Table columns={columns} data={data ?? []} keyExtractor={(s) => s._id} loading={loading}
          emptyState={{ title: 'No services yet', description: 'Add your first service to start taking bookings.' }} />
      )}
      {editing && <ServiceModal storeId={storeId} currency={currency} service={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={retry} />}
      {hours && <HoursModal storeId={storeId} service={hours} onClose={() => setHours(null)} onSaved={retry} />}
      {daysOff && <ClosedDaysModal storeId={storeId} service={daysOff} onClose={() => setDaysOff(null)} onSaved={retry} />}
      {packages && <PackagesModal storeId={storeId} service={packages} onClose={() => setPackages(null)} />}
      {dates && <DeparturesModal storeId={storeId} service={dates} onClose={() => setDates(null)} />}
      {archive && (
        <Modal title="Archive this service?" onClose={() => setArchive(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setArchive(null)}>Cancel</Button><Button variant="danger" size="sm" onClick={() => { void doArchive(archive); setArchive(null); }}>Archive</Button></>}>
          <p className="m-0 text-[13px] text-slate">"{archive.name}" disappears from your store. Bookings that already exist are kept.</p>
        </Modal>
      )}
    </div>
  );
}

// ── Bookings tab ─────────────────────────────────────────────────────────────

const STATUS_FILTERS = [
  { id: '', label: 'All' }, { id: 'needs:review', label: 'Receipts to review' }, { id: 'needs:advance_waiting', label: 'Waiting for advance' }, { id: 'needs:balance_overdue', label: 'Balance overdue' }, { id: 'confirmed', label: 'Confirmed' }, { id: 'pending_payment', label: 'Waiting for payment' },
  { id: 'completed', label: 'Completed' }, { id: 'no_show', label: 'No-show' }, { id: 'cancelled_by_buyer', label: 'Cancelled by client' }, { id: 'cancelled_by_seller', label: 'Cancelled by you' },
];

function BookingsTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, retry } = useKeyedLoad(() => apiListSellerBookings(storeId, status.startsWith('needs:') ? { needs: status.slice(6) as 'review' | 'advance_waiting' | 'balance_overdue', page, limit: PAGE_SIZE } : { status: status || undefined, page, limit: PAGE_SIZE }), `bookings:${storeId}:${status}:${page}`);
  const [cancel, setCancel] = useState<BookingRow | null>(null);
  const [reason, setReason] = useState('');
  const [link, setLink] = useState<BookingRow | null>(null);
  const [linkText, setLinkText] = useState('');
  const [tipFor, setTipFor] = useState<BookingRow | null>(null);
  const [tipText, setTipText] = useState('');
  const [move, setMove] = useState<BookingRow | null>(null);
  const [payFor, setPayFor] = useState<BookingRow | null>(null);
  const [jobFor, setJobFor] = useState<BookingRow | null>(null);
  const [pick, setPick] = useState<{ date: string; startTime: string } | null>(null);
  const [depPick, setDepPick] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); retry(); } catch (e) { toast.error(errorMessage(e)); }
  }, [toast, retry]);

  const columns: TableColumn<BookingRow>[] = [
    { key: 'when', header: 'When', render: (b) => <span className="font-medium text-carbon">{new Date(b.date).toLocaleDateString(undefined, inStoreZone(b.date))} · {b.startTime}-{b.endTime}</span> },
    { key: 'svc', header: 'Service', render: (b) => <span>{b.serviceName}{b.providerName && <span className="block text-[11px] text-slate">with {b.providerName}</span>}</span> },
    { key: 'who', header: 'Client', render: (b) => <span>{b.buyer?.name || '—'}<span className="block text-[11px] text-slate">{b.buyer?.email}{b.buyer?.phone ? ` · ${b.buyer.phone}` : ''}</span></span> },
    { key: 'pay', header: 'Price', render: (b) => (<span>{money(b.price, b.currency)}{(b.balanceDue ?? 0) > 0 && <span className="block text-[11px] text-orange-700">{money(b.balanceDue ?? 0, b.currency)} still to collect</span>}{(b.payments ?? []).some((p) => p.status === 'submitted') && <span className="block text-[11px] font-medium text-orange-700">Receipt to review</span>}{(b.refundDue ?? 0) > 0 && <span className="block text-[11px] font-medium text-error">Refund due: {money(b.refundDue ?? 0, b.currency)}</span>}</span>) },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} size="sm" /> },
    { key: 'a', header: 'Actions', align: 'right', render: (b) => (
      <div className="flex flex-wrap justify-end gap-1.5">
        {(b.deposit ?? 0) > 0 && b.depositStatus && b.depositStatus !== 'none' && <Button size="xs" variant="outline" onClick={() => void run(() => apiSetRentalDeposit(storeId, b._id, b.depositStatus === 'due' ? 'held' : b.depositStatus === 'held' ? 'returned' : 'held'), 'Deposit updated')}>{b.depositStatus === 'due' ? 'Deposit taken' : b.depositStatus === 'held' ? 'Deposit returned' : 'Deposit: ' + b.depositStatus}</Button>}
        {b.locationType === 'customer_address' && ['confirmed', 'completed'].includes(b.status) && <Button size="xs" variant="outline" onClick={() => setJobFor(b)}>Job</Button>}
        {(b.payments ?? []).length > 0 && <Button size="xs" variant={(b.payments ?? []).some((p) => p.status === 'submitted') ? 'primary' : 'outline'} onClick={() => setPayFor(b)}>Payments</Button>}
        {(b.refundDue ?? 0) > 0 && <Button size="xs" variant="outline" onClick={() => void run(() => apiBookingRefundReturned(storeId, b._id), 'Refund recorded')}>Refund sent</Button>}
        {b.status === 'pending_payment' && <Button size="xs" variant="outline" onClick={() => void run(() => apiConfirmBooking(storeId, b._id), 'Booking confirmed')}>Confirm without receipt</Button>}
        {b.status === 'confirmed' && <Button size="xs" onClick={() => void run(() => apiCompleteBooking(storeId, b._id), 'Marked as completed')}>Mark completed</Button>}
        {b.status === 'completed' && b.providerName && <Button size="xs" variant="outline" onClick={() => { setTipFor(b); setTipText(b.tipAmount ? String(b.tipAmount) : ''); }}>{b.tipAmount ? `Tip ${money(b.tipAmount, b.currency)}` : 'Add tip'}</Button>}
        {(b.balanceDue ?? 0) > 0 && ['confirmed', 'completed'].includes(b.status) && <Button size="xs" variant="outline" onClick={() => void run(() => apiMarkBookingBalancePaid(storeId, b._id), 'Balance marked as collected')}>Balance collected</Button>}
        {['confirmed', 'completed'].includes(b.status) && new Date(b.date).getTime() <= Date.now() && <Button size="xs" variant="outline" onClick={() => void run(() => apiMarkBookingNoShow(storeId, b._id), 'Marked as no-show')}>No-show</Button>}
        {b.locationType === 'virtual' && ['confirmed', 'pending_payment'].includes(b.status) && <Button size="xs" variant="outline" onClick={() => { setLink(b); setLinkText(b.meetingLink ?? ''); }}>Meeting link</Button>}
        {['confirmed', 'pending_payment'].includes(b.status) && b.serviceId && <Button size="xs" variant="outline" onClick={() => { setMove(b); setPick(null); setDepPick(null); }}>{b.departureId ? 'Change date' : 'Change time'}</Button>}
        {['confirmed', 'pending_payment'].includes(b.status) && <Button size="xs" variant="outline" onClick={() => { setCancel(b); setReason(''); }}>Cancel</Button>}
      </div>
    ) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <CheckInBox storeId={storeId} onChanged={retry} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bookings by status">
        {STATUS_FILTERS.map((s) => (
          <Button key={s.id || 'all'} size="xs" variant={status === s.id ? 'primary' : 'outline'} onClick={() => { setStatus(s.id); setPage(1); }}>{s.label}</Button>
        ))}
      </div>
      {error ? <ErrorLine message={error} onRetry={retry} /> : (
        <Table columns={columns} data={data?.bookings ?? []} keyExtractor={(b) => b._id} loading={loading}
          pagination={{ page, total: data?.pagination.total ?? 0, perPage: PAGE_SIZE, onChange: setPage, label: 'bookings' }}
          emptyState={{ title: 'No bookings yet', description: 'Bookings show up here as soon as a client books a time.' }} />
      )}
      {jobFor && <JobModal storeId={storeId} booking={jobFor} onClose={() => setJobFor(null)} onChanged={retry} />}
      {payFor && <BookingPaymentsModal storeId={storeId} booking={payFor} onClose={() => setPayFor(null)} onChanged={retry} />}
      {cancel && (
        <Modal title="Cancel this booking?" onClose={() => setCancel(null)} width={440} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setCancel(null)}>Keep booking</Button><Button variant="danger" size="sm" onClick={() => { const b = cancel; setCancel(null); void run(() => apiCancelSellerBooking(storeId, b._id, reason.trim() || undefined), 'Booking cancelled'); }}>Cancel booking</Button></>}>
          <div className="flex flex-col gap-2 text-[13px]">
            <p className="m-0 text-slate">The client is told. The time slot becomes free again.</p>
            <Input label="Reason (the client sees it)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
          </div>
        </Modal>
      )}
      {move && move.serviceId && (
        <Modal title={move.departureId ? 'Change the date' : 'Change the time'} onClose={() => setMove(null)} width={460} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setMove(null)}>Cancel</Button><Button size="sm" disabled={move.departureId ? !depPick : !pick} onClick={() => { const b = move; const p = b.departureId ? (depPick ? { departureId: depPick } : null) : pick; setMove(null); if (p) void run(() => apiSellerRescheduleBooking(storeId, b._id, p), 'Appointment moved'); }}>Move appointment</Button></>}>
          <div className="flex flex-col gap-2 text-[13px]">
            <p className="m-0 text-slate">Now: {new Date(move.date).toLocaleDateString(undefined, inStoreZone(move.date))} · {move.startTime}. The client is told about the new time.</p>
            {move.departureId ? <DepartureReschedulePicker storeId={storeId} serviceId={move.serviceId} currentId={move.departureId} currency={move.currency} onChange={setDepPick} /> : <ReschedulePicker storeId={storeId} serviceId={move.serviceId} onChange={setPick} />}
          </div>
        </Modal>
      )}
      {tipFor && (
        <Modal title={`Tip for ${tipFor.providerName}`} onClose={() => setTipFor(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setTipFor(null)}>Cancel</Button><Button size="sm" onClick={() => { const b = tipFor; setTipFor(null); void run(() => apiSetBookingTip(storeId, b._id, Number(tipText) || 0), 'Tip saved'); }}>Save</Button></>}>
          <div className="flex flex-col gap-2 text-[13px]">
            <p className="m-0 text-slate">Write down what the client gave {tipFor.providerName} on top of the price. It only shows in the Team earnings report; no money passes through Solvexo.</p>
            <Input label={`Tip amount (${tipFor.currency})`} type="number" min={0} value={tipText} onChange={(e) => setTipText(e.target.value)} />
          </div>
        </Modal>
      )}
      {link && (
        <Modal title="Meeting link" onClose={() => setLink(null)} width={460} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setLink(null)}>Cancel</Button><Button size="sm" onClick={() => { const b = link; setLink(null); void run(() => apiSetBookingMeetingLink(storeId, b._id, linkText.trim()), 'Meeting link saved'); }}>Save link</Button></>}>
          <Input label="Video call link (https://...)" value={linkText} onChange={(e) => setLinkText(e.target.value)} placeholder="https://meet.google.com/..." />
        </Modal>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AppointmentsHub() {
  const { storeId, store } = useStoreWorkspace();
  // The tab is in the URL (?tab=settings). Coming back from Google's sign-in (?google=...) lands on Settings.
  const [tab, setTab] = useUrlTab<'today' | 'services' | 'calendar' | 'bookings' | 'clients' | 'waitlist' | 'quotes' | 'packages' | 'reports' | 'team' | 'reviews' | 'settings'>(
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('google') ? 'settings' : 'services',
    { allowed: ['today', 'services', 'calendar', 'bookings', 'clients', 'waitlist', 'quotes', 'packages', 'reports', 'team', 'reviews', 'settings'] },
  );
  const currency = store?.baseCurrency ?? 'USD';
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lists = useKeyedLoad(async () => ({ services: await apiListBookableServices(storeId), providers: await apiListProviders(storeId) }), `new-booking:${storeId}`);
  async function copyFeed() {
    try { const url = await apiCalendarFeedLink(storeId); await navigator.clipboard.writeText(url); toast.success('Calendar link copied. Add it in Google Calendar or Apple Calendar (subscribe by URL).'); } catch (e) { toast.error(errorMessage(e)); }
  }
  return (
    <>
      <StorePageHeader title="Appointments" subtitle="Services clients can book: consultations, coaching, visits"
        actions={<><Button size="sm" variant="outline" onClick={() => void copyFeed()}>Sync to my calendar</Button><Button size="sm" disabled={!lists.data} onClick={() => setCreating(true)}>New appointment</Button></>} />
      <div className="flex flex-col gap-4 px-4 pt-5 pb-10 lg:px-7">
        <TabBar tabs={[{ id: 'today', label: 'Today' }, { id: 'services', label: 'Services' }, { id: 'calendar', label: 'Calendar' }, { id: 'bookings', label: 'Bookings' }, { id: 'clients', label: 'Clients' }, { id: 'waitlist', label: 'Waitlist' }, { id: 'quotes', label: 'Quotes' }, { id: 'packages', label: 'Packages' }, { id: 'reports', label: 'Reports' }, { id: 'team', label: 'Team' }, { id: 'reviews', label: 'Reviews' }, { id: 'settings', label: 'Settings' }]} active={tab} onChange={(id) => setTab(id as typeof tab)} />
        {creating && lists.data && <NewBookingModal storeId={storeId} services={lists.data.services} providers={lists.data.providers} onClose={() => setCreating(false)} onCreated={() => setRefresh((n) => n + 1)} />}
        <div key={refresh} className="contents">
        {tab === 'today' ? <TodayTab storeId={storeId} /> : tab === 'services' ? <ServicesTab storeId={storeId} currency={currency} /> : tab === 'calendar' ? <CalendarTab storeId={storeId} /> : tab === 'team' ? <StaffTab storeId={storeId} /> : tab === 'reviews' ? <ReviewsTab storeId={storeId} /> : tab === 'settings' ? <SettingsTab storeId={storeId} currency={currency} /> : tab === 'clients' ? <ClientsTab storeId={storeId} currency={currency} /> : tab === 'waitlist' ? <WaitlistTab storeId={storeId} /> : tab === 'quotes' ? <QuotesTab storeId={storeId} /> : tab === 'packages' ? <PackagePurchasesTab storeId={storeId} currency={currency} /> : tab === 'reports' ? <ReportsTab storeId={storeId} currency={currency} /> : <BookingsTab storeId={storeId} />}
        </div>
      </div>
    </>
  );
}
