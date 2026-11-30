import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, DateField, Input, Modal, Select, Textarea } from '@/components/comman/ui';
import {
  ACCOUNT_TYPE_LABELS, MONEY_FROM, MONEY_FROM_LABELS, apiAddBookAccount, apiAddBookAsset, apiAddBookExpense, apiAddJournal, apiBookTransfer, apiDisposeBookAsset,
  type AccountType, type BookAccount, type BookAsset, type MoneyFrom,
} from '@/api/services/books';
import { formatPKR } from '@/api/services/salesOps';
import { shrinkPhoto } from '../sales/visits/visitPhoto';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { today } from '../payroll/payroll.utils';

const digits = (s: string) => s.replace(/[^\d.]/g, '');
const Footer = ({ onClose, busy, label, onSave, disabled }: { onClose: () => void; busy: boolean; label: string; onSave: () => void; disabled?: boolean }) => (
  <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={disabled} onClick={onSave}>{label}</Button></div>
);
const accountLabel = (a: BookAccount) => `${a.code} · ${a.name}`;

// ── Expense ───────────────────────────────────────────────────────────────────

export function ExpenseModal({ accounts, onClose, onSaved }: { accounts: BookAccount[]; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const expenseAccounts = accounts.filter(a => a.type === 'expense' && !a.archived);
  const [f, setF] = useState({ date: today(), accountKey: expenseAccounts[0]?.key ?? '', amount: '', paidFrom: 'bank' as MoneyFrom, vendor: '', note: '' });
  const [bill, setBill] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const amount = Number(f.amount);
  const save = async () => {
    setBusy(true);
    try {
      await apiAddBookExpense({ date: f.date, accountKey: f.accountKey, amountPKR: amount, paidFrom: f.paidFrom, vendor: f.vendor.trim() || null, note: f.note.trim() || null, receipt: bill });
      toast.success('Expense recorded.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not record the expense.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="Record an expense" onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Record expense" onSave={save} disabled={!(amount > 0) || !f.accountKey} />}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Date" value={f.date} max={today()} onValueChange={v => setF({ ...f, date: v })} />
          <Input label="Amount (PKR)" inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: digits(e.target.value) })} />
        </div>
        <Select label="What for" value={f.accountKey} onChange={e => setF({ ...f, accountKey: e.target.value })}>
          {expenseAccounts.map(a => <option key={a.key} value={a.key}>{a.name}</option>)}
        </Select>
        <Select label="Paid from" value={f.paidFrom} onChange={e => setF({ ...f, paidFrom: e.target.value as MoneyFrom })}>
          {MONEY_FROM.map(m => <option key={m} value={m}>{MONEY_FROM_LABELS[m]}</option>)}
        </Select>
        <Input label="Paid to (optional)" placeholder="e.g. landlord, Google, K-Electric" value={f.vendor} onChange={e => setF({ ...f, vendor: e.target.value })} />
        <Textarea label="Note (optional)" rows={2} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
        <div>
          <p className="mb-[5px] text-[12px] font-medium text-charcoal">Bill photo (optional)</p>
          {bill ? (
            <div className="flex items-center gap-3"><img src={bill} alt="Bill" className="h-16 w-16 rounded-lg border border-bone object-cover" /><Button size="xs" variant="ghost" onClick={() => setBill(null)}>Remove</Button></div>
          ) : (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-bone px-3 py-2 text-[12.5px] text-charcoal hover:border-brand-orange/50">
              <Plus size={13} /> Add a photo
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async e => {
                const file = e.target.files?.[0];
                if (!file) return;
                try { setBill(await shrinkPhoto(file)); } catch { toast.error('That photo could not be read. Try another one.'); }
              }} />
            </label>
          )}
        </div>
      </div>
    </Modal>
  );
}

// ── Transfer ──────────────────────────────────────────────────────────────────

