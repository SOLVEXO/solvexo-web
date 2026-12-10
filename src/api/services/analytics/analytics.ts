import client from '../../client';
import { ENDPOINTS } from '../../endpoints';
import type { AnalyticsRangePreset } from '@/components/comman/analytics/analyticsFilters';

// ── Query params ────────────────────────────────────────────────────────────────
// Mirrors `src/api/services/adminAnalytics.ts` — same shape. `storeId` is
// optional: pass it to scope to one store, omit it for the cross-store view
// (aggregates across every store the seller owns) — the backend now supports
// both from the exact same endpoint.

export interface SellerAnalyticsParams {
  storeId?: string;
  range?: AnalyticsRangePreset;
  from?: string;
  to?: string;
  compareToPreviousPeriod?: boolean;
  // Index signature so these param objects can be passed straight into `qs()`'s
  // `Record<string, unknown>` param — plain `interface`s (unlike inline object-literal
  // types) don't get one implicitly.
  [key: string]: unknown;
}

export interface SellerTopProductsParams extends SellerAnalyticsParams {
  limit?: number;
  sort?: 'revenue' | 'units_sold';
}

export interface SellerProductPerformanceParams extends SellerAnalyticsParams {
  page?: number;
  limit?: number;
}

export type SellerExportSection = 'revenue' | 'orders' | 'products' | 'customers'
  | 'sales-summary' | 'sales-by-variant' | 'sales-by-discount' | 'sales-by-channel' | 'cohorts' | 'inventory-abc';

export interface SellerExportParams extends SellerAnalyticsParams {
  format: 'pdf' | 'csv';
  section?: SellerExportSection;
}

// ── Shared response shapes ──────────────────────────────────────────────────────

export interface AnalyticsPeriod { from: string; to: string }
export interface Pagination { page: number; limit: number; total: number; totalPages: number }

interface ApiResponse<T> { success: boolean; message?: string; data: T }

// ── A. Overview ──────────────────────────────────────────────────────────────────

export type RepeatBuyerTrend = 'improving' | 'declining' | 'flat';

export interface SellerOverviewPreviousPeriod {
  period: AnalyticsPeriod;
  grossRevenue: number;
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  repeatBuyerPercent: number;
  totalRefunds: number;
  cancelledOrders: number;
}

export interface SellerOverviewData {
  period: AnalyticsPeriod;
  /** Shopify "Total sales" = net sales + shipping + taxes. Single-store overview only. */
  totalSales?: number;
  totalSalesChangePercent?: number | null;
  shipping?: number;
  taxes?: number;
  grossRevenue: number;
  totalRevenue: number;
  totalRevenueChangePercent: number | null;
  totalOrders: number;
  totalOrdersChange: number;
  avgOrderValue: number;
  avgOrderValueChangePercent: number | null;
  repeatBuyerPercent: number;
  repeatBuyerTrend: RepeatBuyerTrend;
  totalRefunds: number;
  refundRatePercent: number;
  cancelledOrders: number;
  newCustomersCount: number;
  returningCustomersCount: number;
  previousPeriod?: SellerOverviewPreviousPeriod;
  /** Only present on the cross-store "my" overview — how many stores the totals were aggregated across. */
  storeCount?: number;
  /** The scope's single currency (every figure above is denominated in it), or
   *  `null` when a cross-store scope spans stores with different
   *  `baseCurrency` values — in that case these totals are a blended sum
   *  across incompatible currencies and must not be labeled with any one
   *  currency's symbol. */
  currency: string | null;
}

// ── B. Revenue over time ─────────────────────────────────────────────────────────

export type AnalyticsGranularity = 'day' | 'week' | 'month';

export interface RevenuePoint { date: string; grossRevenue: number; netRevenue: number }
export interface SellerRevenueOverTimeData { granularity: AnalyticsGranularity; currency: string | null; series: RevenuePoint[] }

// ── C. Orders over time ──────────────────────────────────────────────────────────

