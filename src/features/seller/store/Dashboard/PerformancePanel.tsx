import { useEffect, useState, type CSSProperties } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';
import { AreaChart } from '@/components/comman/charts';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { formatBucketLabel } from '@/components/comman/analytics/format';
import type { AnalyticsRangePreset } from '@/components/comman/analytics/analyticsFilters';
import { apiSellerAnalyticsOrdersOverTime, apiSellerAnalyticsRevenueOverTime } from '@/api/services/analytics/analytics';
import { useCountUp } from '@/hooks/useCountUp';
import { currencySymbol, markAmount } from '@/utils/currency';

export interface PerformanceMetric {
  id: string;
  label: string;
  value: string;
  sub?: string;
  trend?: string;
  trendUp?: boolean;
}

type Series = 'revenue' | 'orders';

const RANGES: { value: AnalyticsRangePreset; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
];

/** Metric ids whose tile also switches the chart below it. */
const SERIES_OF: Record<string, Series> = { revenue_30d: 'revenue', orders_30d: 'orders' };

function useSeries(storeId: string, series: Series, range: AnalyticsRangePreset, enabled: boolean) {
  const [reloadKey, setReloadKey] = useState(0);
  const key = `${storeId}:${series}:${range}:${reloadKey}`;
  // The result remembers which request it answers, so switching never shows the previous series as the new one.
  const [result, setResult] = useState<{ key: string; data?: { label: string; value: number }[]; error?: string } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const granularity = range === '6m' || range === '12m' ? 'month' : 'day';
    const request = series === 'orders'
      ? apiSellerAnalyticsOrdersOverTime({ storeId, range, granularity })
          .then(r => r.data.series.map(p => ({ label: formatBucketLabel(p.date, granularity), value: p.orderCount })))
      : apiSellerAnalyticsRevenueOverTime({ storeId, range, granularity })
          .then(r => r.data.series.map(p => ({ label: formatBucketLabel(p.date, granularity), value: p.grossRevenue })));
    request
      .then(data => { if (!cancelled) setResult({ key, data }); })
      .catch(err => { if (!cancelled) setResult({ key, error: err instanceof Error ? err.message : 'Could not load the chart.' }); });
    return () => { cancelled = true; };
  }, [storeId, series, range, key, enabled]);

  const current = result?.key === key ? result : null;
  return {
    data: current?.data ?? [],
    loading: enabled && !current,
    error: current?.error ?? '',
    retry: () => setReloadKey(k => k + 1),
  };
}

function Figure({ value }: { value: string }) {
  const { display, ref } = useCountUp<HTMLSpanElement>(value);
  return <span ref={ref} className="block text-[21px] max-sm:text-[18px] font-bold text-carbon tabular-nums leading-tight">{display}</span>;
}

/** The dashboard's numbers and sales chart in one card. Which numbers appear is the seller's own Customize choice. */
export function PerformancePanel({ storeId, currency, metrics, showChart, initialRange }: {
  storeId: string;
  currency?: string | null;
  metrics: PerformanceMetric[];
  showChart: boolean;
  initialRange: AnalyticsRangePreset;
}) {
  const [range, setRange] = useState<AnalyticsRangePreset>(initialRange);
  const [series, setSeries] = useState<Series>('revenue');
  const chart = useSeries(storeId, series, range, showChart);
  const isMoney = series === 'revenue';
  // As even as possible: up to six in one row, otherwise two balanced rows.
  const columns = metrics.length <= 6 ? metrics.length : Math.ceil(metrics.length / 2);

  return (
    <section className="dash-section-enter surface-panel flex flex-col rounded-2xl overflow-hidden" aria-label="Performance">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <h2 className="m-0 text-[15px] font-bold text-charcoal">Performance <span className="ml-1 text-[12px] font-normal text-slate">Last 30 days unless it says today</span></h2>
      </div>

      {showChart && (
        <div className="order-1 flex justify-end px-5 pt-3">
          <div className="flex flex-wrap gap-0.5 rounded-[10px] bg-mist p-[3px]" role="group" aria-label="Chart period">
            {RANGES.map(r => (
              <button
                key={r.value}
                type="button"
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
                className={clsx('rounded-lg border-0 px-3 py-1 text-[12px] font-semibold cursor-pointer transition-colors',
                  range === r.value ? 'bg-white text-carbon shadow-sm' : 'bg-transparent text-graphite hover:text-carbon')}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {metrics.length > 0 && (
        // 1px gaps over a tinted background draw the dividers, however many tiles wrap.
        <div className="flex flex-wrap gap-px bg-[#f0eee6] border-y border-[#f0eee6]" style={{ '--cols': columns } as CSSProperties}>
          {metrics.map(m => {
            const target = showChart ? SERIES_OF[m.id] : undefined;
            const active = !!target && target === series;
            const body = (
              <>
                <span className="block truncate text-[12px] text-slate" title={m.label}>{m.label.replace(' (30 days)', '')}</span>
                <Figure value={m.value} />
                {m.trend ? (
                  <span className={clsx('mt-1 inline-flex items-center gap-1 rounded-full px-[7px] py-[1px] text-[11px] font-semibold',
                    m.trendUp ? 'bg-success-bg text-success' : 'bg-error-bg text-error')}>
                    {m.trendUp ? <TrendingUp size={11} aria-hidden /> : <TrendingDown size={11} aria-hidden />}
                    {m.trend}
                  </span>
                ) : m.sub ? <span className="mt-1 block text-[11px] text-slate">{m.sub}</span> : null}
              </>
            );
            const cls = clsx('grow basis-[calc(50%-1px)] md:basis-[calc(100%/var(--cols)-1px)] min-w-0 px-5 max-sm:px-3.5 py-3 text-left bg-white border-0 border-b-[3px]',
              active ? 'border-solid border-brand-orange' : 'border-solid border-transparent');
            return target ? (
              <button key={m.id} type="button" aria-pressed={active} onClick={() => setSeries(target)} className={clsx(cls, 'cursor-pointer hover:bg-cream transition-colors')}>{body}</button>
            ) : <div key={m.id} className={cls}>{body}</div>;
          })}
        </div>
      )}

      {showChart && (chart.error ? (
        <div className="order-2 flex min-h-[260px] items-center justify-center p-5">
          <AnalyticsErrorState message={chart.error} onRetry={chart.retry} />
        </div>
      ) : (
        <div className="order-2 pt-2">
          <AreaChart
            bare
            data={chart.data} dataKey="value" xKey="label"
            title={isMoney ? 'Sales over time' : 'Orders over time'} hideHeader
            height={260} loading={chart.loading}
            emptyValueLabel={isMoney ? 'No sales in this period yet. Share your store link to get your first visitors.' : 'No orders in this period yet.'}
            valuePrefix={isMoney ? currencySymbol(currency) : ''}
            yTickFormatter={v => {
              const short = v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);
              return isMoney ? markAmount(short, currency) : short;
            }}
          />
        </div>
      ))}
    </section>
  );
}
