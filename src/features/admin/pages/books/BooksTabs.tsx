import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, Download, Landmark, Plus, Receipt, RefreshCw, Trash2 } from 'lucide-react';
import { Badge, Button, DateField, EmptyState, Input, MetricCard, Modal, MonthField, Select, Table, Textarea, type TableColumn } from '@/components/comman/ui';
import { formatPKR } from '@/api/services/salesOps';
import {
  ACCOUNT_TYPE_LABELS, MONEY_FROM_LABELS, SOURCE_LABELS,
  apiBalanceSheet, apiBookAssets, apiBookCustomer, apiBookCustomers, apiBookExpenses, apiBookExport, apiBookJournal, apiBookLedger,
  apiBookLock, apiBookPayouts, apiBookSetup, apiBookSubscribers, apiBookSync, apiEditBookAccount, apiPnl, apiReverseEntry, apiTrialBalance, apiVoidBookExpense,
  pkr, type BalanceSheet, type BookAccount, type BookAsset, type BookEntry, type BookExpense, type BookSettings, type CustomerLedger, type CustomerRow,
  type Ledger, type PayoutRow, type Pnl, type Subscribers, type TrialBalance,
} from '@/api/services/books';
import { errMsg, useStableToast } from '../sales/sales.utils';
import { dateLabel, dayLabel, monthLabel, thisMonth, today } from '../payroll/payroll.utils';
import { AccountModal, AssetModal, DisposeModal, ExpenseModal, JournalModal, TransferModal } from './BooksModals';

const SKELETON = <div className="h-48 rounded-xl bg-cream animate-pulse" />;
const Heading = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`text-[13px] font-semibold text-charcoal ${className}`}>{children}</p>;
const Amount = ({ minor, strong }: { minor: number; strong?: boolean }) => <span className={`tabular-nums ${strong ? 'font-semibold text-charcoal' : ''} ${minor < 0 ? 'text-error' : ''}`}>{pkr(minor)}</span>;
const firstOfYear = () => { const m = thisMonth(); const [y, mo] = m.split('-').map(Number); return mo >= 7 ? `${y}-07-01` : `${y - 1}-07-01`; };

/** Loads on mount and when `deps` change. A failure shows once and leaves `failed` set (never an endless skeleton). */
function useLoad<T>(load: () => Promise<{ data: T }>, deps: unknown[], failMsg: string): [T | null, () => void, boolean] {
  const toast = useStableToast();
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(r => { if (live) { setData(r.data); setFailed(false); } }).catch(e => { if (live) { setFailed(true); toast.error(errMsg(e, failMsg)); } });
    return () => { live = false; };
    // The loader is rebuilt every render; the listed deps decide when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, toast]);
  return [data, () => setTick(t => t + 1), failed];
}
/** The table empty state after a failed load: says so, with Try again (never "nothing here"). */
const loadErrorState = (onRetry: () => void) => ({ icon: <BookOpen size={28} className="text-slate/50" />, title: 'Could not load this', description: 'Check your connection and try again.', action: { label: 'Try again', onClick: onRetry } });
const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <EmptyState icon={<BookOpen size={28} className="text-slate/50" />} title="Could not load this" description="Check your connection and try again." action={{ label: 'Try again', onClick: onRetry }} />
);

// ── Setup ─────────────────────────────────────────────────────────────────────