export interface OrdersOverTimePoint { date: string; orderCount: number; cancelledOrdersCount: number; refundedOrdersCount: number }
export interface SellerOrdersOverTimeData { granularity: AnalyticsGranularity; series: OrdersOverTimePoint[] }

// ── D. Traffic sources ───────────────────────────────────────────────────────────

export type AttributionSource = 'direct' | 'search' | 'social' | 'email' | 'paid' | 'referral' | 'unknown';
export interface TrafficSourceRow { source: AttributionSource; count: number; revenue: number; percent: number }
export interface SellerTrafficSourcesData { total: number; breakdown: TrafficSourceRow[] }

// ── D2. Online store sessions + conversion (Shopify: Sessions, Conversion rate, funnel) ─────────────────

export interface SessionBreakdownRow { sessions: number; conversionRate: number }

export interface SellerSessionsData {
  granularity: 'day' | 'week' | 'month';
  /** First recorded visit — sessions exist from this date forward only (no backfill). Null = none yet. */
  trackingSince: string | null;
  sessions: number;
  sessionsChangePercent: number | null;
  visitors: number;
  returningVisitorRate: number;
  pageViews: number;
  pagesPerSession: number;
  bounceRate: number;
  conversionRate: number;
  /** Percentage points vs the previous period. */
  conversionRateChange: number;
  funnel: {
    sessions: number;
    addedToCart: number; addedToCartRate: number;
    reachedCheckout: number; reachedCheckoutRate: number;
    converted: number; conversionRate: number;
  };
  series: { date: string; sessions: number; conversionRate: number }[];
  byDevice: (SessionBreakdownRow & { deviceType: string })[];
  byCountry: (SessionBreakdownRow & { country: string | null })[];
  byTrafficSource: (SessionBreakdownRow & { source: string })[];
  byReferrer: (SessionBreakdownRow & { referrer: string })[];
  byLandingPage: (SessionBreakdownRow & { path: string })[];
}

export function apiSellerAnalyticsSessions(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerSessionsData>>(`${ENDPOINTS.ANALYTICS.SELLER.SESSIONS}${qs(params)}`);
}

export interface SellerLiveViewData {
  asOf: string;
  currency: string;
  visitorsNow: number;
  activeCarts: number;
  checkingOut: number;
  purchasedNow: number;
  topPages: { path: string; visitors: number }[];
  countries: { country: string | null; visitors: number }[];
  devices: { deviceType: string; visitors: number }[];
  today: { sessions: number; conversionRate: number; orders: number; sales: number };
}

export function apiSellerAnalyticsLive(storeId: string) {
  return client.get<never, ApiResponse<SellerLiveViewData>>(`${ENDPOINTS.ANALYTICS.SELLER.LIVE}${qs({ storeId })}`);
}

// ── D3. Report library (Shopify Analytics > Reports) — store currency, store time zone ──────────────

export interface SalesMoneyTotals {
  orders: number;
  grossSales: number;
  discounts: number;
  returns: number;
  netSales: number;
  shipping: number;
  taxes: number;
  totalSales: number;
}

export interface SellerSalesSummaryData {
  currency: string;
  granularity: 'day' | 'week' | 'month';
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };
  totals: SalesMoneyTotals;
  previous: SalesMoneyTotals;
  changePercent: Record<keyof SalesMoneyTotals, number | null>;
  series: (SalesMoneyTotals & { date: string })[];
  note?: string;
}

export function apiSellerReportSalesSummary(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerSalesSummaryData>>(`${ENDPOINTS.ANALYTICS.SELLER.REPORT_SALES_SUMMARY}${qs(params)}`);
}

export interface VariantSalesRow {
  productId: string; variantId: string | null; name: string; sku: string | null; variantTitle: string | null;
  orders: number; units: number; grossSales: number; discounts: number; returns: number; netSales: number;
}
export interface DiscountSalesRow { type: 'code' | 'automatic' | 'campaign' | 'quantity_offer'; id: string | null; customers?: number; newCustomers?: number; name: string; orders: number; discountAmount: number; grossSales: number; netSales: number }
export interface ChannelSalesRow extends SalesMoneyTotals { channel: string; label: string }

