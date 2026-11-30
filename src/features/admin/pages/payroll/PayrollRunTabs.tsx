import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Download, FileText, HandCoins, Plus, Trash2, Wallet } from 'lucide-react';
import { Badge, Button, DateField, Input, MetricCard, Modal, MonthField, Select, Table, Textarea, type TableColumn } from '@/components/comman/ui';
import type { BadgeColor } from '@/types';
import {
  ADJUSTMENT_KINDS, ADJUSTMENT_LABELS, LINE_CATEGORY_LABELS, PAY_METHOD_LABELS, PAY_METHODS, RUN_STATUS_LABELS,
  apiAddAdjustment, apiAddAdvance, apiAdvances, apiApprovePayRun, apiCloseAdvance, apiCreatePayRun, apiDownloadPayslip, apiDownloadRunCsv,
  apiMarkPaid, apiMyPayslips, apiPayRun, apiPayRuns, apiPayrollStaff, apiRecalculatePayRun, apiRemoveAdjustment, apiSendBackPayRun, apiSubmitPayRun,
  type AdjustmentKind, type PayAdvance, type PayLine, type PayRunSummary, type PayslipSummary, type RunDetail, type RunStatus, type StaffRow,
} from '@/api/services/payroll';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { dateLabel, dayLabel, formatPKR, monthLabel, thisMonth, today } from './payroll.utils';

const SKELETON = <div className="h-48 rounded-xl bg-cream animate-pulse" />;
const RUN_COLORS: Record<RunStatus, BadgeColor> = { draft: 'gray', pending_approval: 'yellow', approved: 'blue', paid: 'green' };
const RunBadge = ({ status }: { status: RunStatus }) => <Badge color={RUN_COLORS[status]} size="sm">{RUN_STATUS_LABELS[status]}</Badge>;
const Heading = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`text-[13px] font-semibold text-charcoal ${className}`}>{children}</p>;

// ── Runs list ─────────────────────────────────────────────────────────────────

/** Monthly payroll: finance runs it, managers add bonuses for their team, the owner approves. */
export function RunsTab({ isFinance, isOwner, onTaxSettings }: { isFinance: boolean; isOwner: boolean; onTaxSettings: () => void }) {
  const toast = useStableToast();
  const [runs, setRuns] = useState<PayRunSummary[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [month, setMonth] = useState(thisMonth);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    apiPayRuns().then(r => { if (live) setRuns(r.data); }).catch(e => { if (live) { setRuns([]); toast.error(errMsg(e, 'Could not load payroll runs.')); } });
    return () => { live = false; };
  }, [tick, toast]);
  const start = async () => {
    setBusy(true);
    try { const r = await apiCreatePayRun(month); toast.success(`Payroll for ${monthLabel(month)} calculated.`); setOpen(r.data.run._id); setTick(t => t + 1); }
    catch (e) { toast.error(errMsg(e, 'Could not start the payroll.')); } finally { setBusy(false); }
  };
  if (open) return <RunView id={open} isOwner={isOwner} onBack={() => { setOpen(null); setTick(t => t + 1); }} onTaxSettings={onTaxSettings} />;
  const hasMonth = runs?.some(r => r.month === month);
  const columns: TableColumn<PayRunSummary>[] = [
    { key: 'month', header: 'Month', render: r => <span className="font-medium text-charcoal">{monthLabel(r.month)}</span> },
    { key: 'status', header: 'Status', render: r => <RunBadge status={r.status} /> },
    ...(isFinance ? [
      { key: 'people', header: 'People', align: 'right' as const, render: (r: PayRunSummary) => r.totals?.people ?? 0 },
      { key: 'gross', header: 'Gross', align: 'right' as const, render: (r: PayRunSummary) => formatPKR(r.totals?.grossPKR) },
      { key: 'net', header: 'Net pay', align: 'right' as const, render: (r: PayRunSummary) => <strong className="tabular-nums">{formatPKR(r.totals?.netPKR)}</strong> },
    ] : []),
    { key: 'open', header: '', align: 'right', render: r => <Button size="xs" variant="ghost" onClick={() => setOpen(r._id)}>Open</Button> },
  ];
  return (
    <div className="flex flex-col gap-4">
      {isFinance && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-48"><MonthField label="Month" value={month} max={thisMonth()} onChange={e => { if (e.target.value) setMonth(e.target.value); }} /></div>
          <Button className="mb-[14px]" loading={busy} disabled={!!hasMonth || runs === null} onClick={start}><Plus size={14} /> Run payroll for {monthLabel(month)}</Button>
          {hasMonth && <p className="mb-[18px] text-[12px] text-slate">That month already has a payroll run. Open it below.</p>}
        </div>
      )}
      <Table columns={columns} data={runs ?? []} keyExtractor={r => r._id} loading={runs === null} onRowClick={r => setOpen(r._id)}
        emptyState={{ icon: <Wallet size={28} className="text-slate/50" />, title: 'No payroll runs yet', description: isFinance ? 'Choose a month and run payroll: everyone’s pay is worked out as a draft you can check.' : 'Finance starts each month’s payroll. You can then add bonuses for your team.' }} />
      <p className="text-[11.5px] text-slate">Steps: finance runs a draft → managers add bonuses for their team → finance sends it for approval → the owner approves → finance marks each person paid. Payslips appear for everyone once approved.</p>
    </div>
  );
}