/** Go-live date and opening balances, once. */
export function SetupPanel({ accounts, canManage, onDone }: { accounts: BookAccount[]; canManage: boolean; onDone: () => void }) {
  const toast = useStableToast();
  const [goLive, setGoLive] = useState(firstOfYear());
  const [lines, setLines] = useState<{ accountKey: string; debit: string; credit: string }[]>([{ accountKey: 'bank', debit: '', credit: '' }, { accountKey: 'cash', debit: '', credit: '' }]);
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: Partial<(typeof lines)[number]>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const debit = lines.reduce((t, l) => t + (Number(l.debit) || 0), 0), credit = lines.reduce((t, l) => t + (Number(l.credit) || 0), 0);
  const save = async () => {
    setBusy(true);
    try {
      await apiBookSetup({ goLiveDate: goLive, opening: lines.filter(l => Number(l.debit) || Number(l.credit)).map(l => ({ accountKey: l.accountKey, debitPKR: Number(l.debit) || undefined, creditPKR: Number(l.credit) || undefined })) });
      toast.success('Company books are set up. Bringing in payments since the go-live date…');
      await apiBookSync().catch(() => undefined);
      onDone();
    } catch (e) { toast.error(errMsg(e, 'Could not set up the books.')); } finally { setBusy(false); }
  };
  if (!canManage) return <EmptyState icon={<BookOpen size={28} className="text-slate/50" />} title="Company books are not set up yet" description="The owner or someone with the Company books permission sets them up." />;
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Heading>Set up Solvexo’s books</Heading>
      <p className="text-[12.5px] text-slate">Choose the day the books start (usually 1 July, the start of the financial year). Subscription payments, partner payouts, payroll and staff advances from that day on are posted automatically. Enter what each account held on that day; any difference goes to retained earnings.</p>
      <div className="w-56"><DateField label="Books start on" value={goLive} max={today()} onValueChange={setGoLive} /></div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">Opening balances (optional)</p>
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_130px_130px_auto] items-end gap-2">
          <Select label={i === 0 ? 'Account' : undefined} aria-label={i === 0 ? undefined : `Account, line ${i + 1}`} value={l.accountKey} onChange={e => set(i, { accountKey: e.target.value })}>
            {accounts.map(a => <option key={a.key} value={a.key}>{a.code} · {a.name}</option>)}
          </Select>
          <Input label={i === 0 ? 'Debit (PKR)' : undefined} aria-label={i === 0 ? undefined : `Debit (PKR), line ${i + 1}`} inputMode="decimal" value={l.debit} onChange={e => set(i, { debit: e.target.value.replace(/[^\d.]/g, ''), credit: '' })} />
          <Input label={i === 0 ? 'Credit (PKR)' : undefined} aria-label={i === 0 ? undefined : `Credit (PKR), line ${i + 1}`} inputMode="decimal" value={l.credit} onChange={e => set(i, { credit: e.target.value.replace(/[^\d.]/g, ''), debit: '' })} />
          <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.filter((_, j) => j !== i))} className="mb-[18px] bg-transparent border-0 text-slate hover:text-error cursor-pointer"><Trash2 size={14} /></button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button size="xs" variant="ghost" onClick={() => setLines([...lines, { accountKey: accounts[0]?.key ?? 'bank', debit: '', credit: '' }])}><Plus size={12} /> Add a line</Button>
        <p className="text-[12px] text-slate">Debits {pkr(Math.round(debit * 100))} · Credits {pkr(Math.round(credit * 100))}{debit !== credit ? ` · ${pkr(Math.round((debit - credit) * 100))} to retained earnings` : ''}</p>
      </div>
      <p className="text-[12px] text-slate">Assets (bank, cash, what subscribers owe) are debits; loans, money owed and capital are credits. The setup cannot be repeated: later corrections are journal entries.</p>
      <div><Button loading={busy} onClick={save}>Set up the books</Button></div>
    </div>
  );
}

// ── Overview ──────────────────────────────────────────────────────────────────

