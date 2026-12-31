import { useState } from 'react';
import { Badge, Button, Card, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { newIdempotencyKey, posWeb, type PosSale } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { SaleNotes } from './PosSaleNotes';
import { SaleDocuments } from './PosSaleDocuments';
import { useApi, usePage } from './posHooks';
import { PAGE_SIZE, REFUND_REASONS, money, statusLabel, when } from './posFormat';

const STATUS_COLOR: Record<string, 'green' | 'yellow' | 'red' | 'gray' | 'blue'> = {
  completed: 'green', partially_refunded: 'yellow', refunded: 'red', voided: 'red', held: 'gray',
};

/** What a manager can do with a sale: look at it, share its receipt, refund it or void it. Selling itself happens on the POS app. */
export function PosSales({ storeId }: { storeId: string }) {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [typed, setTyped] = useState('');
  const [review, setReview] = useState(false);
  const filterKey = `${status}|${search}`;
  const { page, setPage } = usePage(filterKey);
  const { data, error, loading, reload } = useApi(() => posWeb.sales(storeId, { page, ...(status ? { status } : {}), ...(search ? { search } : {}) }), `sales:${storeId}:${filterKey}:${page}`);
  // The server sends every flagged sale at once (newest 200), so this list has no pages of its own.
  const flagged = useApi(() => posWeb.salesNeedingReview(storeId), `sales-review:${storeId}`, review);
  const list = review ? flagged : { error, loading, reload };
  const [open, setOpen] = useState<string | null>(null);

  const columns: TableColumn<PosSale>[] = [
    { key: 'n', header: 'Sale', render: (s) => <span className="font-semibold">{s.saleNumber}{s.needsReview ? ' (review)' : ''}</span> },
    { key: 'when', header: 'Date', render: (s) => when(s.createdAt) },
    { key: 'who', header: 'Cashier', render: (s) => s.employeeName ?? '-' },
    { key: 'pay', header: 'Paid by', render: (s) => <span className="capitalize">{String(s.paymentMethod ?? '').replace(/_/g, ' ')}</span> },
    { key: 'total', header: 'Total', align: 'right', render: (s) => money(s.total, s.currency, s.currencyExponent) },
    { key: 'st', header: 'Status', render: (s) => <Badge color={STATUS_COLOR[s.status] ?? 'gray'}>{statusLabel(s.status)}</Badge> },
  ];

  return (
    <div className="flex flex-col gap-3">
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setSearch(typed.trim()); }}>
        <div className="w-full sm:w-64"><Input label="Find a sale" placeholder="Receipt or sale number" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
        <Button type="submit" size="sm" variant="outline">Search</Button>
        <div className="w-48">
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All sales</option>
            {['completed', 'partially_refunded', 'refunded', 'voided', 'held'].map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </Select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-[13px] text-carbon"><input type="checkbox" className="accent-brand-orange" checked={review} onChange={(e) => setReview(e.target.checked)} /> Needs review only</label>
        {search && <Button type="button" size="sm" variant="ghost" onClick={() => { setSearch(''); setTyped(''); }}>Clear search</Button>}
      </form>

      {list.error ? <ErrorLine message={list.error} onRetry={list.reload} /> : (
        <Table<PosSale> columns={columns} data={(review ? flagged.data : data?.sales) ?? []} keyExtractor={(s) => s._id} loading={list.loading} onRowClick={(s) => setOpen(s._id)}
          pagination={review ? undefined : { page, total: data?.pagination.total ?? 0, perPage: PAGE_SIZE, onChange: setPage, label: 'sales' }}
          emptyState={review ? { title: 'Nothing to review', description: 'No sale is waiting for a check.' } : { title: search || status ? 'No sales match' : 'No POS sales yet', description: search || status ? 'Try a different search or status.' : 'Sales made on the POS app show up here.' }} />
      )}
      {open && <SaleDialog storeId={storeId} saleId={open} onClose={() => setOpen(null)} onChanged={() => { reload(); if (review) flagged.reload(); }} />}
    </div>
  );
}

