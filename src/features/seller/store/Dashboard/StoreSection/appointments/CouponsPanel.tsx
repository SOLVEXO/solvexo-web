import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiCreateCoupon, apiListCoupons, apiRemoveCoupon, apiUpdateCoupon, type BookingCoupon, type CouponKind } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Badge, Button, Card, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { money } from './money';

const KIND_LABEL: Record<CouponKind, string> = { percent: 'Percent off', fixed: 'Amount off', certificate: 'Gift certificate' };

function CouponModal({ storeId, currency, onClose, onSaved }: { storeId: string; currency: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [kind, setKind] = useState<CouponKind>('percent');
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save() {
    const v = Number(value);
    if (!(v > 0)) { setErr('Enter an amount more than zero.'); return; }
    if (kind === 'percent' && v > 100) { setErr('A percentage can be at most 100.'); return; }
    const clean = code.replace(/[^a-zA-Z0-9]/g, '');
    if (clean && clean.length < 4) { setErr('The code needs at least 4 letters or digits (leave it empty to make one).'); return; }
    if (kind !== 'certificate' && !clean) { setErr('Type the code customers will enter.'); return; }
    setBusy(true); setErr('');
    try {
      await apiCreateCoupon(storeId, {
        kind, value: v, ...(clean ? { code: clean } : {}), ...(Number(minPrice) > 0 ? { minPrice: Number(minPrice) } : {}),
        ...(Number(maxUses) > 0 ? { maxUses: Math.floor(Number(maxUses)) } : {}), ...(endsAt ? { endsAt: new Date(`${endsAt}T23:59:59`).toISOString() } : {}),
        ...(recipient.trim() ? { recipientEmail: recipient.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}),
      });
      toast.success('Saved'); onSaved(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title="New code" onClose={onClose} width={520}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void save()}>Create</Button></>}>
      <div className="flex flex-col gap-4 text-[13px]">
        <Select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value as CouponKind)}>
          <option value="percent">Percent off the booking</option><option value="fixed">Fixed amount off</option><option value="certificate">Gift certificate (a balance to spend)</option>
        </Select>
        <Input label={kind === 'percent' ? 'Percent' : `Amount (${currency})`} type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} />
        <Input label={kind === 'certificate' ? 'Code (empty = made for you)' : 'Code customers type'} value={code} maxLength={30} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        {kind !== 'certificate' && <Input label="Only for bookings of at least (optional)" type="number" min={0} value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />}
        {kind !== 'certificate' && <Input label="Total uses allowed (empty = unlimited)" type="number" min={0} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />}
        <Input label="Valid until (optional)" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        {kind === 'certificate' && <Input label="Who it is for (email, optional note only)" value={recipient} maxLength={200} onChange={(e) => setRecipient(e.target.value)} />}
        <Input label="Note for yourself (optional)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        <p className="m-0 text-slate">The value of a code cannot be changed after it is made. Make a new one instead. A booking that used a code gives it back if the booking is cancelled.</p>
        {err && <p role="alert" className="m-0 text-error">{err}</p>}
      </div>
    </Modal>
  );
}

/** Discount codes and gift certificates for appointments. You sell or give certificates yourself; customers type the code when booking. */
export function CouponsPanel({ storeId, currency }: { storeId: string; currency: string }) {
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [remove, setRemove] = useState<BookingCoupon | null>(null);
  const list = useKeyedLoad(() => apiListCoupons(storeId), `bk-coupons:${storeId}`);

  async function toggle(c: BookingCoupon) {
    try { await apiUpdateCoupon(storeId, c._id, { status: c.status === 'active' ? 'inactive' : 'active' }); list.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }
  async function doRemove(c: BookingCoupon) {
    try { await apiRemoveCoupon(storeId, c._id); toast.success('Removed'); list.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  const columns: TableColumn<BookingCoupon>[] = [
    { key: 'code', header: 'Code', render: (c) => <code>{c.code}</code> },
    { key: 'kind', header: 'Type', render: (c) => KIND_LABEL[c.kind] },
    { key: 'value', header: 'Value', render: (c) => (c.kind === 'percent' ? `${c.value}%` : c.kind === 'fixed' ? money(c.value, currency) : `${money(c.balance, currency)} of ${money(c.value, currency)} left`) },
    { key: 'used', header: 'Used', render: (c) => (c.maxUses > 0 ? `${c.usedCount} / ${c.maxUses}` : String(c.usedCount)) },
    { key: 'status', header: 'Status', render: (c) => (c.status === 'active' ? <Badge color="green" size="sm">Active</Badge> : <Badge color="gray" size="sm">Off</Badge>) },
    { key: 'a', header: 'Actions', align: 'right', render: (c) => (
      <div className="flex flex-wrap justify-end gap-1.5">
        <Button size="xs" variant="outline" onClick={() => void toggle(c)}>{c.status === 'active' ? 'Turn off' : 'Turn on'}</Button>
        <Button size="xs" variant="outline" onClick={() => setRemove(c)}>Remove</Button>
      </div>
    ) },
  ];

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Discount codes and gift certificates</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Customers type the code when they book. A gift certificate is a code with money on it that can be spent over one or more bookings.</p>
      </div>
      <div><Button size="sm" onClick={() => setAdding(true)}>New code</Button></div>
      {list.error ? <p role="alert" className="m-0 text-[13px] text-error">{list.error} <button className="underline" onClick={list.retry}>Retry</button></p> : (
        <Table columns={columns} data={list.data ?? []} keyExtractor={(c) => c._id} loading={list.loading} emptyState={{ title: 'No codes yet', description: 'Optional. Create a code to run an offer or sell a gift certificate.' }} />
      )}
      {adding && <CouponModal storeId={storeId} currency={currency} onClose={() => setAdding(false)} onSaved={list.retry} />}
      {remove && (
        <Modal title="Remove this code?" onClose={() => setRemove(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setRemove(null)}>Keep</Button><Button variant="danger" size="sm" onClick={() => { const c = remove; setRemove(null); void doRemove(c); }}>Remove</Button></>}>
          <p className="m-0 text-[13px] text-slate">"{remove.code}" stops working. Bookings that already used it keep their discount.</p>
        </Modal>
      )}
    </Card>
  );
}