export function TransferModal({ accounts, onClose, onSaved }: { accounts: BookAccount[]; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const money = accounts.filter(a => (a.type === 'asset' || a.type === 'liability') && !a.archived);
  const [f, setF] = useState({ date: today(), from: 'gateway_clearing', to: 'bank', amount: '', fee: '', note: '' });
  const [busy, setBusy] = useState(false);
  const amount = Number(f.amount), fee = Number(f.fee || 0);
  const save = async () => {
    setBusy(true);
    try { await apiBookTransfer({ date: f.date, from: f.from, to: f.to, amountPKR: amount, feePKR: fee || undefined, note: f.note.trim() || undefined }); toast.success('Transfer recorded.'); onSaved(); }
    catch (e) { toast.error(errMsg(e, 'Could not record the transfer.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="Move money between accounts" onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Record transfer" onSave={save} disabled={!(amount > 0) || f.from === f.to || fee > amount} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12px] text-slate">For example, Stripe paying out to the bank, or cash deposited. Charges taken on the way are booked as bank charges.</p>
        <div className="grid grid-cols-2 gap-3">
          <Select label="From" value={f.from} onChange={e => setF({ ...f, from: e.target.value })}>{money.map(a => <option key={a.key} value={a.key}>{a.name}</option>)}</Select>
          <Select label="To" value={f.to} onChange={e => setF({ ...f, to: e.target.value })}>{money.map(a => <option key={a.key} value={a.key}>{a.name}</option>)}</Select>
          <Input label="Amount sent (PKR)" inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: digits(e.target.value) })} />
          <Input label="Charges (PKR, optional)" inputMode="decimal" value={f.fee} onChange={e => setF({ ...f, fee: digits(e.target.value) })} />
        </div>
        <DateField label="Date" value={f.date} max={today()} onValueChange={v => setF({ ...f, date: v })} />
        {amount > 0 && <p className="text-[12px] text-slate">{formatPKR(amount - fee)} arrives; {formatPKR(fee)} is charges.</p>}
        <Input label="Note (optional)" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      </div>
    </Modal>
  );
}

// ── Manual journal entry ──────────────────────────────────────────────────────

/** The journal check is to the paisa, so its totals show the paisa too. */
const paisaExact = (n: number) => `PKR ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function JournalModal({ accounts, onClose, onSaved }: { accounts: BookAccount[]; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const active = accounts.filter(a => !a.archived);
  const [head, setHead] = useState({ date: today(), reference: '', memo: '' });
  const [lines, setLines] = useState([{ accountKey: '', debit: '', credit: '' }, { accountKey: '', debit: '', credit: '' }]);
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: Partial<(typeof lines)[number]>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const debit = lines.reduce((t, l) => t + (Number(l.debit) || 0), 0), credit = lines.reduce((t, l) => t + (Number(l.credit) || 0), 0);
  const balanced = debit > 0 && Math.round(debit * 100) === Math.round(credit * 100);
  const save = async () => {
    setBusy(true);
    try {
      await apiAddJournal({ date: head.date, reference: head.reference.trim() || undefined, memo: head.memo.trim() || undefined,
        lines: lines.filter(l => l.accountKey && (Number(l.debit) || Number(l.credit))).map(l => ({ accountKey: l.accountKey, debitPKR: Number(l.debit) || 0, creditPKR: Number(l.credit) || 0 })) });
      toast.success('Journal entry posted.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not post the entry.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="New journal entry" onClose={onClose} width={720} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Post entry" onSave={save} disabled={!balanced} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12px] text-slate">For owner’s capital, loans, drawings or corrections. Debits must equal credits.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <DateField label="Date" value={head.date} onValueChange={v => setHead({ ...head, date: v })} />
          <Input label="Reference (optional)" value={head.reference} onChange={e => setHead({ ...head, reference: e.target.value })} />
          <Input label="Description (optional)" value={head.memo} onChange={e => setHead({ ...head, memo: e.target.value })} />
        </div>
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_110px_auto] items-end gap-2">
            <Select label={i === 0 ? 'Account' : undefined} aria-label={i === 0 ? undefined : `Account, line ${i + 1}`} value={l.accountKey} onChange={e => set(i, { accountKey: e.target.value })}>
              <option value="">Choose an account</option>
              {active.map(a => <option key={a.key} value={a.key}>{accountLabel(a)}</option>)}
            </Select>
            <Input label={i === 0 ? 'Debit' : undefined} aria-label={i === 0 ? undefined : `Debit, line ${i + 1}`} inputMode="decimal" value={l.debit} onChange={e => set(i, { debit: digits(e.target.value), credit: '' })} />
            <Input label={i === 0 ? 'Credit' : undefined} aria-label={i === 0 ? undefined : `Credit, line ${i + 1}`} inputMode="decimal" value={l.credit} onChange={e => set(i, { credit: digits(e.target.value), debit: '' })} />
            <button type="button" aria-label={`Remove line ${i + 1}`} disabled={lines.length <= 2} onClick={() => setLines(lines.filter((_, j) => j !== i))} className="mb-[18px] bg-transparent border-0 text-slate hover:text-error disabled:opacity-30 cursor-pointer"><Trash2 size={14} /></button>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3">
          <Button size="xs" variant="ghost" onClick={() => setLines([...lines, { accountKey: '', debit: '', credit: '' }])}><Plus size={12} /> Add a line</Button>
          <p className={`text-[12.5px] ${balanced ? 'text-slate' : 'text-error'}`}>Debits {paisaExact(debit)} · Credits {paisaExact(credit)}</p>
        </div>
      </div>
    </Modal>
  );
}

// ── Fixed asset ───────────────────────────────────────────────────────────────

export function AssetModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({ name: '', category: '', purchaseDate: today(), cost: '', salvage: '', life: '36', paidFrom: 'bank' as MoneyFrom });
  const [busy, setBusy] = useState(false);
  const cost = Number(f.cost), salvage = Number(f.salvage || 0), life = Number(f.life);
  const monthly = cost > salvage && life > 0 ? (cost - salvage) / life : 0;
  const save = async () => {
    setBusy(true);
    try {
      await apiAddBookAsset({ name: f.name.trim(), category: f.category.trim() || undefined, purchaseDate: f.purchaseDate, costPKR: cost, salvagePKR: salvage || undefined, usefulLifeMonths: life, paidFrom: f.paidFrom });
      toast.success('Asset recorded.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not record the asset.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="Add a fixed asset" onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Add asset" onSave={save} disabled={!f.name.trim() || !(cost > 0) || !(life > 0) || salvage >= cost} />}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Name" placeholder="e.g. MacBook Pro" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
          <Input label="Category (optional)" placeholder="e.g. Computers" value={f.category} onChange={e => setF({ ...f, category: e.target.value })} />
          <DateField label="Bought on" value={f.purchaseDate} max={today()} onValueChange={v => setF({ ...f, purchaseDate: v })} />
          <Input label="Cost (PKR)" inputMode="decimal" value={f.cost} onChange={e => setF({ ...f, cost: digits(e.target.value) })} />
          <Input label="Useful life (months)" inputMode="numeric" value={f.life} onChange={e => setF({ ...f, life: e.target.value.replace(/\D/g, '') })} />
          <Input label="Value at the end (PKR, optional)" inputMode="decimal" value={f.salvage} onChange={e => setF({ ...f, salvage: digits(e.target.value) })} />
        </div>
        <Select label="Paid from" value={f.paidFrom} onChange={e => setF({ ...f, paidFrom: e.target.value as MoneyFrom })}>
          {MONEY_FROM.map(m => <option key={m} value={m}>{MONEY_FROM_LABELS[m]}</option>)}
        </Select>
        {monthly > 0 && <p className="text-[12px] text-slate">Depreciation of {formatPKR(monthly)} a month is booked at the end of each month, from the month it was bought.</p>}
      </div>
    </Modal>
  );
}

export function DisposeModal({ asset, onClose, onSaved }: { asset: BookAsset; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({ date: today(), proceeds: '', into: 'bank' as 'bank' | 'cash' | 'wallet' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await apiDisposeBookAsset(asset._id, { date: f.date, proceedsPKR: Number(f.proceeds || 0), into: f.into }); toast.success('Asset disposed of.'); onSaved(); }
    catch (e) { toast.error(errMsg(e, 'Could not record the disposal.')); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Sell or write off ${asset.name}`} onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Record disposal" onSave={save} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12px] text-slate">Book value today: {formatPKR(asset.bookValuePKR)}. Selling it for more is a gain, for less a loss. Leave the amount at 0 for a write-off.</p>
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Date" value={f.date} min={asset.purchaseDate} max={today()} onValueChange={v => setF({ ...f, date: v })} />
          <Input label="Sold for (PKR)" inputMode="decimal" value={f.proceeds} onChange={e => setF({ ...f, proceeds: digits(e.target.value) })} />
        </div>
        <Select label="Money received into" value={f.into} onChange={e => setF({ ...f, into: e.target.value as 'bank' | 'cash' | 'wallet' })}>
          <option value="bank">{MONEY_FROM_LABELS.bank}</option><option value="cash">{MONEY_FROM_LABELS.cash}</option><option value="wallet">{MONEY_FROM_LABELS.wallet}</option>
        </Select>
      </div>
    </Modal>
  );
}

// ── Account ───────────────────────────────────────────────────────────────────

export function AccountModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({ code: '', name: '', type: 'expense' as AccountType, group: '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await apiAddBookAccount({ code: f.code, name: f.name.trim(), type: f.type, group: f.group.trim() || undefined }); toast.success('Account added.'); onSaved(); }
    catch (e) { toast.error(errMsg(e, 'Could not add the account.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="Add an account" onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Add account" onSave={save} disabled={!/^\d{3,6}$/.test(f.code) || !f.name.trim()} />}>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Code" placeholder="e.g. 1011" inputMode="numeric" value={f.code} onChange={e => setF({ ...f, code: e.target.value.replace(/\D/g, '') })} />
        <Select label="Type" value={f.type} onChange={e => setF({ ...f, type: e.target.value as AccountType })}>
          {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map(t => <option key={t} value={t}>{ACCOUNT_TYPE_LABELS[t]}</option>)}
        </Select>
        <Input label="Name" placeholder="e.g. Meezan Bank – current account" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <Input label="Group (optional)" placeholder="e.g. Cash and bank" value={f.group} onChange={e => setF({ ...f, group: e.target.value })} />
      </div>
    </Modal>
  );
}