// ── One run ───────────────────────────────────────────────────────────────────

function RunView({ id, isOwner, onBack, onTaxSettings }: { id: string; isOwner: boolean; onBack: () => void; onTaxSettings: () => void }) {
  const toast = useStableToast();
  const [d, setD] = useState<RunDetail | null>(null);
  const [line, setLine] = useState<PayLine | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [paying, setPaying] = useState(false);
  const [sendingBack, setSendingBack] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    apiPayRun(id).then(r => { if (live) setD(r.data); }).catch(e => { if (!live) return; toast.error(errMsg(e, 'Could not load the payroll.')); onBack(); });
    return () => { live = false; };
    // onBack is a fresh arrow each render of the parent; loading again for it would be wrong.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, toast]);
  const act = async (key: string, fn: () => Promise<{ data: RunDetail }>, ok: string) => {
    setBusy(key);
    try { const r = await fn(); setD(r.data); toast.success(ok); return true; }
    catch (e) { toast.error(errMsg(e, 'That did not work.')); return false; } finally { setBusy(null); }
  };
  if (!d) return SKELETON;
  const { run, lines, view } = d;
  const finance = view === 'finance';
  const draft = run.status === 'draft';
  const unpaid = lines.filter(l => l.status !== 'paid');
  const columns: TableColumn<PayLine>[] = finance ? [
    { key: 'name', header: 'Name', render: l => <div><p className="font-medium text-charcoal">{l.snapshot.name}</p>{l.snapshot.designation && <p className="text-[11.5px] text-slate">{l.snapshot.designation}</p>}</div> },
    { key: 'gross', header: 'Gross', align: 'right', render: l => formatPKR(l.grossPKR) },
    { key: 'tax', header: 'Tax', align: 'right', render: l => formatPKR(l.taxPKR) },
    { key: 'other', header: 'Other deductions', align: 'right', render: l => formatPKR((l.totalDeductionsPKR ?? 0) - (l.taxPKR ?? 0)) },
    { key: 'net', header: 'Net pay', align: 'right', render: l => <strong className="tabular-nums">{formatPKR(l.netPKR)}</strong> },
    { key: 'status', header: 'Status', render: l => (l.status === 'paid' ? <Badge color="green" size="sm">Paid</Badge> : l.notes.length ? <span title={l.notes.join(' ')}><Badge color="yellow" size="sm">Needs a look</Badge></span> : <Badge color="gray" size="sm">Not paid yet</Badge>) },
  ] : [
    { key: 'name', header: 'Name', render: l => <span className="font-medium text-charcoal">{l.snapshot.name}</span> },
    { key: 'inc', header: 'Incentives, bonus and claims', align: 'right', render: l => <strong className="tabular-nums">{formatPKR(l.incentivesPKR)}</strong> },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button size="sm" variant="ghost" onClick={onBack}><ArrowLeft size={14} /> All runs</Button>
          <Heading>{monthLabel(run.month)}</Heading>
          <RunBadge status={run.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {finance && draft && <Button size="sm" variant="outline" loading={busy === 'recalc'} onClick={() => act('recalc', () => apiRecalculatePayRun(run._id), 'Recalculated from the latest data.')}>Recalculate</Button>}
          {finance && draft && <Button size="sm" loading={busy === 'submit'} onClick={() => act('submit', () => apiSubmitPayRun(run._id), 'Sent to the owner for approval.')}>Send for approval</Button>}
          {finance && run.status === 'pending_approval' && <Button size="sm" variant="outline" onClick={() => setSendingBack(true)}>Send back to draft</Button>}
          {isOwner && run.status === 'pending_approval' && <Button size="sm" loading={busy === 'approve'} onClick={() => act('approve', () => apiApprovePayRun(run._id), 'Payroll approved. Payslips are now visible.')}>Approve payroll</Button>}
          {finance && (run.status === 'approved' || run.status === 'paid') && <Button size="sm" variant="outline" onClick={() => apiDownloadRunCsv(run._id, run.month).catch(e => toast.error(errMsg(e, 'Could not download.')))}><Download size={13} /> Bank sheet (CSV)</Button>}
          {finance && run.status === 'approved' && <Button size="sm" disabled={!unpaid.length} onClick={() => { setSelected(selected.length ? selected : unpaid.map(l => l._id)); setPaying(true); }}>Mark paid</Button>}
        </div>
      </div>

      {run.returnNote && draft && <p className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal">Sent back: {run.returnNote}</p>}
      {finance && draft && <p className="text-[12px] text-slate">Draft, last worked out {run.calculatedAt ? dateLabel(run.calculatedAt) : '—'}. Recalculate after approving claims, counts or leave. Sending for approval needs the tax slabs confirmed in <button type="button" onClick={onTaxSettings} className="bg-transparent border-0 p-0 text-[12px] font-medium text-brand-orange hover:underline cursor-pointer">Settings</button>.</p>}
      {!finance && draft && <p className="text-[12px] text-slate">Open a person to add an extra bonus before finance sends this payroll for approval.</p>}

      {finance && run.totals && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard label="Gross pay" value={formatPKR(run.totals.grossPKR)} sub={`${run.totals.people} people`} />
          <MetricCard label="Income tax" value={formatPKR(run.totals.taxPKR)} sub="To deposit with FBR" />
          <MetricCard label="EOBI" value={formatPKR(run.totals.eobiEmployeePKR + run.totals.eobiEmployerPKR)} sub={`${formatPKR(run.totals.eobiEmployerPKR)} from Solvexo`} />
          <MetricCard label="Net pay" value={formatPKR(run.totals.netPKR)} sub={run.totals.unpaid ? `${run.totals.unpaid} still to pay` : 'Everyone paid'} />
        </div>
      )}

      <Table columns={columns} data={lines} keyExtractor={l => l._id} onRowClick={l => setLine(l)}
        emptyState={{ icon: <Wallet size={28} className="text-slate/50" />, title: 'No one in this payroll', description: 'Only people on payroll with a pay profile are included.' }} />
      {(run.submittedByName || run.approvedByName) && (
        <p className="text-[11.5px] text-slate">
          {run.createdByName && `Started by ${run.createdByName}. `}
          {run.submittedByName && `Sent for approval by ${run.submittedByName}. `}
          {run.approvedByName && `Approved by ${run.approvedByName}${run.approvedAt ? ` on ${dateLabel(run.approvedAt)}` : ''}.`}
        </p>
      )}

      {line && <LineModal line={lines.find(l => l._id === line._id) ?? line} runId={run._id} editable={draft} finance={finance} onClose={() => setLine(null)} onChanged={setD} />}
      {paying && <PayModal lines={unpaid} selected={selected} onSelected={setSelected} onClose={() => setPaying(false)}
        onPay={async body => { const ok = await act('pay', () => apiMarkPaid(run._id, { ...body, lineIds: selected }), 'Marked paid.'); if (ok) { setPaying(false); setSelected([]); } }} />}
      {sendingBack && <SendBackModal onClose={() => setSendingBack(false)} onConfirm={async note => { const ok = await act('back', () => apiSendBackPayRun(run._id, note || null), 'Sent back to draft.'); if (ok) setSendingBack(false); }} />}
    </div>
  );
}

/** One person's line: every amount, adjustments (in a draft) and the payslip download. */
function LineModal({ line, runId, editable, finance, onClose, onChanged }: { line: PayLine; runId: string; editable: boolean; finance: boolean; onClose: () => void; onChanged: (d: RunDetail) => void }) {
  const toast = useStableToast();
  const kinds: AdjustmentKind[] = finance ? [...ADJUSTMENT_KINDS] : ['bonus'];
  const [f, setF] = useState({ kind: kinds[0], label: '', amount: '', note: '' });
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const r = await apiAddAdjustment(runId, line._id, { kind: f.kind, label: f.label.trim() || ADJUSTMENT_LABELS[f.kind], amountPKR: Number(f.amount), note: f.note.trim() || null });
      onChanged(r.data); setF({ ...f, label: '', amount: '', note: '' }); toast.success('Added.');
    } catch (e) { toast.error(errMsg(e, 'Could not add it.')); } finally { setBusy(false); }
  };
  const remove = async (adjId: string) => {
    try { onChanged((await apiRemoveAdjustment(runId, line._id, adjId)).data); toast.success('Removed.'); } catch (e) { toast.error(errMsg(e, 'Could not remove it.')); }
  };
  const amount = Number(f.amount);
  return (
    <Modal title={`${line.snapshot.name ?? 'Payslip'} — ${monthLabel(line.month)}`} onClose={onClose} width={680} mobileSheet
      footer={finance && line.netPKR != null ? <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Close</Button><Button onClick={() => apiDownloadPayslip(line._id, line.month).catch(e => toast.error(errMsg(e, 'Could not download.')))}><FileText size={13} /> Payslip PDF</Button></div> : undefined}>
      <div className="flex flex-col gap-4">
        {line.notes.length > 0 && (
          <ul className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal list-disc pl-6">{line.notes.map(n => <li key={n}>{n}</li>)}</ul>
        )}
        <PayslipBody line={line} />
        {(line.adjustments.length > 0 || editable) && (
          <section>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">{finance ? 'Adjustments' : 'Extra bonus'}</p>
            {line.adjustments.length > 0 && (
              <ul className="mb-3 divide-y divide-bone rounded-lg border border-bone">
                {line.adjustments.map(a => (
                  <li key={a._id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                    <span className="min-w-0 text-charcoal">{a.label} <span className="text-[11px] text-slate">{ADJUSTMENT_LABELS[a.kind]}{a.note ? ` · ${a.note}` : ''}</span></span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className="tabular-nums">{a.kind === 'deduction' ? '− ' : ''}{formatPKR(a.amountPKR)}</span>
                      {editable && <button type="button" aria-label={`Remove ${a.label}`} onClick={() => remove(a._id)} className="bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={13} /></button>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {editable && (
              <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_120px_auto] items-end">
                {kinds.length > 1
                  ? <Select label="Type" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as AdjustmentKind })}>{kinds.map(k => <option key={k} value={k}>{ADJUSTMENT_LABELS[k]}</option>)}</Select>
                  : <Input label="Bonus for" placeholder="e.g. Top seller this month" value={f.label} onChange={e => setF({ ...f, label: e.target.value })} />}
                {kinds.length > 1 && <Input label="Label" placeholder={ADJUSTMENT_LABELS[f.kind]} value={f.label} onChange={e => setF({ ...f, label: e.target.value })} />}
                <Input label="Amount (PKR)" inputMode="numeric" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value.replace(f.kind === 'tax' ? /[^\d-]/g : /\D/g, '') })} />
                <Button className="mb-[14px]" loading={busy} disabled={!amount || (f.kind !== 'tax' && amount <= 0)} onClick={add}>Add</Button>
              </div>
            )}
            {editable && f.kind === 'tax' && <p className="text-[11.5px] text-slate">A tax correction adds to the tax withheld; use a minus amount to withhold less.</p>}
          </section>
        )}
      </div>
    </Modal>
  );
}

