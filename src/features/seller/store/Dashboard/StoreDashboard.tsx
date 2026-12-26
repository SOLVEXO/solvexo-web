import { useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, ShoppingBag, Package, Users,
  CheckCircle, Clock, Globe, ExternalLink,
  ArrowRight, Settings, AlertTriangle, Lightbulb,
  Megaphone, ClipboardList, Plus, History, Wallet, Flame,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ChevronUp, ChevronDown as ChevronDownIcon } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader, TrialBillingPill } from '@/components/layouts/StoreLayout';
import { AreaChart } from '@/components/comman/charts';
import { MetricCard, SkeletonBox, Button, CopyIconButton, StatusBadge } from '@/components/comman/ui';
import {
  apiSellerAnalyticsOverview, apiSellerAnalyticsRevenueOverTime, apiSellerAnalyticsToday, apiSellerAnalyticsSalesForecast, apiSellerAnalyticsSessions,
  type SellerSessionsData, type SellerOverviewData, type RevenuePoint, type SellerTodaySummaryData, type SellerSalesForecastData,
} from '@/api/services/analytics/analytics';
import type { AnalyticsRangePreset } from '@/components/comman/analytics/analyticsFilters';
import { apiGetStoreInventory, apiGetLowStockSummary, apiGetSellerOrders, apiGetTrendingProducts, type SellerOrder } from '@/api/services/product';
import { apiGetSellerReturns } from '@/api/services/orders';
import { apiGetOpenDisputeCount, apiGetHighRiskOrderCount, apiGetAwaitingCaptureCount } from '@/api/services/payment';
import { type PublicStoreProduct } from '@/api/services/store';
import { apiGetStoreEntitlements, apiGetStorePlatformPlan, type EntitlementsSummary } from '@/api/services/platformPlans';
import { apiListStoreShippingZones } from '@/api/services/shipping';
import { apiGetFinanceDashboard, type FinanceWallet } from '@/api/services/finance';
import { apiGetActivityLog, type ActivityLogEntry, type ActivityCategory } from '@/api/services/activityLog';
import { timeAgo } from '@/utils/timeAgo';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { DashboardCanvas } from '@/components/comman/dashboard/DashboardCanvas';
import { CustomizeButton, CustomizeToolbar } from '@/components/comman/dashboard/CustomizeToolbar';
import { useDashboardLayout } from '@/components/comman/dashboard/useDashboardLayout';
import type { DashboardWidgetDef, LayoutWidget } from '@/components/comman/dashboard/dashboardTypes';
import { STORE_WIDGET_DEFS, STORE_PRESETS, buildDefaultWidgets, type StoreWidgetDef } from './storeDashboardWidgets';
import { TrafficSourcesCard } from './TrafficSourcesCard';
import { TodayAppointmentsCard } from './TodayAppointmentsCard';
import { CodProtectionCard } from './CodProtectionCard';
import { can, isStaffSession } from '@/hooks/auth/useCan';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';
import { formatNumber, formatBucketLabel } from '@/components/comman/analytics/format';
import { formatMoneyCompact, currencySymbol, markAmount } from '@/utils/currency';
import { SetupGuideCard } from './SetupGuideCard';
import { TrafficSetupCard } from './TrafficSetupCard';
import { DashboardVerificationBanner } from './verification/VerificationBanner';
import { storeLiveStatus } from './storeLiveStatus';
import { useTestimonialPrompt } from '@/hooks/seller/useTestimonialPrompt';
import { TestimonialPromptCard } from '@/features/seller/components/TestimonialPromptCard';

interface StoreMetrics {
  overview:      SellerOverviewData;
  revenueSeries: RevenuePoint[];
  totalProducts: number;
  today:         SellerTodaySummaryData;
  lowStockCount: number;
  pendingOrdersCount: number;
  unpaidDeliveredCount: number;
  openReturnsCount: number;
  openDisputeCount: number;
  highRiskOrderCount: number;
  awaitingCaptureCount: number;
  entitlements: EntitlementsSummary | null;
  salesForecast: SellerSalesForecastData | null;
  primaryWallet: FinanceWallet | null;
  sessions: SellerSessionsData | null;
}

// A staff member without the 'analytics.view' permission gets 403 on the analytics endpoints — the dashboard must
// still open, with those figures at zero, instead of failing as a whole.
const EMPTY_OVERVIEW: SellerOverviewData = {
  period: { from: '', to: '' }, grossRevenue: 0, totalRevenue: 0, totalRevenueChangePercent: null, totalOrders: 0,
  totalOrdersChange: 0, avgOrderValue: 0, avgOrderValueChangePercent: null, repeatBuyerPercent: 0,
  repeatBuyerTrend: 'flat', totalRefunds: 0, refundRatePercent: 0, cancelledOrders: 0, newCustomersCount: 0,
  returningCustomersCount: 0, currency: null,
};
const EMPTY_TODAY: SellerTodaySummaryData = { revenue: 0, revenueChangePercent: 0, ordersCount: 0, avgOrderValue: 0 };

// Below `sm` each dashboard widget takes the full page width, so even these short lists become one long column. The
// widget's own `limit` setting caps what is fetched; this caps what a phone has to scroll before the next card.
const PHONE_LIST_CAP = 5;
// Needs Attention's quiet "all clear" rows only — the actionable rows above them are never capped, and the header
// pill already carries the aggregate ("All clear" / the live count) for anything trimmed here.
const PHONE_CLEAR_CAP = 3;

// `sm:` is where the dashboard grid starts giving a widget more than one phone-width column; below it the page is a
// single stack. A widget that doesn't survive that stack renders nothing at all instead of a narrower version of
// itself, so its DashboardCanvas cell (`empty:hidden`) collapses rather than leaving a blank band on the page.
// Optional call because jsdom has no matchMedia.
const COMPACT_VIEWPORT_QUERY = '(max-width: 639.98px)';

