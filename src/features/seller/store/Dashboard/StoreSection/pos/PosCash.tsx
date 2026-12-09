import { useState } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Badge, Button, Card, DateField, Input, MetricCard, Select, TabBar, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { newIdempotencyKey, posWeb, type PosDaybookLine, type PosDaybookShift, type PosExpense } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, moneyMinor, newRequestId, statusLabel, toDateInput, toMinor, when } from './posFormat';

const words = (s: string) => s.replace(/_/g, ' ');

/** The drawer's money: the daybook (every line of every shift of a day) and the expenses the shop recorded. */
export function PosCash({ storeId }: { storeId: string }) {
  const [section, setSection] = useUrlTab<'daybook' | 'expenses'>('daybook', { param: 'view', allowed: ['daybook', 'expenses'] });
  return (
    <div className="flex flex-col gap-4">
      <TabBar dense tabs={[{ id: 'daybook', label: 'Daybook' }, { id: 'expenses', label: 'Expenses' }]} active={section} onChange={(id) => setSection(id as 'daybook' | 'expenses')} />
      {section === 'daybook' ? <Daybook storeId={storeId} /> : <Expenses storeId={storeId} />}
    </div>
  );
}

// ── Daybook ────────────────────────────────────────────────────────────────

function Daybook({ storeId }: { storeId: string }) {
  const [date, setDate] = useState(toDateInput(new Date()));
  const { data, error, loading, reload } = useApi(() => posWeb.daybook(storeId, date), `daybook:${storeId}:${date}`, !!date);
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;
  const t = data?.totals;
  return (
    <div className="flex flex-col gap-4">
      <div className="w-44"><DateField label="Day" max={toDateInput(new Date())} value={date} onChange={(e) => setDate(e.target.value)} /></div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Cash sales" value={t ? moneyMinor(t.cashSalesMinor, cur, exp) : '-'} loading={loading} />
            <MetricCard label="Cash refunds" value={t ? moneyMinor(t.cashRefundsMinor, cur, exp) : '-'} loading={loading} />
            <MetricCard label="Expenses paid from drawers" value={t ? moneyMinor(t.expensesMinor, cur, exp) : '-'} loading={loading} />
            <MetricCard label="Counting differences" value={t ? moneyMinor(t.varianceMinor, cur, exp) : '-'} loading={loading} />
          </div>
          {loading ? <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card> : (data?.shifts.length ?? 0) === 0 ? (
            <Card padding="md"><p className="m-0 text-[13px] text-slate">No shifts were opened on this day.</p></Card>
          ) : data!.shifts.map((s) => <ShiftBook key={s.sessionId} shift={s} currency={cur} exp={exp} />)}
        </>
      )}
    </div>
  );
}