function Row({ label, sub, amount, minus }: { label: string; sub?: string; amount: number; minus?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 px-3 py-2">
      <div className="min-w-0"><p className="text-[13px] text-charcoal">{label}</p>{sub && <p className="text-[12px] text-slate">{sub}</p>}</div>
      <span className={`shrink-0 text-[13px] tabular-nums ${minus ? 'text-error' : 'text-charcoal'}`}>{minus ? '− ' : ''}{formatPKR(amount)}</span>
    </div>
  );
}

/** Earnings, deductions and net pay, the way the payslip shows them. */
export function PayslipBody({ line }: { line: PayLine }) {
  const extra = line.adjustments.filter(a => a.kind === 'bonus' || a.kind === 'reimbursement');
  return (
    <div className="flex flex-col gap-3">
      <div className="divide-y divide-bone rounded-lg border border-bone">
        {line.earnings.map(e => <Row key={e.code} label={`${e.label}`} sub={`${LINE_CATEGORY_LABELS[e.category]} · ${e.detail}`} amount={e.amountPKR} />)}
        {extra.map(a => <Row key={a._id} label={a.label} sub={ADJUSTMENT_LABELS[a.kind]} amount={a.amountPKR} />)}
        {line.grossPKR != null && <div className="flex justify-between px-3 py-2 bg-cream/60"><p className="text-[13px] font-semibold text-charcoal">Gross pay</p><span className="text-[13px] font-semibold text-charcoal tabular-nums">{formatPKR(line.grossPKR)}</span></div>}
      </div>
      {line.deductions && (
        <div className="divide-y divide-bone rounded-lg border border-bone">
          {line.deductions.length === 0 && <p className="px-3 py-2 text-[13px] text-slate">No deductions.</p>}
          {line.deductions.map(d => <Row key={d.code} label={d.label} sub={d.detail} amount={d.amountPKR} minus />)}
          <div className="flex justify-between px-3 py-2.5 bg-cream/60"><p className="text-[13px] font-bold text-charcoal">Net pay</p><span className="text-[14px] font-bold text-charcoal tabular-nums">{formatPKR(line.netPKR)}</span></div>
        </div>
      )}
      {line.status === 'paid' && <p className="text-[12px] text-slate">Paid {line.paidOn ? dayLabel(line.paidOn) : ''} by {PAY_METHOD_LABELS[line.paidMethod as keyof typeof PAY_METHOD_LABELS] ?? line.paidMethod}{line.paidReference ? ` · ref ${line.paidReference}` : ''}.</p>}
      {!!line.eobiEmployerPKR && <p className="text-[11.5px] text-slate">Solvexo also pays {formatPKR(line.eobiEmployerPKR)} to EOBI for this person (not deducted).</p>}
    </div>
  );
}