function useIsCompactViewport() {
  const [compact, setCompact] = useState(() => !!window.matchMedia?.(COMPACT_VIEWPORT_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia?.(COMPACT_VIEWPORT_QUERY);
    if (!mq) return;
    const onChange = (event: MediaQueryListEvent) => setCompact(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return compact;
}

function useStoreDashboardMetrics(storeId: string) {
  const [metrics, setMetrics] = useState<StoreMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey(k => k + 1), []);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([
      can('analytics.view') ? apiSellerAnalyticsOverview({ storeId, range: '30d' }).catch(() => null) : Promise.resolve(null),
      can('analytics.view') ? apiSellerAnalyticsRevenueOverTime({ storeId, range: '6m', granularity: 'month' }).catch(() => null) : Promise.resolve(null),
      // The inventory/order/return/dispute/risk/capture cards are each permission-gated on the backend — a staff
      // member without one of those permissions must still get the dashboard (that card just shows 0).
      can('inventory.view') ? apiGetStoreInventory(storeId, 1, 1).catch(() => null) : Promise.resolve(null),
      can('analytics.view') ? apiSellerAnalyticsToday(storeId).catch(() => null) : Promise.resolve(null),
      can('inventory.view') ? apiGetLowStockSummary(storeId).catch(() => null) : Promise.resolve(null),
      can('orders.view') ? apiGetSellerOrders(storeId, 1, 1).catch(() => null) : Promise.resolve(null),
      can('orders.return') ? apiGetSellerReturns({ storeId }).catch(() => null) : Promise.resolve(null),
      can('orders.disputes_manage') ? apiGetOpenDisputeCount(storeId).catch(() => null) : Promise.resolve(null),
      can('orders.view') ? apiGetHighRiskOrderCount(storeId).catch(() => null) : Promise.resolve(null),
      can('orders.capture_payment') ? apiGetAwaitingCaptureCount(storeId).catch(() => null) : Promise.resolve(null),
      // Real plan-usage data — same entitlements Billing Center already
      // shows. Only ever surfaced here as a contextual warning when a limit
      // is genuinely close, never as a permanent card (see getUsageWarning).
      isStaffSession() ? Promise.resolve(null) : apiGetStoreEntitlements(storeId).catch(() => null),
      // Both best-effort — a fresh store with no sales history yet, or a
      // seller who hasn't touched Finance, should never block the rest of
      // the dashboard from loading over these two.
      can('analytics.view') ? apiSellerAnalyticsSalesForecast({ storeId }).catch(() => null) : Promise.resolve(null),
      can('finance.payouts.view') ? apiGetFinanceDashboard(storeId).catch(() => null) : Promise.resolve(null),
      // Conversion needs the first-party session data; a store with no tracked sessions yet just shows "no data".
      can('analytics.view') ? apiSellerAnalyticsSessions({ storeId, range: '30d' }).catch(() => null) : Promise.resolve(null),
    ])
      .then(([overviewRes, revenueRes, inventoryRes, todayRes, lowStockRes, ordersRes, returnsRes, disputesRes, riskRes, captureRes, entitlementsRes, forecastRes, financeRes, sessionsRes]) => {
        if (cancelled) return;
        setMetrics({
          overview: overviewRes?.data ?? EMPTY_OVERVIEW,
          revenueSeries: revenueRes?.data.series ?? [],
          totalProducts: inventoryRes?.data.stats.totalProducts ?? 0,
          today: todayRes?.data ?? EMPTY_TODAY,
          lowStockCount: lowStockRes?.data.count ?? 0,
          pendingOrdersCount: ordersRes?.data.stats.pending ?? 0,
          unpaidDeliveredCount: ordersRes?.data.stats.unpaidDelivered ?? 0,
          openReturnsCount: returnsRes?.data.stats.openRequests ?? 0,
          openDisputeCount: disputesRes?.data.count ?? 0,
          highRiskOrderCount: riskRes?.data.count ?? 0,
          awaitingCaptureCount: captureRes?.data.count ?? 0,
          entitlements: (entitlementsRes as any)?.data ?? null,
          salesForecast: (forecastRes as any)?.data ?? null,
          primaryWallet: (financeRes as any)?.wallets?.[0] ?? null,
          sessions: (sessionsRes as any)?.data ?? null,
        });
        // Zeros in the top cards must never pass for real numbers: say so when the Overview call itself failed.
        if (can('analytics.view') && !overviewRes) setError('Could not load the revenue, orders and customers figures. The numbers above are not real - please retry.');
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load store metrics.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, reloadKey]);

  return { metrics, loading, error, refetch };
}

// ── Needs Attention ───────────────────────────────────────────────────────────
// Real, actionable signals already computed by existing endpoints (low-stock
// threshold from Phase 5, order stats, return stats). Every one of the 6
// signals is always shown — flagged as a colored, clickable row when it
// needs action, or as a quiet green "all fine" row when it doesn't. This
// gives a genuine full status picture (not just problems) and fills the
// card naturally, instead of either one lonely row floating in a mostly
// empty box, or a single vague "all caught up" placeholder. On a phone the
// green rows are the only ones trimmed past the cap — a signal you can act
// on is never hidden.
interface AttentionItem { label: string; okLabel: string; count: number; path: string; Icon: LucideIcon; color: string; perm: string }

// A store selling physical products with no active shipping zone can't take a single order: checkout has no shipping
// option to offer. Shown only once the zone list has loaded and is genuinely empty (never on a failed fetch).
function NoShippingZoneBanner({ storeId, sellsPhysical }: { storeId: string; sellsPhysical: boolean }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!sellsPhysical) return;
    let cancelled = false;
    apiListStoreShippingZones(storeId, 'shipping')
      .then(r => { if (!cancelled && Array.isArray(r.data)) setMissing(!r.data.some(z => z.status === 'active')); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [storeId, sellsPhysical]);
  if (!missing) return null;
  return (
    <div className="px-4 lg:px-7 pt-4">
      <Link to={`/store/${storeId}/shipping`} className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] hover:bg-red-100">
        <span><b className="text-red-700">Customers can't check out yet.</b> <span className="text-slate">You sell physical products but have no active shipping zone, so buyers see "no shipping method available". Add one now.</span></span>
        <span className="font-semibold text-red-700 whitespace-nowrap">Add shipping zone</span>
      </Link>
    </div>
  );
}

function NeedsAttentionCard({ storeId, lowStockCount, pendingOrdersCount, unpaidDeliveredCount, openReturnsCount, openDisputeCount, highRiskOrderCount, awaitingCaptureCount }: {
  storeId: string; lowStockCount: number; pendingOrdersCount: number; unpaidDeliveredCount: number; openReturnsCount: number; openDisputeCount: number; highRiskOrderCount: number; awaitingCaptureCount: number;
}) {
  const navigate = useNavigate();
  // Collapsible, same header pattern as SetupGuideCard/RecentActivityCard.
  const [collapsed, setCollapsed] = useState(false);
  const compact = useIsCompactViewport();
  // Seller-friendly phrasing — "N need X", not "Order(s) with an open Y" —
  // same real signals, easier to scan at a glance.
  const allItems: AttentionItem[] = [
    { label: 'order(s) need payment capture', okLabel: 'No payments awaiting capture', count: awaitingCaptureCount, path: 'orders', Icon: AlertTriangle, color: '#B45309', perm: 'orders.capture_payment' },
    { label: 'shipped order(s) not marked as paid — confirm the payment', okLabel: 'All shipped orders are paid', count: unpaidDeliveredCount, path: 'orders', Icon: AlertTriangle, color: '#B45309', perm: 'orders.record_payment' },
    { label: 'order(s) need fulfillment', okLabel: 'No orders awaiting fulfillment', count: pendingOrdersCount, path: 'orders', Icon: Package, color: '#8B5CF6', perm: 'orders.view' },
    { label: 'order(s) flagged high-risk — review before shipping', okLabel: 'No high-risk orders', count: highRiskOrderCount, path: 'orders', Icon: AlertTriangle, color: '#B91C1C' , perm: 'orders.view' },
    { label: 'payment dispute(s) need a response', okLabel: 'No open disputes', count: openDisputeCount, path: 'disputes', Icon: AlertTriangle, color: '#DC2626', perm: 'orders.disputes_manage' },
    { label: 'product(s) low on stock', okLabel: 'Stock levels look healthy', count: lowStockCount, path: 'inventory', Icon: ClipboardList, color: '#F59E0B', perm: 'inventory.view' },
    { label: 'return(s) need review', okLabel: 'No returns awaiting review', count: openReturnsCount, path: 'returns', Icon: AlertTriangle, color: '#EF4444', perm: 'orders.return' },
  ].filter(i => can(i.perm));
  if (allItems.length === 0) return null; // nothing here this staff role may act on
  const flagged = allItems.filter(i => i.count > 0);
  const clear = allItems.filter(i => i.count === 0);
  const visibleClear = compact ? clear.slice(0, PHONE_CLEAR_CAP) : clear;
  const totalCount = flagged.reduce((s, i) => s + i.count, 0);
  const allClear = flagged.length === 0;

  return (
    // self-start while collapsed — same "opt out of items-stretch" trick as
    // SetupGuideCard/RecentActivityCard, so a collapsed card never gets
    // force-stretched into a tall empty box. Expanded, the full 6-row
    // checklist naturally fills close to the Revenue chart's height.
    // No surface-panel-interactive — the whole card isn't a single click
    // target (only the header toggle + individual rows are), so a
    // whole-card hover-lift read as a visual glitch rather than a hint.
    <div className={`dash-section-enter surface-panel rounded-2xl overflow-hidden flex flex-col ${collapsed ? 'self-start' : 'h-full'}`}>
      <button
        onClick={() => setCollapsed(c => !c)}
        className={`w-full flex items-center gap-2.5 px-5 py-3 bg-transparent border-0 cursor-pointer text-left shrink-0 ${!collapsed ? 'border-b border-[#f3f2ec]' : ''}`}
      >
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${allClear ? 'bg-success-bg text-success' : 'bg-error-bg text-error'}`}>
          {allClear ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
        </div>
        <p className="text-sm font-bold text-charcoal">Needs Attention</p>
        <span className={`ml-auto text-[11px] pointer-coarse:text-[12px] font-semibold px-2 py-[2px] rounded-full ${allClear ? 'text-success bg-success-bg' : 'text-slate bg-cream'}`}>
          {allClear ? 'All clear' : totalCount}
        </span>
        {collapsed ? <ChevronDownIcon size={15} className="text-slate shrink-0" /> : <ChevronUp size={15} className="text-slate shrink-0" />}
      </button>
      {!collapsed && (
        <div className="flex flex-col divide-y divide-[#f3f2ec]">
          {flagged.map(item => (
            <button
              key={item.label}
              onClick={() => navigate(`/store/${storeId}/${item.path}`)}
              className="flex items-center gap-3 px-5 py-3 bg-transparent border-none cursor-pointer text-left w-full transition-colors duration-150 hover:bg-[#f7f6f1]"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: item.color + '18', color: item.color }}>
                <item.Icon size={14} />
              </div>
              <span className="flex-1 text-[13px] font-medium text-charcoal">{item.count} {item.label}</span>
              <ArrowRight size={14} className="text-slate shrink-0" />
            </button>
          ))}
          {visibleClear.map(item => (
            <div key={item.label} className="flex items-center gap-3 px-5 py-3">
              <div className="w-8 h-8 rounded-lg bg-success-bg text-success flex items-center justify-center shrink-0">
                <CheckCircle size={14} />
              </div>
              <span className="flex-1 text-[13px] text-slate">{item.okLabel}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Insights ("Things worth knowing") ─────────────────────────────────────────
// Mirrors Shopify Home's own "Insights" section (data-driven observations,
// capped at a handful shown at once) — deliberately NOT an AI/LLM-generated
// feature. Every insight is a plain rule evaluated against real
// period-over-period numbers the backend already computes for
// `SellerOverviewData` (or, for the last rule, the same trend+seasonality
// sales forecast already fetched for this page) — nothing new is computed
// here, and nothing shown can't already be found on the Analytics page.
interface Insight { text: string; tone: 'positive' | 'negative' | 'neutral'; magnitude: number }

function buildInsights(overview: SellerOverviewData, forecast?: SellerSalesForecastData | null, currency?: string | null): Insight[] {
  const insights: Insight[] = [];

  if (overview.totalRevenueChangePercent !== null && Math.abs(overview.totalRevenueChangePercent) >= 5) {
    const up = overview.totalRevenueChangePercent >= 0;
    insights.push({
      tone: up ? 'positive' : 'negative',
      magnitude: Math.abs(overview.totalRevenueChangePercent),
      text: `Revenue is ${up ? 'up' : 'down'} ${Math.abs(overview.totalRevenueChangePercent).toFixed(0)}% vs. the previous period.`,
    });
  }

  if (overview.avgOrderValueChangePercent !== null && Math.abs(overview.avgOrderValueChangePercent) >= 8) {
    const up = overview.avgOrderValueChangePercent >= 0;
    insights.push({
      tone: up ? 'positive' : 'neutral',
      magnitude: Math.abs(overview.avgOrderValueChangePercent),
      text: `Average order value ${up ? 'increased' : 'decreased'} ${Math.abs(overview.avgOrderValueChangePercent).toFixed(0)}% vs. the previous period.`,
    });
  }

  if (overview.totalOrders > 0 && overview.refundRatePercent >= 8) {
    insights.push({
      tone: 'negative',
      magnitude: overview.refundRatePercent,
      text: `Your refund rate is ${overview.refundRatePercent.toFixed(0)}% this period — worth a look at what's driving returns.`,
    });
  }

  if (overview.repeatBuyerTrend === 'improving' || overview.repeatBuyerTrend === 'declining') {
    const up = overview.repeatBuyerTrend === 'improving';
    insights.push({
      tone: up ? 'positive' : 'neutral',
      magnitude: overview.repeatBuyerPercent,
      text: `Repeat buyers ${up ? 'grew' : 'shrank'} — they now make up ${overview.repeatBuyerPercent.toFixed(0)}% of your orders.`,
    });
  }

  if (overview.totalOrders > 0 && overview.newCustomersCount > overview.returningCustomersCount * 2) {
    insights.push({
      tone: 'neutral',
      magnitude: 5,
      text: `Most of your customers this period are new (${formatNumber(overview.newCustomersCount)} new vs. ${formatNumber(overview.returningCustomersCount)} returning).`,
    });
  }

  // Only the real trend+seasonality forecast (never the low-data "simple
  // average" fallback) counts as a genuine trend worth calling out here.
  if (forecast && forecast.method === 'trend_seasonal' && forecast.projectedNext7Days > 0) {
    insights.push({
      tone: 'positive',
      magnitude: 4,
      text: `Your sales are trending toward ${formatMoneyCompact(forecast.projectedNext7Days, currency)} over the next 7 days.`,
    });
  }

  // Shopify caps this at a handful shown at once so it reads as "worth your
  // attention," not a wall of stats — same reasoning here, biggest-magnitude first.
  return insights.sort((a, b) => b.magnitude - a.magnitude).slice(0, 3);
}

