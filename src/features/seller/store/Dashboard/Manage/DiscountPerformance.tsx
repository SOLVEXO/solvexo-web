import { useEffect, useMemo, useState } from 'react';
import { apiSellerReportSalesBy, type DiscountSalesRow } from '@/api/services/analytics/analytics';
import { formatMoney } from '@/utils/currency';

export type PerfRange = '7d' | '30d' | '90d';
export const PERF_RANGES: { id: PerfRange; label: string }[] = [
  { id: '7d', label: 'Last 7 days' }, { id: '30d', label: 'Last 30 days' }, { id: '90d', label: 'Last 90 days' },
];

export interface Perf { orders: number; discount: number; sales: number; customers: number; newCustomers: number }

/** One report call for every discount kind (codes, automatic, quantity offers): what each one sold and cost. */
export function useDiscountPerformance(storeId: string, range: PerfRange) {
  const [rows, setRows] = useState<DiscountSalesRow[]>([]);
  const [currency, setCurrency] = useState('USD');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!storeId) return;
    let live = true;
    setState('loading');
    apiSellerReportSalesBy<DiscountSalesRow>({ storeId, range, dimension: 'discount' })
      .then((res) => { if (!live) return; setRows(res.data?.rows ?? []); setCurrency(res.data?.currency ?? 'USD'); setState('ready'); })
      .catch(() => { if (live) setState('error'); });
    return () => { live = false; };
  }, [storeId, range, tick]);
  return { rows, currency, state, reload: () => setTick((n) => n + 1) };
}

export function perfOf(rows: DiscountSalesRow[], type: DiscountSalesRow['type'], id: string): Perf | null {
  const r = rows.find((x) => x.type === type && x.id === id);
  return r ? { orders: r.orders, discount: r.discountAmount, sales: r.netSales, customers: r.customers ?? 0, newCustomers: r.newCustomers ?? 0 } : null;
}

/** The three performance cells used by every discount table: orders, sales, discount given (or a plain "No orders"). */
export function usePerfColumns(rows: DiscountSalesRow[], currency: string, state: string, type: DiscountSalesRow['type'], idOf: (item: any) => string) {
  return useMemo(() => {
    const cell = (pick: (p: Perf) => string) => (item: any) => {
      if (state !== 'ready') return <span className="text-[12px] text-slate">{state === 'error' ? '—' : '…'}</span>;
      const p = perfOf(rows, type, idOf(item));
      if (!p) return <span className="text-[12px] text-slate">—</span>;
      return <span className="text-[12.5px] text-carbon whitespace-nowrap">{pick(p)}</span>;
    };
    return [
      { key: 'perf-orders', header: 'Orders', render: cell((p) => String(p.orders)) },
      { key: 'perf-customers', header: 'Customers', render: cell((p) => `${p.customers}${p.customers ? ` (${p.newCustomers} new)` : ''}`) },
      { key: 'perf-sales', header: 'Sales', render: cell((p) => formatMoney(p.sales, currency)) },
      { key: 'perf-given', header: 'Discount given', render: cell((p) => formatMoney(p.discount, currency)) },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, currency, state, type]);
}

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-white border border-bone rounded-xl px-4 py-3 min-w-0">
      <p className="text-[11.5px] text-slate">{label}</p>
      <p className="text-[20px] font-semibold text-carbon truncate">{value}</p>
      {hint && <p className="text-[11.5px] text-slate truncate">{hint}</p>}
    </div>
  );
}

/** Four cards on top of Discounts: what discounts sold, cost, how often they were used, and the best one. */
export function DiscountSummary({ rows, currency, state, range, onRange, onRetry }: {
  rows: DiscountSalesRow[]; currency: string; state: 'loading' | 'ready' | 'error'; range: PerfRange; onRange: (r: PerfRange) => void; onRetry: () => void;
}) {
  const mine = rows.filter((r) => r.type !== 'campaign');
  const sales = mine.reduce((s, r) => s + r.netSales, 0);
  const given = mine.reduce((s, r) => s + r.discountAmount, 0);
  const uses = mine.reduce((s, r) => s + r.orders, 0);
  const best = [...mine].sort((a, b) => b.netSales - a.netSales)[0];
  const v = (x: string) => (state === 'ready' ? x : state === 'error' ? '—' : '…');
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-[13px] font-semibold text-carbon">How your discounts are doing</p>
        <select aria-label="Period" value={range} onChange={(e) => onRange(e.target.value as PerfRange)} className="rounded-lg border border-bone bg-white px-2.5 py-1.5 text-[12.5px] text-carbon">
          {PERF_RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </div>
      {state === 'error' && (
        <p role="alert" className="mb-2 text-[12.5px] text-slate">Could not load the discount report. <button type="button" className="underline" onClick={onRetry}>Try again</button></p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card label="Sales with a discount" value={v(formatMoney(sales, currency))} hint="Net sales of discounted orders" />
        <Card label="Discount given" value={v(formatMoney(given, currency))} hint="Money you gave away" />
        <Card label="Times used" value={v(String(uses))} hint={state === 'ready' ? `${mine.reduce((s, r) => s + (r.newCustomers ?? 0), 0)} new customers` : undefined} />
        <Card label="Best discount" value={v(best ? best.name : 'None yet')} hint={state === 'ready' && best ? `${formatMoney(best.netSales, currency)} in sales` : undefined} />
      </div>
      {state === 'ready' && uses === 0 && (
        <p className="mt-2 text-[12px] text-slate">No order used a discount in this period. Create one below, or share your code with customers.</p>
      )}
    </div>
  );
}
