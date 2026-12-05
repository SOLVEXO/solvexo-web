import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';
import { Button, FilterDropdown, MetricCard, SearchInput, Table, type TableColumn } from '@/components/comman/ui';
import { adminInvoicesApi, money, type Invoice, type InvoiceCurrency, type InvoiceStats } from '@/api/services/customInvoices';
import { dateLabel } from '../payroll/payroll.utils';
import { InvoiceStatusBadge } from './invoices.parts';
import { loadErrorState, useLoad } from './invoices.utils';
import { InvoiceEditor } from './InvoiceEditor';

const FILTERS = [
  { value: '', label: 'All invoices' }, { value: 'draft', label: 'Drafts' }, { value: 'outstanding', label: 'Unpaid' }, { value: 'overdue', label: 'Overdue' },
  { value: 'to_confirm', label: 'To confirm' }, { value: 'paid', label: 'Paid' }, { value: 'void', label: 'Void' }, { value: 'uncollectible', label: 'Uncollectible' },
];

/** "$1,200.00 + PKR 50,000" — each currency kept apart, never converted. */
const both = (x: Record<InvoiceCurrency, { amount: number; count: number }>) => {
  const parts = (['USD', 'PKR'] as const).filter(c => x[c].count > 0).map(c => money(x[c].amount, c));
  return parts.length ? parts.join(' + ') : money(0, 'USD');
};
const count = (x: Record<InvoiceCurrency, { amount: number; count: number }>) => x.USD.count + x.PKR.count;

export function InvoicesTab({ clientId, onClearClient }: { clientId: string | null; onClearClient: () => void }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [stats, , statsFailed] = useLoad<InvoiceStats>(() => adminInvoicesApi.stats(), [], 'Could not load the totals.');
  const [data, reload, failed] = useLoad(() => adminInvoicesApi.list({ status: status || undefined, q: q.trim() || undefined, clientId: clientId ?? undefined, page }), [status, q, clientId, page], 'Could not load invoices.');

  const columns: TableColumn<Invoice>[] = [
    { key: 'amount', header: 'Amount', render: r => <span className="font-semibold tabular-nums text-charcoal">{money(r.total, r.currency)}</span> },
    { key: 'status', header: 'Status', render: r => <InvoiceStatusBadge status={r.status} overdue={r.overdue} toConfirm={r.bankPayment?.status === 'in_review'} /> },
    { key: 'number', header: 'Invoice', render: r => <span className="text-charcoal">{r.number ?? 'Draft'}{r.scheduleId ? <span className="text-slate"> · recurring</span> : ''}</span> },
    { key: 'client', header: 'Client', render: r => <div><p className="text-charcoal">{r.client.company || r.client.name}</p><p className="text-[11.5px] text-slate">{r.client.email}</p></div> },
    { key: 'due', header: 'Due', render: r => (r.status === 'paid' && r.paidAt ? `Paid ${dateLabel(r.paidAt)}` : r.dueDate ? dateLabel(r.dueDate) : '—') },
    { key: 'created', header: 'Created', render: r => dateLabel(r.createdAt) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Unpaid" value={stats ? both(stats.outstanding) : '—'} loading={!stats && !statsFailed} sub={stats ? `${count(stats.outstanding)} invoice${count(stats.outstanding) === 1 ? '' : 's'}` : undefined} />
        <MetricCard label="Overdue" value={stats ? both(stats.overdue) : '—'} loading={!stats && !statsFailed} sub={stats ? `${count(stats.overdue)} invoice${count(stats.overdue) === 1 ? '' : 's'}` : undefined} />
        <MetricCard label="Paid in the last 30 days" value={stats ? both(stats.paidLast30Days) : '—'} loading={!stats && !statsFailed} />
        <MetricCard label="To confirm" value={stats ? `${stats.toConfirm} bank receipt${stats.toConfirm === 1 ? '' : 's'}` : '—'} loading={!stats && !statsFailed} sub={stats ? `${stats.drafts} draft${stats.drafts === 1 ? '' : 's'}` : undefined} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown options={FILTERS} value={status} onChange={v => { setStatus(v); setPage(1); }} ariaLabel="Filter invoices" />
          <SearchInput className="w-full sm:w-64" value={q} onChange={v => { setQ(v); setPage(1); }} placeholder="Number, client or email" aria-label="Search invoices" />
          {clientId && <Button size="xs" variant="ghost" onClick={onClearClient}>Show all clients</Button>}
        </div>
        <Button onClick={() => setCreating(true)}><Plus size={14} /> New invoice</Button>
      </div>

      <Table columns={columns} data={data?.rows ?? []} keyExtractor={r => r._id} loading={!data && !failed} onRowClick={r => navigate(r._id)}
        pagination={data && data.total > data.pageSize ? { page, total: data.total, perPage: data.pageSize, onChange: setPage, label: 'invoices' } : undefined}
        emptyState={failed ? loadErrorState(reload) : { icon: <FileText size={28} className="text-slate/50" />, title: status || q || clientId ? 'No invoice matches' : 'No invoices yet', description: 'Invoice a store or an outside client for extra services: setup, design, migration, consulting.' }} />

      {creating && <InvoiceEditor mode="invoice" source={null} onClose={() => setCreating(false)} onSaved={inv => { setCreating(false); navigate(inv._id); }} />}
    </div>
  );
}