function ShiftBook({ shift: s, currency, exp }: { shift: PosDaybookShift; currency?: string; exp: number }) {
  const [open, setOpen] = useState(false);
  const m = (v: number | null) => (v == null ? '-' : moneyMinor(v, currency, exp));
  const columns: TableColumn<PosDaybookLine>[] = [
    { key: 'at', header: 'Time', render: (l) => when(l.at) },
    { key: 'l', header: 'What', render: (l) => <span className="capitalize">{l.label || words(l.type)}</span> },
    { key: 'who', header: 'By', render: (l) => l.employeeName ?? '-' },
    { key: 'a', header: 'Amount', align: 'right', render: (l) => <span className={l.amountMinor < 0 ? 'text-error' : ''}>{m(l.amountMinor)}</span> },
    { key: 'r', header: 'Drawer should hold', align: 'right', render: (l) => m(l.runningMinor) },
  ];
  return (
    <Card padding="md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="m-0 text-[14px] font-semibold text-carbon">{s.registerName ?? 'Register'} - {s.employeeName ?? 'Unknown cashier'}</p>
          <p className="m-0 text-[12px] text-slate">{when(s.openedAt)}{s.closedAt ? ` to ${when(s.closedAt)}` : ' (still open)'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge color={s.status === 'open' ? 'green' : 'gray'}>{statusLabel(s.status)}</Badge>
          {s.status !== 'open' && s.varianceMinor != null && s.varianceMinor !== 0 && <Badge color="red">Difference {m(s.varianceMinor)}</Badge>}
          {!s.reconciled && <Badge color="yellow">Does not add up: {m(s.unreconciledMinor)}</Badge>}
        </div>
      </div>
      <dl className="m-0 mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[13px] text-carbon sm:grid-cols-3">
        <Item label="Opening cash" value={m(s.openingMinor)} /><Item label="Cash sales" value={m(s.cashSalesMinor)} /><Item label="Cash refunds" value={m(-s.cashRefundsMinor)} />
        <Item label="Cash in" value={m(s.cashInMinor)} /><Item label="Cash out" value={m(-s.cashOutMinor)} /><Item label="Expenses" value={m(-s.expensesMinor)} />
        <Item label="Should be in the drawer" value={m(s.expectedCashMinor)} strong /><Item label="Counted" value={m(s.countedMinor)} strong />
      </dl>
      <div className="mt-3"><Button size="xs" variant="outline" onClick={() => setOpen((o) => !o)}>{open ? 'Hide every line' : 'Show every line'}</Button></div>
      {open && <div className="mt-3"><Table<PosDaybookLine> columns={columns} data={s.lines} keyExtractor={(l, i) => `${l.at}-${i}`} /></div>}
    </Card>
  );
}

function Item({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex justify-between gap-3"><dt className="text-slate">{label}</dt><dd className={`m-0 ${strong ? 'font-semibold' : ''}`}>{value}</dd></div>;
}

// ── Expenses ───────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, 'yellow' | 'green' | 'red'> = { recorded: 'yellow', approved: 'green', rejected: 'red' };

function Expenses({ storeId }: { storeId: string }) {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const { data, error, loading, reload } = useApi(() => posWeb.expenses(storeId, { status }), `expenses:${storeId}:${status}`);
  const [add, setAdd] = useState(false);
  const [decide, setDecide] = useState<{ e: PosExpense; decision: 'approve' | 'reject' } | null>(null);
  const manage = can('pos.cash.manage');
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;

  async function viewReceipt(e: PosExpense) {
    try { const r = await posWeb.expenseReceipt(storeId, e.id); window.open(r.url, '_blank', 'noopener'); } catch (x) { toast.error(errText(x)); }
  }
  const columns: TableColumn<PosExpense>[] = [
    { key: 'n', header: 'Number', render: (e) => <span className="font-semibold">{e.number}</span> },
    { key: 'd', header: 'Date', render: (e) => when(e.occurredAt) },
    { key: 'c', header: 'Category', render: (e) => <span className="capitalize">{words(e.category)}</span> },
    { key: 'p', header: 'Paid to', render: (e) => e.payee ?? '-' },
    { key: 'm', header: 'Paid by', render: (e) => <span className="capitalize">{e.method}</span> },
    { key: 'a', header: 'Amount', align: 'right', render: (e) => moneyMinor(e.amountMinor, e.currency, e.currencyExponent) },
    { key: 's', header: 'Status', render: (e) => <Badge color={STATUS_COLOR[e.status] ?? 'gray'}>{statusLabel(e.status)}</Badge> },
    { key: 'x', header: 'Actions', render: (e) => (
      <div className="flex flex-wrap gap-1.5">
        {e.hasReceipt && <Button size="xs" variant="outline" onClick={() => void viewReceipt(e)}>Receipt</Button>}
        {manage && e.status === 'recorded' && <Button size="xs" variant="outline" onClick={() => setDecide({ e, decision: 'approve' })}>Approve</Button>}
        {manage && e.status === 'recorded' && <Button size="xs" variant="danger" onClick={() => setDecide({ e, decision: 'reject' })}>Reject</Button>}
      </div>
    ) },
  ];
  const cats = Object.entries(data?.totalsByCategoryMinor ?? {});
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-48">
          <Select aria-label="Filter expenses" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All expenses</option><option value="recorded">Waiting for a decision</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </Select>
        </div>
        {manage && <Button size="sm" onClick={() => setAdd(true)}>Record an expense</Button>}
      </div>
      {cats.length > 0 && (
        <Card padding="md">
          <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">By category (rejected ones left out)</h3>
          <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-1 p-0 text-[13px] text-carbon sm:grid-cols-2">
            {cats.map(([c, v]) => <li key={c} className="flex justify-between gap-3"><span className="capitalize">{words(c)}</span><span className="font-semibold">{moneyMinor(v, cur, exp)}</span></li>)}
          </ul>
        </Card>
      )}
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosExpense> columns={columns} data={data?.expenses ?? []} keyExtractor={(e) => e.id} loading={loading}
          emptyState={{ title: 'No expenses yet', description: 'Expenses recorded on the POS app, or here, are listed with their approval status.' }} />
      )}
      {add && <AddExpense storeId={storeId} onClose={() => setAdd(false)} onDone={() => { toast.success('Expense recorded'); reload(); }} />}
      {decide && (
        <DecideDialog item={decide} onClose={() => setDecide(null)}
          onConfirm={async (note) => { await posWeb.decideExpense(storeId, decide.e.id, { decision: decide.decision, note: note || undefined }, newIdempotencyKey()); toast.success(decide.decision === 'approve' ? 'Expense approved' : 'Expense rejected'); reload(); }} />
      )}
    </div>
  );
}

