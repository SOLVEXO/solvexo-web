import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, DateField, Input, Modal, Select, Textarea, Toggle } from '@/components/comman/ui';
import {
  CLAIM_CATEGORIES, CLAIM_LABELS, EMPLOYMENT_LABELS, EMPLOYMENT_TYPES, PAY_METHOD_LABELS, PAY_METHODS,
  RULE_CATEGORIES, RULE_CATEGORY_LABELS, RULE_TYPES, RULE_TYPE_LABELS, apiAddClaim, apiPayProfile, apiRequestLeave, apiSavePayPlan, apiSavePayProfile,
  defaultPerf, type Allowance, type ClaimCategory, type IncentivePlan, type IncentiveRule, type LeaveType, type PayProfile, type PerfConfig, type StaffRow,
} from '@/api/services/payroll';
import { shrinkPhoto } from '../sales/visits/visitPhoto';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { formatPKR, today } from './payroll.utils';

const num = (s: string) => (s.trim() === '' ? null : Number(s));
const Footer = ({ onClose, busy, label, onSave, disabled }: { onClose: () => void; busy: boolean; label: string; onSave: () => void; disabled?: boolean }) => (
  <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={disabled} onClick={onSave}>{label}</Button></div>
);

// ── Expense claim ─────────────────────────────────────────────────────────────

export function ClaimModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({ date: today(), category: 'petrol' as ClaimCategory, amount: '', note: '' });
  const [receipt, setReceipt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const amount = Number(f.amount);
  const save = async () => {
    setBusy(true);
    try {
      await apiAddClaim({ date: f.date, category: f.category, amountPKR: amount, note: f.note.trim() || null, receipt });
      toast.success('Claim sent for approval.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not send the claim.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="New expense claim" onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Send for approval" onSave={save} disabled={!(amount > 0) || !f.date} />}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Date" value={f.date} max={today()} onValueChange={v => setF({ ...f, date: v })} />
          <Select label="Type" value={f.category} onChange={e => setF({ ...f, category: e.target.value as ClaimCategory })}>
            {CLAIM_CATEGORIES.map(c => <option key={c} value={c}>{CLAIM_LABELS[c]}</option>)}
          </Select>
        </div>
        <Input label="Amount (PKR)" inputMode="numeric" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value.replace(/[^\d]/g, '') })} />
        <Textarea label="What was it for?" rows={2} placeholder="e.g. Petrol for visits in Gulberg" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
        <div>
          <p className="block text-[12px] font-medium text-charcoal mb-[5px]">Receipt photo</p>
          {receipt ? (
            <div className="flex items-center gap-3">
              <img src={receipt} alt="Receipt" className="h-16 w-16 rounded-lg border border-bone object-cover" />
              <Button size="xs" variant="ghost" onClick={() => setReceipt(null)}>Remove</Button>
            </div>
          ) : (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-bone px-3 py-2 text-[12.5px] text-charcoal hover:border-brand-orange/50">
              <Plus size={13} /> Add a photo
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async e => {
                const file = e.target.files?.[0];
                if (!file) return;
                try { setReceipt(await shrinkPhoto(file)); } catch { toast.error('That photo could not be read. Try another one.'); }
              }} />
            </label>
          )}
          <p className="mt-1 text-[11px] text-slate">Approved claims are added to your pay for the month they are approved.</p>
        </div>
      </div>
    </Modal>
  );
}

// ── Leave ─────────────────────────────────────────────────────────────────────

