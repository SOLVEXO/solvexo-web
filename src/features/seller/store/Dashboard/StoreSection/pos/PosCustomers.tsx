import { useState } from 'react';
import { Badge, Button, Card, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { newIdempotencyKey, posWeb, type PosCustomerConfig, type PosCustomerRow } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, fromMinor, moneyMinor, statusLabel, toMinor, when } from './posFormat';

/** The people the shop sells to at the till: find them, see their credit and points, add or edit them, give or take store credit. */
export function PosCustomers({ storeId }: { storeId: string }) {
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useApi(() => posWeb.searchCustomers(storeId, q), `customers:${storeId}:${q}`);
  const [open, setOpen] = useState<string | null>(null);
  const [add, setAdd] = useState(false);
  const canEdit = can('pos.sales.manage');
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;
  const columns: TableColumn<PosCustomerRow>[] = [
    { key: 'n', header: 'Customer', render: (c) => <span className="font-semibold">{c.name}</span> },
    { key: 'p', header: 'Phone', render: (c) => c.phone ?? '-' },
    { key: 'e', header: 'Email', render: (c) => c.email ?? '-' },
    { key: 'k', header: 'Where from', render: (c) => <Badge color={c.kind === 'pos' ? 'blue' : 'gray'}>{c.kind === 'pos' ? 'Added at the till' : 'Online shopper'}</Badge> },
    { key: 'cr', header: 'Store credit', align: 'right', render: (c) => (c.creditBalanceMinor == null ? '-' : moneyMinor(c.creditBalanceMinor, cur, exp)) },
    { key: 'pt', header: 'Points', align: 'right', render: (c) => c.loyaltyPoints ?? 0 },
  ];
  return (
    <div className="flex flex-col gap-4">
      {can('pos.settings.manage') && <LoyaltyRates storeId={storeId} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setQ(typed.trim()); }}>
          <div className="w-full sm:w-72"><Input label="Find a customer" placeholder="Name, phone or email" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
          <Button type="submit" size="sm" variant="outline">Search</Button>
          {q && <Button type="button" size="sm" variant="ghost" onClick={() => { setQ(''); setTyped(''); }}>Clear</Button>}
        </form>
        {canEdit && <Button size="sm" onClick={() => setAdd(true)}>Add a customer</Button>}
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosCustomerRow> columns={columns} data={data?.items ?? []} keyExtractor={(c) => c.id} loading={loading} onRowClick={(c) => setOpen(c.id)}
          emptyState={{ title: q ? 'No customer matches' : 'No customers yet', description: q ? 'Try a different name, phone or email.' : 'Customers added at the till, and your online shoppers, appear here when you search. Showing the first 20.' }} />
      )}
      {open && <Profile storeId={storeId} id={open} onClose={() => setOpen(null)} onChanged={reload} />}
      {add && <CustomerForm storeId={storeId} customer={null} onClose={() => setAdd(false)} onDone={reload} />}
    </div>
  );
}

// ── Loyalty rates ──────────────────────────────────────────────────────────