function PayModal({ lines, selected, onSelected, onClose, onPay }: { lines: PayLine[]; selected: string[]; onSelected: (ids: string[]) => void; onClose: () => void; onPay: (b: { paidOn: string; method: string; reference: string | null }) => Promise<void> }) {
  const [f, setF] = useState({ paidOn: today(), method: 'bank', reference: '' });
  const [busy, setBusy] = useState(false);
  const total = lines.filter(l => selected.includes(l._id)).reduce((s, l) => s + (l.netPKR ?? 0), 0);
  const toggle = (id: string) => onSelected(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id]);
  return (
    <Modal title="Mark paid" onClose={onClose} mobileSheet width={560}
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!selected.length} onClick={async () => { setBusy(true); try { await onPay({ ...f, reference: f.reference.trim() || null }); } finally { setBusy(false); } }}>Mark {selected.length} paid ({formatPKR(total)})</Button></div>}>
      <div className="flex flex-col gap-3">
        <ul className="max-h-60 overflow-y-auto divide-y divide-bone rounded-lg border border-bone">
          {lines.map(l => (
            <li key={l._id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
              <label className="flex items-center gap-2 text-charcoal cursor-pointer">
                <input type="checkbox" checked={selected.includes(l._id)} onChange={() => toggle(l._id)} className="accent-brand-orange" />
                {l.snapshot.name} <span className="text-[11.5px] text-slate">{PAY_METHOD_LABELS[(l.snapshot.payMethod ?? 'bank') as keyof typeof PAY_METHOD_LABELS]}</span>
              </label>
              <span className="tabular-nums">{formatPKR(l.netPKR)}</span>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Paid on" value={f.paidOn} max={today()} onValueChange={v => setF({ ...f, paidOn: v })} />
          <Select label="Paid by" value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>{PAY_METHODS.map(m => <option key={m} value={m}>{PAY_METHOD_LABELS[m]}</option>)}</Select>
        </div>
        <Input label="Reference (optional)" placeholder="e.g. bank batch or transaction ID" value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} />
      </div>
    </Modal>
  );
}

function SendBackModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (note: string) => Promise<void> }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Send back to draft?" onClose={onClose} mobileSheet
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(note.trim()); } finally { setBusy(false); } }}>Send back</Button></div>}>
      <Textarea label="What needs changing? (optional)" rows={3} value={note} onChange={e => setNote(e.target.value)} />
    </Modal>
  );
}

