import { Badge, Card, MetricCard, Table } from '@/components/comman/ui';
import { posWeb, type PosShiftNow } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { money, when } from './posFormat';

/** Today's numbers, who is on a shift right now, and what needs attention. Read-only. */
export function PosOverview({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.overview(storeId), `overview:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  const cur = data?.currency;
  const exp = data?.currencyExponent ?? 2;
  const s = data?.summary;
  const attention = data?.needsAttention;
  const payments = Object.entries(data?.byPaymentMethod ?? {}).filter(([, v]) => v.count > 0);
  const low = data?.lowStock;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Sales today" value={s ? money(s.netRevenue, cur, exp) : '-'} sub={data ? `Store day ${data.date}` : undefined} loading={loading} />
        <MetricCard label="Transactions" value={s?.totalTransactions ?? 0} loading={loading} />
        <MetricCard label="Average sale" value={s ? money(s.avgTransactionValue, cur, exp) : '-'} loading={loading} />
        <MetricCard label="Refunds today" value={s ? money(s.refundsTotal, cur, exp) : '-'} sub={s ? `${s.refundsCount} refund(s)` : undefined} loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card padding="md">
          <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Needs attention</h3>
          {!data ? <p className="m-0 text-[13px] text-slate">Loading...</p> : (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] text-carbon">
              {attention && attention.salesNeedingReview > 0 && <li><Badge color="orange">{attention.salesNeedingReview}</Badge> sale(s) from offline tills flagged for review (Sales tab)</li>}
              {attention && attention.digitalPayments > 0 && <li><Badge color="yellow">{attention.digitalPayments}</Badge> digital payment(s) waiting</li>}
              {(low?.outOfStockCount ?? 0) > 0 && <li><Badge color="red">{low?.outOfStockCount}</Badge> product(s) out of stock</li>}
              {(low?.lowStockCount ?? 0) > 0 && <li><Badge color="yellow">{low?.lowStockCount}</Badge> product(s) running low</li>}
              {(attention?.total ?? 0) + (low?.outOfStockCount ?? 0) + (low?.lowStockCount ?? 0) === 0 && <li className="text-slate">All clear.</li>}
            </ul>
          )}
        </Card>

        <Card padding="md">
          <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Takings by payment method</h3>
          {loading ? <p className="m-0 text-[13px] text-slate">Loading...</p> : payments.length === 0 ? <p className="m-0 text-[13px] text-slate">No sales yet today.</p> : (
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px] text-carbon">
              {payments.map(([method, v]) => (
                <li key={method} className="flex justify-between gap-3"><span className="capitalize">{method.replace(/_/g, ' ')} <span className="text-slate">({v.count})</span></span><span className="font-semibold">{money(v.total, cur, exp)}</span></li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div>
        <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Shifts open now</h3>
        <Table<PosShiftNow>
          columns={[
            { key: 'who', header: 'Cashier', render: (r) => r.employeeName ?? 'Unknown' },
            { key: 'since', header: 'Open since', render: (r) => when(r.openedAt) },
          ]}
          data={data?.shifts ?? []} keyExtractor={(r) => r.sessionId} loading={loading}
          emptyState={{ title: 'No open shifts', description: 'A shift opens when a cashier starts it on the POS app.' }} />
      </div>

      <div>
        <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Top products today</h3>
        <Table<{ productId: string; name: string; qty: number; revenue: number }>
          columns={[
            { key: 'n', header: 'Product', render: (p) => p.name },
            { key: 'q', header: 'Sold', render: (p) => p.qty },
            { key: 'r', header: 'Revenue', render: (p) => money(p.revenue, cur, exp) },
          ]}
          data={data?.topProducts ?? []} keyExtractor={(p) => p.productId} loading={loading}
          emptyState={{ title: 'No sales yet today' }} />
      </div>
    </div>
  );
}
