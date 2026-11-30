import { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, Layers, Plus, Settings2, Trash2, Users } from 'lucide-react';
import { Badge, Button, EmptyState, Input, Modal, MetricCard, MonthField, SearchInput, Select, Table, Toggle, type TableColumn } from '@/components/comman/ui';
import {
  RULE_TYPE_LABELS, WEEKDAYS, apiAddPayEntry, apiDecidePayEntry, apiDeletePayEntry, apiDeletePayPlan, apiPayEarnings, apiPayEntries, apiPayPlans,
  apiPayScores, apiPayrollSettings, apiPayrollStaff, apiPayrollTeam, apiSavePayScore, apiSavePayrollSettings,
  type Earnings, type IncentivePlan, type LeaveType, type PayEntry, type PayrollSettings, type StaffRow, type TaxBand, type TeamRow, type TeamSummary,
} from '@/api/services/payroll';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { PlanModal, ProfileModal } from './PayrollModals';
import { EarningsBreakdown, StatusBadge } from './payroll.parts';
import { dateLabel, formatPKR, monthLabel, thisMonth } from './payroll.utils';

// ── Overview ──────────────────────────────────────────────────────────────────

/** The month for everyone on payroll (finance) or a manager's team (incentives only). */
export function OverviewTab({ isFinance, onGo }: { isFinance: boolean; onGo: (tab: 'claims' | 'leave' | 'counts') => void }) {
  const toast = useStableToast();
  const [month, setMonth] = useState(thisMonth);
  const [data, setData] = useState<TeamSummary | null>(null);
  const [open, setOpen] = useState<TeamRow | null>(null);
  useEffect(() => {
    let live = true;
    apiPayrollTeam(month).then(r => { if (live) setData(r.data); })
      .catch(e => { if (live) { setData({ month, rows: [], totals: { netPKR: 0 }, pending: { claims: 0, leave: 0, entries: 0 } }); toast.error(errMsg(e, 'Could not load the month.')); } });
    return () => { live = false; };
  }, [month, toast]);
  const total = (k: keyof TeamRow) => (data?.rows ?? []).reduce((s, r) => s + (Number(r[k]) || 0), 0);
  const columns: TableColumn<TeamRow>[] = [
    { key: 'name', header: 'Name', render: r => <div><p className="font-medium text-charcoal">{r.name}</p>{r.designation && <p className="text-[11.5px] text-slate">{r.designation}</p>}</div> },
    ...(isFinance ? [{ key: 'fixed', header: 'Fixed pay', align: 'right' as const, render: (r: TeamRow) => formatPKR(r.fixedPKR) }] : []),
    { key: 'inc', header: 'Commission & incentives', align: 'right', render: r => formatPKR(r.incentivesPKR) },
    { key: 'bonus', header: 'Bonus', align: 'right', render: r => formatPKR(r.bonusPKR) },
    { key: 'claims', header: 'Claims', align: 'right', render: r => formatPKR(r.claimsPKR) },
    ...(isFinance ? [{ key: 'ded', header: 'Unpaid leave', align: 'right' as const, render: (r: TeamRow) => (r.deductionsPKR ? `− ${formatPKR(r.deductionsPKR)}` : '—') }] : []),
    { key: 'net', header: isFinance ? 'Total (before tax)' : 'Total', align: 'right', render: r => <strong className="tabular-nums">{formatPKR(r.netPKR)}</strong> },
    { key: 'flag', header: 'Notes', render: r => (r.notes.length ? <span title={r.notes.join(' ')}><Badge color="yellow" size="sm">Needs a look</Badge></span> : null) },
  ];
  const pending = data?.pending;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-48"><MonthField label="Month" value={month} max={thisMonth()} onChange={e => { if (e.target.value) { setData(null); setMonth(e.target.value); } }} /></div>
        {pending && (pending.claims + pending.leave + pending.entries) > 0 && (
          <div className="flex flex-wrap gap-2 pb-2 text-[12.5px]">
            {pending.claims > 0 && <Button size="xs" variant="outline" onClick={() => onGo('claims')}>{pending.claims} claim{pending.claims === 1 ? '' : 's'} waiting</Button>}
            {pending.leave > 0 && <Button size="xs" variant="outline" onClick={() => onGo('leave')}>{pending.leave} leave request{pending.leave === 1 ? '' : 's'} waiting</Button>}
            {pending.entries > 0 && <Button size="xs" variant="outline" onClick={() => onGo('counts')}>{pending.entries} count{pending.entries === 1 ? '' : 's'} waiting</Button>}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="People" value={data?.rows.length ?? 0} loading={!data} />
        {isFinance && <MetricCard label="Fixed pay" value={formatPKR(total('fixedPKR'))} loading={!data} />}
        <MetricCard label="Commission & incentives" value={formatPKR(total('incentivesPKR') + total('bonusPKR'))} loading={!data} />
        <MetricCard label={isFinance ? 'Total so far (before tax)' : 'Team total'} value={formatPKR(data?.totals.netPKR ?? 0)} loading={!data} sub={monthLabel(month)} />
      </div>
      <Table columns={columns} data={data?.rows ?? []} keyExtractor={r => r.adminId} loading={!data} onRowClick={r => setOpen(r)}
        emptyState={{ icon: <Users size={28} className="text-slate/50" />, title: 'No one on payroll yet', description: isFinance ? 'Set up pay profiles in the People tab.' : 'Finance adds people to your team.' }} />
      <p className="text-[11.5px] text-slate">Totals grow through the month as visits, first payments, counts and claims come in. Click a person to see every line.</p>
      {open && <EarningsModal row={open} month={month} onClose={() => setOpen(null)} isFinance={isFinance} />}
    </div>
  );
}

function EarningsModal({ row, month, isFinance, onClose }: { row: TeamRow; month: string; isFinance: boolean; onClose: () => void }) {
  const toast = useStableToast();
  const [e, setE] = useState<Earnings | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => { apiPayEarnings(row.adminId, month).then(r => setE(r.data)).catch(err => { toast.error(errMsg(err, 'Could not load.')); closeRef.current(); }); }, [row.adminId, month, toast]);
  return (
    <Modal title={`${row.name} — ${monthLabel(month)}`} onClose={onClose} width={620} mobileSheet>
      {e ? <EarningsBreakdown e={e} showDeductions={isFinance} /> : <div className="h-48 rounded-xl bg-cream animate-pulse"/>}
    </Modal>
  );
}

