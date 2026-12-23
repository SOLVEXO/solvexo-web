import { useCallback, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiSellerCreateBooking, apiSellerSlots, type BookableService, type LocationType, type ServiceProvider,
} from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { useToast } from '@/contexts/ToastContext';
import { Button, Input, Select } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { money } from './money';

const LOC: Record<LocationType, string> = { virtual: 'Online', in_person: 'At your place', customer_address: "At the client's address" };

/** The owner books a client who phoned or walked in. No account is needed; the time must still be free. */
export function NewBookingModal({ storeId, services, providers, onClose, onCreated }: { storeId: string; services: BookableService[]; providers: ServiceProvider[]; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const usable = services.filter((s) => s.status !== 'inactive');
  const [serviceId, setServiceId] = useState(usable[0]?._id ?? '');
  const service = usable.find((s) => s._id === serviceId);
  const team = providers.filter((p) => p.status === 'active' && p.serviceIds.includes(serviceId));
  const [providerId, setProviderId] = useState('');
  const [pick, setPick] = useState<{ date: string; startTime: string } | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [party, setParty] = useState('1');
  // Price options: how many of each. An untouched option starts at its minimum, or 1 for the first one.
  const [qty, setQty] = useState<Record<string, number>>({});
  const qtyOf = (o: { id?: string; min: number }) => (o.id && o.id in qty ? qty[o.id] : o.min > 0 ? o.min : service?.priceOptions?.[0]?.id === o.id ? 1 : 0);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [location, setLocation] = useState<LocationType | ''>('');
  const [address, setAddress] = useState({ addressLine1: '', city: '', phone: '' });
  const [repeat, setRepeat] = useState('0');
  const [repeatEvery, setRepeatEvery] = useState<'week' | 'biweek' | 'month'>('week');
  const [couponCode, setCouponCode] = useState('');
  const [agentCode, setAgentCode] = useState('');
  const [paid, setPaid] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const loadSlots = useCallback((date: string, pid?: string) => apiSellerSlots(storeId, serviceId, date, pid), [storeId, serviceId]);
  const loc = (location || service?.locationTypes[0] || 'virtual') as LocationType;

  async function save() {
    if (!service || !pick) return;
    if (!name.trim()) { setErr("Enter the client's name."); return; }
    if (!email.trim() && !phone.trim()) { setErr('Enter an email or a phone number.'); return; }
    if (loc === 'customer_address' && !(address.addressLine1.trim() && address.city.trim() && address.phone.trim())) { setErr("Enter the client's address, city and phone."); return; }
    setBusy(true); setErr('');
    try {
      const r = await apiSellerCreateBooking(storeId, {
        serviceId, date: pick.date, startTime: pick.startTime, customerName: name.trim(), ...(email.trim() ? { customerEmail: email.trim() } : {}), ...(phone.trim() ? { customerPhone: phone.trim() } : {}),
        ...(providerId ? { providerId } : {}), locationType: loc, ...(loc === 'customer_address' ? { serviceAddress: { addressLine1: address.addressLine1.trim(), city: address.city.trim(), phone: address.phone.trim() } } : {}),
        ...(note.trim() ? { note: note.trim() } : {}), ...(service.priceOptions?.length ? { options: service.priceOptions.map((o) => ({ id: o.id ?? '', qty: qtyOf(o) })) } : { partySize: Math.max(1, Number(party) || 1) }), ...(addonIds.length ? { addonIds } : {}),
        paid, ...(Number(repeat) > 1 ? { repeatWeeks: Number(repeat), repeatEvery } : {}),
        ...(couponCode.trim() ? { couponCode: couponCode.trim() } : {}), ...(agentCode.trim() ? { agentCode: agentCode.trim() } : {}),
      });
      const skipped = r.repeats?.skipped.length ?? 0;
      toast.success(skipped ? `Booked. ${skipped} repeat week(s) skipped because the time was taken: ${r.repeats?.skipped.join(', ')}` : 'Appointment booked');
      onCreated(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title="New appointment" onClose={onClose} width={560}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} disabled={!pick || !service} onClick={() => void save()}>Book appointment</Button></>}>
      {!usable.length ? <p className="m-0 text-[13px] text-slate">Add a service first (Services tab).</p> : (
        <div className="flex flex-col gap-3 text-[13px]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input label="Client name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
            <Input label="Phone" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Input label="Email (optional, we send the confirmation)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="flex flex-col gap-1 text-[12px]">Service
            <Select value={serviceId} onChange={(e) => { setServiceId(e.target.value); setProviderId(''); setPick(null); setAddonIds([]); setLocation(''); }}>
              {usable.map((s) => <option key={s._id} value={s._id}>{s.name} · {money(s.price, s.currency)}</option>)}
            </Select>
          </label>
          {team.length > 0 && (
            <label className="flex flex-col gap-1 text-[12px]">With
              <Select value={providerId} onChange={(e) => { setProviderId(e.target.value); setPick(null); }}>
                <option value="">Anyone who is free</option>
                {team.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </Select>
            </label>
          )}
          <ReschedulePicker key={`${serviceId}-${providerId}`} storeId={storeId} serviceId={serviceId} providerId={providerId || undefined} loadSlots={loadSlots} onChange={setPick} />
          {(service?.locationTypes.length ?? 0) > 1 && (
            <label className="flex flex-col gap-1 text-[12px]">Where
              <Select value={loc} onChange={(e) => setLocation(e.target.value as LocationType)}>{service?.locationTypes.map((l) => <option key={l} value={l}>{LOC[l]}</option>)}</Select>
            </label>
          )}
          {loc === 'customer_address' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Input label="Address" value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} />
              <Input label="City" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
              <Input label="Phone" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />
            </div>
          )}
          {(service?.priceOptions ?? []).map((o) => (
            <Input key={o.id} label={`${o.name} (${service?.currency} ${o.price})`} type="number" min={o.min} max={o.max} value={qtyOf(o)} onChange={(e) => setQty({ ...qty, [o.id ?? '']: Math.min(o.max, Math.max(o.min, Math.floor(Number(e.target.value)) || 0)) })} />
          ))}
          {!service?.priceOptions?.length && (service?.maxPartySize ?? 1) > 1 && <Input label={`People (up to ${service?.maxPartySize})`} type="number" min={1} max={service?.maxPartySize} value={party} onChange={(e) => setParty(e.target.value)} />}
          {(service?.addons?.length ?? 0) > 0 && (
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-[12px] font-medium">Extras</legend>
              {service?.addons?.map((a) => (
                <label key={a.id} className="flex items-center gap-2"><input type="checkbox" checked={addonIds.includes(a.id ?? '')} onChange={() => setAddonIds(addonIds.includes(a.id ?? '') ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id ?? ''])} /> {a.name} (+{money(a.price, service.currency)})</label>
              ))}
            </fieldset>
          )}
          <label className="flex flex-col gap-1 text-[12px]">Repeat
            <Select value={repeat} onChange={(e) => setRepeat(e.target.value)}>
              <option value="0">Just this once</option>
              {[2, 3, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n} times</option>)}
            </Select>
          </label>
          {Number(repeat) > 1 && (
            <label className="flex flex-col gap-1 text-[12px]">Repeat how often
              <Select value={repeatEvery} onChange={(e) => setRepeatEvery(e.target.value as 'week' | 'biweek' | 'month')}>
                <option value="week">Every week</option><option value="biweek">Every 2 weeks</option><option value="month">Every month</option>
              </Select>
            </label>
          )}
          <Input label="Discount code or gift certificate (optional)" value={couponCode} maxLength={30} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
          <Input label="Agent code (optional)" value={agentCode} maxLength={30} onChange={(e) => setAgentCode(e.target.value.toUpperCase())} />
          <label className="flex items-center gap-2"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> The client has already paid in full</label>
          <Input label="Note (optional)" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          {err && <p role="alert" className="m-0 text-error">{err}</p>}
        </div>
      )}
    </Modal>
  );
}
