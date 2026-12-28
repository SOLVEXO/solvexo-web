/**
 * The numbers a seller can show at the top of the Store Dashboard (four at a time, like Shopify Home). The choice is
 * saved through the dashboard-layouts API, which validates the same ids (`solvexo-api/src/dashboard-layouts/
 * dashboard-widgets.const.ts`): keep the ids in step.
 */
export type HomeMetricId =
  | 'revenue_30d' | 'orders_30d' | 'sessions' | 'conversion_rate' | 'avg_order_value_30d' | 'visitors'
  | 'page_views' | 'customers_30d' | 'repeat_buyer_rate_30d' | 'refund_rate_30d' | 'active_products';

export const HOME_METRICS: { id: HomeMetricId; label: string; perm: string }[] = [
  { id: 'revenue_30d', label: 'Sales', perm: 'analytics.view' },
  { id: 'orders_30d', label: 'Orders', perm: 'analytics.view' },
  { id: 'sessions', label: 'Sessions', perm: 'analytics.view' },
  { id: 'conversion_rate', label: 'Conversion rate', perm: 'analytics.view' },
  { id: 'avg_order_value_30d', label: 'Average order value', perm: 'analytics.view' },
  { id: 'visitors', label: 'Visitors', perm: 'analytics.view' },
  { id: 'page_views', label: 'Page views', perm: 'analytics.view' },
  { id: 'customers_30d', label: 'Customers', perm: 'analytics.view' },
  { id: 'repeat_buyer_rate_30d', label: 'Repeat buyer rate', perm: 'analytics.view' },
  { id: 'refund_rate_30d', label: 'Refund rate', perm: 'analytics.view' },
  { id: 'active_products', label: 'Active products', perm: 'inventory.view' },
];

export const METRIC_SLOTS = 4;
export const DEFAULT_HOME_METRICS: HomeMetricId[] = ['revenue_30d', 'orders_30d', 'sessions', 'conversion_rate'];
/** Marks a saved layout as a choice of numbers, so layouts saved by the older drag-and-drop dashboard are ignored. */
export const HOME_METRICS_PRESET = 'home_metrics';