export type SalesByDimension = 'variant' | 'discount' | 'channel';
export interface SellerSalesByData<R> { currency: string; dimension: SalesByDimension; rows: R[] }

export function apiSellerReportSalesBy<R>(params: SellerAnalyticsParams & { dimension: SalesByDimension }) {
  return client.get<never, ApiResponse<SellerSalesByData<R>>>(`${ENDPOINTS.ANALYTICS.SELLER.REPORT_SALES_BY}${qs(params)}`);
}

export interface SellerCohortsData {
  months: number;
  cohorts: { month: string; customers: number; retention: number[] }[];
}

export function apiSellerReportCohorts(params: { storeId: string; months?: number }) {
  return client.get<never, ApiResponse<SellerCohortsData>>(`${ENDPOINTS.ANALYTICS.SELLER.REPORT_COHORTS}${qs(params)}`);
}

export interface InventoryAbcRow {
  productId: string; variantId: string; name: string; variantTitle: string | null; sku: string | null;
  revenue90: number; unitsSold90: number; available: number | null; daysOfInventory: number | null; grade: 'A' | 'B' | 'C';
}
export interface SellerInventoryAbcData {
  currency: string;
  summary: Record<'A' | 'B' | 'C', { variants: number; revenue: number; revenueShare: number }>;
  rows: InventoryAbcRow[];
}

export function apiSellerReportInventoryAbc(params: { storeId: string }) {
  return client.get<never, ApiResponse<SellerInventoryAbcData>>(`${ENDPOINTS.ANALYTICS.SELLER.REPORT_INVENTORY_ABC}${qs(params)}`);
}

// ── E. Top products ───────────────────────────────────────────────────────────────

export interface TopProductRow { productId: string; name: string; orderCount: number; unitsSold: number; revenue: number }

// ── F. Customer analytics ────────────────────────────────────────────────────────

export interface NewVsReturningPoint { date: string; newCustomers: number; returningCustomers: number }
export interface TopCustomerRow { userId: string; name: string; email: string; totalOrders: number; lifetimeValue: number }
export interface GeoBreakdownRow { state: string; orders: number; revenue: number }
export interface CountryBreakdownRow { country: string; orders: number; revenue: number }

export interface SellerCustomerAnalyticsData {
  granularity: AnalyticsGranularity;
  newVsReturning: NewVsReturningPoint[];
  averageLifetimeValue: number;
  topCustomersByLtv: TopCustomerRow[];
  geographicBreakdown: GeoBreakdownRow[];
  countryBreakdown: CountryBreakdownRow[];
}

// ── F2. Product performance ──────────────────────────────────────────────────────

export interface ProductPerformanceRow {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
  refundRatePercent: number;
  currentStock: number;
  isLowPerformer: boolean;
}

export interface SellerProductPerformanceData {
  pagination: Pagination;
  products: ProductPerformanceRow[];
}

// ── F3. Inventory insights ────────────────────────────────────────────────────────

export interface InventoryOutOfStockRow { productId: string; name: string; unitsSoldLast30Days: number }
export interface InventoryMovingRow {
  productId: string;
  name: string;
  currentStock: number;
  unitsSoldLast30Days: number;
  sellThroughRatePercent: number;
}
export interface InventoryReorderRow { productId: string; name: string; currentStock: number; estimatedWeeksRemaining: number }

export interface SellerInventoryInsightsData {
  note: string;
  outOfStock: InventoryOutOfStockRow[];
  fastMoving: InventoryMovingRow[];
  slowMoving: InventoryMovingRow[];
  reorderSuggestions: InventoryReorderRow[];
}

// ── F4. Payment methods ───────────────────────────────────────────────────────────

export interface PaymentMethodRow { paymentType: string; label: string; orderCount: number; revenue: number }

// ── F5. Revenue breakdown ────────────────────────────────────────────────────────

export interface SellerRevenueBreakdownData {
  oneTimeOrderRevenue: number;
  totalRevenue: number;
  note: string;
}

