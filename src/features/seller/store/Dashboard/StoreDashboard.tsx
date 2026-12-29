import { useEffect, useState, useCallback, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/comman/ErrorBoundary';
import { CardError } from '@/components/comman/status/CardError';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag, Package,
  CheckCircle, Clock, Globe, ExternalLink,
  ArrowRight, AlertTriangle, WifiOff,
  ClipboardList, Plus, Wallet, Flame, Percent, Share2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader, TrialBillingPill } from '@/components/layouts/StoreLayout';
import { SkeletonBox, Button, CopyIconButton, StatusBadge } from '@/components/comman/ui';
import { apiGetStoreInventory, apiGetLowStockSummary, apiGetSellerOrders, apiGetTrendingProducts, type SellerOrder } from '@/api/services/product';
import { apiGetSellerReturns } from '@/api/services/orders';
import { apiGetOpenDisputeCount, apiGetHighRiskOrderCount, apiGetAwaitingCaptureCount } from '@/api/services/payment';
import { type PublicStoreProduct } from '@/api/services/store';
import { apiGetStoreEntitlements, apiGetStorePlatformPlan, type EntitlementsSummary } from '@/api/services/platformPlans';
import { apiListStoreShippingZones } from '@/api/services/shipping';
import { apiGetFinanceDashboard, type FinanceWallet } from '@/api/services/finance';
import { TrafficSourcesCard } from './TrafficSourcesCard';
import { TodayAppointmentsCard } from './TodayAppointmentsCard';
import { CodProtectionCard } from './CodProtectionCard';
import { can, isStaffSession } from '@/hooks/auth/useCan';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';
import { formatMoney } from '@/utils/currency';
import { PerformancePanel } from './PerformancePanel';
import { useLiveVisitors } from './useLiveVisitors';
import { SetupGuideCard } from './SetupGuideCard';
import { TrafficSetupCard } from './TrafficSetupCard';
import { DashboardVerificationBanner } from './verification/VerificationBanner';
import { storeLiveStatus } from './storeLiveStatus';
import { useTestimonialPrompt } from '@/hooks/seller/useTestimonialPrompt';
import { TestimonialPromptCard } from '@/features/seller/components/TestimonialPromptCard';

interface StoreMetrics {
  totalProducts: number;
  lowStockCount: number;
  /** Every order the store has ever had; null when it could not be read. */
  orderCount: number | null;
  pendingOrdersCount: number;
  unpaidDeliveredCount: number;
  openReturnsCount: number;
  openDisputeCount: number;
  highRiskOrderCount: number;
  awaitingCaptureCount: number;
  entitlements: EntitlementsSummary | null;
  primaryWallet: FinanceWallet | null;
}

// Below `sm` each dashboard widget takes the full page width, so even these short lists become one long column. The
// widget's own `limit` setting caps what is fetched; this caps what a phone has to scroll before the next card.
const PHONE_LIST_CAP = 5;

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
      // The inventory/order/return/dispute/risk/capture cards are each permission-gated on the backend — a staff
      // member without one of those permissions must still get the dashboard (that card just shows 0).
      can('inventory.view') ? apiGetStoreInventory(storeId, 1, 1).catch(() => null) : Promise.resolve(null),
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
      // Best-effort: a seller who hasn't touched Finance must never block the rest of the dashboard.
      can('finance.payouts.view') ? apiGetFinanceDashboard(storeId).catch(() => null) : Promise.resolve(null),
    ])
      .then(([inventoryRes, lowStockRes, ordersRes, returnsRes, disputesRes, riskRes, captureRes, entitlementsRes, financeRes]) => {
        if (cancelled) return;
        setMetrics({
          totalProducts: inventoryRes?.data.stats.totalProducts ?? 0,
          lowStockCount: lowStockRes?.data.count ?? 0,
          orderCount: ordersRes?.data.pagination.totalOrders ?? null,
          pendingOrdersCount: ordersRes?.data.stats.pending ?? 0,
          unpaidDeliveredCount: ordersRes?.data.stats.unpaidDelivered ?? 0,
          openReturnsCount: returnsRes?.data.stats.openRequests ?? 0,
          openDisputeCount: disputesRes?.data.count ?? 0,
          highRiskOrderCount: riskRes?.data.count ?? 0,
          awaitingCaptureCount: captureRes?.data.count ?? 0,
          entitlements: (entitlementsRes as any)?.data ?? null,
          primaryWallet: (financeRes as any)?.wallets?.[0] ?? null,
        });
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load store metrics.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId, reloadKey]);

  return { metrics, loading, error, refetch };
}