function LoyaltyRates({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.customerConfig(storeId), `custcfg:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return null;
  return <LoyaltyForm key={JSON.stringify(data.loyalty)} storeId={storeId} cfg={data} onSaved={() => { toast.success('Loyalty rates saved'); reload(); }} />;
}

function LoyaltyForm({ storeId, cfg, onSaved }: { storeId: string; cfg: PosCustomerConfig; onSaved: () => void }) {
  const exp = cfg.currencyExponent;
  const [earn, setEarn] = useState(fromMinor(cfg.loyalty.earnSpendMinor, exp));
  const [redeem, setRedeem] = useState(fromMinor(cfg.loyalty.redeemMinorPerPoint, exp));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    const e = earn.trim() === '' ? null : toMinor(earn, exp); const r = redeem.trim() === '' ? null : toMinor(redeem, exp);
    if ((e !== null && (!Number.isFinite(e) || e < 1)) || (r !== null && (!Number.isFinite(r) || r < 1))) { setError('Enter an amount above zero, or leave it empty to switch it off.'); return; }
    setBusy(true); setError('');
    try { await posWeb.setLoyaltyRates(storeId, { earnSpendMinor: e, redeemMinorPerPoint: r }); onSaved(); } catch (x) { setError(errText(x)); } finally { setBusy(false); }
  }
  return (
    <Card padding="md">
      <h3 className="m-0 text-[14px] font-semibold text-carbon">Points at the till</h3>
      <p className="m-0 mb-3 text-[12px] text-slate">How customers earn and spend points on POS sales. Leave a box empty to switch that side off. Amounts are in {cfg.currency}.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label="Spend this much to earn 1 point" inputMode="decimal" value={earn} onChange={(e) => setEarn(e.target.value)} />
        <Input label="Each point is worth" inputMode="decimal" value={redeem} onChange={(e) => setRedeem(e.target.value)} />
      </div>
      {!cfg.loyalty.enabled && <p className="m-0 mt-2 text-[12px] text-slate">The online loyalty program is off, so points are not collected yet.</p>}
      {error && <p role="alert" className="m-0 mt-2 text-[13px] text-error">{error}</p>}
      <div className="mt-3"><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save rates'}</Button></div>
    </Card>
  );
}

// ── Customer dialog ────────────────────────────────────────────────────────

function Profile({ storeId, id, onClose, onChanged }: { storeId: string; id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.customerProfile(storeId, id), `profile:${storeId}:${id}`);
  const credit = useApi(() => posWeb.customerCredit(storeId, id), `credit:${storeId}:${id}`, can('pos.sales.manage'));
  const [edit, setEdit] = useState(false);
  const [adjust, setAdjust] = useState(false);
  const c = data?.customer; const exp = data?.currencyExponent ?? 2;
  const refresh = () => { reload(); credit.reload(); onChanged(); };
  return (
    <Modal title={c?.name ?? 'Customer'} onClose={onClose} width={620}>
      {error ? <ErrorLine message={error} onRetry={reload} /> : loading || !data || !c ? <p className="m-0 text-[13px] text-slate">Loading...</p> : (
        <div className="flex flex-col gap-4 text-[13px] text-carbon">
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
            <Row label="Phone" value={c.phone} /><Row label="Email" value={c.email} /><Row label="Address" value={c.address} /><Row label="Group" value={c.group} />
            <Row label="Tax number (NTN)" value={c.ntn} /><Row label="CNIC" value={c.cnic} />
          </div>
          {c.notes && <p className="m-0 text-slate">{c.notes}</p>}
          {can('pos.settings.manage') && <CustomerPriceBook key={c.priceBookId ?? ''} storeId={storeId} customerId={c.id} current={c.priceBookId ?? null} onSaved={refresh} />}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Store credit" value={data.creditBalanceMinor == null ? '-' : moneyMinor(data.creditBalanceMinor, data.currency, exp)} />
            <Stat label="Points" value={`${data.loyalty.points}${data.loyalty.tier ? ` (${data.loyalty.tier})` : ''}`} />
            <Stat label="Visits" value={String(data.orderCount)} />
            <Stat label="Spent in total" value={data.lifetimeSpendMinor == null ? '-' : moneyMinor(data.lifetimeSpendMinor, data.currency, exp)} />
          </div>
          <div className="flex flex-wrap gap-2">
            {c.kind === 'pos' && can('pos.sales.manage') && <Button size="sm" variant="outline" onClick={() => setEdit(true)}>Edit details</Button>}
            {can('pos.refund') && data.creditBalanceMinor != null && <Button size="sm" variant="outline" onClick={() => setAdjust(true)}>Add or remove store credit</Button>}
          </div>
          {data.recentSales.length > 0 && (
            <div>
              <h4 className="m-0 mb-1 text-[13px] font-semibold">Recent sales</h4>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {data.recentSales.map((s) => <li key={s.id} className="flex justify-between gap-3"><span>{s.number} <span className="text-slate">{when(s.at)} - {statusLabel(s.status)}</span></span><span>{moneyMinor(s.totalMinor, data.currency, exp)}</span></li>)}
              </ul>
            </div>
          )}
          {credit.data?.enabled && credit.data.items.length > 0 && (
            <div>
              <h4 className="m-0 mb-1 text-[13px] font-semibold">Store credit history</h4>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {credit.data.items.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3"><span className="capitalize">{e.type.replace(/_/g, ' ')} <span className="text-slate">{when(e.at)}{e.note ? ` - ${e.note}` : ''}</span></span><span className={e.amountMinor < 0 ? 'text-error' : ''}>{moneyMinor(e.amountMinor, data.currency, exp)}</span></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {edit && c && <CustomerForm storeId={storeId} customer={c} onClose={() => setEdit(false)} onDone={() => { toast.success('Customer saved'); refresh(); }} />}
      {adjust && data && <CreditDialog storeId={storeId} id={id} currency={data.currency} exp={exp} onClose={() => setAdjust(false)} onDone={() => { toast.success('Store credit updated'); refresh(); }} />}
    </Modal>
  );
}

function CustomerPriceBook({ storeId, customerId, current, onSaved }: { storeId: string; customerId: string; current: string | null; onSaved: () => void }) {
  const toast = useToast();
  const { data } = useApi(() => posWeb.priceBooks(storeId), `books:${storeId}`);
  const [busy, setBusy] = useState(false);
  if (!data?.books.length) return null;
  async function assign(id: string) {
    setBusy(true);
    try { await posWeb.assignPriceBook(storeId, customerId, id || null); toast.success(id ? 'Price book given to this customer' : 'Price book removed'); onSaved(); }
    catch (e) { toast.error(errText(e)); } finally { setBusy(false); }
  }
  return (
    <Select label="Price book" value={current ?? ''} disabled={busy} onChange={(e) => void assign(e.target.value)}>
      <option value="">Normal prices</option>
      {data.books.map((b) => <option key={b.id} value={b.id}>{b.name}{b.active ? '' : ' (off)'}</option>)}
    </Select>
  );
}

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (value ? <div className="flex justify-between gap-3"><span className="text-slate">{label}</span><span className="text-right">{value}</span></div> : null);
const Stat = ({ label, value }: { label: string; value: string }) => <Card padding="sm"><p className="m-0 text-[11px] text-slate">{label}</p><p className="m-0 text-[15px] font-semibold">{value}</p></Card>;

function CustomerForm({ storeId, customer, onClose, onDone }: { storeId: string; customer: PosCustomerRow | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [address, setAddress] = useState(customer?.address ?? '');
  const [group, setGroup] = useState(customer?.group ?? '');
  const [ntn, setNtn] = useState(customer?.ntn ?? '');
  const [notes, setNotes] = useState(customer?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [key] = useState(newIdempotencyKey);
  async function save() {
    if (!name.trim()) { setError('A name is required.'); return; }
    setBusy(true); setError('');
    const body = { name: name.trim(), phone: phone.trim(), email: email.trim(), address: address.trim(), group: group.trim(), ntn: ntn.trim(), notes: notes.trim() };
    try { if (customer) await posWeb.updateCustomer(storeId, customer.id, body); else await posWeb.createCustomer(storeId, body, key); onDone(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title={customer ? 'Edit customer' : 'Add a customer'} onClose={onClose} width={480} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Input label="Name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
        <Input label="Phone (digits only)" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
        <Input label="Email" type="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Address" value={address} maxLength={300} onChange={(e) => setAddress(e.target.value)} />
        <Input label="Group (for example Wholesale)" value={group} maxLength={60} onChange={(e) => setGroup(e.target.value)} />
        <Input label="Tax number (NTN)" value={ntn} maxLength={30} onChange={(e) => setNtn(e.target.value)} />
        <Input label="Notes" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}

function CreditDialog({ storeId, id, currency, exp, onClose, onDone }: { storeId: string; id: string; currency: string; exp: number; onClose: () => void; onDone: () => void }) {
  const [dir, setDir] = useState<'add' | 'remove'>('add');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [key] = useState(newIdempotencyKey);
  async function save() {
    const m = toMinor(amount, exp);
    if (!Number.isFinite(m) || m <= 0) { setError('Enter an amount above zero.'); return; }
    if (!note.trim()) { setError('Say why.'); return; }
    setBusy(true); setError('');
    try { await posWeb.adjustCredit(storeId, id, { amountMinor: dir === 'add' ? m : -m, note: note.trim() }, key); onDone(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title="Store credit" onClose={onClose} width={440} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Select aria-label="Add or remove" value={dir} onChange={(e) => setDir(e.target.value as 'add' | 'remove')}><option value="add">Add credit</option><option value="remove">Remove credit</option></Select>
        <Input label={`Amount (${currency})`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Input label="Reason" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}