export function OverviewTab({ settings, canManage, isOwner, onChanged }: { settings: BookSettings; canManage: boolean; isOwner: boolean; onChanged: () => void }) {
  const toast = useStableToast();
  const month = thisMonth();
  const [bs, , bsFailed] = useLoad<BalanceSheet>(() => apiBalanceSheet(), [], 'Could not load balances.');
  const [pnl, , pnlFailed] = useLoad<Pnl>(() => apiPnl(`${month}-01`, today()), [month], 'Could not load profit.');
  const [subs, , subsFailed] = useLoad<Subscribers>(() => apiBookSubscribers(month), [month], 'Could not load subscribers.');
  const [busy, setBusy] = useState(false);
  const [lockMonth, setLockMonth] = useState(settings.lockedThrough ?? '');
  const bal = (keys: string[]) => (bs ? [...bs.assets, ...bs.liabilities].filter(l => keys.includes(l.key)).reduce((t, l) => t + l.balanceMinor, 0) : 0);
  const sync = async () => {
    setBusy(true);
    try {
      const r = await apiBookSync();
      const n = Object.values(r.data.posted ?? {}).reduce((t, x) => t + x, 0);
      toast.success(r.data.skipped ?? (n ? `${n} new entr${n === 1 ? 'y' : 'ies'} posted.` : 'Everything is already in the books.'));
      onChanged();
    } catch (e) { toast.error(errMsg(e, 'Could not bring in new payments.')); } finally { setBusy(false); }
  };
  const [locking, setLocking] = useState(false);
  const lock = async (value: string | null) => {
    setLocking(true);
    try { await apiBookLock(value); toast.success(value ? `Locked through ${monthLabel(value)}.` : 'All months open.'); onChanged(); }
    catch (e) { toast.error(errMsg(e, 'Could not change the lock.')); } finally { setLocking(false); }
  };
  const lastMonth = (() => { const [y, m] = month.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; })();
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Cash and bank" value={bs ? pkr(bal(['cash', 'bank', 'wallet'])) : '—'} loading={!bs && !bsFailed} sub={bs ? `${pkr(bal(['gateway_clearing']))} still with Stripe` : undefined} />
        <MetricCard label="Subscribers owe" value={bs ? pkr(bal(['receivables'])) : '—'} loading={!bs && !bsFailed} />
        <MetricCard label={`Profit in ${monthLabel(month)}`} value={pnl ? pkr(pnl.netProfit.total) : '—'} loading={!pnl && !pnlFailed} sub="So far this month" />
        <MetricCard label="Monthly recurring revenue" value={subs ? formatPKR(subs.mrrPKR) : '—'} loading={!subs && !subsFailed} sub={subs ? `${subs.paying} paying · ${subs.new} new · ${subs.cancelled} cancelled` : undefined} />
      </div>
      <section className="flex flex-col gap-2">
        <Heading>Automatic postings</Heading>
        <p className="text-[12.5px] text-slate">
          Books start {settings.goLiveDate ? dayLabel(settings.goLiveDate) : '—'}. Plan payments and refunds, fee bills, partner payouts, approved payroll, salary payments, staff advances and depreciation are brought in every hour.
          {settings.lastSyncAt ? ` Last checked ${dateLabel(settings.lastSyncAt)}.` : ''}
        </p>
        {(settings.lastSync?.notes ?? []).map(n => <p key={n} className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal">{n}</p>)}
        {canManage && <div><Button size="sm" variant="outline" loading={busy} onClick={sync}><RefreshCw size={13} /> Bring in new payments now</Button></div>}
      </section>
      <section className="flex flex-col gap-2 border-t border-bone pt-4">
        <Heading>Month lock</Heading>
        <p className="text-[12.5px] text-slate">{settings.lockedThrough ? `Locked through ${monthLabel(settings.lockedThrough)}: nothing new can be dated into those months.` : 'No month is locked.'} Lock a month after its figures are final. Only the owner can reopen a locked month.</p>
        {canManage && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-48"><MonthField label="Lock through" value={lockMonth} max={lastMonth} onChange={e => setLockMonth(e.target.value)} /></div>
            <Button className="mb-[14px]" size="sm" loading={locking} disabled={!lockMonth || lockMonth === settings.lockedThrough} onClick={() => lock(lockMonth)}>Lock</Button>
            {isOwner && settings.lockedThrough && <Button className="mb-[14px]" size="sm" variant="ghost" disabled={locking} onClick={() => lock(null)}>Reopen all months</Button>}
          </div>
        )}
      </section>
    </div>
  );
}

// ── Journal ───────────────────────────────────────────────────────────────────