// ── Needs Attention ───────────────────────────────────────────────────────────
// Real, actionable signals from existing endpoints. What needs action is a clickable task card with its number; what
// is fine stays visible as a small green chip, so the full status picture is still there without a tall list.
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
    <div>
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
  // Seller-friendly phrasing — "N need X", not "Order(s) with an open Y" —
  // same real signals, easier to scan at a glance.
  const s = (count: number, one: string, many: string) => (count === 1 ? one : many);
  const allItems: AttentionItem[] = [
    { label: s(awaitingCaptureCount, 'payment to capture', 'payments to capture'), okLabel: 'No payments awaiting capture', count: awaitingCaptureCount, path: 'orders', Icon: AlertTriangle, color: '#B45309', perm: 'orders.capture_payment' },
    { label: s(unpaidDeliveredCount, 'shipped order to mark as paid', 'shipped orders to mark as paid'), okLabel: 'All shipped orders are paid', count: unpaidDeliveredCount, path: 'orders', Icon: AlertTriangle, color: '#B45309', perm: 'orders.record_payment' },
    { label: s(pendingOrdersCount, 'order to fulfil', 'orders to fulfil'), okLabel: 'No orders awaiting fulfillment', count: pendingOrdersCount, path: 'orders', Icon: Package, color: '#8B5CF6', perm: 'orders.view' },
    { label: s(highRiskOrderCount, 'high-risk order to review', 'high-risk orders to review'), okLabel: 'No high-risk orders', count: highRiskOrderCount, path: 'orders', Icon: AlertTriangle, color: '#B91C1C' , perm: 'orders.view' },
    { label: s(openDisputeCount, 'payment dispute to answer', 'payment disputes to answer'), okLabel: 'No open disputes', count: openDisputeCount, path: 'disputes', Icon: AlertTriangle, color: '#DC2626', perm: 'orders.disputes_manage' },
    { label: s(lowStockCount, 'product low on stock', 'products low on stock'), okLabel: 'Stock levels look healthy', count: lowStockCount, path: 'inventory', Icon: ClipboardList, color: '#F59E0B', perm: 'inventory.view' },
    { label: s(openReturnsCount, 'return to review', 'returns to review'), okLabel: 'No returns awaiting review', count: openReturnsCount, path: 'returns', Icon: AlertTriangle, color: '#EF4444', perm: 'orders.return' },
  ].filter(i => can(i.perm));
  if (allItems.length === 0) return null; // nothing here this staff role may act on
  const flagged = allItems.filter(i => i.count > 0);
  return (
    <section className="flex flex-col gap-2.5" aria-label="Needs attention">
      {flagged.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {flagged.map((item, i) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(`/store/${storeId}/${item.path}`)}
              style={{ animationDelay: `${i * 50}ms` }}
              className="dash-section-enter surface-panel surface-panel-interactive group flex grow basis-[230px] items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left cursor-pointer"
            >
              <span className="flex h-[46px] min-w-[46px] items-center justify-center rounded-[13px] px-2 text-[19px] font-bold tabular-nums" style={{ background: item.color + '18', color: item.color }}>{item.count}</span>
              <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-charcoal">{item.label}</span>
              <ArrowRight size={15} className="shrink-0 text-slate transition-transform group-hover:translate-x-1" aria-hidden />
            </button>
          ))}
        </div>
      )}
      {flagged.length === 0 && (
        <p className="m-0 flex items-center gap-2 text-[13px] font-medium text-success">
          <CheckCircle size={14} aria-hidden /> You're all caught up.
        </p>
      )}
    </section>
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
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const compact = useIsCompactViewport();

  useEffect(() => {
    let cancelled = false;
    apiGetSellerOrders(storeId, 1, limit)
      .then(res => { if (!cancelled) setOrders(res.data.orders); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [storeId, limit, attempt]);

  if (failed) return <CardError what="Recent orders" onRetry={() => { setFailed(false); setAttempt(n => n + 1); }} />;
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
              <span className="text-[13px] sm:text-[12px] font-bold text-carbon tabular-nums">{formatMoney(o.amount, o.currency ?? currency)}</span>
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
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const compact = useIsCompactViewport();

  useEffect(() => {
    let cancelled = false;
    apiGetTrendingProducts(storeId, limit)
      .then(res => { if (!cancelled) setProducts(res.data.products); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [storeId, limit, attempt]);

  if (failed) return <CardError what="Top products" onRetry={() => { setFailed(false); setAttempt(n => n + 1); }} />;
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
              {typeof p.defaultVariantPrice === 'number' ? formatMoney(p.defaultVariantPrice, currency) : '—'}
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
          <p className="text-[17px] font-bold text-carbon tabular-nums leading-tight">{formatMoney(wallet.availableBalance, wallet.currency)}</p>
        </div>
        <div className="flex items-center gap-1.5 text-[12.5px] sm:text-[12px] text-slate">
          <Clock size={12} />
          Pending: <span className="font-semibold text-graphite">{formatMoney(wallet.pendingBalance, wallet.currency)}</span>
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

// ── Skeleton ──────────────────────────────────────────────────────────────────
function DashSkeleton() {
  const compact = useIsCompactViewport();
  return (
    <div className="px-4 lg:px-7 py-6 flex flex-col gap-5 max-w-[1440px] mx-auto">
      <DashboardHeroSkeleton />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

/** Header actions: the two tools are quiet icon buttons, the two main actions are labelled; all the same height. */
const HERO_ICON = 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent text-slate hover:bg-white hover:text-brand-deep-orange transition-colors duration-150 no-underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-orange';
const HERO_BTN = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-bone bg-white px-3.5 text-[12.5px] font-semibold text-carbon whitespace-nowrap hover:bg-cream hover:border-slate/40 transition-colors duration-150 no-underline';

function DashboardHero({ store, storeId, extra, pill, visitors }: { store: ReturnType<typeof useStoreWorkspace>['store']; storeId: string; extra?: ReactNode; pill?: ReactNode; visitors: number | null }) {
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
  const [linkCopied, setLinkCopied] = useState(false);
  // The phone's own share sheet where there is one (WhatsApp and friends), otherwise the link is copied.
  const shareStore = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: store?.name, url: storefrontUrl }); return; }
      await navigator.clipboard.writeText(storefrontUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch { /* the seller closed the share sheet, or the browser refused: nothing to report */ }
  };

  return (
    <div className="dash-section-enter">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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
              {isLive && visitors !== null && (
                <span className="text-[12px] text-slate" title="Visitors on your store in the last 5 minutes (those who accepted cookies)">
                  <span className="text-slate/60">· </span>
                  <b className="font-semibold text-carbon tabular-nums">{visitors}</b> {visitors === 1 ? 'visitor' : 'visitors'} now
                </span>
              )}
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

        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          {pill}
          <div className="flex flex-wrap items-center gap-2">
          {extra}
          {storefrontUrl && (
            <button type="button" onClick={shareStore} className={`${HERO_BTN} cursor-pointer`}>
              <Share2 size={12} aria-hidden /> <span aria-live="polite">{linkCopied ? 'Link copied' : 'Share link'}</span>
            </button>
          )}
          {can('discounts.manage') && (
            <Link to={`/store/${storeId}/discounts?new=1`} className={HERO_BTN}>
              <Percent size={12} aria-hidden /> Create discount
            </Link>
          )}
          {storefrontUrl && (
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={HERO_BTN}
            >
              View store <ExternalLink size={12} />
            </a>
          )}
          <Button size="sm" className="h-9! rounded-lg! text-[12.5px]!" icon={<Plus size={12} />} onClick={() => navigate(`/store/${storeId}/products/add`)}>
            Add product
          </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardHeroSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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

// ── Main ──────────────────────────────────────────────────────────────────────
export default function StoreDashboard() {
  const navigate = useNavigate();
  const { store, storeId, loading } = useStoreWorkspace();
  const { metrics, loading: metricsLoading, error: metricsError, refetch: refetchMetrics } = useStoreDashboardMetrics(storeId);
  const testimonialPrompt = useTestimonialPrompt();
  // Asked for as soon as the page opens, not after the rest of the dashboard has loaded.
  const visitors = useLiveVisitors(storeId, can('analytics.view'));
  const staff = isStaffSession();

  const usageWarning = getUsageWarning(metrics?.entitlements ?? null);
  const wallet = metrics?.primaryWallet;
  const showBalanceBanner = !!wallet && (wallet.availableBalance > 0 || wallet.pendingBalance > 0);
  const currency = store?.baseCurrency;

  const setupCards = !staff && metrics && (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start empty:hidden [&>*]:min-w-0 lg:[&>*]:flex-1">
          <ErrorBoundary section="Setup guide" sectionClassName=""><SetupGuideCard storeId={storeId} totalProducts={metrics.totalProducts} store={store} /></ErrorBoundary>
          <ErrorBoundary section="Get traffic" sectionClassName=""><TrafficSetupCard storeId={storeId} /></ErrorBoundary>
        </div>
  );

  return (
    <div>
      <StorePageHeader
        title="Dashboard"
        subtitle="Monitor and manage your store."
      />

      {loading || metricsLoading ? <DashSkeleton /> : (
        <div className="px-4 lg:px-7 py-6 max-lg:pt-1 flex flex-col gap-6 max-lg:gap-4 max-w-[1440px] mx-auto">

          <DashboardHero
            store={store}
            storeId={storeId}
            pill={!staff && <TrialBillingPill />}
            visitors={visitors}
            extra={<>
              {!staff && (
                <Link to={`/store/${storeId}/online-store/offline-catalog`} title="Offline catalog: save your whole store on any device and open it without internet" aria-label="Offline catalog"
                  className={HERO_ICON}>
                  <WifiOff size={17} aria-hidden />
                </Link>
              )}
            </>}
          />

          {/* Business verification: deadline / limits / Solvexo's request, or a soft "get the badge" prompt. Owner only. */}
          {!staff && <ErrorBoundary section="Business verification" sectionClassName=""><DashboardVerificationBanner storeId={storeId} /></ErrorBoundary>}

          {!staff && <NoShippingZoneBanner storeId={storeId} sellsPhysical={(store?.productTypes ?? []).includes('physical_products')} />}

          {/* One-time nudge on first dashboard landing — see useTestimonialPrompt's own doc comment. */}
          {testimonialPrompt.show && !staff && (
            <TestimonialPromptCard storeName={store?.name} onRemember={testimonialPrompt.remember} onClose={testimonialPrompt.dismiss} />
          )}


          {metricsError && <CardError what="Your store numbers" onRetry={refetchMetrics} />}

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

          {metrics && (
            <>
              {metrics.orderCount === 0 && setupCards}
              <NeedsAttentionCard
                storeId={storeId} lowStockCount={metrics.lowStockCount} pendingOrdersCount={metrics.pendingOrdersCount} unpaidDeliveredCount={metrics.unpaidDeliveredCount}
                openReturnsCount={metrics.openReturnsCount} openDisputeCount={metrics.openDisputeCount}
                highRiskOrderCount={metrics.highRiskOrderCount} awaitingCaptureCount={metrics.awaitingCaptureCount}
              />
              {can('analytics.view') && <ErrorBoundary section="Store performance" sectionClassName=""><PerformancePanel key={storeId} storeId={storeId} currency={currency} activeProducts={metrics.totalProducts} /></ErrorBoundary>}
              {can('bookings.view') && <ErrorBoundary section="Today’s appointments" sectionClassName=""><TodayAppointmentsCard storeId={storeId} limit={5} /></ErrorBoundary>}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start empty:hidden [&>*]:min-w-0 lg:[&>*]:flex-1">
                {can('orders.view') && <ErrorBoundary section="Recent orders" sectionClassName=""><RecentOrdersCard storeId={storeId} currency={currency} /></ErrorBoundary>}
                {can('inventory.view') && <ErrorBoundary section="Top products" sectionClassName=""><TopProductsCard storeId={storeId} currency={currency} /></ErrorBoundary>}
              </div>
              {showBalanceBanner && wallet && <ErrorBoundary section="Your balance" sectionClassName=""><AvailableBalanceBanner wallet={wallet} storeId={storeId} /></ErrorBoundary>}
              {metrics.orderCount !== 0 && setupCards}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start empty:hidden [&>*]:min-w-0 lg:[&>*]:flex-1">
                {can('analytics.view') && <ErrorBoundary section="Traffic sources" sectionClassName=""><TrafficSourcesCard storeId={storeId} range="30d" /></ErrorBoundary>}
                {can('orders.view') && <ErrorBoundary section="Cash on delivery" sectionClassName=""><CodProtectionCard storeId={storeId} range="30d" /></ErrorBoundary>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
