import { useState } from 'react';
import { Badge, Button, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { posWeb, type PosDevice, type PosEmployee, type PosRegister } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, statusLabel, when } from './posFormat';

/** The things a till needs to exist: registers (drawers), the devices signed in to them, and the PIN team who work them. */
export function PosPeople({ storeId }: { storeId: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Registers storeId={storeId} />
      <Devices storeId={storeId} />
      <Team storeId={storeId} />
    </div>
  );
}

function SectionTitle({ title, hint, action }: { title: string; hint: string; action?: React.ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
      <div><h3 className="m-0 text-[14px] font-semibold text-carbon">{title}</h3><p className="m-0 text-[12px] text-slate">{hint}</p></div>
      {action}
    </div>
  );
}

// ── Registers ──────────────────────────────────────────────────────────────

function Registers({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.registers(storeId), `registers:${storeId}`);
  const [form, setForm] = useState<{ id?: string; name: string; float: string } | null>(null);
  const [remove, setRemove] = useState<PosRegister | null>(null);
  const manage = can('pos.devices.manage');
  const columns: TableColumn<PosRegister>[] = [
    { key: 'n', header: 'Register', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'f', header: 'Opening cash', align: 'right', render: (r) => r.defaultFloatCash },
    { key: 's', header: 'Status', render: (r) => <Badge color={r.status === 'active' ? 'green' : 'gray'}>{statusLabel(r.status)}</Badge> },
    { key: 'a', header: 'Actions', render: (r) => (manage ? (
      <div className="flex gap-1.5">
        <Button size="xs" variant="outline" onClick={() => setForm({ id: r._id, name: r.name, float: String(r.defaultFloatCash) })}>Edit</Button>
        <Button size="xs" variant="danger" onClick={() => setRemove(r)}>Remove</Button>
      </div>
    ) : null) },
  ];
  async function save() {
    if (!form) return;
    const name = form.name.trim();
    if (!name) throw new Error('Give the register a name.');
    const defaultFloatCash = Number(form.float || 0);
    if (!Number.isFinite(defaultFloatCash) || defaultFloatCash < 0) throw new Error('Opening cash must be a number.');
    if (form.id) await posWeb.updateRegister(storeId, form.id, { name, defaultFloatCash }); else await posWeb.addRegister(storeId, { name, defaultFloatCash });
    toast.success(form.id ? 'Register updated' : 'Register added'); reload();
  }
  return (
    <section>
      <SectionTitle title="Registers" hint="A register is one cash drawer. A POS device is signed in to one register."
        action={manage ? <Button size="sm" onClick={() => setForm({ name: '', float: '0' })}>Add register</Button> : undefined} />
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosRegister> columns={columns} data={data ?? []} keyExtractor={(r) => r._id} loading={loading}
          emptyState={{ title: 'No registers yet', description: 'Add a register, then sign in to it from the POS app.' }} />
      )}
      {form && <FormDialog title={form.id ? 'Edit register' : 'Add register'} onClose={() => setForm(null)} onSave={save}>
        <Input label="Name" value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Opening cash (float)" inputMode="decimal" value={form.float} onChange={(e) => setForm({ ...form, float: e.target.value })} />
      </FormDialog>}
      {remove && <Confirm title={`Remove ${remove.name}?`} text="A register with an open shift cannot be removed. Devices signed in to it should be signed out first." confirmLabel="Remove" onClose={() => setRemove(null)}
        onConfirm={async () => { await posWeb.removeRegister(storeId, remove._id); toast.success('Register removed'); reload(); }} />}
    </section>
  );
}

// ── Devices ────────────────────────────────────────────────────────────────

function Devices({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.devices(storeId), `devices:${storeId}`);
  const { data: registers } = useApi(() => posWeb.registers(storeId), `registers:${storeId}`);
  const [revoke, setRevoke] = useState<PosDevice | null>(null);
  const manage = can('pos.devices.manage');
  const regName = (id: string) => registers?.find((r) => r._id === id)?.name ?? '-';
  const columns: TableColumn<PosDevice>[] = [
    { key: 'n', header: 'Device', render: (d) => <span className="font-semibold">{d.name}</span> },
    { key: 'p', header: 'Type', render: (d) => d.platform ?? '-' },
    { key: 'r', header: 'Register', render: (d) => regName(d.registerId) },
    { key: 'l', header: 'Last seen', render: (d) => (d.lastSeenAt ? when(d.lastSeenAt) : 'Never') },
    { key: 's', header: 'Status', render: (d) => <Badge color={d.status === 'active' ? 'green' : 'gray'}>{statusLabel(d.status)}</Badge> },
    { key: 'a', header: 'Actions', render: (d) => (manage && d.status === 'active' ? <Button size="xs" variant="danger" onClick={() => setRevoke(d)}>Sign out device</Button> : null) },
  ];
  return (
    <section>
      <SectionTitle title="Devices" hint="Phones and tablets signed in to the POS app. A new device is signed in from the app itself." />
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosDevice> columns={columns} data={data ?? []} keyExtractor={(d) => d._id} loading={loading}
          emptyState={{ title: 'No devices yet', description: 'Install the Solvexo POS app and sign in with your account to register a device.' }} />
      )}
      {revoke && <Confirm title={`Sign out ${revoke.name}?`} text="The device is cut off at once. Sales it saved while offline stay on it and are not lost, but it cannot sell until it is signed in again." confirmLabel="Sign out" onClose={() => setRevoke(null)}
        onConfirm={async () => { await posWeb.revokeDevice(storeId, revoke._id); toast.success('Device signed out'); reload(); }} />}
    </section>
  );
}