// ── Query-string helper (mirrors the convention in services/adminAnalytics.ts) ──

function qs(query: Record<string, unknown> = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : '';
}

// ── Today summary (dashboard header stat row) ─────────────────────────────────────
// Backend only reads storeId (it derives "today" vs "yesterday" itself), so this
// takes a bare storeId rather than the full SellerAnalyticsParams (range is ignored).

export interface SellerTodaySummaryData {
  revenue:              number;
  revenueChangePercent: number;
  ordersCount:          number;
  avgOrderValue:        number;
}

export function apiSellerAnalyticsToday(storeId: string) {
  return client.get<never, ApiResponse<SellerTodaySummaryData>>(`${ENDPOINTS.ANALYTICS.SELLER.TODAY}${qs({ storeId })}`);
}

// ── A. Overview ──────────────────────────────────────────────────────────────────

export function apiSellerAnalyticsOverview(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerOverviewData>>(`${ENDPOINTS.ANALYTICS.SELLER.OVERVIEW}${qs(params)}`);
}

// ── B. Revenue over time ─────────────────────────────────────────────────────────

export function apiSellerAnalyticsRevenueOverTime(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerRevenueOverTimeData>>(`${ENDPOINTS.ANALYTICS.SELLER.REVENUE_OVER_TIME}${qs(params)}`);
}

// ── B2. Sales forecast (real trend+seasonality projection, or an honest
// simple-average fallback when there isn't enough order history yet) ──────

export interface SellerSalesForecastData {
  currency: string;
  method: 'trend_seasonal' | 'simple_average';
  forecastedDailyRevenue: number;
  projectedNext7Days: number;
  projectedNext30Days: number;
}

export function apiSellerAnalyticsSalesForecast(params: { storeId?: string | null }) {
  return client.get<never, ApiResponse<SellerSalesForecastData>>(`${ENDPOINTS.ANALYTICS.SELLER.SALES_FORECAST}${qs(params)}`);
}

// ── B3. Weekday performance (slow/busy day detection, for Marketing/Discounts) ─────

export interface SellerWeekdayPerformanceData {
  slowestDay: string;
  slowestDayBelowAveragePercent: number;
  busiestDay: string;
}

export function apiSellerAnalyticsWeekdayPerformance(params: { storeId?: string | null }) {
  return client.get<never, ApiResponse<SellerWeekdayPerformanceData | null>>(`${ENDPOINTS.ANALYTICS.SELLER.WEEKDAY_PERFORMANCE}${qs(params)}`);
}

// ── C. Orders over time ──────────────────────────────────────────────────────────

export function apiSellerAnalyticsOrdersOverTime(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerOrdersOverTimeData>>(`${ENDPOINTS.ANALYTICS.SELLER.ORDERS_OVER_TIME}${qs(params)}`);
}

// ── D. Traffic sources ───────────────────────────────────────────────────────────

export function apiSellerAnalyticsTrafficSources(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerTrafficSourcesData>>(`${ENDPOINTS.ANALYTICS.SELLER.TRAFFIC_SOURCES}${qs(params)}`);
}

// ── E. Top products ───────────────────────────────────────────────────────────────

export function apiSellerAnalyticsTopProducts(params: SellerTopProductsParams) {
  return client.get<never, ApiResponse<TopProductRow[]>>(`${ENDPOINTS.ANALYTICS.SELLER.TOP_PRODUCTS}${qs(params)}`);
}

// ── E2. Trending products (real week-over-week growth, independent of the
// filter bar's date range) ──────────────────────────────────────────────────

export interface TrendingProductRow {
  productId: string;
  name: string;
  unitsSoldLast7Days: number;
  unitsSoldPrior7Days: number;
  /** null = no prior-week sales to compare against (a new/rarely-sold product suddenly moving). */
  growthPercent: number | null;
}

export function apiSellerAnalyticsTrendingProducts(params: { storeId?: string | null }) {
  return client.get<never, ApiResponse<TrendingProductRow[]>>(`${ENDPOINTS.ANALYTICS.SELLER.TRENDING_PRODUCTS}${qs(params)}`);
}

