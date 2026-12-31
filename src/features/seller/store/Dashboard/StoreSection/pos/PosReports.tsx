import { useState } from 'react';
import { Button, Card, DateField, MetricCard, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { can } from '@/hooks/auth/useCan';
import { posWeb, type PosAuditLog } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { PosOwnerReports } from './PosOwnerReports';
import { useApi, usePage } from './posHooks';
import { PAGE_SIZE, errText, money, toDateInput, when } from './posFormat';

/** Takings for a day or a range, how they were paid, the best sellers, and the POS audit log. */
export function PosReports({ storeId }: { storeId: string }) {
  const today = toDateInput(new Date());
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const bad = !from || !to || from > to;
  const { data, error, loading, reload } = useApi(() => (from === to ? posWeb.dailyReport(storeId, from) : posWeb.rangeReport(storeId, from, to)), `report:${storeId}:${from}:${to}`, !bad);
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;
  const s = data?.summary;
  const methods = Object.entries(data?.byPaymentMethod ?? {}).filter(([, v]) => v.count > 0);

  async function download() {
    setExporting(true);
    try {
      const blob = await posWeb.dailyExport(storeId, from);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `pos-report-${from}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(errText(e)); } finally { setExporting(false); }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40"><DateField label="From" max={to} value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="w-40"><DateField label="To" min={from} max={today} value={to} onChange={(e) => setTo(e.target.value)} /></div>
        {from === to && <Button size="sm" variant="outline" onClick={() => void download()} disabled={exporting || bad}>{exporting ? 'Preparing...' : 'Download CSV'}</Button>}
      </div>
      {bad && <p role="alert" className="m-0 text-[13px] text-error">Pick a start date that is not after the end date.</p>}
      {error ? <ErrorLine message={error} onRetry={reload} /> : !bad && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Net sales" value={s ? money(s.netRevenue, cur, exp) : '-'} loading={loading} />
            <MetricCard label="Transactions" value={s?.totalTransactions ?? 0} loading={loading} />
            <MetricCard label="Tax collected" value={s ? money(s.totalTax, cur, exp) : '-'} loading={loading} />
            <MetricCard label="Refunds" value={s ? money(s.refundsTotal, cur, exp) : '-'} sub={s ? `${s.refundsCount} refund(s)` : undefined} loading={loading} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card padding="md">
              <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Takings by payment method</h3>
              {loading ? <p className="m-0 text-[13px] text-slate">Loading...</p> : methods.length === 0 ? <p className="m-0 text-[13px] text-slate">No sales in this period.</p> : (
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] text-carbon">
                  {methods.map(([m, v]) => <li key={m} className="flex justify-between gap-3"><span className="capitalize">{m === 'exchange_credit' ? 'Exchange credit (not cash)' : m.replace(/_/g, ' ')} <span className="text-slate">({v.count})</span></span><span className="font-semibold">{money(v.total, cur, exp)}</span></li>)}
                </ul>
              )}
            </Card>
            <Table<{ productId: string; name: string; qty: number; revenue: number }>
              columns={[{ key: 'n', header: 'Best sellers', render: (p) => p.name }, { key: 'q', header: 'Sold', render: (p) => p.qty }, { key: 'r', header: 'Revenue', render: (p) => money(p.revenue, cur, exp) }]}
              data={data?.topProducts ?? []} keyExtractor={(p) => p.productId} loading={loading} emptyState={{ title: 'No sales in this period' }} />
          </div>
        </>
      )}
      {!bad && <PosOwnerReports storeId={storeId} from={from} to={to} />}
      <AuditLog storeId={storeId} />
    </div>
  );
}

function AuditLog({ storeId }: { storeId: string }) {
  const { page, setPage } = usePage('audit');
  const { data, error, loading, reload } = useApi(() => posWeb.auditLogs(storeId, { page, limit: PAGE_SIZE }), `audit:${storeId}:${page}`);
  const columns: TableColumn<PosAuditLog>[] = [
    { key: 'w', header: 'When', render: (l) => when(l.createdAt) },
    { key: 'a', header: 'What happened', render: (l) => <span className="capitalize">{l.action.replace(/_/g, ' ')}</span> },
    { key: 't', header: 'On', render: (l) => l.targetType ?? '-' },
  ];
  if (!can('pos.reports.view')) return null;
  return (
    <section>
      <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">POS audit log</h3>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosAuditLog> columns={columns} data={data?.logs ?? []} keyExtractor={(l) => l._id} loading={loading}
          pagination={{ page, total: data?.pagination.total ?? 0, perPage: PAGE_SIZE, onChange: setPage, label: 'entries' }}
          emptyState={{ title: 'Nothing recorded yet', description: 'Refunds, voids, cash movements, PIN resets and similar actions are listed here.' }} />
      )}
    </section>
  );
}
