import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, Receipt } from 'lucide-react';
import { Button, MetricCard, Select, Table, type TableColumn } from '@/components/comman/ui';
import {
  CLAIM_LABELS, apiCancelLeave, apiClaims, apiDecideClaim, apiDecideLeave, apiDeleteClaim, apiLeave,
  type Claim, type LeaveRequest, type LeaveType, type MyPay,
} from '@/api/services/payroll';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { ClaimModal, LeaveModal } from './PayrollModals';
import { MyAdvances, MyPayslips } from './PayrollRunTabs';
import { EarningsBreakdown, RejectModal, StatusBadge } from './payroll.parts';
import { dayLabel, days, formatPKR, monthLabel, rangeLabel, today } from './payroll.utils';

// ── My pay ────────────────────────────────────────────────────────────────────

/** Own page: this month so far, fixed pay, leave balances, own claims and leave. */
export function MyPayTab({ me, onChanged }: { me: MyPay; onChanged: () => void }) {
  const [modal, setModal] = useState<'claim' | 'leave' | null>(null);
  const [tick, setTick] = useState(0);
  const { profile: p, earnings: e, balances } = me;
  const sum = (cats: string[]) => e.earnings.filter(l => cats.includes(l.category)).reduce((s, l) => s + l.amountPKR, 0);
  const done = () => { setModal(null); setTick(t => t + 1); onChanged(); };
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label={`${monthLabel(e.month)} so far`} value={formatPKR(e.netPKR)} sub="Before tax" />
        <MetricCard label="Fixed pay" value={formatPKR(sum(['basic', 'allowance']))} sub={p.designation ?? undefined} />
        <MetricCard label="Commission & incentives" value={formatPKR(sum(['commission', 'incentive', 'travel', 'bonus']))} sub={p.plan?.name ?? 'No incentive plan'} />
        <MetricCard label="Claims approved" value={formatPKR(sum(['claim']))} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setModal('claim')}><Receipt size={14} /> New expense claim</Button>
        <Button variant="outline" onClick={() => setModal('leave')}><CalendarDays size={14} /> Request leave</Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <p className="mb-2 text-[13px] font-semibold text-charcoal">This month, line by line</p>
          <EarningsBreakdown e={e} />
          <p className="mt-2 text-[11.5px] text-slate">Counts update as you work: visits, stores paying for the first time and approved counts. Tax and the final payslip come with the monthly payroll run.</p>
        </section>
        <section>
          <p className="mb-2 text-[13px] font-semibold text-charcoal">Leave {balances.year}</p>
          <ul className="divide-y divide-bone rounded-lg border border-bone">
            {balances.types.map(t => (
              <li key={t.key} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[13px]">
                <span className="text-charcoal">{t.label}{!t.paid && <span className="ml-1 text-[11px] text-slate">unpaid</span>}</span>
                <span className="text-slate tabular-nums">
                  {t.remaining == null ? `${days(t.used)} taken` : <><strong className="text-charcoal">{t.remaining}</strong> of {t.daysPerYear} left</>}
                  {t.pending > 0 && <span className="ml-1 text-warning">({t.pending} waiting)</span>}
                </span>
              </li>
            ))}
          </ul>
          {p.managerName && <p className="mt-2 text-[12px] text-slate">Your manager: {p.managerName}</p>}
        </section>
      </div>

      <MyPayslips />
      <ClaimsList scope="mine" meId={p.adminId} tick={tick} />
      <LeaveList scope="mine" meId={p.adminId} types={me.leaveTypes} tick={tick} onChanged={onChanged} />
      <MyAdvances meId={p.adminId} />

      {modal === 'claim' && <ClaimModal onClose={() => setModal(null)} onSaved={done} />}
      {modal === 'leave' && <LeaveModal types={me.leaveTypes} onClose={() => setModal(null)} onSaved={done} />}
    </div>
  );
}

// ── Claims ────────────────────────────────────────────────────────────────────

