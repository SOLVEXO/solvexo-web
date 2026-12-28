import { useEffect, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';
import { AreaChart } from '@/components/comman/charts';
import { SkeletonBox } from '@/components/comman/ui';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { formatBucketLabel, formatNumber } from '@/components/comman/analytics/format';
import type { AnalyticsRangePreset } from '@/components/comman/analytics/analyticsFilters';
import {
  apiSellerAnalyticsOrdersOverTime, apiSellerAnalyticsOverview, apiSellerAnalyticsRevenueOverTime, apiSellerAnalyticsSessions,
  type SellerOverviewData, type SellerSessionsData,
} from '@/api/services/analytics/analytics';
import { apiGetDashboardLayout, apiSaveDashboardLayout } from '@/api/services/dashboardLayout';
import { useCountUp } from '@/hooks/useCountUp';
import { can } from '@/hooks/auth/useCan';
import { currencySymbol, formatMoneyCompact, markAmount } from '@/utils/currency';
import { toStoreInput } from '@/utils/storeTimeZone';
import { DEFAULT_HOME_METRICS, HOME_METRICS, HOME_METRICS_PRESET, METRIC_SLOTS, type HomeMetricId } from './homeMetrics';

type Range = 'today' | Exclude<AnalyticsRangePreset, 'custom'>;
type Series = 'revenue' | 'orders' | 'sessions' | 'conversion';

const RANGES: { value: Range; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
];

/** Numbers that can also be drawn on the chart below. */
const SERIES_OF: Partial<Record<HomeMetricId, Series>> = {
  revenue_30d: 'revenue', orders_30d: 'orders', sessions: 'sessions', conversion_rate: 'conversion',
};
const SERIES_TITLE: Record<Series, string> = {
  revenue: 'Sales over time', orders: 'Orders over time', sessions: 'Sessions over time', conversion: 'Conversion rate over time',
};

const SEGMENT = 'rounded-lg border-0 px-3 py-1 text-[12px] font-semibold cursor-pointer transition-colors';
const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
const paramsFor = (storeId: string, range: Range) => {
  if (range !== 'today') return { storeId, range };
  const today = toStoreInput(new Date()).slice(0, 10); // the store's calendar day, not the viewer's
  return { storeId, range: 'custom' as const, from: today, to: today };
};

/** One request per key; the result remembers which request it answers, so a switch never shows the old data as new. */
function useLoaded<T>(key: string, load: () => Promise<T>, enabled: boolean) {
  const [reloadKey, setReloadKey] = useState(0);
  const fullKey = `${key}:${reloadKey}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: string } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    load()
      .then(data => { if (!cancelled) setResult({ key: fullKey, data }); })
      .catch(err => { if (!cancelled) setResult({ key: fullKey, error: messageOf(err, 'Could not load.') }); });
    return () => { cancelled = true; };
    // `load` is a new function every render; `fullKey` names everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullKey, enabled]);

  const current = result?.key === fullKey ? result : null;
  return {
    data: current?.data,
    loading: enabled && !current,
    error: current?.error ?? '',
    retry: () => setReloadKey(k => k + 1),
  };
}

/** The seller's four chosen numbers, saved per person and store. */
function useChosenMetrics(storeId: string) {
  const [chosen, setChosen] = useState<HomeMetricId[]>(DEFAULT_HOME_METRICS);

  useEffect(() => {
    let cancelled = false;
    apiGetDashboardLayout({ kind: 'store', storeId })
      .then(r => {
        const layout = r.data.layout;
        if (cancelled || layout?.preset !== HOME_METRICS_PRESET) return;
        const saved = layout.widgets
          .map(w => w.id.replace('metric.', '') as HomeMetricId)
          .filter(id => HOME_METRICS.some(m => m.id === id));
        if (saved.length) setChosen(saved.slice(0, METRIC_SLOTS));
      })
      .catch(() => {}); // only a preference: the standard four are shown
    return () => { cancelled = true; };
  }, [storeId]);

  const save = async (ids: HomeMetricId[]) => {
    await apiSaveDashboardLayout({ kind: 'store', storeId }, {
      preset: HOME_METRICS_PRESET, columns: 3,
      widgets: ids.map(id => ({ id: `metric.${id}`, visible: true, size: 'small', settings: {} })),
    });
    setChosen(ids);
  };

  return { chosen, save };
}

interface Tile { value: string; sub?: string; trend?: string; up?: boolean }

function tileFor(
  id: HomeMetricId, overview: SellerOverviewData | undefined, sessions: SellerSessionsData | undefined,
  activeProducts: number, currency: string | null | undefined, versus: string,
): Tile {
  const percent = (change: number | null | undefined, active: boolean) => (active && change !== null && change !== undefined
    ? { trend: `${Math.abs(change).toFixed(0)}% ${versus}`, up: change >= 0 } : {});
  if (id === 'active_products') return { value: formatNumber(activeProducts), sub: 'In your catalog' };

  if (id === 'sessions' || id === 'visitors' || id === 'page_views' || id === 'conversion_rate') {
    if (!sessions || sessions.trackingSince === null) return { value: '—', sub: 'No tracked visits yet' };
    if (id === 'sessions') return { value: formatNumber(sessions.sessions), ...percent(sessions.sessionsChangePercent, sessions.sessions > 0) };
    if (id === 'visitors') return { value: formatNumber(sessions.visitors) };
    if (id === 'page_views') return { value: formatNumber(sessions.pageViews) };
    const change = sessions.conversionRateChange;
    return {
      value: sessions.sessions > 0 ? `${sessions.conversionRate.toFixed(1)}%` : '—',
      ...(sessions.sessions > 0 && change !== 0 ? { trend: `${Math.abs(change).toFixed(1)} pts ${versus}`, up: change >= 0 } : {}),
    };
  }

  if (!overview) return { value: '—' };
  const hasOrders = overview.totalOrders > 0;
  switch (id) {
    case 'revenue_30d':
      return { value: formatMoneyCompact(overview.totalRevenue, currency), ...percent(overview.totalRevenueChangePercent, overview.totalRevenue > 0) };
    case 'orders_30d':
      return {
        value: formatNumber(overview.totalOrders),
        ...(hasOrders ? { trend: `${overview.totalOrdersChange >= 0 ? '+' : ''}${overview.totalOrdersChange} ${versus}`, up: overview.totalOrdersChange >= 0 } : {}),
      };
    case 'avg_order_value_30d':
      return { value: formatMoneyCompact(overview.avgOrderValue, currency), ...percent(overview.avgOrderValueChangePercent, hasOrders) };
    case 'customers_30d':
      return { value: formatNumber(overview.newCustomersCount + overview.returningCustomersCount) };
    case 'repeat_buyer_rate_30d':
      return { value: `${overview.repeatBuyerPercent.toFixed(0)}%` };
    default:
      return { value: `${overview.refundRatePercent.toFixed(1)}%` };
  }
}

function Figure({ value }: { value: string }) {
  const { display, ref } = useCountUp<HTMLSpanElement>(value);
  return <span ref={ref} className="block text-[26px] max-sm:text-[20px] font-bold text-carbon tabular-nums leading-tight">{display}</span>;
}

function MetricPicker({ chosen, onSave, onClose }: { chosen: HomeMetricId[]; onSave: (ids: HomeMetricId[]) => Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState(chosen);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toggle = (id: HomeMetricId) => setDraft(d => (d.includes(id) ? d.filter(x => x !== id) : d.length < METRIC_SLOTS ? [...d, id] : d));
  const done = () => {
    setSaving(true);
    setError('');
    onSave(draft).then(onClose).catch(err => { setError(messageOf(err, 'Could not save your choice.')); setSaving(false); });
  };

  return (
    <div className="border-t border-[#f0eee6] px-5 py-3">
      <p className="m-0 mb-2 text-[12px] text-slate">Pick {METRIC_SLOTS} numbers. Remove one to choose another.</p>
      <div className="flex flex-wrap gap-1.5">
        {HOME_METRICS.filter(m => can(m.perm)).map(m => {
          const on = draft.includes(m.id);
          return (
            <button key={m.id} type="button" aria-pressed={on} disabled={!on && draft.length >= METRIC_SLOTS} onClick={() => toggle(m.id)}
              className={clsx('rounded-full border border-solid px-3 py-1 text-[12px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                on ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-graphite')}>
              {m.label}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="m-0 mt-2 text-[12px] text-error">{error}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg border-0 bg-transparent px-3 py-1.5 text-[12.5px] font-semibold text-graphite cursor-pointer">Cancel</button>
        <button type="button" onClick={done} disabled={saving || draft.length !== METRIC_SLOTS}
          className="rounded-lg border-0 bg-brand-orange px-4 py-1.5 text-[12.5px] font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

/** The dashboard's numbers and chart in one card; the period drives both. */
export function PerformancePanel({ storeId, currency, activeProducts }: { storeId: string; currency?: string | null; activeProducts: number }) {
  const [range, setRange] = useState<Range>('30d');
  const [picked, setPicked] = useState<Series>('revenue');
  const [editing, setEditing] = useState(false);
  const { chosen, save } = useChosenMetrics(storeId);
  const ids = chosen.filter(id => HOME_METRICS.some(m => m.id === id && can(m.perm)));

  const overview = useLoaded(`${storeId}:overview:${range}`, () => apiSellerAnalyticsOverview(paramsFor(storeId, range)).then(r => r.data), true);
  const sessions = useLoaded(`${storeId}:sessions:${range}`, () => apiSellerAnalyticsSessions(paramsFor(storeId, range)).then(r => r.data), true);

  // The chart follows a number that is on screen.
  const available = ids.map(id => SERIES_OF[id]).filter((s): s is Series => !!s);
  const series: Series = available.includes(picked) ? picked : available[0] ?? 'revenue';
  const showChart = range !== 'today'; // figures are grouped by day, so one day has nothing to draw
  const granularity = range === '6m' || range === '12m' ? 'month' : 'day';

  const money = useLoaded(`${storeId}:${series}:${range}`, () => {
    const params = { ...paramsFor(storeId, range), granularity };
    if (series === 'orders') {
      return apiSellerAnalyticsOrdersOverTime(params).then(r => r.data.series.map(p => ({ label: formatBucketLabel(p.date, granularity), value: p.orderCount })));
    }
    return apiSellerAnalyticsRevenueOverTime(params).then(r => r.data.series.map(p => ({ label: formatBucketLabel(p.date, granularity), value: p.netRevenue })));
  }, showChart && (series === 'revenue' || series === 'orders'));

  const fromSessions = series === 'sessions' || series === 'conversion';
  const chart = fromSessions
    ? {
        data: (sessions.data?.series ?? []).map(p => ({
          label: formatBucketLabel(p.date, sessions.data!.granularity),
          value: series === 'sessions' ? p.sessions : p.conversionRate,
        })),
        loading: sessions.loading, error: sessions.error, retry: sessions.retry,
      }
    : { data: money.data ?? [], loading: money.loading, error: money.error, retry: money.retry };

  const versus = range === 'today' ? 'vs yesterday' : 'vs prev.';
  const error = overview.error || sessions.error;

  return (
    <section className="dash-section-enter surface-panel rounded-2xl overflow-hidden" aria-label="Performance">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex items-baseline gap-3">
          <h2 className="m-0 text-[15px] font-bold text-charcoal">Performance</h2>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="border-0 bg-transparent p-0 text-[12px] font-semibold text-brand-orange hover:underline cursor-pointer">
              Change numbers
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-0.5 rounded-[10px] bg-mist p-[3px]" role="group" aria-label="Period">
          {RANGES.map(r => (
            <button key={r.value} type="button" aria-pressed={range === r.value} onClick={() => setRange(r.value)}
              className={clsx(SEGMENT, range === r.value ? 'bg-white text-carbon shadow-sm' : 'bg-transparent text-graphite hover:text-carbon')}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {editing && <MetricPicker chosen={ids} onSave={save} onClose={() => setEditing(false)} />}

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 bg-error-bg px-5 py-2 text-[12.5px] text-error">
          <span>Could not load these numbers. {error}</span>
          <button type="button" onClick={() => { overview.retry(); sessions.retry(); }} className="border-0 bg-transparent p-0 font-semibold text-error underline cursor-pointer">Try again</button>
        </div>
      )}

      {/* 1px gaps over a tinted background draw the dividers. */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#f0eee6] border-y border-[#f0eee6]">
        {ids.map(id => {
          const tile = tileFor(id, overview.data, sessions.data, activeProducts, currency, versus);
          const target = showChart ? SERIES_OF[id] : undefined;
          const active = !!target && target === series;
          const busy = id !== 'active_products' && (overview.loading || sessions.loading);
          const body = (
            <>
              <span className="block truncate text-[12px] text-slate">{HOME_METRICS.find(m => m.id === id)!.label}</span>
              {busy ? <SkeletonBox width={72} height={24} rounded="6px" className="mt-1" /> : <Figure value={tile.value} />}
              {!busy && (tile.trend ? (
                <span className={clsx('mt-1 inline-flex items-center gap-1 rounded-full px-[7px] py-[1px] text-[11px] font-semibold',
                  tile.up ? 'bg-success-bg text-success' : 'bg-error-bg text-error')}>
                  {tile.up ? <TrendingUp size={11} aria-hidden /> : <TrendingDown size={11} aria-hidden />}
                  {tile.trend}
                </span>
              ) : tile.sub ? <span className="mt-1 block text-[11px] text-slate">{tile.sub}</span> : null)}
            </>
          );
          const cls = clsx('min-w-0 px-5 max-sm:px-3.5 py-4 text-left bg-white border-0 border-b-[3px] border-solid',
            active ? 'border-brand-orange' : 'border-transparent');
          return target ? (
            <button key={id} type="button" aria-pressed={active} onClick={() => setPicked(target)} className={clsx(cls, 'cursor-pointer hover:bg-cream transition-colors')}>{body}</button>
          ) : <div key={id} className={cls}>{body}</div>;
        })}
      </div>

      {showChart && (chart.error ? (
        <div className="flex min-h-[260px] items-center justify-center p-5">
          <AnalyticsErrorState message={chart.error} onRetry={chart.retry} />
        </div>
      ) : (
        <div className="pt-2">
          <AreaChart
            bare emptyInFrame
            data={chart.data} dataKey="value" xKey="label"
            title={SERIES_TITLE[series]} hideHeader
            height={260} loading={chart.loading}
            emptyValueLabel={series === 'revenue' || series === 'orders'
              ? (series === 'revenue' ? 'No sales in this period yet' : 'No orders in this period yet')
              : 'No tracked visits in this period yet'}
            valuePrefix={series === 'revenue' ? currencySymbol(currency) : ''}
            yTickFormatter={v => {
              const short = v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);
              if (series === 'revenue') return markAmount(short, currency);
              return series === 'conversion' ? `${short}%` : short;
            }}
          />
        </div>
      ))}
    </section>
  );
}