function InsightsStrip({ overview, forecast, currency }: { overview: SellerOverviewData; forecast?: SellerSalesForecastData | null; currency?: string | null }) {
  const insights = buildInsights(overview, forecast, currency);
  if (insights.length === 0) return null;

  const toneStyle: Record<Insight['tone'], { bg: string; color: string; Icon: LucideIcon }> = {
    positive: { bg: '#eaf7ef', color: '#1E7A3C', Icon: TrendingUp },
    negative: { bg: '#fdecec', color: '#C0362C', Icon: TrendingDown },
    neutral:  { bg: '#eef2fb', color: '#2156A8', Icon: Users },
  };

  return (
    <div className="dash-section-enter surface-panel surface-panel-interactive rounded-2xl overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-[#f3f2ec] flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-brand-pale-orange text-brand-orange flex items-center justify-center shrink-0">
          <Lightbulb size={14} />
        </div>
        <div>
          <p className="text-sm font-bold text-charcoal">Things worth knowing</p>
          <p className="text-[12px] sm:text-[11px] text-slate mt-[1px]">A few observations from the last 30 days</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
        {insights.map((insight, i) => {
          const { bg, color, Icon } = toneStyle[insight.tone];
          return (
            <div key={i} className="flex flex-col gap-2.5 rounded-[14px] border border-[#f0eee6] bg-[#fafaf6] p-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg, color }}>
                <Icon size={15} />
              </div>
              <p className="text-[13.5px] sm:text-[12.5px] text-charcoal leading-[1.45]">{insight.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Recent Activity — real store activity feed (products/orders/finance/
// marketing/customers/settings/security events already tracked by the
// backend's ActivityLog, same data the seller's own Settings → Activity Log
// tab shows in full). Surfaced here so opening Home also reads as "what just
// happened in my store," not only a numbers dashboard. Best-effort/self-
// hiding — a brand-new store with no events yet, or a failed fetch, simply
// shows nothing rather than an empty placeholder. ──────────────────────────
const ACTIVITY_ICON: Record<ActivityCategory, LucideIcon> = {
  products: ShoppingBag, orders: Package, finance: Wallet, marketing: Megaphone,
  customers: Users, settings: Settings, security: AlertTriangle,
};

function RecentActivityCard({ storeId, limit = 5 }: { storeId: string; limit?: number }) {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<ActivityLogEntry[] | null>(null);
  // Collapsible, same show/hide pattern as SetupGuideCard's own header
  // toggle — a seller who doesn't care about the feed can tuck it away
  // without losing the row entirely.
  const [collapsed, setCollapsed] = useState(false);
  const compact = useIsCompactViewport();

  useEffect(() => {
    let cancelled = false;
    apiGetActivityLog(storeId, { limit })
      .then(res => { if (!cancelled) setEntries(res.data.logs); })
      .catch(() => { if (!cancelled) setEntries([]); });
    return () => { cancelled = true; };
  }, [storeId, limit]);

  if (!entries || entries.length === 0) return null;
  const visible = compact ? entries.slice(0, PHONE_LIST_CAP) : entries;

  return (
    // self-start while collapsed — opts this card OUT of the grid's
    // items-stretch when there's nothing but a header to show, so it never
    // gets force-stretched into a tall card with a big empty body. Expanded,
    // it stretches to match Setup Guide's height, with the footer pinned to
    // the bottom (mt-auto below) so a short activity list doesn't leave the
    // "View activity" link stranded mid-card.
    <div className={`dash-section-enter surface-panel rounded-2xl overflow-hidden flex flex-col ${collapsed ? 'self-start' : 'h-full'}`}>
      {/* Same header shape as SetupGuideCard's own header (icon badge +
         title + inline subtitle + chevron, border only while expanded) — so
         the two collapsed cards land on the exact same height. Uses
         surface-panel (not a hand-rolled bg-white/border-bone) so it matches
         every other card on this page — this was the one card still on the
         old pattern, a leftover inconsistency fixed here. */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className={`w-full flex items-center gap-2.5 px-4 py-3 bg-transparent border-0 cursor-pointer text-left shrink-0 ${!collapsed ? 'border-b border-[#f3f2ec]' : ''}`}
      >
        <div className="w-7 h-7 rounded-lg bg-info-bg text-info flex items-center justify-center shrink-0">
          <History size={13} />
        </div>
        <div className="flex-1 min-w-0 flex items-baseline gap-2">
          <p className="text-[13px] font-bold text-charcoal shrink-0">Recent Activity</p>
          <span className="text-[12px] sm:text-[11px] text-slate truncate">Last {visible.length} event{visible.length === 1 ? '' : 's'}</span>
        </div>
        {collapsed ? <ChevronDownIcon size={15} className="text-slate shrink-0" /> : <ChevronUp size={15} className="text-slate shrink-0" />}
      </button>

      {!collapsed && (
        <div className="flex-1 flex flex-col">
          <div className="flex flex-col divide-y divide-[#f3f2ec]">
            {visible.map(entry => {
              const Icon = ACTIVITY_ICON[entry.category] ?? History;
              return (
                <div key={entry._id} className="flex items-center gap-2.5 px-4 py-2.5">
                  <div className="w-6 h-6 rounded-md bg-cream text-slate flex items-center justify-center shrink-0">
                    <Icon size={11.5} />
                  </div>
                  <span className="flex-1 text-[13px] sm:text-[12px] text-charcoal leading-[1.4] overflow-hidden text-ellipsis whitespace-nowrap">
                    {entry.description ?? entry.action}
                  </span>
                  <span className="text-[12px] sm:text-[10.5px] text-slate shrink-0">{timeAgo(entry.createdAt)}</span>
                </div>
              );
            })}
          </div>
          <button
            onClick={() => navigate(`/store/${storeId}/settings?tab=activity`)}
            className="mt-auto w-full px-4 py-2.5 pointer-coarse:py-3 border-t border-[#f3f2ec] text-[13px] sm:text-[11.5px] font-semibold text-brand-orange hover:underline bg-transparent border-0 cursor-pointer text-left"
          >
            View activity →
          </button>
        </div>
      )}
    </div>
  );
}

// ── Recent Orders — the last 5 real orders (same data/endpoint OrderList.tsx
// itself uses), so opening Home also answers "what did I just sell" without
// leaving the page. Not a duplicate of anything else here: the Metrics row's
// "Orders (30d)" card and Needs Attention's pending-orders row are both
// plain counts — this is the only place on the page showing actual order
// rows. Self-hiding for a brand-new store with zero orders yet, same
// convention as RecentActivityCard/AvailableBalanceBanner below. ───────────
function RecentOrdersCard({ storeId, currency, limit = 5 }: { storeId: string; currency?: string | null; limit?: number }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<SellerOrder[] | null>(null);
  const compact = useIsCompactViewport();

  useEffect(() => {
    let cancelled = false;
    apiGetSellerOrders(storeId, 1, limit)
      .then(res => { if (!cancelled) setOrders(res.data.orders); })
      .catch(() => { if (!cancelled) setOrders([]); });
    return () => { cancelled = true; };
  }, [storeId, limit]);

  if (!orders || orders.length === 0) return null;
  const visible = compact ? orders.slice(0, PHONE_LIST_CAP) : orders;

  return (
    <div className="dash-section-enter surface-panel rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#f3f2ec] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-brand-pale-orange text-brand-orange flex items-center justify-center shrink-0">
          <Package size={13} />
        </div>
        <p className="flex-1 text-[13px] font-bold text-charcoal">Recent Orders</p>
      </div>
      <div className="flex-1 flex flex-col divide-y divide-[#f3f2ec]">
        {visible.map(o => (
          <button
            key={o.orderId}
            onClick={() => navigate(`/store/${storeId}/orders/detail/${o.orderId}`)}
            className="flex items-center gap-3 px-4 py-2.5 bg-transparent border-0 cursor-pointer text-left hover:bg-cream transition-colors w-full"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] sm:text-[12.5px] font-semibold text-charcoal overflow-hidden text-ellipsis whitespace-nowrap">
                #{o.orderNumber} · {o.customer.name}
              </p>
              <p className="text-[12px] sm:text-[11px] text-slate mt-[1px] overflow-hidden text-ellipsis whitespace-nowrap">{o.product}</p>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-[13px] sm:text-[12px] font-bold text-carbon tabular-nums">{formatMoneyCompact(o.amount, o.currency ?? currency)}</span>
              <StatusBadge status={o.status} size="sm" />
            </div>
          </button>
        ))}
      </div>
      <button
        onClick={() => navigate(`/store/${storeId}/orders`)}
        className="mt-auto w-full px-4 py-2.5 pointer-coarse:py-3 border-t border-[#f3f2ec] text-[13px] sm:text-[11.5px] font-semibold text-brand-orange hover:underline bg-transparent border-0 cursor-pointer text-left shrink-0"
      >
        View all orders →
      </button>
    </div>
  );
}

// ── Top Products — the real 7-day trending leaderboard (same ranking the
// storefront's own "Trending" section uses, `ProductsService.getTrendingProducts`),
// not the all-time best-sellers list — a Home page reads better as "what's
// hot right now" than a lifetime leaderboard that barely changes week to
// week. Not a duplicate of anything else here — no other section on this
// page names individual products. Self-hiding when nothing has sold in the
// last 7 days yet. No fabricated "units sold" figure — the shared
// PublicStoreProduct shape this endpoint returns doesn't carry that number
// back to the client, so only real fields (name/image/price) are shown. ───
function TopProductsCard({ storeId, currency, limit = 5 }: { storeId: string; currency?: string | null; limit?: number }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState<PublicStoreProduct[] | null>(null);
  const compact = useIsCompactViewport();

  useEffect(() => {
    let cancelled = false;
    apiGetTrendingProducts(storeId, limit)
      .then(res => { if (!cancelled) setProducts(res.data.products); })
      .catch(() => { if (!cancelled) setProducts([]); });
    return () => { cancelled = true; };
  }, [storeId, limit]);

  if (!products || products.length === 0) return null;
  const visible = compact ? products.slice(0, PHONE_LIST_CAP) : products;

  return (
    <div className="dash-section-enter surface-panel rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[#f3f2ec] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-[#fff4e5] text-[#B36200] flex items-center justify-center shrink-0">
          <Flame size={13} />
        </div>
        <div className="flex-1 flex items-baseline gap-2 min-w-0">
          <p className="text-[13px] font-bold text-charcoal shrink-0">Top Products</p>
          <span className="text-[12px] sm:text-[11px] text-slate truncate">Last 7 days</span>
        </div>
      </div>
      <div className="flex-1 flex flex-col divide-y divide-[#f3f2ec]">
        {visible.map((p, i) => (
          <button
            key={p._id}
            onClick={() => navigate(`/store/${storeId}/products/detail/${p._id}`)}
            className="flex items-center gap-3 px-4 py-2.5 bg-transparent border-0 cursor-pointer text-left hover:bg-cream transition-colors w-full"
          >
            <span className="text-[12px] sm:text-[11px] font-bold text-slate w-4 shrink-0 tabular-nums">{i + 1}</span>
            <div className="w-8 h-8 rounded-lg bg-cream border border-bone overflow-hidden shrink-0 flex items-center justify-center">
              {p.images?.[0]
                ? <img loading="lazy" decoding="async" src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                : <ShoppingBag size={13} className="text-slate" />}
            </div>
            <span className="flex-1 min-w-0 text-[13px] sm:text-[12.5px] font-medium text-charcoal overflow-hidden text-ellipsis whitespace-nowrap">
              {p.name}
            </span>
            <span className="text-[13px] sm:text-[12px] font-bold text-carbon tabular-nums shrink-0">
              {formatMoneyCompact(p.defaultVariantPrice, currency)}
            </span>
          </button>
        ))}
      </div>
      <button
        onClick={() => navigate(`/store/${storeId}/products`)}
        className="mt-auto w-full px-4 py-2.5 pointer-coarse:py-3 border-t border-[#f3f2ec] text-[13px] sm:text-[11.5px] font-semibold text-brand-orange hover:underline bg-transparent border-0 cursor-pointer text-left shrink-0"
      >
        View all products →
      </button>
    </div>
  );
}

// ── Available Balance — a slim, contextual strip (not a permanent full-size
// card) surfaced only when there's actually something to say: a real,
// non-zero available or pending balance from Finance's own ledger
// (`FinanceService.getDashboard`). Hidden entirely for a store that hasn't
// sold anything yet — full per-currency detail always stays Finance's job. ─
function AvailableBalanceBanner({ wallet, storeId }: { wallet: FinanceWallet; storeId: string }) {
  const navigate = useNavigate();
  return (
    // No surface-panel-interactive — this strip isn't a single click target
    // (only the "View Finance" button is), so a whole-strip hover-lift read
    // as a glitch rather than a hint.
    <div className="dash-section-enter surface-panel rounded-2xl px-5 py-4 flex items-center gap-4 flex-wrap">
      <div className="w-9 h-9 rounded-lg bg-success-bg text-success flex items-center justify-center shrink-0">
        <Wallet size={16} />
      </div>
      <div className="flex-1 min-w-0 flex items-center gap-6 flex-wrap">
        <div>
          <p className="text-[11px] sm:text-[10px] font-semibold text-slate uppercase tracking-[0.06em]">Available</p>
          <p className="text-[17px] font-bold text-carbon tabular-nums leading-tight">{formatMoneyCompact(wallet.availableBalance, wallet.currency)}</p>
        </div>
        <div className="flex items-center gap-1.5 text-[12.5px] sm:text-[12px] text-slate">
          <Clock size={12} />
          Pending: <span className="font-semibold text-graphite">{formatMoneyCompact(wallet.pendingBalance, wallet.currency)}</span>
        </div>
      </div>
      <button
        onClick={() => navigate(`/store/${storeId}/finance`)}
        className="text-[13px] sm:text-[12px] pointer-coarse:py-1.5 font-semibold text-brand-orange hover:underline bg-transparent border-none cursor-pointer shrink-0"
      >
        View Finance →
      </button>
    </div>
  );
}

// ── Plan usage warning — a contextual banner, not a permanent card. Shows at
// most one (the closest-to-limit) usage figure, and only once it's genuinely
// worth flagging — full usage detail always stays Billing's own job. ───────
function getUsageWarning(entitlements: EntitlementsSummary | null): { label: string; pct: number } | null {
  if (!entitlements) return null;
  const candidates = [
    { label: 'product limit', used: entitlements.maxProducts.used, max: entitlements.maxProducts.limit },
    { label: 'staff account limit', used: entitlements.maxStaffAccounts.used, max: entitlements.maxStaffAccounts.limit },
    { label: 'POS location limit', used: entitlements.maxPosLocations.used, max: entitlements.maxPosLocations.limit },
  ];
  let worst: { label: string; pct: number } | null = null;
  for (const c of candidates) {
    if (c.max === -1 || c.max <= 0) continue;
    const pct = (c.used / c.max) * 100;
    if (pct >= 85 && (!worst || pct > worst.pct)) worst = { label: c.label, pct };
  }
  return worst;
}

// ── Metric Cards — customizable, mirrors Shopify's real Home metrics
// customization (add/remove/reorder cards from a fixed library — confirmed
// against Shopify's own Help Center). `store.dashboardMetrics` (null for
// every pre-existing store) picks which of DASHBOARD_METRIC_CATALOG's ids
// render, and in what order — falls back to the same 4 cards every store
// has always shown. ──────────────────────────────────────────────────────
function renderMetricCard(
  id: string, metrics: StoreMetrics | null, currency: string | null | undefined,
  totalCustomers: number, revenueSparkline: number[],
) {
  // A 0-vs-0 comparison (nothing happened this period, nothing happened last
  // period either) isn't a real trend — showing "↑0%"/"↑+0 vs prev." on a
  // brand-new store with zero activity reads as if something happened when
  // nothing did, so the trend badge only renders once there's genuine
  // activity to compare against.
  const hasRevenue = (metrics?.overview.totalRevenue ?? 0) > 0;
  const hasOrders  = (metrics?.overview.totalOrders ?? 0) > 0;
  const revenueChangePct = hasRevenue ? (metrics?.overview.totalRevenueChangePercent ?? null) : null;
  const aovChangePct = hasOrders ? (metrics?.overview.avgOrderValueChangePercent ?? null) : null;
  const ordersChange = hasOrders ? metrics?.overview.totalOrdersChange : undefined;

  switch (id) {
    case 'revenue_30d':
      return (
        <MetricCard key={id}
          label="Revenue (30 days)" value={formatMoneyCompact(metrics?.overview.totalRevenue ?? 0, currency)}
          trend={revenueChangePct !== null ? `${Math.abs(revenueChangePct).toFixed(0)}% vs prev.` : undefined}
          trendUp={revenueChangePct !== null ? revenueChangePct >= 0 : undefined}
          sub={metrics?.overview.totalRevenue ? undefined : 'No sales yet'} icon={<TrendingUp size={16} />} color="#D97757"
          sparkline={revenueSparkline}
        />
      );
    case 'orders_30d':
      return (
        <MetricCard key={id}
          label="Orders (30 days)" value={formatNumber(metrics?.overview.totalOrders ?? 0)}
          trend={ordersChange !== undefined ? `${ordersChange >= 0 ? '+' : ''}${ordersChange} vs prev.` : undefined}
          trendUp={ordersChange !== undefined ? ordersChange >= 0 : undefined}
          sub={metrics?.overview.totalOrders ? `${formatNumber(metrics.overview.cancelledOrders)} cancelled` : 'No orders yet'} icon={<Package size={16} />} color="#8B5CF6"
        />
      );
    case 'active_products':
      return (
        <MetricCard key={id}
          label="Active Products" value={formatNumber(metrics?.totalProducts ?? 0)}
          sub={metrics?.totalProducts ? 'In your catalog' : 'Add your first product'} icon={<ShoppingBag size={16} />} color="#0EA5E9"
        />
      );
    case 'customers_30d':
      return (
        <MetricCard key={id}
          label="Customers (30 days)" value={formatNumber(totalCustomers)}
          sub={totalCustomers ? 'Unique buyers' : 'No customers yet'} icon={<Users size={16} />} color="#22C55E"
        />
      );
    case 'avg_order_value_30d':
      return (
        <MetricCard key={id}
          label="Avg. Order Value (30 days)" value={formatMoneyCompact(metrics?.overview.avgOrderValue ?? 0, currency)}
          trend={aovChangePct !== null ? `${Math.abs(aovChangePct).toFixed(0)}% vs prev.` : undefined}
          trendUp={aovChangePct !== null ? aovChangePct >= 0 : undefined}
          sub="Per order" icon={<TrendingUp size={16} />} color="#F59E0B"
        />
      );
    case 'conversion_rate': {
      const s = metrics?.sessions;
      const tracked = !!s && s.trackingSince !== null && s.sessions > 0;
      const change = tracked ? s!.conversionRateChange : null;
      return (
        <MetricCard key={id}
          label="Conversion rate (30 days)" value={tracked ? `${s!.conversionRate.toFixed(1)}%` : '—'}
          trend={change !== null && change !== 0 ? `${Math.abs(change).toFixed(1)} pts vs prev.` : undefined}
          trendUp={change !== null ? change >= 0 : undefined}
          sub={tracked ? `${formatNumber(s!.sessions)} sessions` : 'No tracked sessions yet'} icon={<TrendingUp size={16} />} color="#0EA5E9"
        />
      );
    }
    case 'refund_rate_30d':
      return (
        <MetricCard key={id}
          label="Refund Rate (30 days)" value={`${(metrics?.overview.refundRatePercent ?? 0).toFixed(1)}%`}
          sub={`${formatNumber(metrics?.overview.totalRefunds ?? 0)} refund(s)`} icon={<TrendingDown size={16} />} color="#EF4444"
        />
      );
    case 'repeat_buyer_rate_30d':
      return (
        <MetricCard key={id}
          label="Repeat Buyer Rate (30 days)" value={`${(metrics?.overview.repeatBuyerPercent ?? 0).toFixed(0)}%`}
          sub="Of your orders" icon={<Users size={16} />} color="#7C3AED"
        />
      );
    case 'today_revenue':
      return (
        <MetricCard key={id}
          label="Today's Revenue" value={formatMoneyCompact(metrics?.today.revenue ?? 0, currency)}
          sub="So far today" icon={<TrendingUp size={16} />} color="#22C55E"
        />
      );
    case 'today_orders':
      return (
        <MetricCard key={id}
          label="Today's Orders" value={formatNumber(metrics?.today.ordersCount ?? 0)}
          sub="So far today" icon={<Package size={16} />} color="#0EA5E9"
        />
      );
    case 'today_avg_order_value':
      return (
        <MetricCard key={id}
          label="Today's Avg. Order Value" value={formatMoneyCompact(metrics?.today.avgOrderValue ?? 0, currency)}
          sub="So far today" icon={<TrendingUp size={16} />} color="#D97757"
        />
      );
    default:
      return null; // an id the current build no longer recognizes — never crash the dashboard over it
  }
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function DashSkeleton() {
  const compact = useIsCompactViewport();
  return (
    <div className="px-4 lg:px-7 py-6 flex flex-col gap-5 max-w-[1440px] mx-auto">
      <DashboardHeroSkeleton />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => (
          <div key={i} className="bg-white rounded-2xl border border-bone p-5">
            <SkeletonBox width={36} height={36} rounded="8px" className="mb-[14px]" />
            <SkeletonBox width={80} height={10} rounded="4px" className="mb-2" />
            <SkeletonBox width={96} height={24} rounded="4px" className="mb-1.5" />
            <SkeletonBox width={128} height={10} rounded="4px" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
        {!compact && (
          <div className="bg-white rounded-2xl border border-bone p-5 h-[320px]">
            <SkeletonBox width={144} height={14} rounded="4px" className="mb-2" />
            <SkeletonBox width={96} height={10} rounded="4px" className="mb-5" />
            <SkeletonBox width="100%" height={200} rounded="8px" />
          </div>
        )}
        <div className="bg-white rounded-2xl border border-bone h-[320px]">
          <div className="px-5 pt-5 pb-4 border-b border-[#f3f2ec] flex items-center gap-3">
            <SkeletonBox width={40} height={40} rounded="10px" className="shrink-0" />
            <div className="flex-1">
              <SkeletonBox width={96} height={14} rounded="4px" className="mb-1.5" />
              <SkeletonBox width={64} height={10} rounded="4px" />
            </div>
          </div>
          <div className="px-5 py-4 flex flex-col gap-2">
            {[0,1,2].map(i => <SkeletonBox key={i} width="100%" height={32} rounded="4px" />)}
          </div>
        </div>
      </div>
      <SkeletonBox width="100%" height={136} rounded="16px" />
    </div>
  );
}

// ── Revenue Overview range filter — one chart, switchable range, instead of
// a fixed 6-month area chart sitting next to an always-7-day bar chart that
// showed the same underlying metric twice at two different, unrelated
// windows. ────────────────────────────────────────────────────────────────
const REVENUE_RANGE_OPTIONS: { value: AnalyticsRangePreset; label: string }[] = [
  { value: '7d',  label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '6m',  label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
];
const REVENUE_RANGE_GRANULARITY: Record<AnalyticsRangePreset, 'day' | 'month'> = {
  '7d': 'day', '30d': 'day', '90d': 'day', '6m': 'month', '12m': 'month', custom: 'day',
};

// Every range option is fetched once, in parallel, up front — switching the
// filter afterward is a plain in-memory lookup, not a new request, so the
// dropdown never shows a loading state after the initial page load (the one
// exception: it briefly refetches everything after Metrics's own refetch,
// e.g. after "Try again").
function useRevenueOverviewAll(storeId: string) {
  const [seriesByRange, setSeriesByRange] = useState<Partial<Record<AnalyticsRangePreset, RevenuePoint[]>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const refetch = useCallback(() => setReloadKey(k => k + 1), []);

  useEffect(() => {
    if (!storeId) return;
    if (!can('analytics.view')) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all(
      REVENUE_RANGE_OPTIONS.map(({ value }) =>
        apiSellerAnalyticsRevenueOverTime({ storeId, range: value, granularity: REVENUE_RANGE_GRANULARITY[value] })
          .then(res => [value, res.data.series] as const),
      ),
    )
      .then(entries => { if (!cancelled) setSeriesByRange(Object.fromEntries(entries)); })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load revenue data.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, reloadKey]);

  return { seriesByRange, loading, error, refetch };
}

// ── Dashboard Hero ────────────────────────────────────────────────────────────
// A single, clean "welcome" moment at the top of the page — store identity,
// live status, and the two actions a seller reaches for most (Add product /
// View store). Deliberately carries NO metrics — those already have a
// dedicated, customizable row right below it, and repeating them here just
// duplicated the same numbers twice on one page.
// Best-effort seller-store "local time" zone — Solvexo doesn't store an
// explicit timezone on a store yet, only `StoreData.country` (Business
// Verification's own closed `COUNTRY_OPTIONS` list: PK/US/GB/AE/AU/CA/
// 'OTHER' — see VerificationFormFields.tsx). Each of those 6 real codes maps
// to its single or most-populous real IANA zone below; US/AU/CA genuinely
// span several zones, so this is a disclosed representative approximation
// for those three, not a precise per-address lookup — there's no store
// address/lat-long captured anywhere to do better than that today. Falls
// back to the viewer's own browser zone for 'OTHER'/unset/unrecognized
// codes, never a hardcoded guess.
const STORE_COUNTRY_TIMEZONE: Record<string, string> = {
  PK: 'Asia/Karachi',
  US: 'America/New_York',
  GB: 'Europe/London',
  AE: 'Asia/Dubai',
  AU: 'Australia/Sydney',
  CA: 'America/Toronto',
};

function getTimeGreeting(countryCode?: string | null): string {
  const zone = (countryCode && STORE_COUNTRY_TIMEZONE[countryCode]) || Intl.DateTimeFormat().resolvedOptions().timeZone;
  let h: number;
  try {
    // hour12: false can return "24" for midnight in some locales — normalize
    // with %24 rather than trust it's always 0-23.
    h = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', hour12: false }).format(new Date())) % 24;
  } catch {
    h = new Date().getHours(); // unrecognized zone string — fall back to the device clock rather than crash
  }
  if (h < 5)  return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

function DashboardHero({ store, storeId }: { store: ReturnType<typeof useStoreWorkspace>['store']; storeId: string }) {
  const navigate = useNavigate();
  const [planStatus, setPlanStatus] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    apiGetStorePlatformPlan(storeId)
      .then(r => { if (!cancelled) setPlanStatus(r?.data?.status ?? null); })
      .catch(() => { if (!cancelled) setPlanStatus(null); });
    return () => { cancelled = true; };
  }, [storeId]);
  const { live: isLive, label: statusLabel } = storeLiveStatus({ storeStatus: store?.status, privacyMode: store?.privacyMode, planStatus });
  const storefrontUrl = store ? getStoreLiveUrl(store) : '';

  return (
    <div className="dash-section-enter surface-panel rounded-2xl relative overflow-hidden">
      {/* One deliberate ambient glow, brand-colored — the "surprise" moment
         for the whole page, not repeated on every card below it. */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(130% 100% at 100% 0%, rgba(217,119,87,0.09), transparent 55%)' }}
      />
      <div className="relative px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-brand-pale-orange border border-[#eee0d5] flex items-center justify-center overflow-hidden shrink-0">
            {store?.logo
              ? <img loading="lazy" decoding="async" src={store.logo} alt={store?.name} className="max-w-full max-h-full object-contain" />
              : <Globe size={22} className="text-brand-orange" />}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-brand-orange uppercase tracking-[0.08em] mb-1">
              {getTimeGreeting(store?.country)}
            </p>
            <h1 className="text-[24px] sm:text-[27px] font-bold text-carbon tracking-tight leading-tight overflow-hidden text-ellipsis whitespace-nowrap max-w-[280px] sm:max-w-none">
              {store?.name ?? 'Your Store'}
            </h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="flex items-center gap-1.5">
                <span className={`size-[6px] rounded-full ${isLive ? 'bg-success pos-live-pulse' : 'bg-slate'}`} />
                <span className={`text-[12.5px] font-medium ${isLive ? 'text-success' : 'text-slate'}`}>{statusLabel}</span>
              </span>
              {storefrontUrl && (
                <span className="flex items-center gap-1 text-[12px] text-slate">
                  <span className="text-slate/60">·</span>
                  <a href={storefrontUrl} target="_blank" rel="noopener noreferrer" title="Open your store in a new tab"
                    className="text-slate no-underline hover:text-brand-orange hover:underline underline-offset-2">
                    {storefrontUrl.replace(/^https?:\/\//, '')}
                  </a>
                  <CopyIconButton value={storefrontUrl} title="Copy store URL" size={11} />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="h-px w-full bg-bone lg:hidden" />

        <div className="flex items-center gap-2 shrink-0">
          {storefrontUrl && (
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium py-[7px] px-[14px] rounded-md bg-white text-carbon border border-bone hover:bg-cream hover:border-slate/40 transition-colors duration-150 no-underline"
            >
              View store <ExternalLink size={12} />
            </a>
          )}
          <Button size="sm" icon={<Plus size={12} />} onClick={() => navigate(`/store/${storeId}/products/add`)}>
            Add product
          </Button>
        </div>
      </div>
    </div>
  );
}

function DashboardHeroSkeleton() {
  return (
    <div className="surface-panel rounded-2xl px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
      <div className="flex items-center gap-4">
        <SkeletonBox width={56} height={56} rounded="16px" />
        <div>
          <SkeletonBox width={110} height={11} rounded="4px" className="mb-2" />
          <SkeletonBox width={160} height={22} rounded="6px" className="mb-2" />
          <SkeletonBox width={140} height={11} rounded="4px" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SkeletonBox width={100} height={32} rounded="6px" />
        <SkeletonBox width={110} height={32} rounded="6px" />
      </div>
    </div>
  );
}

// Stable references: the layout hook memoises on these.
const canSeeWidget = (d: DashboardWidgetDef) => {
  if (d.id === 'setup_guide') return !isStaffSession();
  const perm = (d as StoreWidgetDef).perm;
  return Array.isArray(perm) && perm.length === 0 ? true : can(perm);
};

// ── Main ──────────────────────────────────────────────────────────────────────
export default function StoreDashboard() {
  const navigate = useNavigate();
  const { store, storeId, loading } = useStoreWorkspace();
  const { metrics, loading: metricsLoading, error: metricsError, refetch: refetchMetrics } = useStoreDashboardMetrics(storeId);
  const compact = useIsCompactViewport();
  const testimonialPrompt = useTestimonialPrompt();
  const { seriesByRange, loading: revenueOverviewLoading, error: revenueOverviewError, refetch: refetchRevenueOverview } = useRevenueOverviewAll(storeId);
  const staff = isStaffSession();

  const scope = useMemo(() => ({ kind: 'store' as const, storeId }), [storeId]);
  const defaultWidgets = useMemo(() => buildDefaultWidgets(store?.dashboardMetrics), [store?.dashboardMetrics]);
  const layout = useDashboardLayout({ scope, defs: STORE_WIDGET_DEFS, defaultWidgets, canSee: canSeeWidget });

  const totalCustomers = metrics ? metrics.overview.newCustomersCount + metrics.overview.returningCustomersCount : 0;
  const usageWarning = getUsageWarning(metrics?.entitlements ?? null);
  const wallet = metrics?.primaryWallet;
  const showBalanceBanner = !!wallet && (wallet.availableBalance > 0 || wallet.pendingBalance > 0);
  const revenueSparkline = (metrics?.revenueSeries ?? []).map(p => p.grossRevenue);
  const currency = store?.baseCurrency;

  const renderWidget = (def: DashboardWidgetDef, w: LayoutWidget): ReactNode => {
    const limit = typeof w.settings.limit === 'number' ? w.settings.limit : 5;
    const range = (typeof w.settings.range === 'string' ? w.settings.range : '30d') as AnalyticsRangePreset;
    if (def.id.startsWith('metric.')) return renderMetricCard(def.id.slice('metric.'.length), metrics, currency, totalCustomers, revenueSparkline);
    switch (def.id) {
      case 'sales_chart': {
        // Daily x-axis ticks and a hover-only tooltip don't survive a phone column, and the same period is already on
        // the page as the Revenue metric card and the Insights trend. Customize mode keeps it, so the widget stays
        // configurable from anywhere.
        if (compact && !layout.editing) return null;
        const granularity = REVENUE_RANGE_GRANULARITY[range];
        const data = (seriesByRange[range] ?? []).map(p => ({ label: formatBucketLabel(p.date, granularity), revenue: p.grossRevenue }));
        if (revenueOverviewError) {
          return (
            <div className="surface-panel rounded-2xl px-5 py-5 flex items-center justify-center min-h-[300px] h-full">
              <AnalyticsErrorState message={revenueOverviewError} onRetry={refetchRevenueOverview} />
            </div>
          );
        }
        return (
          <AreaChart
            data={data} dataKey="revenue" xKey="label" title="Sales over time"
            subtitle={revenueOverviewLoading ? 'Loading…' : REVENUE_RANGE_OPTIONS.find(o => o.value === range)?.label}
            height={300} loading={revenueOverviewLoading}
            valuePrefix={currencySymbol(currency)}
            yTickFormatter={v => v >= 1000 ? `${markAmount((v / 1000).toFixed(0), currency)}k` : `${markAmount(String(v), currency)}`}
          />
        );
      }
      case 'needs_attention':
        return metrics ? (
          <NeedsAttentionCard
            storeId={storeId} lowStockCount={metrics.lowStockCount} pendingOrdersCount={metrics.pendingOrdersCount} unpaidDeliveredCount={metrics.unpaidDeliveredCount}
            openReturnsCount={metrics.openReturnsCount} openDisputeCount={metrics.openDisputeCount}
            highRiskOrderCount={metrics.highRiskOrderCount} awaitingCaptureCount={metrics.awaitingCaptureCount}
          />
        ) : null;
      case 'balance':
        return showBalanceBanner && wallet ? <AvailableBalanceBanner wallet={wallet} storeId={storeId} /> : null;
      case 'insights':
        return metrics?.overview ? <InsightsStrip overview={metrics.overview} forecast={metrics.salesForecast} currency={currency} /> : null;
      case 'setup_guide':
        return metrics ? (
          <div className="flex flex-col gap-4">
            <SetupGuideCard storeId={storeId} totalProducts={metrics.totalProducts} store={store} />
            <TrafficSetupCard storeId={storeId} />
          </div>
        ) : null;
      case 'recent_activity': return <RecentActivityCard storeId={storeId} limit={limit} />;
      case 'recent_orders':   return <RecentOrdersCard storeId={storeId} currency={currency} limit={limit} />;
      case 'top_products':    return <TopProductsCard storeId={storeId} currency={currency} limit={limit} />;
      case 'traffic_sources': return <TrafficSourcesCard storeId={storeId} range={range} />;
      case 'today_appointments': return <TodayAppointmentsCard storeId={storeId} limit={limit} />;
      case 'cod_protection': return <CodProtectionCard storeId={storeId} range={range} />;
      default: return null; // a widget id this build no longer knows: never crash the dashboard over it
    }
  };

  return (
    <div>
      <StorePageHeader
        title="Dashboard"
        subtitle="Monitor and manage your store."
      />

      {!staff && (
        <div className="px-4 lg:px-7 pt-4">
          <Link to={`/store/${storeId}/online-store/offline-catalog`} className="flex items-center justify-between gap-3 rounded-xl border border-bone bg-white px-4 py-3 text-[13px] hover:bg-cream">
            <span><b>Use your store without internet.</b> <span className="text-slate">Share one link to save your whole store on any device and open it offline.</span></span>
            <span className="font-semibold text-brand-orange whitespace-nowrap">Offline catalog</span>
          </Link>
        </div>
      )}

      {!staff && <NoShippingZoneBanner storeId={storeId} sellsPhysical={(store?.productTypes ?? []).includes('physical_products')} />}

      {/* One-time nudge on first dashboard landing — see useTestimonialPrompt's own doc comment. */}
      {testimonialPrompt.show && !staff && (
        <TestimonialPromptCard onClose={testimonialPrompt.dismiss} onSubmitted={testimonialPrompt.dismiss} />
      )}

      {loading || metricsLoading || layout.loading ? <DashSkeleton /> : (
        <div className="px-4 lg:px-7 py-6 max-lg:pt-1 flex flex-col gap-6 max-lg:gap-4 max-w-[1440px] mx-auto">

          {layout.editing && <CustomizeToolbar layout={layout} defs={STORE_WIDGET_DEFS} presets={STORE_PRESETS} />}

          {/* Shopify-style trial pill — Dashboard-only. */}
          {!staff && <TrialBillingPill />}

          {!layout.editing && (
            <div className="flex justify-end -mb-4 max-lg:-mb-2">
              <CustomizeButton layout={layout} />
            </div>
          )}

          {/* Business verification: deadline / limits / Solvexo's request, or a soft "get the badge" prompt. Owner only. */}
          {!staff && !layout.editing && <DashboardVerificationBanner storeId={storeId} />}

          <DashboardHero store={store} storeId={storeId} />


          {layout.loadError && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-error-bg text-error text-[12.5px] border border-error/10" role="alert">
              <span>Your saved layout could not be loaded, so the default layout is shown. {layout.loadError}</span>
              <button onClick={layout.reload} className="font-semibold underline bg-transparent border-none cursor-pointer text-error shrink-0">Try again</button>
            </div>
          )}

          {metricsError && (
            <div className="dash-section-enter flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-error-bg text-error text-[12.5px] border border-error/10">
              <span>{metricsError}</span>
              <button onClick={refetchMetrics} className="font-semibold underline bg-transparent border-none cursor-pointer text-error shrink-0">
                Try again
              </button>
            </div>
          )}

          {/* Contextual plan-usage warning — only ever appears when a real limit is genuinely close. */}
          {usageWarning && !staff && (
            <div className="dash-section-enter flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-brand-pale-orange text-brand-deep-orange text-[12.5px] border border-brand-orange/20">
              <span className="flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                You're using {usageWarning.pct.toFixed(0)}% of your {usageWarning.label}.
              </span>
              <button
                onClick={() => navigate(`/store/${storeId}/settings?tab=billing`)}
                className="font-semibold underline bg-transparent border-none cursor-pointer shrink-0"
              >
                View plan →
              </button>
            </div>
          )}

          {layout.widgets.length === 0 && !layout.editing ? (
            <div className="surface-panel rounded-2xl px-6 py-12 text-center">
              <p className="text-[14px] font-semibold text-charcoal">Your dashboard is empty</p>
              <p className="text-[12.5px] text-slate mt-1 mb-4">Add widgets to build the dashboard you want.</p>
              <CustomizeButton layout={layout} />
            </div>
          ) : (
            <DashboardCanvas defs={STORE_WIDGET_DEFS} layout={layout} renderWidget={renderWidget} />
          )}
        </div>
      )}
    </div>
  );
}