function DecideDialog({ item, onClose, onConfirm }: { item: { e: PosExpense; decision: 'approve' | 'reject' }; onClose: () => void; onConfirm: (note: string) => Promise<void> }) {
  const [note, setNote] = useState('');
  const reject = item.decision === 'reject';
  return (
    <Confirm title={reject ? `Reject ${item.e.number}?` : `Approve ${item.e.number}?`} danger={reject} confirmLabel={reject ? 'Reject' : 'Approve'} onClose={onClose}
      text={reject ? 'A rejection does not put the cash back: the money already left the drawer. It flags the expense for follow-up.' : 'Mark this expense as checked and fine.'}
      onConfirm={async () => { if (reject && !note.trim()) throw new Error('Say why you are rejecting it.'); await onConfirm(note.trim()); }}>
      <div className="mt-3"><Input label={reject ? 'Reason' : 'Note (optional)'} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></div>
    </Confirm>
  );
}

/** Web expenses are paid by bank or other means. A cash expense comes out of an open drawer, so it is recorded on the POS app. */
function AddExpense({ storeId, onClose, onDone }: { storeId: string; onClose: () => void; onDone: () => void }) {
  const { data: cfg } = useApi(() => posWeb.cashConfig(storeId), `cashcfg:${storeId}`);
  const [category, setCategory] = useState('supplies');
  const [method, setMethod] = useState('bank');
  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(newRequestId);
  const [key] = useState(newIdempotencyKey);
  const exp = cfg?.currencyExponent ?? 2;
  async function save() {
    const amountMinor = toMinor(amount, exp);
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) { setError('Enter an amount above zero.'); return; }
    if (category === 'other' && !note.trim()) { setError('Add a note for "other".'); return; }
    setBusy(true); setError('');
    try {
      await posWeb.recordExpense(storeId, { category, method, amountMinor, payee: payee.trim() || undefined, note: note.trim() || undefined, requestId }, key);
      onDone(); onClose();
    } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title="Record an expense" onClose={onClose} width={460} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Record'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>{(cfg?.expenseCategories ?? ['supplies', 'other']).map((c) => <option key={c} value={c}>{words(c)}</option>)}</Select>
        <Select aria-label="Paid by" value={method} onChange={(e) => setMethod(e.target.value)}><option value="bank">Bank</option><option value="other">Other</option></Select>
        <Input label={`Amount${cfg?.currency ? ` (${cfg.currency})` : ''}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Input label="Paid to (optional)" value={payee} maxLength={120} onChange={(e) => setPayee(e.target.value)} />
        <Input label="Note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        <p className="m-0 text-[12px] text-slate">An expense paid in cash comes out of an open drawer, so record it on the POS app.</p>
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}