// ── My payslips ───────────────────────────────────────────────────────────────

export function MyPayslips() {
  const toast = useStableToast();
  const [rows, setRows] = useState<PayslipSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    apiMyPayslips().then(r => { if (live) setRows(r.data); }).catch(e => { if (live) { setRows([]); toast.error(errMsg(e, 'Could not load payslips.')); } });
    return () => { live = false; };
  }, [toast]);
  const columns: TableColumn<PayslipSummary>[] = [
    { key: 'month', header: 'Month', render: p => monthLabel(p.month) },
    { key: 'gross', header: 'Gross', align: 'right', render: p => formatPKR(p.grossPKR) },
    { key: 'ded', header: 'Deductions', align: 'right', render: p => formatPKR(p.totalDeductionsPKR) },
    { key: 'net', header: 'Net pay', align: 'right', render: p => <strong className="tabular-nums">{formatPKR(p.netPKR)}</strong> },
    { key: 'status', header: 'Status', render: p => (p.status === 'paid' ? <Badge color="green" size="sm">Paid</Badge> : <Badge color="gray" size="sm">Not paid yet</Badge>) },
    { key: 'paidOn', header: 'Paid on', render: p => (p.paidOn ? dayLabel(p.paidOn) : '—') },
    { key: 'pdf', header: '', align: 'right', render: p => <Button size="xs" variant="ghost" onClick={() => apiDownloadPayslip(p._id, p.month).catch(e => toast.error(errMsg(e, 'Could not download.')))}><Download size={13} /> PDF</Button> },
  ];
  return (
    <section>
      <Heading className="mb-2">My payslips</Heading>
      <Table columns={columns} data={rows ?? []} keyExtractor={p => p._id} loading={rows === null}
        emptyState={{ icon: <FileText size={28} className="text-slate/50" />, title: 'No payslips yet', description: 'Your payslip appears here once the month’s payroll is approved.' }} />
    </section>
  );
}