// ── F. Customer analytics ────────────────────────────────────────────────────────

export function apiSellerAnalyticsCustomers(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerCustomerAnalyticsData>>(`${ENDPOINTS.ANALYTICS.SELLER.CUSTOMERS}${qs(params)}`);
}

// ── F2. Product performance ──────────────────────────────────────────────────────

export function apiSellerAnalyticsProductPerformance(params: SellerProductPerformanceParams) {
  return client.get<never, ApiResponse<SellerProductPerformanceData>>(`${ENDPOINTS.ANALYTICS.SELLER.PRODUCTS_PERFORMANCE}${qs(params)}`);
}

// ── F3. Inventory insights ────────────────────────────────────────────────────────

export function apiSellerAnalyticsInventoryInsights(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerInventoryInsightsData>>(`${ENDPOINTS.ANALYTICS.SELLER.INVENTORY_INSIGHTS}${qs(params)}`);
}

// ── F4. Payment methods ───────────────────────────────────────────────────────────

export function apiSellerAnalyticsPaymentMethods(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<PaymentMethodRow[]>>(`${ENDPOINTS.ANALYTICS.SELLER.PAYMENT_METHODS}${qs(params)}`);
}

// ── F5. Revenue breakdown ────────────────────────────────────────────────────────

export function apiSellerAnalyticsRevenueBreakdown(params: SellerAnalyticsParams) {
  return client.get<never, ApiResponse<SellerRevenueBreakdownData>>(`${ENDPOINTS.ANALYTICS.SELLER.REVENUE_BREAKDOWN}${qs(params)}`);
}

// ── G. Export ────────────────────────────────────────────────────────────────────

/** GET /api/seller/analytics/export — downloads a PDF or CSV report and triggers the browser save dialog. */
export async function apiSellerAnalyticsExport(params: SellerExportParams) {
  const blob = await client.get<never, Blob>(`${ENDPOINTS.ANALYTICS.SELLER.EXPORT}${qs(params)}`, { responseType: 'blob' } as never);
  const filename = params.format === 'pdf'
    ? 'seller-analytics-report.pdf'
    : `seller-analytics-${params.section ?? 'revenue'}.csv`;

  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(objUrl);
}

// ── Saved Reports (real "Reports" permission — a named, re-runnable filter
// configuration, not a separate report-execution engine) ────────────────────

export interface SavedReport {
  _id: string;
  storeId: string;
  name: string;
  config: SellerExportParams;
  /** Emailed to the store owner: weekly = every Monday, monthly = the 1st. */
  schedule?: SavedReportSchedule;
  createdAt: string;
}

export type SavedReportSchedule = 'none' | 'weekly' | 'monthly';

export function apiListSavedReports(storeId: string) {
  return client.get<never, ApiResponse<SavedReport[]>>(`${ENDPOINTS.ANALYTICS.SELLER.SAVED_REPORTS}${qs({ storeId })}`);
}

export function apiCreateSavedReport(storeId: string, name: string, config: SellerExportParams, schedule: SavedReportSchedule = 'none') {
  return client.post<never, ApiResponse<SavedReport>>(`${ENDPOINTS.ANALYTICS.SELLER.SAVED_REPORTS}${qs({ storeId })}`, { name, config, schedule });
}

export function apiUpdateSavedReportSchedule(storeId: string, reportId: string, schedule: SavedReportSchedule) {
  return client.patch<never, ApiResponse<SavedReport>>(`${ENDPOINTS.ANALYTICS.SELLER.DELETE_SAVED_REPORT(reportId)}/schedule${qs({ storeId })}`, { schedule });
}

export function apiDeleteSavedReport(storeId: string, reportId: string) {
  return client.delete<never, ApiResponse<null>>(`${ENDPOINTS.ANALYTICS.SELLER.DELETE_SAVED_REPORT(reportId)}${qs({ storeId })}`);
}