export function LeaveModal({ types, people, onClose, onSaved }: { types: LeaveType[]; people?: { adminId: string; name: string }[]; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [f, setF] = useState({ adminId: '', typeKey: types[0]?.key ?? '', from: today(), to: today(), halfDay: false, note: '' });
  const [busy, setBusy] = useState(false);
  const single = f.from === f.to;
  const forOther = !!people;
  const save = async () => {
    setBusy(true);
    try {
      await apiRequestLeave({ typeKey: f.typeKey, from: f.from, to: f.to, halfDay: single && f.halfDay, note: f.note.trim() || null, ...(forOther ? { adminId: f.adminId } : {}) });
      toast.success(forOther ? 'Leave recorded.' : 'Leave request sent.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not save the leave.')); } finally { setBusy(false); }
  };
  return (
    <Modal title={forOther ? 'Record leave' : 'Request leave'} onClose={onClose} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label={forOther ? 'Record leave' : 'Send request'} onSave={save} disabled={!f.typeKey || (forOther && !f.adminId) || f.to < f.from} />}>
      <div className="flex flex-col gap-3">
        {forOther && (
          <Select label="Who" value={f.adminId} onChange={e => setF({ ...f, adminId: e.target.value })}>
            <option value="">Choose a person</option>
            {people!.map(p => <option key={p.adminId} value={p.adminId}>{p.name}</option>)}
          </Select>
        )}
        <Select label="Type" value={f.typeKey} onChange={e => setF({ ...f, typeKey: e.target.value })}>
          {types.map(t => <option key={t.key} value={t.key}>{t.label}{t.paid ? '' : ' (unpaid)'}</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <DateField label="From" value={f.from} onValueChange={v => setF({ ...f, from: v, to: f.to < v ? v : f.to })} />
          <DateField label="To" value={f.to} min={f.from} onValueChange={v => setF({ ...f, to: v })} />
        </div>
        {single && (
          <div className="flex items-center gap-2 text-[13px] text-charcoal">
            <Toggle checked={f.halfDay} onChange={v => setF({ ...f, halfDay: v })} size="sm" ariaLabel="Half day" /> Half day
          </div>
        )}
        <Textarea label="Note (optional)" rows={2} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
        <p className="text-[11.5px] text-slate">Weekly days off are not counted. {forOther ? 'Leave you record is approved straight away.' : 'Your manager or finance approves it.'}</p>
      </div>
    </Modal>
  );
}

// ── Pay profile (finance) ─────────────────────────────────────────────────────

const Section = ({ title }: { title: string }) => <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">{title}</p>;

export function ProfileModal({ person, staff, plans, onClose, onSaved }: { person: StaffRow; staff: StaffRow[]; plans: IncentivePlan[]; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [p, setP] = useState<PayProfile | null>(null);
  const [basicBefore, setBasicBefore] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  // Read through a ref so a parent re-render (a new onClose) never loads the profile again.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    apiPayProfile(person.adminId).then(r => { setP(r.data); setBasicBefore(r.data.basicSalaryPKR ?? 0); }).catch(e => { toast.error(errMsg(e, 'Could not load the pay profile.')); closeRef.current(); });
  }, [person.adminId, toast]);
  const set = (patch: Partial<PayProfile>) => setP(x => (x ? { ...x, ...patch } : x));
  const allowances: Allowance[] = p?.allowances ?? [];
  const setAllowance = (i: number, patch: Partial<Allowance>) => set({ allowances: allowances.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  const save = async () => {
    if (!p) return;
    setBusy(true);
    try {
      await apiSavePayProfile(person.adminId, {
        employeeCode: p.employeeCode || null, designation: p.designation || null, department: p.department || null,
        employmentType: p.employmentType, joinDate: p.joinDate || null, exitDate: p.exitDate || null, active: p.active,
        managerAdminId: p.managerAdminId || null, planId: p.planId || null,
        basicSalaryPKR: p.basicSalaryPKR ?? 0, allowances: allowances.filter(a => a.label.trim()), bonusTargetPKR: p.bonusTargetPKR ?? 0,
        eobi: !!p.eobi, payMethod: p.payMethod, bankName: p.bankName || null, accountTitle: p.accountTitle || null, accountNumber: p.accountNumber || null,
        cnic: p.cnic || null, ntn: p.ntn || null, notes: p.notes || null, ...(note.trim() ? { changeNote: note.trim() } : {}),
      });
      toast.success('Pay profile saved.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not save the pay profile.')); } finally { setBusy(false); }
  };
  const total = (p?.basicSalaryPKR ?? 0) + allowances.reduce((s, a) => s + (Number(a.amountPKR) || 0), 0);
  return (
    <Modal title={`Pay profile — ${person.name}`} onClose={onClose} width={720} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label="Save" onSave={save} disabled={!p} />}>
      {!p ? <div className="h-48 rounded-xl bg-cream animate-pulse"/> : (
        <div className="flex flex-col gap-3">
          <Section title="Job" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Designation" value={p.designation ?? ''} onChange={e => set({ designation: e.target.value })} placeholder="e.g. Field sales rep" />
            <Input label="Department" value={p.department ?? ''} onChange={e => set({ department: e.target.value })} placeholder="e.g. Sales" />
            <Input label="Employee code" value={p.employeeCode ?? ''} onChange={e => set({ employeeCode: e.target.value })} />
            <Select label="Employment" value={p.employmentType} onChange={e => set({ employmentType: e.target.value })}>
              {EMPLOYMENT_TYPES.map(t => <option key={t} value={t}>{EMPLOYMENT_LABELS[t]}</option>)}
            </Select>
            <DateField label="Join date" value={p.joinDate ?? ''} onValueChange={v => set({ joinDate: v || null })} />
            <DateField label="Exit date" value={p.exitDate ?? ''} min={p.joinDate ?? undefined} onValueChange={v => set({ exitDate: v || null })} />
            <Select label="Manager" value={p.managerAdminId ?? ''} onChange={e => set({ managerAdminId: e.target.value || null })}>
              <option value="">No manager</option>
              {staff.filter(s => s.adminId !== person.adminId).map(s => <option key={s.adminId} value={s.adminId}>{s.name}</option>)}
            </Select>
          </div>
          <div className="flex items-center gap-2 text-[13px] text-charcoal">
            <Toggle checked={p.active} onChange={v => set({ active: v })} size="sm" ariaLabel="On payroll" /> On payroll
            <span className="text-[11.5px] text-slate">Turn off for someone who left or an outside partner.</span>
          </div>

          <Section title="Fixed monthly pay" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Basic salary (PKR a month)" inputMode="numeric" value={String(p.basicSalaryPKR ?? 0)} onChange={e => set({ basicSalaryPKR: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          </div>
          <div className="flex flex-col gap-2">
            {allowances.map((a, i) => (
              <div key={i} className="grid grid-cols-[1fr_150px_auto] items-end gap-2">
                <Input label={i === 0 ? 'Allowance' : undefined} aria-label={i === 0 ? undefined : `Allowance ${i + 1}`} placeholder="e.g. Petrol" value={a.label} onChange={e => setAllowance(i, { label: e.target.value })} />
                <Input label={i === 0 ? 'PKR a month' : undefined} aria-label={i === 0 ? undefined : `PKR a month, allowance ${i + 1}`} inputMode="numeric" value={String(a.amountPKR ?? 0)} onChange={e => setAllowance(i, { amountPKR: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
                <button type="button" aria-label={`Remove allowance ${i + 1}`} onClick={() => set({ allowances: allowances.filter((_, j) => j !== i) })} className="mb-2.5 bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              {['Petrol', 'Lunch', 'Mobile'].filter(l => !allowances.some(a => a.label === l)).map(l => (
                <Button key={l} size="xs" variant="outline" onClick={() => set({ allowances: [...allowances, { label: l, amountPKR: 0 }] })}><Plus size={12} /> {l}</Button>
              ))}
              <Button size="xs" variant="ghost" onClick={() => set({ allowances: [...allowances, { label: '', amountPKR: 0 }] })}><Plus size={12} /> Other allowance</Button>
            </div>
          </div>
          <p className="text-[12.5px] text-charcoal">Fixed pay: <strong>{formatPKR(total)}</strong> a month</p>
          {(p.basicSalaryPKR ?? 0) !== basicBefore && p.hasProfile && (
            <Input label="Reason for the change (kept in the salary history)" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Annual raise" />
          )}

          <Section title="Incentives" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Incentive plan" value={p.planId ?? ''} onChange={e => set({ planId: e.target.value || null })}>
              <option value="">None (fixed pay only)</option>
              {plans.map(pl => <option key={pl._id} value={pl._id}>{pl.name}</option>)}
            </Select>
            <Input label="Full performance bonus (PKR)" inputMode="numeric" value={String(p.bonusTargetPKR ?? 0)} onChange={e => set({ bonusTargetPKR: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          </div>
          <p className="text-[11.5px] text-slate">The plan decides how much of the bonus is paid each month (by targets or by the manager’s score).</p>

          <Section title="Payment and identity" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Paid by" value={p.payMethod ?? 'bank'} onChange={e => set({ payMethod: e.target.value })}>
              {PAY_METHODS.map(m => <option key={m} value={m}>{PAY_METHOD_LABELS[m]}</option>)}
            </Select>
            {p.payMethod === 'bank' && <Input label="Bank" value={p.bankName ?? ''} onChange={e => set({ bankName: e.target.value })} />}
            {p.payMethod !== 'cash' && <Input label="Account title" value={p.accountTitle ?? ''} onChange={e => set({ accountTitle: e.target.value })} />}
            {p.payMethod !== 'cash' && <Input label={p.payMethod === 'bank' ? 'IBAN / account number' : 'Wallet number'} value={p.accountNumber ?? ''} onChange={e => set({ accountNumber: e.target.value })} />}
            <Input label="CNIC" placeholder="35202-1234567-1" value={p.cnic ?? ''} onChange={e => set({ cnic: e.target.value })} />
            <Input label="NTN (optional)" value={p.ntn ?? ''} onChange={e => set({ ntn: e.target.value })} />
          </div>
          <div className="flex items-center gap-2 text-[13px] text-charcoal">
            <Toggle checked={!!p.eobi} onChange={v => set({ eobi: v })} size="sm" ariaLabel="EOBI" /> Registered with EOBI
          </div>
          <Textarea label="Private notes (finance only)" rows={2} value={p.notes ?? ''} onChange={e => set({ notes: e.target.value })} />

          {(p.salaryHistory?.length ?? 0) > 0 && (
            <>
              <Section title="Salary history" />
              <ul className="text-[12.5px] text-charcoal divide-y divide-bone rounded-lg border border-bone">
                {[...p.salaryHistory!].reverse().map((h, i) => (
                  <li key={i} className="flex justify-between gap-3 px-3 py-2">
                    <span>{new Date(h.at).toLocaleDateString()} · {h.note ?? 'Pay changed'}</span>
                    <span className="tabular-nums">{formatPKR(h.basicSalaryPKR)} + {formatPKR(h.allowancesPKR)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

// ── Incentive plan (finance) ──────────────────────────────────────────────────

const blankRule = (): IncentiveRule => ({ type: 'visit', label: 'Visit commission', category: 'commission', ratePKR: 0, percent: null, capPKR: null, unitLabel: null });
const RULE_PRESETS: { label: string; rule: IncentiveRule }[] = [
  { label: 'Per visit', rule: { type: 'visit', label: 'Visit commission', category: 'commission', ratePKR: 150 } },
  { label: 'Petrol per visit', rule: { type: 'visit', label: 'Petrol per visit', category: 'travel', ratePKR: 100 } },
  { label: 'Onboarding', rule: { type: 'onboarding', label: 'Customer onboarding', category: 'commission', ratePKR: 2000, percent: 0 } },
  { label: 'Retainer', rule: { type: 'retainer', label: 'Monthly retainer', category: 'commission', ratePKR: 500 } },
  { label: 'Product listing', rule: { type: 'manual', label: 'Product listing', category: 'incentive', ratePKR: 20, unitLabel: 'listings' } },
  { label: 'Shipment handling', rule: { type: 'manual', label: 'Shipment handling', category: 'incentive', ratePKR: 30, unitLabel: 'shipments' } },
  { label: 'Customer support', rule: { type: 'manual', label: 'Support incentive', category: 'incentive', ratePKR: 50, unitLabel: 'tickets' } },
];

export function PlanModal({ plan, onClose, onSaved }: { plan: IncentivePlan | null; onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [name, setName] = useState(plan?.name ?? '');
  const [description, setDescription] = useState(plan?.description ?? '');
  const [rules, setRules] = useState<IncentiveRule[]>(plan?.rules ?? []);
  const [perf, setPerf] = useState<PerfConfig>(plan?.performance ?? defaultPerf());
  const [busy, setBusy] = useState(false);
  const setRule = (i: number, patch: Partial<IncentiveRule>) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const save = async () => {
    setBusy(true);
    try {
      await apiSavePayPlan(plan?._id ?? null, {
        name: name.trim(), description: description.trim() || null, performance: perf,
        rules: rules.map(r => ({ ...r, label: r.label.trim() || RULE_TYPE_LABELS[r.type].label, ratePKR: Number(r.ratePKR) || 0 })),
      });
      toast.success('Plan saved.');
      onSaved();
    } catch (e) { toast.error(errMsg(e, 'Could not save the plan.')); } finally { setBusy(false); }
  };
  return (
    <Modal title={plan ? `Edit plan — ${plan.name}` : 'New incentive plan'} onClose={onClose} width={820} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label="Save plan" onSave={save} disabled={!name.trim()} />}>
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Plan name" placeholder="e.g. Field sales" value={name} onChange={e => setName(e.target.value)} />
          <Input label="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
        </div>

        <Section title="Commission and incentive rules" />
        {rules.length === 0 && <p className="text-[12.5px] text-slate">No rules yet: people on this plan get only their fixed pay and bonus. Add one below.</p>}
        {rules.map((r, i) => (
          <fieldset key={i} className="rounded-lg border border-bone p-3">
            <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">Rule {i + 1}</legend>
            <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto] items-end">
              <Input label="Name" value={r.label} onChange={e => setRule(i, { label: e.target.value })} />
              <Select label="Counted by" value={r.type} onChange={e => setRule(i, { type: e.target.value as IncentiveRule['type'] })}>
                {RULE_TYPES.map(t => <option key={t} value={t}>{RULE_TYPE_LABELS[t].label}</option>)}
              </Select>
              <Select label="Pay as" value={r.category} onChange={e => setRule(i, { category: e.target.value as IncentiveRule['category'] })}>
                {RULE_CATEGORIES.map(c => <option key={c} value={c}>{RULE_CATEGORY_LABELS[c]}</option>)}
              </Select>
              <button type="button" aria-label={`Remove rule ${i + 1}`} onClick={() => setRules(rules.filter((_, j) => j !== i))} className="mb-2.5 bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
            </div>
            <div className="mt-2 grid gap-2 grid-cols-2 sm:grid-cols-4">
              <Input label={`${RULE_TYPE_LABELS[r.type].rate} (PKR)`} inputMode="numeric" value={String(r.ratePKR ?? 0)} onChange={e => setRule(i, { ratePKR: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
              {r.type === 'onboarding' && <Input label="+ % of first payment" inputMode="decimal" value={r.percent == null ? '' : String(r.percent)} onChange={e => setRule(i, { percent: num(e.target.value.replace(/[^\d.]/g, '')) })} />}
              {r.type === 'manual' && <Input label="What is counted" placeholder="listings" value={r.unitLabel ?? ''} onChange={e => setRule(i, { unitLabel: e.target.value })} />}
              <Input label="Monthly limit (PKR, optional)" inputMode="numeric" value={r.capPKR == null ? '' : String(r.capPKR)} onChange={e => setRule(i, { capPKR: num(e.target.value.replace(/\D/g, '')) })} />
            </div>
            <p className="mt-1 text-[11.5px] text-slate">{RULE_TYPE_LABELS[r.type].hint}.</p>
          </fieldset>
        ))}
        <div className="flex flex-wrap gap-2">
          {RULE_PRESETS.map(p => <Button key={p.label} size="xs" variant="outline" onClick={() => setRules([...rules, { ...p.rule }])}><Plus size={12} /> {p.label}</Button>)}
          <Button size="xs" variant="ghost" onClick={() => setRules([...rules, blankRule()])}><Plus size={12} /> Custom rule</Button>
        </div>

        <Section title="Performance bonus" />
        <div className="flex items-center gap-2 text-[13px] text-charcoal">
          <Toggle checked={perf.enabled} onChange={v => setPerf({ ...perf, enabled: v })} size="sm" ariaLabel="Pay a performance bonus" /> Pay a performance bonus
        </div>
        {perf.enabled && (
          <div className="flex flex-col gap-2">
            <Select label="Based on" value={perf.basis} onChange={e => setPerf({ ...perf, basis: e.target.value as PerfConfig['basis'] })}>
              <option value="targets">Sales Ops monthly targets (for sales staff)</option>
              <option value="score">Manager’s score from 1 to 5 (for everyone else)</option>
            </Select>
            {perf.basis === 'targets' ? (
              <>
                <p className="text-[12px] text-slate">Achievement is the average of the targets set for the month (deals, value won, activities, visits), each counted up to 200%.</p>
                {perf.tiers.map((t, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <Input label={i === 0 ? 'From % achieved' : undefined} aria-label={i === 0 ? undefined : `From % achieved, tier ${i + 1}`} inputMode="numeric" value={String(t.fromPct)} onChange={e => setPerf({ ...perf, tiers: perf.tiers.map((x, j) => (j === i ? { ...x, fromPct: Number(e.target.value.replace(/\D/g, '')) || 0 } : x)) })} />
                    <Input label={i === 0 ? '% of bonus paid' : undefined} aria-label={i === 0 ? undefined : `% of bonus paid, tier ${i + 1}`} inputMode="numeric" value={String(t.payoutPct)} onChange={e => setPerf({ ...perf, tiers: perf.tiers.map((x, j) => (j === i ? { ...x, payoutPct: Number(e.target.value.replace(/\D/g, '')) || 0 } : x)) })} />
                    <button type="button" aria-label={`Remove tier ${i + 1}`} onClick={() => setPerf({ ...perf, tiers: perf.tiers.filter((_, j) => j !== i) })} className="mb-2.5 bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                ))}
                {perf.tiers.length < 8 && <div><Button size="xs" variant="ghost" onClick={() => setPerf({ ...perf, tiers: [...perf.tiers, { fromPct: 150, payoutPct: 200 }] })}><Plus size={12} /> Add a tier</Button></div>}
              </>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {perf.scorePayout.map((v, i) => (
                  <Input key={i} label={`Score ${i + 1}`} inputMode="numeric" value={String(v)} onChange={e => setPerf({ ...perf, scorePayout: perf.scorePayout.map((x, j) => (j === i ? Number(e.target.value.replace(/\D/g, '')) || 0 : x)) })} />
                ))}
                <p className="col-span-5 text-[12px] text-slate">% of the person’s bonus paid for each score.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
