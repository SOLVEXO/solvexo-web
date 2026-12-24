import type { SizeChart } from '@/api/services/product';

/** True when the seller saved a chart that can be shown (at least one column and one row). */
export function hasSizeChart(chart: SizeChart | null | undefined): chart is SizeChart {
  return !!chart && Array.isArray(chart.columns) && chart.columns.length > 0 && Array.isArray(chart.rows) && chart.rows.length > 0;
}