type Scope = 'mine' | 'team';

/** Claims: your own (withdraw while waiting), or your team's to approve. */
export function ClaimsList({ scope, meId, tick = 0 }: { scope: Scope; meId?: string; tick?: number }) {
  const toast = useStableToast();
  const [rows, setRows] = useState<Claim[] | null>(null);
  const [status, setStatus] = useState(scope === 'team' ? 'pending' : '');
  const [rejecting, setRejecting] = useState<Claim | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let live = true;
    apiClaims({ status, ...(scope === 'mine' && meId ? { adminId: meId } : {}) })
      .then(r => { if (live) setRows(scope === 'mine' || !meId ? r.data : r.data.filter(c => c.adminId !== meId)); })
      .catch(e => { if (live) { setRows([]); toast.error(errMsg(e, 'Could not load claims.')); } });
    return () => { live = false; };
  }, [scope, meId, status, tick, reload, toast]);
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); setReload(x => x + 1); } catch (e) { toast.error(errMsg(e, 'That did not work.')); }
  };
  const columns: TableColumn<Claim>[] = [
    { key: 'date', header: 'Date', render: c => dayLabel(c.date) },
    ...(scope === 'team' ? [{ key: 'name', header: 'Who', render: (c: Claim) => c.name ?? '—' }] : []),
    { key: 'category', header: 'Type', render: c => CLAIM_LABELS[c.category] },
    { key: 'amount', header: 'Amount', align: 'right', render: c => <span className="tabular-nums">{formatPKR(c.amountPKR)}</span> },
    { key: 'note', header: 'For', render: c => <span className="text-slate">{c.note ?? '—'}</span> },
    { key: 'receipt', header: 'Receipt', render: c => (c.receiptUrl ? <a href={c.receiptUrl} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-brand-orange hover:underline">View</a> : <span className="text-slate">None</span>) },
    { key: 'status', header: 'Status', render: c => <div><StatusBadge status={c.status} />{c.reason && <p className="mt-0.5 text-[11px] text-slate">{c.reason}</p>}</div> },
    {
      key: 'actions', header: '', align: 'right', render: c => c.status !== 'pending' ? null : scope === 'team' ? (
        <div className="flex justify-end gap-1.5">
          <Button size="xs" onClick={() => act(() => apiDecideClaim(c._id, 'approved'), 'Claim approved.')}>Approve</Button>
          <Button size="xs" variant="ghost" onClick={() => setRejecting(c)}>Reject</Button>
        </div>
      ) : <Button size="xs" variant="ghost" onClick={() => act(() => apiDeleteClaim(c._id), 'Claim withdrawn.')}>Withdraw</Button>,
    },
  ];
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-charcoal">{scope === 'team' ? 'Expense claims' : 'My claims'}</p>
        <div className="w-40"><Select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All</option><option value="pending">Waiting</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </Select></div>
      </div>
      <Table columns={columns} data={rows ?? []} keyExtractor={c => c._id} loading={rows === null}
        emptyState={{ icon: <Receipt size={28} className="text-slate/50" />, title: status === 'pending' ? 'Nothing waiting' : 'No claims', description: scope === 'team' ? 'Claims your team sends appear here for approval.' : 'Petrol, travel and other expenses you claim appear here.' }} />
      {rejecting && <RejectModal what={`${rejecting.name ?? 'this'}’s claim`} onClose={() => setRejecting(null)} onConfirm={async reason => { await act(() => apiDecideClaim(rejecting._id, 'rejected', reason || null), 'Claim rejected.'); setRejecting(null); }} />}
    </section>
  );
}

// ── Leave ─────────────────────────────────────────────────────────────────────