function SaleDialog({ storeId, saleId, onClose, onChanged }: { storeId: string; saleId: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data: sale, error, loading, reload } = useApi(() => posWeb.sale(storeId, saleId), `sale:${storeId}:${saleId}`);
  const [action, setAction] = useState<'refund' | 'void' | 'review' | null>(null);
  const [reasonCode, setReasonCode] = useState('customer_changed_mind');
  const [note, setNote] = useState('');
  // One key per dialog: pressing Confirm twice (or a retry after a lost answer) cannot refund twice.
  const [key] = useState(newIdempotencyKey);
  const reversible = sale && (sale.status === 'completed' || sale.status === 'partially_refunded');
  const done = (msg: string) => { toast.success(msg); onChanged(); reload(); };

  return (
    <Modal title={sale ? `Sale ${sale.saleNumber}` : 'Sale'} onClose={onClose} width={560}>
      {error ? <ErrorLine message={error} onRetry={reload} /> : loading || !sale ? <p className="m-0 text-[13px] text-slate">Loading...</p> : (
        <div className="flex flex-col gap-3 text-[13px] text-carbon">
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={STATUS_COLOR[sale.status] ?? 'gray'}>{statusLabel(sale.status)}</Badge>
            <span className="text-slate">{when(sale.createdAt)} - {sale.employeeName ?? 'Unknown cashier'}{sale.isOffline ? ' - made offline' : ''}</span>
          </div>
          <Card padding="sm">
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {(sale.items ?? []).map((i) => (
                <li key={i._id} className="flex justify-between gap-3"><span>{i.qty} x {i.name}{(i.refundedQty ?? 0) > 0 ? ` (${i.refundedQty} returned)` : ''}</span><span>{money(i.lineTotal, sale.currency, sale.currencyExponent)}</span></li>
              ))}
            </ul>
          </Card>
          <div className="flex flex-col gap-0.5">
            {(sale.discount ?? 0) > 0 && <div className="flex justify-between"><span>Discount</span><span>-{money(sale.discount, sale.currency, sale.currencyExponent)}</span></div>}
            {(sale.tax ?? 0) > 0 && <div className="flex justify-between"><span>Tax</span><span>{money(sale.tax, sale.currency, sale.currencyExponent)}</span></div>}
            <div className="flex justify-between font-semibold"><span>Total</span><span>{money(sale.total, sale.currency, sale.currencyExponent)}</span></div>
            {(sale.refundedAmount ?? 0) > 0 && <div className="flex justify-between text-error"><span>Refunded</span><span>{money(sale.refundedAmount, sale.currency, sale.currencyExponent)}</span></div>}
          </div>
          <SaleNotes sale={sale} />
          <SaleDocuments storeId={storeId} saleId={saleId} currency={sale.currency} exponent={sale.currencyExponent} />
          <div className="flex flex-wrap gap-2">
            {sale.needsReview && can('pos.sales.manage') && <Button size="sm" variant="outline" onClick={() => setAction('review')}>Mark review as done</Button>}
            {reversible && can('pos.refund') && <Button size="sm" variant="danger" onClick={() => setAction('refund')}>Refund the whole sale</Button>}
            {reversible && can('pos.refund') && <Button size="sm" variant="outline" onClick={() => setAction('void')}>Void</Button>}
          </div>
          <p className="m-0 text-[12px] text-slate">Refunding puts the stock back on the shelf. For a part of the sale, use the POS app.</p>
        </div>
      )}

      {sale && action === 'refund' && (
        <Confirm title="Refund the whole sale?" text={`The customer gets ${money(Number(sale.total) - Number(sale.refundedAmount ?? 0), sale.currency, sale.currencyExponent)} back the way they paid, and the items go back into stock.`}
          confirmLabel="Refund" onClose={() => setAction(null)}
          onConfirm={async () => { await posWeb.refund(storeId, saleId, { reasonCode, reason: note.trim() || undefined }, key); done('Sale refunded'); }}>
          <div className="mt-3 flex flex-col gap-2">
            <Select aria-label="Reason" value={reasonCode} onChange={(e) => setReasonCode(e.target.value)}>{REFUND_REASONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select>
            <Input label="Note (optional)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          </div>
        </Confirm>
      )}
      {sale && action === 'void' && (
        <Confirm title="Void this sale?" text="Use this for a sale rung up by mistake: it is cancelled as if it never happened and the stock goes back. Money is returned the way it was paid."
          confirmLabel="Void sale" onClose={() => setAction(null)}
          onConfirm={async () => { await posWeb.voidSale(storeId, saleId, { reasonCode: 'other', reason: note.trim() || 'Voided from the dashboard' }, key); done('Sale voided'); }}>
          <div className="mt-3"><Input label="Reason" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></div>
        </Confirm>
      )}
      {sale && action === 'review' && (
        <Confirm title="Mark this sale as reviewed?" text="Add a short note about what you checked." confirmLabel="Mark reviewed" danger={false} onClose={() => setAction(null)}
          onConfirm={async () => { if (!note.trim()) throw new Error('Please write a short note first.'); await posWeb.resolveReview(storeId, saleId, note.trim()); done('Review recorded'); }}>
          <div className="mt-3"><Input label="Note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></div>
        </Confirm>
      )}
    </Modal>
  );
}