// ── People (finance) ──────────────────────────────────────────────────────────

export function PeopleTab() {
  const toast = useStableToast();
  const [staff, setStaff] = useState<StaffRow[] | null>(null);
  const [plans, setPlans] = useState<IncentivePlan[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<StaffRow | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all([apiPayrollStaff(), apiPayPlans()])
      .then(([s, p]) => { if (live) { setStaff(s.data); setPlans(p.data); } })
      .catch(e => { if (live) { setStaff([]); toast.error(errMsg(e, 'Could not load the team.')); } });
    return () => { live = false; };
  }, [tick, toast]);
  const shown = useMemo(() => (staff ?? []).filter(s => !q.trim() || `${s.name} ${s.email} ${s.designation ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())), [staff, q]);
  const columns: TableColumn<StaffRow>[] = [
    { key: 'name', header: 'Name', render: s => <div><p className="font-medium text-charcoal">{s.name}</p><p className="text-[11.5px] text-slate">{s.designation ?? s.email}</p></div> },
    { key: 'state', header: 'Payroll', render: s => (!s.hasProfile ? <Badge color="gray" size="sm">Not set up</Badge> : s.active ? <Badge color="green" size="sm">On payroll</Badge> : <Badge color="gray" size="sm">Off</Badge>) },
    { key: 'fixed', header: 'Fixed pay', align: 'right', render: s => (s.hasProfile ? formatPKR((s.basicSalaryPKR ?? 0) + (s.allowancesPKR ?? 0)) : '—') },
    { key: 'plan', header: 'Incentive plan', render: s => s.planName ?? <span className="text-slate">Fixed only</span> },
    { key: 'manager', header: 'Manager', render: s => s.managerName ?? <span className="text-slate">—</span> },
    { key: 'actions', header: '', align: 'right', render: s => <Button size="xs" variant={s.hasProfile ? 'ghost' : 'outline'} onClick={() => setEditing(s)}>{s.hasProfile ? 'Edit' : 'Set up pay'}</Button> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="w-full sm:w-72"><SearchInput value={q} onChange={setQ} placeholder="Search people" /></div>
      <Table columns={columns} data={shown} keyExtractor={s => s.adminId} loading={staff === null} onRowClick={s => setEditing(s)}
        emptyState={{ icon: <Users size={28} className="text-slate/50" />, title: q ? 'No one matches' : 'No team members', description: 'Add admins in Settings → Team, then set up their pay here.' }} />
      <p className="text-[11.5px] text-slate">Everyone with a Super Admin login is listed. Turn “On payroll” off for outside partners.</p>
      {editing && staff && <ProfileModal person={editing} staff={staff} plans={plans} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setTick(t => t + 1); }} />}
    </div>
  );
}

// ── Plans (finance) ───────────────────────────────────────────────────────────

export function PlansTab() {
  const toast = useStableToast();
  const [plans, setPlans] = useState<IncentivePlan[] | null>(null);
  const [editing, setEditing] = useState<IncentivePlan | 'new' | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    apiPayPlans().then(r => { if (live) setPlans(r.data); }).catch(e => { if (live) { setPlans([]); toast.error(errMsg(e, 'Could not load plans.')); } });
    return () => { live = false; };
  }, [tick, toast]);
  const remove = async (p: IncentivePlan) => {
    try { await apiDeletePayPlan(p._id); toast.success('Plan deleted.'); setTick(t => t + 1); } catch (e) { toast.error(errMsg(e, 'Could not delete the plan.')); }
  };
  return (
    <div className="flex flex-col gap-4">
      <div><Button onClick={() => setEditing('new')}><Plus size={14} /> New plan</Button></div>
      {plans && plans.length === 0 && (
        <EmptyState icon={<Layers size={28} className="text-slate/50" />} title="No incentive plans yet"
          description="A plan holds the commission and incentive rules for a role, e.g. Field sales or Support. People on fixed pay need no plan."
          action={{ label: 'Create a plan', onClick: () => setEditing('new') }} />
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {(plans ?? []).map(p => (
          <div key={p._id} className="rounded-xl border border-bone bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-charcoal">{p.name}</p>
                <p className="text-[12px] text-slate">{p.people ?? 0} {(p.people ?? 0) === 1 ? 'person' : 'people'}{p.description ? ` · ${p.description}` : ''}</p>
              </div>
              <div className="flex gap-1">
                <Button size="xs" variant="ghost" onClick={() => setEditing(p)}>Edit</Button>
                <Button size="xs" variant="ghost" aria-label={`Delete ${p.name}`} disabled={(p.people ?? 0) > 0} title={(p.people ?? 0) > 0 ? 'Move its people to another plan first' : undefined} onClick={() => remove(p)}><Trash2 size={13} /></Button>
              </div>
            </div>
            <ul className="mt-3 flex flex-col gap-1 text-[12.5px] text-charcoal">
              {p.rules.length === 0 && <li className="text-slate">No commission rules</li>}
              {p.rules.map(r => (
                <li key={r.key ?? r.label}>
                  <strong>{r.label}</strong>: {formatPKR(r.ratePKR)} {RULE_TYPE_LABELS[r.type].rate.toLowerCase()}
                  {r.type === 'onboarding' && (r.percent ?? 0) > 0 && ` + ${r.percent}% of first payment`}
                  {r.type === 'manual' && r.unitLabel && ` (${r.unitLabel})`}
                  {r.capPKR != null && <span className="text-slate"> · up to {formatPKR(r.capPKR)}</span>}
                </li>
              ))}
              {p.performance.enabled && <li><strong>Performance bonus</strong>: by {p.performance.basis === 'targets' ? `targets (${p.performance.tiers.map(t => `${t.fromPct}% → ${t.payoutPct}%`).join(', ')})` : 'manager score 1–5'}</li>}
            </ul>
          </div>
        ))}
      </div>
      {editing && <PlanModal plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setTick(t => t + 1); }} />}
    </div>
  );
}

// ── Counts and scores ─────────────────────────────────────────────────────────

/** Manual counts (listings, shipments, tickets…) and 1–5 scores, per person and month. */
export function CountsTab({ meId }: { meId: string }) {
  const toast = useStableToast();
  const [month, setMonth] = useState(thisMonth);
  const [staff, setStaff] = useState<StaffRow[] | null>(null);
  const [plans, setPlans] = useState<IncentivePlan[]>([]);
  const [entries, setEntries] = useState<PayEntry[] | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [form, setForm] = useState({ adminId: '', ruleKey: '', units: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all([apiPayrollStaff(), apiPayPlans()])
      .then(([s, p]) => { if (live) { setStaff(s.data.filter(x => x.hasProfile && x.active && x.adminId !== meId)); setPlans(p.data); } })
      .catch(e => { if (live) { setStaff([]); toast.error(errMsg(e, 'Could not load the team.')); } });
    return () => { live = false; };
  }, [meId, toast]);
  useEffect(() => {
    let live = true;
    Promise.all([apiPayEntries({ month }), apiPayScores(month)])
      .then(([e, s]) => { if (live) { setEntries(e.data); setScores(Object.fromEntries(s.data.map(x => [x.adminId, x.score]))); } })
      .catch(e => { if (live) { setEntries([]); toast.error(errMsg(e, 'Could not load counts.')); } });
    return () => { live = false; };
  }, [month, tick, toast]);
  const planOf = (adminId: string) => plans.find(p => p._id === staff?.find(s => s.adminId === adminId)?.planId);
  const manualRules = (adminId: string) => (planOf(adminId)?.rules ?? []).filter(r => r.type === 'manual');
  const scored = (staff ?? []).filter(s => { const p = planOf(s.adminId); return p?.performance.enabled && p.performance.basis === 'score'; });
  const counted = (staff ?? []).filter(s => manualRules(s.adminId).length > 0);
  const ruleLabel = (e: PayEntry) => manualRules(e.adminId).find(r => r.key === e.ruleKey)?.label ?? e.ruleKey;
  const add = async () => {
    setBusy(true);
    try {
      await apiAddPayEntry({ adminId: form.adminId, month, ruleKey: form.ruleKey, units: Number(form.units), note: form.note.trim() || null });
      toast.success('Count added.');
      setForm({ ...form, units: '', note: '' });
      setTick(t => t + 1);
    } catch (e) { toast.error(errMsg(e, 'Could not add the count.')); } finally { setBusy(false); }
  };
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); setTick(t => t + 1); } catch (e) { toast.error(errMsg(e, 'That did not work.')); }
  };
  const columns: TableColumn<PayEntry>[] = [
    { key: 'name', header: 'Who', render: e => e.name ?? '—' },
    { key: 'rule', header: 'What', render: e => ruleLabel(e) },
    { key: 'units', header: 'Count', align: 'right', render: e => <span className="tabular-nums">{e.units}</span> },
    { key: 'note', header: 'Note', render: e => <span className="text-slate">{e.note ?? '—'}</span> },
    { key: 'by', header: 'Added by', render: e => e.createdByName ?? '—' },
    { key: 'status', header: 'Status', render: e => <StatusBadge status={e.status} /> },
    {
      key: 'actions', header: '', align: 'right', render: e => (
        <div className="flex justify-end gap-1.5">
          {e.status === 'pending' && e.adminId !== meId && <Button size="xs" onClick={() => act(() => apiDecidePayEntry(e._id, 'approved'), 'Count approved.')}>Approve</Button>}
          {e.status === 'pending' && e.adminId !== meId && <Button size="xs" variant="ghost" onClick={() => act(() => apiDecidePayEntry(e._id, 'rejected'), 'Count rejected.')}>Reject</Button>}
          {e.status !== 'rejected' && <Button size="xs" variant="ghost" aria-label="Remove count" onClick={() => act(() => apiDeletePayEntry(e._id), 'Count removed.')}><Trash2 size={13} /></Button>}
        </div>
      ),
    },
  ];
  const rules = form.adminId ? manualRules(form.adminId) : [];
  return (
    <div className="flex flex-col gap-5">
      <div className="w-48"><MonthField label="Month" value={month} max={thisMonth()} onChange={e => { if (e.target.value) { setEntries(null); setMonth(e.target.value); } }} /></div>

      <section className="rounded-xl border border-bone bg-white p-4">
        <p className="mb-1 text-[13px] font-semibold text-charcoal">Add a count for {monthLabel(month)}</p>
        <p className="mb-3 text-[12px] text-slate">For rules counted by a manager: product listings, shipments handled, support tickets… Only people whose plan has such a rule are listed.</p>
        {staff && counted.length === 0 ? <p className="text-[12.5px] text-slate">No one in your view has a counted rule in their plan.</p> : (
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_120px_1fr_auto] items-end">
            <Select label="Who" value={form.adminId} onChange={e => setForm({ ...form, adminId: e.target.value, ruleKey: manualRules(e.target.value)[0]?.key ?? '' })}>
              <option value="">Choose a person</option>
              {counted.map(s => <option key={s.adminId} value={s.adminId}>{s.name}</option>)}
            </Select>
            <Select label="What" value={form.ruleKey} disabled={!form.adminId} onChange={e => setForm({ ...form, ruleKey: e.target.value })}>
              {rules.map(r => <option key={r.key} value={r.key}>{r.label} ({r.unitLabel ?? 'units'})</option>)}
            </Select>
            <Input label="Count" inputMode="numeric" value={form.units} onChange={e => setForm({ ...form, units: e.target.value.replace(/\D/g, '') })} />
            <Input label="Note (optional)" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
            <Button loading={busy} disabled={!form.adminId || !form.ruleKey || !(Number(form.units) > 0)} onClick={add} className="mb-[14px]">Add</Button>
          </div>
        )}
      </section>

      <Table columns={columns} data={entries ?? []} keyExtractor={e => e._id} loading={entries === null}
        emptyState={{ icon: <ClipboardList size={28} className="text-slate/50" />, title: 'No counts this month', description: 'Counts you add, and counts people send for approval, appear here.' }} />

      {scored.length > 0 && (
        <section>
          <p className="mb-1 text-[13px] font-semibold text-charcoal">Performance scores for {monthLabel(month)}</p>
          <p className="mb-2 text-[12px] text-slate">For people whose bonus follows a manager’s score. 1 = well below expectations, 3 = met them, 5 = far above.</p>
          <ul className="divide-y divide-bone rounded-lg border border-bone">
            {scored.map(s => (
              <li key={s.adminId} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="text-[13px] text-charcoal">{s.name}</span>
                <div className="w-36"><Select aria-label={`Score for ${s.name}`} value={String(scores[s.adminId] ?? '')} onChange={e => {
                  const score = Number(e.target.value);
                  if (!score) return;
                  setScores({ ...scores, [s.adminId]: score });
                  void act(() => apiSavePayScore({ adminId: s.adminId, month, score }), `Score saved for ${s.name}.`);
                }}>
                  <option value="">Not scored</option>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} of 5</option>)}
                </Select></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// ── Settings (finance) ────────────────────────────────────────────────────────

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2026, i, 15)).toLocaleDateString(undefined, { month: 'long', timeZone: 'UTC' }));

export function SettingsTab({ onSaved }: { onSaved: () => void }) {
  const toast = useStableToast();
  const [s, setS] = useState<PayrollSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    apiPayrollSettings().then(r => { if (live) { setS(r.data); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [tries]);
  if (failed && !s) return <EmptyState icon={<Settings2 size={28} className="text-slate/50" />} title="Could not load the settings" description="Check your connection and try again." action={{ label: 'Try again', onClick: () => setTries(t => t + 1) }} />;
  if (!s) return <div className="h-48 rounded-xl bg-cream animate-pulse"/>;
  const setType = (i: number, patch: Partial<LeaveType>) => setS({ ...s, leaveTypes: s.leaveTypes.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const save = async () => {
    setBusy(true);
    try { const r = await apiSavePayrollSettings({ leaveTypes: s.leaveTypes, weeklyOff: s.weeklyOff, leaveYearStartMonth: s.leaveYearStartMonth }); setS(r.data); toast.success('Leave settings saved.'); onSaved(); }
    catch (e) { toast.error(errMsg(e, 'Could not save the settings.')); } finally { setBusy(false); }
  };
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <section>
        <p className="mb-1 text-[13px] font-semibold text-charcoal">Leave types</p>
        <p className="mb-2 text-[12px] text-slate">Days a leave year for each type. Leave over the balance has to be taken as unpaid leave, which is deducted from pay.</p>
        <div className="flex flex-col gap-2">
          {s.leaveTypes.map((t, i) => (
            <div key={t.key ?? i} className="grid grid-cols-[1fr_120px_auto_auto] items-end gap-2">
              <Input label={i === 0 ? 'Type' : undefined} aria-label={i === 0 ? undefined : `Type, leave type ${i + 1}`} value={t.label} onChange={e => setType(i, { label: e.target.value })} />
              <Input label={i === 0 ? 'Days a year' : undefined} aria-label={i === 0 ? undefined : `Days a year, leave type ${i + 1}`} inputMode="numeric" placeholder="No limit" value={t.daysPerYear == null ? '' : String(t.daysPerYear)} onChange={e => setType(i, { daysPerYear: e.target.value === '' ? null : Number(e.target.value.replace(/\D/g, '')) })} />
              <div className="mb-[18px] flex items-center gap-1.5 text-[12.5px] text-charcoal"><Toggle checked={t.paid} onChange={v => setType(i, { paid: v })} size="sm" ariaLabel={`${t.label} is paid`} /> Paid</div>
              <button type="button" aria-label={`Remove ${t.label}`} onClick={() => setS({ ...s, leaveTypes: s.leaveTypes.filter((_, j) => j !== i) })} className="mb-[18px] bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
            </div>
          ))}
          <div><Button size="xs" variant="ghost" onClick={() => setS({ ...s, leaveTypes: [...s.leaveTypes, { label: '', daysPerYear: 0, paid: true }] })}><Plus size={12} /> Add a leave type</Button></div>
        </div>
      </section>
      <section>
        <p className="mb-1 text-[13px] font-semibold text-charcoal">Weekly days off</p>
        <p className="mb-2 text-[12px] text-slate">Not counted when someone takes leave.</p>
        <div className="flex flex-wrap gap-3">
          {WEEKDAYS.map((d, i) => (
            <div key={d} className="flex items-center gap-1.5 text-[13px] text-charcoal">
              <Toggle size="sm" ariaLabel={d} checked={s.weeklyOff.includes(i)} onChange={v => setS({ ...s, weeklyOff: v ? [...s.weeklyOff, i] : s.weeklyOff.filter(x => x !== i) })} /> {d}
            </div>
          ))}
        </div>
      </section>
      <section className="w-64">
        <Select label="Leave year starts in" value={String(s.leaveYearStartMonth)} onChange={e => setS({ ...s, leaveYearStartMonth: Number(e.target.value) })}>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </Select>
      </section>
      <div><Button loading={busy} onClick={save} disabled={!s.leaveTypes.length || s.leaveTypes.some(t => !t.label.trim())}>Save leave settings</Button></div>
      <TaxSettings s={s} onSaved={next => { setS(next); onSaved(); }} />
    </div>
  );
}

/** Salary tax scale and EOBI amounts. Payroll cannot go for approval until finance confirms them. */
function TaxSettings({ s, onSaved }: { s: PayrollSettings; onSaved: (next: PayrollSettings) => void }) {
  const toast = useStableToast();
  const [bands, setBands] = useState<TaxBand[]>(s.taxBands);
  const [eobi, setEobi] = useState({ employee: String(s.eobiEmployeePKR), employer: String(s.eobiEmployerPKR) });
  const [busy, setBusy] = useState<'save' | 'confirm' | null>(null);
  const dirty = JSON.stringify(bands) !== JSON.stringify(s.taxBands) || Number(eobi.employee) !== s.eobiEmployeePKR || Number(eobi.employer) !== s.eobiEmployerPKR;
  const send = async (kind: 'save' | 'confirm') => {
    setBusy(kind);
    try {
      const r = await apiSavePayrollSettings({
        taxBands: bands, eobiEmployeePKR: Number(eobi.employee) || 0, eobiEmployerPKR: Number(eobi.employer) || 0, ...(kind === 'confirm' ? { confirmTax: true } : {}),
      });
      onSaved(r.data);
      toast.success(kind === 'confirm' ? 'Tax slabs and EOBI confirmed.' : 'Saved. Confirm them before the next payroll.');
    } catch (e) { toast.error(errMsg(e, 'Could not save.')); } finally { setBusy(null); }
  };
  const setBand = (i: number, patch: Partial<TaxBand>) => setBands(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  return (
    <section className="flex flex-col gap-3 border-t border-bone pt-5">
      <p className="text-[13px] font-semibold text-charcoal">Salary tax and EOBI</p>
      {s.taxConfirmedAt
        ? <p className="text-[12.5px] text-slate">Confirmed on {dateLabel(s.taxConfirmedAt)}. Check again whenever the budget changes the rates (usually July).</p>
        : <p className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal">
            {s.taxIsDefault ? 'These are the 2025-26 salaried slabs (Finance Act 2025). ' : ''}Check them and the EOBI amounts against the current Finance Act with your tax adviser, then confirm. Payroll cannot be sent for approval until you do.
          </p>}
      <p className="text-[12px] text-slate">Each slab taxes the yearly salary above its starting amount at its rate. Each month withholds one twelfth of the tax on that month’s taxable pay times twelve.</p>
      <div className="flex flex-col gap-2 max-w-xl">
        {bands.map((b, i) => (
          <div key={i} className="grid grid-cols-[1fr_120px_auto] items-end gap-2">
            <Input label={i === 0 ? 'Yearly salary above (PKR)' : undefined} aria-label={i === 0 ? undefined : `Yearly salary above, slab ${i + 1}`} inputMode="numeric" disabled={i === 0} value={String(b.fromPKR)} onChange={e => setBand(i, { fromPKR: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
            <Input label={i === 0 ? 'Rate %' : undefined} aria-label={i === 0 ? undefined : `Rate %, slab ${i + 1}`} inputMode="decimal" value={String(b.ratePct)} onChange={e => setBand(i, { ratePct: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} />
            <button type="button" aria-label={`Remove slab ${i + 1}`} disabled={i === 0} onClick={() => setBands(bands.filter((_, j) => j !== i))} className="mb-[18px] bg-transparent border-0 text-slate hover:text-error disabled:opacity-30 cursor-pointer"><Trash2 size={14} /></button>
          </div>
        ))}
        <div><Button size="xs" variant="ghost" onClick={() => setBands([...bands, { fromPKR: (bands[bands.length - 1]?.fromPKR ?? 0) + 1_000_000, ratePct: 0 }])}><Plus size={12} /> Add a slab</Button></div>
      </div>
      {!dirty && (
        <ul className="max-w-xl divide-y divide-bone rounded-lg border border-bone text-[12.5px]">
          {s.taxTable.map(t => (
            <li key={t.fromPKR} className="flex justify-between gap-3 px-3 py-1.5">
              <span className="text-charcoal">{formatPKR(t.fromPKR)} – {t.toPKR == null ? 'and above' : formatPKR(t.toPKR)}</span>
              <span className="text-slate">{formatPKR(t.fixedPKR)} + {t.ratePct}% above {formatPKR(t.fromPKR)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid max-w-xl grid-cols-2 gap-3">
        <Input label="EOBI from the employee (PKR a month)" inputMode="numeric" value={eobi.employee} onChange={e => setEobi({ ...eobi, employee: e.target.value.replace(/\D/g, '') })} />
        <Input label="EOBI from Solvexo (PKR a month)" inputMode="numeric" value={eobi.employer} onChange={e => setEobi({ ...eobi, employer: e.target.value.replace(/\D/g, '') })} />
      </div>
      <p className="text-[11.5px] text-slate">EOBI applies to people whose pay profile says they are registered with EOBI.</p>
      <div className="flex flex-wrap gap-2">
        {dirty && <Button variant="outline" loading={busy === 'save'} onClick={() => send('save')}>Save changes</Button>}
        <Button loading={busy === 'confirm'} onClick={() => send('confirm')}>{dirty ? 'Save and confirm' : 'I have checked these — confirm'}</Button>
      </div>
    </section>
  );
}