export function LeaveList({ scope, types, meId, people, tick = 0, onChanged }: { scope: Scope; types: LeaveType[]; meId?: string; people?: { adminId: string; name: string }[]; tick?: number; onChanged?: () => void }) {
  const toast = useStableToast();
  const [rows, setRows] = useState<LeaveRequest[] | null>(null);
  const [status, setStatus] = useState(scope === 'team' ? 'pending' : '');
  const [rejecting, setRejecting] = useState<LeaveRequest | null>(null);
  const [recording, setRecording] = useState(false);
  const [reload, setReload] = useState(0);
  const typeLabel = useCallback((k: string) => types.find(t => t.key === k)?.label ?? k, [types]);
  useEffect(() => {
    let live = true;
    apiLeave({ status, ...(scope === 'mine' && meId ? { adminId: meId } : {}) })
      .then(r => { if (live) setRows(scope === 'mine' || !meId ? r.data : r.data.filter(l => l.adminId !== meId)); })
      .catch(e => { if (live) { setRows([]); toast.error(errMsg(e, 'Could not load leave.')); } });
    return () => { live = false; };
  }, [scope, meId, status, tick, reload, toast]);
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); setReload(x => x + 1); onChanged?.(); } catch (e) { toast.error(errMsg(e, 'That did not work.')); }
  };
  const columns: TableColumn<LeaveRequest>[] = [
    ...(scope === 'team' ? [{ key: 'name', header: 'Who', render: (l: LeaveRequest) => l.name ?? '—' }] : []),
    { key: 'type', header: 'Type', render: l => typeLabel(l.typeKey) },
    { key: 'dates', header: 'Dates', render: l => <span>{rangeLabel(l.from, l.to)}{l.halfDay && <span className="ml-1 text-slate">(half day)</span>}</span> },
    { key: 'days', header: 'Days', align: 'right', render: l => <span className="tabular-nums">{l.days}</span> },
    { key: 'note', header: 'Note', render: l => <span className="text-slate">{l.note ?? '—'}</span> },
    { key: 'status', header: 'Status', render: l => <div><StatusBadge status={l.status} />{l.reason && <p className="mt-0.5 text-[11px] text-slate">{l.reason}</p>}</div> },
    {
      key: 'actions', header: '', align: 'right', render: l => {
        if (scope === 'team' && l.status === 'pending') return (
          <div className="flex justify-end gap-1.5">
            <Button size="xs" onClick={() => act(() => apiDecideLeave(l._id, 'approved'), 'Leave approved.')}>Approve</Button>
            <Button size="xs" variant="ghost" onClick={() => setRejecting(l)}>Reject</Button>
          </div>
        );
        const canCancel = l.status === 'pending' || (l.status === 'approved' && (scope === 'team' || l.from > today()));
        return canCancel ? <Button size="xs" variant="ghost" onClick={() => act(() => apiCancelLeave(l._id), 'Leave cancelled.')}>Cancel leave</Button> : null;
      },
    },
  ];
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-charcoal">{scope === 'team' ? 'Leave' : 'My leave'}</p>
        <div className="flex items-center gap-2">
          {scope === 'team' && people && <Button size="sm" variant="outline" onClick={() => setRecording(true)}><Plus size={13} /> Record leave</Button>}
          <div className="w-40"><Select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All</option><option value="pending">Waiting</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option>
          </Select></div>
        </div>
      </div>
      <Table columns={columns} data={rows ?? []} keyExtractor={l => l._id} loading={rows === null}
        emptyState={{ icon: <CalendarDays size={28} className="text-slate/50" />, title: status === 'pending' ? 'Nothing waiting' : 'No leave', description: scope === 'team' ? 'Leave your team asks for appears here for approval.' : 'Leave you ask for appears here.' }} />
      {rejecting && <RejectModal what={`${rejecting.name ?? 'this'}’s leave`} onClose={() => setRejecting(null)} onConfirm={async reason => { await act(() => apiDecideLeave(rejecting._id, 'rejected', reason || null), 'Leave rejected.'); setRejecting(null); }} />}
      {recording && people && <LeaveModal types={types} people={people} onClose={() => setRecording(false)} onSaved={() => { setRecording(false); setReload(x => x + 1); }} />}
    </section>
  );
}