export function JournalTab({ accounts, canManage }: { accounts: BookAccount[]; canManage: boolean }) {
  const toast = useStableToast();
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [data, reload, failed] = useLoad<{ rows: BookEntry[]; total: number; page: number }>(() => apiBookJournal({ page, sourceType: type || undefined }), [page, type], 'Could not load the journal.');
  const [open, setOpen] = useState<BookEntry | null>(null);
  const [modal, setModal] = useState<'journal' | 'transfer' | null>(null);
  const [reason, setReason] = useState('');
  const name = (k: string) => accounts.find(a => a.key === k)?.name ?? k;
  const columns: TableColumn<BookEntry>[] = [
    { key: 'date', header: 'Date', render: e => dateLabel(e.date) },
    { key: 'seq', header: '#', render: e => <span className="text-slate">{e.seq}</span> },
    { key: 'type', header: 'Type', render: e => <span>{SOURCE_LABELS[e.sourceType] ?? e.sourceType}{e.kind === 'reversal' && <Badge color="gray" size="sm" className="ml-1">Reversal</Badge>}{e.reversedByEntryId && <Badge color="gray" size="sm" className="ml-1">Reversed</Badge>}</span> },
    { key: 'memo', header: 'Description', render: e => <span className="text-charcoal">{e.memo || e.reference}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: e => <Amount minor={e.totalMinor} /> },
  ];
  const [reversing, setReversing] = useState(false);
  const reverse = async () => {
    if (!open) return;
    setReversing(true);
    try { await apiReverseEntry(open._id, reason.trim() || null); toast.success('Reversed.'); setOpen(null); setReason(''); reload(); }
    catch (e) { toast.error(errMsg(e, 'Could not reverse it.')); } finally { setReversing(false); }
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="w-56"><Select label="Show" value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
          <option value="">Everything</option>
          {Object.entries(SOURCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select></div>
        {canManage && <div className="mb-[14px] flex gap-2"><Button size="sm" variant="outline" onClick={() => setModal('transfer')}>Move money</Button><Button size="sm" onClick={() => setModal('journal')}><Plus size={13} /> Journal entry</Button></div>}
      </div>
      {failed && !data ? <LoadError onRetry={reload} /> : <Table columns={columns} data={data?.rows ?? []} keyExtractor={e => e._id} loading={!data} onRowClick={e => setOpen(e)}
        pagination={data ? { page, total: data.total, perPage: 50, onChange: setPage, label: 'entries' } : undefined}
        emptyState={{ icon: <BookOpen size={28} className="text-slate/50" />, title: 'No entries yet', description: 'Payments come in automatically; expenses and journal entries appear here too.' }} />}
      {open && (
        <Modal title={`Entry #${open.seq} — ${SOURCE_LABELS[open.sourceType] ?? open.sourceType}`} onClose={() => setOpen(null)} width={640} mobileSheet
          footer={canManage && !open.reversedByEntryId && open.kind !== 'reversal' ? <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(null)}>Cancel</Button><Button variant="danger" loading={reversing} onClick={reverse}>Reverse entry</Button></div> : undefined}>
          <div className="flex flex-col gap-3">
            <p className="text-[12.5px] text-slate">{dateLabel(open.date)}{open.originalDate ? ` (its own date ${dateLabel(open.originalDate)} was in a locked month)` : ''} · {open.reference}{open.memo ? ` · ${open.memo}` : ''}</p>
            <div className="divide-y divide-bone rounded-lg border border-bone">
              {open.lines.map((l, i) => (
                <div key={i} className="grid grid-cols-[1fr_110px_110px] gap-2 px-3 py-2 text-[13px]">
                  <span className="text-charcoal">{name(l.accountKey)}{l.memo && <span className="block text-[11.5px] text-slate">{l.memo}</span>}</span>
                  <span className="text-right tabular-nums">{l.debitMinor ? pkr(l.debitMinor) : ''}</span>
                  <span className="text-right tabular-nums">{l.creditMinor ? pkr(l.creditMinor) : ''}</span>
                </div>
              ))}
            </div>
            {canManage && !open.reversedByEntryId && open.kind !== 'reversal' && <Textarea label="Why reverse it? (optional)" rows={2} value={reason} onChange={e => setReason(e.target.value)} />}
          </div>
        </Modal>
      )}
      {modal === 'journal' && <JournalModal accounts={accounts} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
      {modal === 'transfer' && <TransferModal accounts={accounts} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
    </div>
  );
}

// ── Expenses ──────────────────────────────────────────────────────────────────

export function ExpensesTab({ accounts, canManage }: { accounts: BookAccount[]; canManage: boolean }) {
  const toast = useStableToast();
  const [month, setMonth] = useState(thisMonth);
  const [rows, reload, failed] = useLoad<BookExpense[]>(() => apiBookExpenses(month), [month], 'Could not load expenses.');
  const [adding, setAdding] = useState(false);
  const name = (k: string) => accounts.find(a => a.key === k)?.name ?? k;
  const total = (rows ?? []).filter(r => !r.voided).reduce((t, r) => t + r.amountPKR, 0);
  const [voiding, setVoiding] = useState<string | null>(null);
  const voidIt = async (x: BookExpense) => {
    setVoiding(x._id);
    try { await apiVoidBookExpense(x._id, null); toast.success('Expense voided.'); reload(); }
    catch (e) { toast.error(errMsg(e, 'Could not void it.')); } finally { setVoiding(null); }
  };
  const columns: TableColumn<BookExpense>[] = [
    { key: 'date', header: 'Date', render: x => dayLabel(x.date) },
    { key: 'what', header: 'What for', render: x => <div><p className="text-charcoal">{name(x.accountKey)}</p>{(x.vendor || x.note) && <p className="text-[11.5px] text-slate">{[x.vendor, x.note].filter(Boolean).join(' · ')}</p>}</div> },
    { key: 'from', header: 'Paid from', render: x => MONEY_FROM_LABELS[x.paidFrom] ?? x.paidFrom },
    { key: 'bill', header: 'Bill', render: x => (x.receiptUrl ? <a href={x.receiptUrl} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-brand-orange hover:underline">View</a> : <span className="text-slate">None</span>) },
    { key: 'amount', header: 'Amount', align: 'right', render: x => <span className={`tabular-nums ${x.voided ? 'text-slate line-through' : ''}`}>{pkr(Math.round(x.amountPKR * 100))}</span> },
    { key: 'actions', header: '', align: 'right', render: x => (x.voided ? <Badge color="gray" size="sm">Voided</Badge> : canManage ? <Button size="xs" variant="ghost" loading={voiding === x._id} onClick={() => voidIt(x)}>Void</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="w-48"><MonthField label="Month" value={month} max={thisMonth()} onChange={e => { if (e.target.value) setMonth(e.target.value); }} /></div>
        {canManage && <Button className="mb-[14px]" onClick={() => setAdding(true)}><Receipt size={14} /> Record an expense</Button>}
      </div>
      <Table columns={columns} data={rows ?? []} keyExtractor={x => x._id} loading={!rows && !failed}
        emptyState={failed ? loadErrorState(reload) : { icon: <Receipt size={28} className="text-slate/50" />, title: 'No expenses this month', description: 'Rent, hosting, marketing, utilities and other costs you record appear here.' }} />
      {rows && rows.length > 0 && <p className="text-[12.5px] text-slate">Total for {monthLabel(month)}: <strong className="text-charcoal">{pkr(Math.round(total * 100))}</strong>. Salaries, partner commission and depreciation are posted automatically and are not listed here.</p>}
      {adding && <ExpenseModal accounts={accounts} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </div>
  );
}

// ── Assets ────────────────────────────────────────────────────────────────────

export function AssetsTab({ canManage }: { canManage: boolean }) {
  const [rows, reload, failed] = useLoad<BookAsset[]>(() => apiBookAssets(), [], 'Could not load assets.');
  const [adding, setAdding] = useState(false);
  const [disposing, setDisposing] = useState<BookAsset | null>(null);
  const columns: TableColumn<BookAsset>[] = [
    { key: 'name', header: 'Asset', render: x => <div><p className="font-medium text-charcoal">{x.name}</p><p className="text-[11.5px] text-slate">{[x.category, `bought ${dayLabel(x.purchaseDate)}`].filter(Boolean).join(' · ')}</p></div> },
    { key: 'cost', header: 'Cost', align: 'right', render: x => pkr(Math.round(x.costPKR * 100)) },
    { key: 'dep', header: 'Depreciated', align: 'right', render: x => pkr(Math.round(x.depreciatedPKR * 100)) },
    { key: 'book', header: 'Book value', align: 'right', render: x => <strong className="tabular-nums">{pkr(Math.round(x.bookValuePKR * 100))}</strong> },
    { key: 'monthly', header: 'A month', align: 'right', render: x => pkr(Math.round(x.monthlyDepreciationPKR * 100)) },
    { key: 'status', header: 'Status', render: x => (x.disposedOn ? <Badge color="gray" size="sm">Disposed {dayLabel(x.disposedOn)}</Badge> : <Badge color="green" size="sm">In use</Badge>) },
    ...(canManage ? [{ key: 'actions', header: '', align: 'right' as const, render: (x: BookAsset) => (x.disposedOn ? null : <Button size="xs" variant="ghost" onClick={() => setDisposing(x)}>Sell or write off</Button>) }] : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      {canManage && <div><Button onClick={() => setAdding(true)}><Plus size={14} /> Add a fixed asset</Button></div>}
      <Table columns={columns} data={rows ?? []} keyExtractor={x => x._id} loading={!rows && !failed}
        emptyState={failed ? loadErrorState(reload) : { icon: <Landmark size={28} className="text-slate/50" />, title: 'No fixed assets', description: 'Laptops, furniture and equipment you add are depreciated every month.' }} />
      {adding && <AssetModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {disposing && <DisposeModal asset={disposing} onClose={() => setDisposing(null)} onSaved={() => { setDisposing(null); reload(); }} />}
    </div>
  );
}

// ── Reports ───────────────────────────────────────────────────────────────────

const REPORTS = [
  { id: 'pnl', label: 'Profit and loss' }, { id: 'balance-sheet', label: 'Balance sheet' }, { id: 'trial-balance', label: 'Trial balance' },
  { id: 'ledger', label: 'General ledger (one account)' }, { id: 'customers', label: 'Subscriber ledger' }, { id: 'payouts', label: 'Payouts' }, { id: 'subscribers', label: 'Subscribers and MRR' },
] as const;
type ReportId = (typeof REPORTS)[number]['id'];

export function ReportsTab({ accounts }: { accounts: BookAccount[] }) {
  const toast = useStableToast();
  const [report, setReport] = useState<ReportId>('pnl');
  const [from, setFrom] = useState(firstOfYear());
  const [to, setTo] = useState(today());
  const [account, setAccount] = useState('bank');
  const [month, setMonth] = useState(thisMonth);
  const exportable = ['pnl', 'balance-sheet', 'trial-balance', 'ledger', 'customers'].includes(report);
  const csv = () => apiBookExport(report, report === 'pnl' ? { from, to } : report === 'ledger' ? { from, to, account } : { asOf: to }).catch(e => toast.error(errMsg(e, 'Could not download.')));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64"><Select label="Report" value={report} onChange={e => setReport(e.target.value as ReportId)}>{REPORTS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}</Select></div>
        {(report === 'pnl' || report === 'ledger' || report === 'payouts') && <div className="w-44"><DateField label="From" value={from} max={to} onValueChange={setFrom} /></div>}
        {report !== 'customers' && report !== 'subscribers' && <div className="w-44"><DateField label={report === 'balance-sheet' || report === 'trial-balance' ? 'As of' : 'To'} value={to} max={today()} onValueChange={setTo} /></div>}
        {report === 'ledger' && <div className="w-64"><Select label="Account" value={account} onChange={e => setAccount(e.target.value)}>{accounts.map(a => <option key={a.key} value={a.key}>{a.code} · {a.name}</option>)}</Select></div>}
        {report === 'subscribers' && <div className="w-48"><MonthField label="Month" value={month} max={thisMonth()} onChange={e => { if (e.target.value) setMonth(e.target.value); }} /></div>}
        {exportable && <Button className="mb-[14px]" size="sm" variant="outline" onClick={csv}><Download size={13} /> Excel (CSV)</Button>}
      </div>
      {report === 'pnl' && <PnlReport from={from} to={to} />}
      {report === 'balance-sheet' && <BalanceSheetReport asOf={to} />}
      {report === 'trial-balance' && <TrialBalanceReport asOf={to} />}
      {report === 'ledger' && <LedgerReport account={account} from={from} to={to} />}
      {report === 'customers' && <CustomersReport />}
      {report === 'payouts' && <PayoutsReport from={from} to={to} />}
      {report === 'subscribers' && <SubscribersReport month={month} />}
    </div>
  );
}

function Statement({ rows }: { rows: { label: string; minor: number; strong?: boolean; indent?: boolean }[] }) {
  return (
    <div className="max-w-2xl divide-y divide-bone rounded-lg border border-bone">
      {rows.map((r, i) => (
        <div key={i} className={`flex justify-between gap-3 px-3 py-2 text-[13px] ${r.strong ? 'bg-cream/60 font-semibold' : ''}`}>
          <span className={`text-charcoal ${r.indent ? 'pl-3' : ''}`}>{r.label}</span>
          <Amount minor={r.minor} strong={r.strong} />
        </div>
      ))}
    </div>
  );
}

function PnlReport({ from, to }: { from: string; to: string }) {
  const [p, retry, failed] = useLoad<Pnl>(() => apiPnl(from, to), [from, to], 'Could not load profit and loss.');
  if (!p) return failed ? <LoadError onRetry={retry} /> : SKELETON;
  const rows: { label: string; minor: number; strong?: boolean; indent?: boolean }[] = [];
  for (const s of p.sections) {
    if (!s.lines.length) continue;
    for (const l of s.lines) rows.push({ label: l.name, minor: l.total, indent: true });
    rows.push({ label: `Total ${s.title.toLowerCase()}`, minor: s.total, strong: true });
  }
  rows.push({ label: 'Net profit', minor: p.netProfit.total, strong: true });
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] text-slate">{dayLabel(p.from)} – {dayLabel(p.to)}. Refunds reduce sales; the download has every month in its own column.</p>
      <Statement rows={rows} />
    </div>
  );
}

function BalanceSheetReport({ asOf }: { asOf: string }) {
  const [b, retry, failed] = useLoad<BalanceSheet>(() => apiBalanceSheet(asOf), [asOf], 'Could not load the balance sheet.');
  if (!b) return failed ? <LoadError onRetry={retry} /> : SKELETON;
  const part = (title: string, lines: BalanceSheet['assets'], total: number) => [...lines.map(l => ({ label: l.name, minor: l.balanceMinor, indent: true })), { label: title, minor: total, strong: true }];
  return (
    <div className="flex flex-col gap-2">
      {!b.totals.balanced && <p className="rounded-lg border border-error/40 bg-error-bg px-3 py-2 text-[12.5px] text-error">Assets do not equal liabilities plus equity. Check the trial balance.</p>}
      <Statement rows={[
        ...part('Total assets', b.assets, b.totals.assetsMinor),
        ...part('Total liabilities', b.liabilities, b.totals.liabilitiesMinor),
        ...b.equity.map(l => ({ label: l.name, minor: l.balanceMinor, indent: true })),
        { label: 'Profit not yet closed', minor: b.currentProfitMinor, indent: true },
        { label: 'Total equity', minor: b.totals.equityMinor, strong: true },
      ]} />
    </div>
  );
}

function TrialBalanceReport({ asOf }: { asOf: string }) {
  const [tb, tbRetry, tbFailed] = useLoad<TrialBalance>(() => apiTrialBalance(asOf), [asOf], 'Could not load the trial balance.');
  const columns: TableColumn<TrialBalance['rows'][number]>[] = [
    { key: 'code', header: 'Code', render: r => <span className="text-slate">{r.code}</span> },
    { key: 'name', header: 'Account', render: r => r.name },
    { key: 'type', header: 'Type', render: r => ACCOUNT_TYPE_LABELS[r.type] ?? r.type },
    { key: 'dr', header: 'Debit', align: 'right', render: r => pkr(r.debitMinor) },
    { key: 'cr', header: 'Credit', align: 'right', render: r => pkr(r.creditMinor) },
    { key: 'bal', header: 'Balance', align: 'right', render: r => <Amount minor={r.balanceMinor} strong /> },
  ];
  return (
    <div className="flex flex-col gap-2">
      <Table columns={columns} data={tb?.rows ?? []} keyExtractor={r => r.key} loading={!tb && !tbFailed} emptyState={tbFailed ? loadErrorState(tbRetry) : { icon: <BookOpen size={28} className="text-slate/50" />, title: 'Nothing posted yet', description: 'Balances appear once payments, expenses or journal entries are in the books.' }} />
      {tb && <p className={`text-[12.5px] ${tb.totals.balanced ? 'text-slate' : 'text-error'}`}>Debits {pkr(tb.totals.debitMinor)} · Credits {pkr(tb.totals.creditMinor)} · {tb.totals.balanced ? 'balanced' : 'not balanced: check the latest entries'}</p>}
    </div>
  );
}

function LedgerReport({ account, from, to }: { account: string; from: string; to: string }) {
  const [l, lRetry, lFailed] = useLoad<Ledger>(() => apiBookLedger(account, from, to), [account, from, to], 'Could not load the ledger.');
  const columns: TableColumn<Ledger['rows'][number]>[] = [
    { key: 'date', header: 'Date', render: r => dateLabel(r.date) },
    { key: 'memo', header: 'Description', render: r => <span>{r.memo || r.reference} <span className="text-[11.5px] text-slate">#{r.seq}</span></span> },
    { key: 'dr', header: 'Debit', align: 'right', render: r => (r.debitMinor ? pkr(r.debitMinor) : '') },
    { key: 'cr', header: 'Credit', align: 'right', render: r => (r.creditMinor ? pkr(r.creditMinor) : '') },
    { key: 'bal', header: 'Balance', align: 'right', render: r => <Amount minor={r.balanceMinor} strong /> },
  ];
  return (
    <div className="flex flex-col gap-2">
      {l && <p className="text-[12.5px] text-slate">Opening balance {pkr(l.openingMinor)} · Closing balance <strong className="text-charcoal">{pkr(l.closingMinor)}</strong></p>}
      <Table columns={columns} data={l?.rows ?? []} keyExtractor={r => `${r.entryId}-${r.debitMinor}-${r.creditMinor}`} loading={!l && !lFailed} emptyState={lFailed ? loadErrorState(lRetry) : { icon: <BookOpen size={28} className="text-slate/50" />, title: 'No movement in this period', description: 'Choose another account or a wider date range.' }} />
    </div>
  );
}

function CustomersReport() {
  const [rows, cRetry, cFailed] = useLoad<CustomerRow[]>(() => apiBookCustomers(), [], 'Could not load subscribers.');
  const [open, setOpen] = useState<CustomerRow | null>(null);
  const columns: TableColumn<CustomerRow>[] = [
    { key: 'name', header: 'Subscriber', render: r => <span className="font-medium text-charcoal">{r.name}</span> },
    { key: 'billed', header: 'Billed', align: 'right', render: r => pkr(r.billedMinor) },
    { key: 'paid', header: 'Paid', align: 'right', render: r => pkr(r.paidMinor) },
    { key: 'refunded', header: 'Refunded', align: 'right', render: r => pkr(r.refundedMinor) },
    { key: 'owes', header: 'Owes', align: 'right', render: r => <Amount minor={r.balanceMinor} strong /> },
  ];
  return (
    <>
      <Table columns={columns} data={rows ?? []} keyExtractor={r => r.storeId} loading={!rows && !cFailed} onRowClick={r => setOpen(r)}
        emptyState={cFailed ? loadErrorState(cRetry) : { icon: <BookOpen size={28} className="text-slate/50" />, title: 'No subscriber payments yet', description: 'Plan payments from the go-live date on appear here, one row per subscriber.' }} />
      {open && <CustomerModal row={open} onClose={() => setOpen(null)} />}
    </>
  );
}
function CustomerModal({ row, onClose }: { row: CustomerRow; onClose: () => void }) {
  const [l, retryL, ledgerFailed] = useLoad<CustomerLedger>(() => apiBookCustomer(row.storeId), [row.storeId], 'Could not load the ledger.');
  return (
    <Modal title={`${row.name} — ledger`} onClose={onClose} width={640} mobileSheet>
      {!l ? (ledgerFailed ? <LoadError onRetry={retryL} /> : SKELETON) : (
        <div className="divide-y divide-bone rounded-lg border border-bone">
          <div className="grid grid-cols-[1fr_110px_110px] gap-3 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
            <span>Date and type</span><span className="text-right">Amount</span><span className="text-right">They owe</span>
          </div>
          {l.rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px_110px] gap-3 px-3 py-2 text-[13px]">
              <span className="text-charcoal">{dateLabel(r.date)} · {r.kind === 'Billed' ? 'Plan billed' : r.kind === 'Paid' ? 'Payment received' : 'Refund'}<span className="block text-[11.5px] text-slate">{r.reference}</span></span>
              <span className="text-right tabular-nums">{pkr(r.amountMinor)}</span>
              <span className="text-right tabular-nums text-slate">{pkr(r.balanceMinor)}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function PayoutsReport({ from, to }: { from: string; to: string }) {
  const [rows, pRetry, pFailed] = useLoad<PayoutRow[]>(() => apiBookPayouts(from, to), [from, to], 'Could not load payouts.');
  const columns: TableColumn<PayoutRow>[] = [
    { key: 'date', header: 'Date', render: r => dateLabel(r.date) },
    { key: 'kind', header: 'Type', render: r => SOURCE_LABELS[r.kind] ?? r.kind },
    { key: 'memo', header: 'Paid to', render: r => r.memo },
    { key: 'from', header: 'From', render: r => (r.from ? MONEY_FROM_LABELS[r.from as keyof typeof MONEY_FROM_LABELS] ?? r.from : '—') },
    { key: 'wht', header: 'Tax withheld', align: 'right', render: r => (r.taxWithheldMinor ? pkr(r.taxWithheldMinor) : '—') },
    { key: 'paid', header: 'Paid', align: 'right', render: r => <Amount minor={r.paidMinor} strong /> },
  ];
  return <Table columns={columns} data={rows ?? []} keyExtractor={r => r._id} loading={!rows && !pFailed} emptyState={pFailed ? loadErrorState(pRetry) : { icon: <BookOpen size={28} className="text-slate/50" />, title: 'No payouts in this period', description: 'Partner commission, salaries and staff advances paid appear here.' }} />;
}

function SubscribersReport({ month }: { month: string }) {
  const [s, retry, failed] = useLoad<Subscribers>(() => apiBookSubscribers(month), [month], 'Could not load subscribers.');
  if (!s && failed) return <LoadError onRetry={retry} />;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Paying subscribers" value={s?.paying ?? 0} loading={!s} />
        <MetricCard label="Monthly recurring revenue" value={s ? formatPKR(s.mrrPKR) : '—'} loading={!s} sub={s ? `$${s.mrrUSD.toLocaleString()}${s.pkrPerUSD ? ` at ${s.pkrPerUSD}` : ''}` : undefined} />
        <MetricCard label="New in the month" value={s?.new ?? 0} loading={!s} />
        <MetricCard label="Cancelled in the month" value={s?.cancelled ?? 0} loading={!s} />
      </div>
      <p className="text-[11.5px] text-slate">Yearly plans count as one twelfth a month. Based on today’s subscriptions for {monthLabel(month)}.</p>
    </div>
  );
}

// ── Accounts ──────────────────────────────────────────────────────────────────

export function AccountsTab({ accounts, canManage, onChanged }: { accounts: BookAccount[]; canManage: boolean; onChanged: () => void }) {
  const toast = useStableToast();
  const [adding, setAdding] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const archive = async (a: BookAccount, archived: boolean) => {
    setChanging(a.key);
    try { await apiEditBookAccount(a.key, { archived }); toast.success(archived ? 'Account archived.' : 'Account restored.'); onChanged(); }
    catch (e) { toast.error(errMsg(e, 'Could not change the account.')); } finally { setChanging(null); }
  };
  const columns: TableColumn<BookAccount>[] = [
    { key: 'code', header: 'Code', render: a => <span className="text-slate">{a.code}</span> },
    { key: 'name', header: 'Account', render: a => <span className={a.archived ? 'text-slate line-through' : 'text-charcoal'}>{a.name}</span> },
    { key: 'type', header: 'Type', render: a => ACCOUNT_TYPE_LABELS[a.type] },
    { key: 'group', header: 'Group', render: a => <span className="text-slate">{a.group || '—'}</span> },
    ...(canManage ? [{ key: 'actions', header: '', align: 'right' as const, render: (a: BookAccount) => (a.system ? null : <Button size="xs" variant="ghost" loading={changing === a.key} onClick={() => archive(a, !a.archived)}>{a.archived ? 'Restore' : 'Archive'}</Button>) }] : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      {canManage && <div><Button onClick={() => setAdding(true)}><Plus size={14} /> Add an account</Button></div>}
      <Table columns={columns} data={accounts} keyExtractor={a => a.key} emptyState={{ icon: <BookOpen size={28} className="text-slate/50" />, title: 'No accounts', description: 'The chart of accounts is created when the books are set up.' }} />
      <p className="text-[11.5px] text-slate">Built-in accounts are used by the automatic postings and cannot be archived. Add your own, e.g. a second bank account or a new expense type.</p>
      {adding && <AccountModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); onChanged(); }} />}
    </div>
  );
}