// ── Advances and loans ────────────────────────────────────────────────────────

export function AdvancesTab({ isFinance, meId }: { isFinance: boolean; meId: string }) {
  const toast = useStableToast();
  const [rows, setRows] = useState<PayAdvance[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    apiAdvances(isFinance ? undefined : meId).then(r => { if (live) setRows(r.data); }).catch(e => { if (live) { setRows([]); toast.error(errMsg(e, 'Could not load advances.')); } });
    return () => { live = false; };
  }, [tick, isFinance, meId, toast]);
  const close = async (a: PayAdvance) => {
    try { await apiCloseAdvance(a._id); toast.success('Stopped: no more instalments will be taken.'); setTick(t => t + 1); } catch (e) { toast.error(errMsg(e, 'Could not stop it.')); }
  };
  // On someone's own page the section only shows when they have an advance or loan.
  if (!isFinance && (rows === null || rows.length === 0)) return null;
  const columns: TableColumn<PayAdvance>[] = [
    ...(isFinance ? [{ key: 'name', header: 'Who', render: (a: PayAdvance) => a.name ?? '—' }] : []),
    { key: 'kind', header: 'Type', render: a => (a.kind === 'loan' ? 'Loan' : 'Salary advance') },
    { key: 'given', header: 'Given', render: a => dayLabel(a.givenOn) },
    { key: 'amount', header: 'Amount', align: 'right', render: a => formatPKR(a.amountPKR) },
    { key: 'inst', header: 'Recover each month', align: 'right', render: a => formatPKR(a.installmentPKR) },
    { key: 'left', header: 'Left to recover', align: 'right', render: a => <strong className="tabular-nums">{formatPKR(a.remainingPKR)}</strong> },
    { key: 'status', header: 'Status', render: a => <Badge color={a.status === 'active' ? 'blue' : 'gray'} size="sm">{a.status === 'active' ? 'Recovering' : 'Closed'}</Badge> },
    ...(isFinance ? [{ key: 'actions', header: '', align: 'right' as const, render: (a: PayAdvance) => (a.status === 'active' ? <Button size="xs" variant="ghost" onClick={() => close(a)}>Stop recovering</Button> : null) }] : []),
  ];
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading>{isFinance ? 'Advances and loans' : 'My advances and loans'}</Heading>
        {isFinance && <Button size="sm" onClick={() => setAdding(true)}><Plus size={13} /> Give an advance or loan</Button>}
      </div>
      <Table columns={columns} data={rows ?? []} keyExtractor={a => a._id} loading={rows === null}
        emptyState={{ icon: <HandCoins size={28} className="text-slate/50" />, title: 'No advances or loans', description: 'Money given ahead of pay is recovered in monthly instalments when payroll is approved.' }} />
      {adding && <AdvanceModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); setTick(t => t + 1); }} />}
    </section>
  );
}

function AdvanceModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const toast = useStableToast();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [f, setF] = useState({ adminId: '', kind: 'advance' as 'advance' | 'loan', amount: '', installment: '', givenOn: today(), note: '' });
  const [busy, setBusy] = useState(false);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => { apiPayrollStaff().then(r => setStaff(r.data.filter(s => s.hasProfile && s.active))).catch(e => { toast.error(errMsg(e, 'Could not load the team.')); closeRef.current(); }); }, [toast]);
  const amount = Number(f.amount), inst = Number(f.installment);
  const months = amount > 0 && inst > 0 ? Math.ceil(amount / inst) : 0;
  const save = async () => {
    setBusy(true);
    try { await apiAddAdvance({ adminId: f.adminId, kind: f.kind, amountPKR: amount, installmentPKR: inst, givenOn: f.givenOn, note: f.note.trim() || null }); toast.success('Saved. Instalments start with the next payroll.'); onSaved(); }
    catch (e) { toast.error(errMsg(e, 'Could not save it.')); } finally { setBusy(false); }
  };
  return (
    <Modal title="Give an advance or loan" onClose={onClose} mobileSheet
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!f.adminId || !(amount > 0) || !(inst > 0) || inst > amount} onClick={save}>Save</Button></div>}>
      <div className="flex flex-col gap-3">
        <Select label="Who" value={f.adminId} onChange={e => setF({ ...f, adminId: e.target.value })}>
          <option value="">Choose a person</option>
          {staff.map(s => <option key={s.adminId} value={s.adminId}>{s.name}</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Type" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as 'advance' | 'loan' })}><option value="advance">Salary advance</option><option value="loan">Loan</option></Select>
          <DateField label="Given on" value={f.givenOn} max={today()} onValueChange={v => setF({ ...f, givenOn: v })} />
          <Input label="Amount (PKR)" inputMode="numeric" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value.replace(/\D/g, '') })} />
          <Input label="Recover each month (PKR)" inputMode="numeric" value={f.installment} onChange={e => setF({ ...f, installment: e.target.value.replace(/\D/g, '') })} />
        </div>
        {months > 0 && inst <= amount && <p className="text-[12px] text-slate">Recovered over {months} month{months === 1 ? '' : 's'} of payroll.</p>}
        <Textarea label="Note (optional)" rows={2} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      </div>
    </Modal>
  );
}

/** For a team member's own page: their advances, only when they have any. */
export function MyAdvances({ meId }: { meId: string }) {
  return <AdvancesTab isFinance={false} meId={meId} />;
}