// ── Team ───────────────────────────────────────────────────────────────────

type TeamForm = { id?: string; name: string; email: string; pin: string; role: 'cashier' | 'manager'; status: string };

function Team({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.employees(storeId), `employees:${storeId}`);
  const [form, setForm] = useState<TeamForm | null>(null);
  const [pin, setPin] = useState<PosEmployee | null>(null);
  const [remove, setRemove] = useState<PosEmployee | null>(null);
  const manage = can('pos.team.manage');
  const locked = (e: PosEmployee) => !!e.pinLockedUntil && new Date(e.pinLockedUntil).getTime() > Date.now();
  const columns: TableColumn<PosEmployee>[] = [
    { key: 'n', header: 'Name', render: (e) => <span className="font-semibold">{e.name}</span> },
    { key: 'e', header: 'Email', render: (e) => e.email },
    { key: 'r', header: 'Role', render: (e) => <span className="capitalize">{e.role}</span> },
    { key: 's', header: 'Status', render: (e) => (locked(e) ? <Badge color="yellow">PIN locked</Badge> : <Badge color={e.status === 'active' ? 'green' : 'gray'}>{statusLabel(e.status)}</Badge>) },
    { key: 'a', header: 'Actions', render: (e) => (manage ? (
      <div className="flex flex-wrap gap-1.5">
        <Button size="xs" variant="outline" onClick={() => setForm({ id: e._id, name: e.name, email: e.email, pin: '', role: e.role, status: e.status })}>Edit</Button>
        <Button size="xs" variant="outline" onClick={() => setPin(e)}>Reset PIN</Button>
        {locked(e) && <Button size="xs" variant="outline" onClick={() => void posWeb.unlockPin(storeId, e._id).then(() => { toast.success('PIN unlocked'); reload(); }).catch((x) => toast.error(errText(x)))}>Unlock</Button>}
        <Button size="xs" variant="danger" onClick={() => setRemove(e)}>Remove</Button>
      </div>
    ) : null) },
  ];
  async function save() {
    if (!form) return;
    const name = form.name.trim();
    if (!name) throw new Error('Enter a name.');
    if (form.id) {
      await posWeb.updateEmployee(storeId, form.id, { name, role: form.role, status: form.status });
    } else {
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) throw new Error('Enter a valid email.');
      if (!/^\d{4}$/.test(form.pin)) throw new Error('The PIN must be exactly 4 digits.');
      await posWeb.addEmployee(storeId, { name, email: form.email.trim(), pin: form.pin, role: form.role });
    }
    toast.success(form.id ? 'Team member updated' : 'Team member added'); reload();
  }
  return (
    <section>
      <SectionTitle title="Team" hint="The people who work the till with a 4-digit PIN. This is separate from your dashboard staff."
        action={manage ? <Button size="sm" onClick={() => setForm({ name: '', email: '', pin: '', role: 'cashier', status: 'active' })}>Add team member</Button> : undefined} />
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosEmployee> columns={columns} data={data ?? []} keyExtractor={(e) => e._id} loading={loading}
          emptyState={{ title: 'No team members yet', description: 'Add a cashier or manager, then they sign in to the POS app with their PIN.' }} />
      )}
      {form && <FormDialog title={form.id ? 'Edit team member' : 'Add team member'} onClose={() => setForm(null)} onSave={save}>
        <Input label="Name" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        {!form.id && <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
        {!form.id && <Input label="4-digit PIN" inputMode="numeric" maxLength={4} value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })} />}
        <Select aria-label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'cashier' | 'manager' })}>
          <option value="cashier">Cashier: sells and handles small returns</option><option value="manager">Manager: also approves refunds, discounts and cash</option>
        </Select>
        {form.id && <Select aria-label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive (cannot sign in)</option></Select>}
      </FormDialog>}
      {pin && <ResetPinDialog employee={pin} onClose={() => setPin(null)} onSave={async (v) => { await posWeb.resetPin(storeId, pin._id, v); toast.success('PIN changed'); reload(); }} />}
      {remove && <Confirm title={`Remove ${remove.name}?`} text="They can no longer sign in to the POS app. Their past sales stay in your records." confirmLabel="Remove" onClose={() => setRemove(null)}
        onConfirm={async () => { await posWeb.removeEmployee(storeId, remove._id); toast.success('Team member removed'); reload(); }} />}
    </section>
  );
}

function ResetPinDialog({ employee, onClose, onSave }: { employee: PosEmployee; onClose: () => void; onSave: (pin: string) => Promise<void> }) {
  const [v, setV] = useState('');
  return (
    <Confirm title={`Reset PIN for ${employee.name}`} text="Choose a new 4-digit PIN. Any till they are signed in to is signed out." confirmLabel="Change PIN" danger={false} onClose={onClose}
      onConfirm={async () => { if (!/^\d{4}$/.test(v)) throw new Error('The PIN must be exactly 4 digits.'); await onSave(v); }}>
      <div className="mt-3"><Input label="New PIN" inputMode="numeric" maxLength={4} value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} /></div>
    </Confirm>
  );
}

/** A small form dialog: Save runs `onSave`; a thrown message is shown inside the dialog and the dialog stays open. */
function FormDialog({ title, onClose, onSave, children }: { title: string; onClose: () => void; onSave: () => Promise<void>; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    setBusy(true); setError('');
    try { await onSave(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title={title} onClose={onClose} width={460} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void run()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">{children}{error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}</div>
    </Modal>
  );
}
