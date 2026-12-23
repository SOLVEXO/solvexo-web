import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiCreateProvider, apiListBookableServices, apiListProviders, apiRemoveProvider, apiUpdateProvider,
  type BookableService, type ProviderException, type ServiceProvider,
} from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { apiListStaff } from '@/api/services/staff';
import { Badge, Button, Card, Input, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { HoursEditor } from './HoursEditor';
import { ResourcesPanel } from './ResourcesPanel';
import { AgentsPanel } from './AgentsPanel';
import { DAYS, rowsFromRules, rulesFromRows, validateRows, type DayRow } from './hoursRows';
import type { TableColumn } from '@/components/comman/ui/Table';

const todayIso = () => new Date().toISOString().slice(0, 10);

function ProviderModal({ storeId, provider, services, onClose, onSaved }: { storeId: string; provider: ServiceProvider | null; services: BookableService[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(provider?.name ?? '');
  const [image, setImage] = useState(provider?.image ?? '');
  const [serviceIds, setServiceIds] = useState<string[]>(provider?.serviceIds ?? []);
  const [days, setDays] = useState<DayRow[]>(rowsFromRules(provider?.weeklyRules ?? []));
  const [off, setOff] = useState<ProviderException[]>(provider?.exceptions ?? []);
  const [offDate, setOffDate] = useState(todayIso());
  const [active, setActive] = useState(provider ? provider.status === 'active' : true);
  const [staffId, setStaffId] = useState(provider?.staffId ?? '');
  const [commission, setCommission] = useState(String(provider?.commissionPercent ?? 0));
  const logins = useKeyedLoad(() => apiListStaff(storeId).then((r) => (r.data ?? []).filter((m) => m.status === 'active')).catch(() => []), `logins:${storeId}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const toggleService = (id: string) => setServiceIds(serviceIds.includes(id) ? serviceIds.filter((x) => x !== id) : [...serviceIds, id]);
  const upcomingOff = off.filter((e) => e.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date));

  async function save() {
    if (!name.trim()) { setErr('Give this person a name.'); return; }
    if (image.trim() && !/^https:\/\/\S+$/.test(image.trim())) { setErr('The photo must be an https web address.'); return; }
    const problem = validateRows(days);
    if (problem) { setErr(problem); return; }
    setBusy(true); setErr('');
    const body = {
      name: name.trim(), image: image.trim(), serviceIds, staffId, commissionPercent: Math.min(100, Math.max(0, Number(commission) || 0)), status: active ? 'active' as const : 'inactive' as const,
      weeklyRules: rulesFromRows(days),
      exceptions: off.map((e) => ({ date: e.date, type: e.type, ...(e.type === 'custom' ? { customStart: e.customStart, customEnd: e.customEnd } : {}) })),
    };
    try {
      if (provider) await apiUpdateProvider(storeId, provider._id, body); else await apiCreateProvider(storeId, body);
      toast.success('Saved'); onSaved(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={provider ? 'Edit team member' : 'Add a team member'} onClose={onClose} width={580}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void save()}>Save</Button></>}>
      <div className="flex flex-col gap-4 text-[13px]">
        <Input label="Name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Ayesha" />
        <Input label="Photo address (optional, https://…)" value={image} onChange={(e) => setImage(e.target.value)} />
        <Input label="Commission (% of each completed appointment this person earns, 0 = none)" type="number" min={0} max={100} value={commission} onChange={(e) => setCommission(e.target.value)} />
        {(logins.data?.length ?? 0) > 0 && (
          <label className="flex flex-col gap-1 text-[12px]">Linked staff login (optional)
            <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="h-9 rounded-lg border border-bone px-2 text-[13px]">
              <option value="">Not linked</option>
              {logins.data?.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}
            </select>
            <span className="text-slate">A linked person logs in with their own account and sees only their own appointments (not clients, reports or settings).</span>
          </label>
        )}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 font-medium">Which services does this person take?</legend>
          {services.length === 0 && <p className="m-0 text-slate">Add a service first.</p>}
          {services.map((s) => <label key={s._id} className="flex items-center gap-2"><input type="checkbox" checked={serviceIds.includes(s._id)} onChange={() => toggleService(s._id)} /> {s.name}</label>)}
        </fieldset>
        <div className="flex flex-col gap-2">
          <p className="m-0 font-medium">Working hours</p>
          <HoursEditor rows={days} onChange={setDays} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="m-0 font-medium">Days off (holiday, leave)</p>
          <div className="flex gap-2">
            <input aria-label="Day off date" type="date" min={todayIso()} value={offDate} onChange={(e) => setOffDate(e.target.value)} className="h-9 flex-1 rounded-lg border border-bone px-2" />
            <Button size="sm" variant="outline" onClick={() => offDate && setOff([...off.filter((e) => e.date !== offDate), { date: offDate, type: 'closed' }])}>Add day off</Button>
          </div>
          {upcomingOff.map((e) => (
            <div key={e.date} className="flex items-center justify-between rounded-lg border border-bone px-3 py-1.5">
              <span>{e.date} · off all day</span>
              <Button size="xs" variant="outline" onClick={() => setOff(off.filter((x) => x.date !== e.date))}>Remove</Button>
            </div>
          ))}
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Accepting appointments (switch off for a long leave)</label>
        {err && <p role="alert" className="m-0 text-error">{err}</p>}
      </div>
    </Modal>
  );
}

export function StaffTab({ storeId }: { storeId: string }) {
  const toast = useToast();
  const list = useKeyedLoad<ServiceProvider[]>(() => apiListProviders(storeId), `staff:${storeId}`);
  const svc = useKeyedLoad<BookableService[]>(() => apiListBookableServices(storeId), `staff-svc:${storeId}`);
  const [editing, setEditing] = useState<ServiceProvider | 'new' | null>(null);
  const [remove, setRemove] = useState<ServiceProvider | null>(null);
  const services = svc.data ?? [];
  const nameOf = (id: string) => services.find((s) => s._id === id)?.name ?? 'Deleted service';

  async function doRemove(p: ServiceProvider) {
    try {
      const upcoming = await apiRemoveProvider(storeId, p._id);
      toast.success(upcoming > 0 ? `Removed. ${upcoming} upcoming appointment${upcoming === 1 ? '' : 's'} still booked with this person: move them from the Calendar.` : 'Removed');
      list.retry();
    } catch (e) { toast.error(errorMessage(e)); }
  }

  const columns: TableColumn<ServiceProvider>[] = [
    { key: 'name', header: 'Team member', render: (p) => <span className="font-medium text-carbon">{p.name}</span> },
    { key: 'svc', header: 'Services', render: (p) => (p.serviceIds.length ? p.serviceIds.map(nameOf).join(', ') : <Badge color="orange" size="sm">None: nobody can book</Badge>) },
    { key: 'days', header: 'Works', render: (p) => (p.weeklyRules.length ? [...new Set(p.weeklyRules.map((r) => DAYS[r.dayOfWeek].slice(0, 3)))].join(', ') : <Badge color="orange" size="sm">No hours set</Badge>) },
    { key: 'status', header: 'Status', render: (p) => (p.status === 'active' ? <Badge color="green" size="sm">Active</Badge> : <Badge color="gray" size="sm">On leave</Badge>) },
    { key: 'a', header: 'Actions', align: 'right', render: (p) => (
      <div className="flex flex-wrap justify-end gap-1.5">
        <Button size="xs" variant="outline" onClick={() => setEditing(p)}>Edit</Button>
        <Button size="xs" variant="outline" onClick={() => setRemove(p)}>Remove</Button>
      </div>
    ) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card padding="md">
        <p className="m-0 text-[13px] text-carbon">Add the people who take appointments (doctors, stylists, tutors). Each has their own hours and days off, so two clients can book the same time with two different people. Clients can choose a person or "anyone free". A service with no team member uses the service's own hours.</p>
      </Card>
      <div><Button size="sm" onClick={() => setEditing('new')} disabled={svc.loading}>Add team member</Button></div>
      {list.error ? <p role="alert" className="m-0 text-[13px] text-error">{list.error} <button className="underline" onClick={list.retry}>Retry</button></p> : (
        <Table columns={columns} data={list.data ?? []} keyExtractor={(p) => p._id} loading={list.loading}
          emptyState={{ title: 'No team members yet', description: 'Optional. Add people if more than one person takes appointments.' }} />
      )}
      <ResourcesPanel storeId={storeId} />
      <AgentsPanel storeId={storeId} currency={svc.data?.[0]?.currency ?? 'USD'} />
      {editing && <ProviderModal storeId={storeId} provider={editing === 'new' ? null : editing} services={services} onClose={() => setEditing(null)} onSaved={list.retry} />}
      {remove && (
        <Modal title="Remove this team member?" onClose={() => setRemove(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setRemove(null)}>Keep</Button><Button variant="danger" size="sm" onClick={() => { const p = remove; setRemove(null); void doRemove(p); }}>Remove</Button></>}>
          <p className="m-0 text-[13px] text-slate">"{remove.name}" stops getting new bookings. Appointments already booked with them stay: move or cancel them from the Calendar.</p>
        </Modal>
      )}
    </div>
  );
}
