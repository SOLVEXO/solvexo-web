import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({
  overview: vi.fn(), sessions: vi.fn(), revenue: vi.fn(), orders: vi.fn(), getLayout: vi.fn(), saveLayout: vi.fn(),
}));
vi.mock('@/api/services/analytics/analytics', () => ({
  apiSellerAnalyticsOverview: api.overview, apiSellerAnalyticsSessions: api.sessions,
  apiSellerAnalyticsRevenueOverTime: api.revenue, apiSellerAnalyticsOrdersOverTime: api.orders,
}));
vi.mock('@/api/services/dashboardLayout', () => ({ apiGetDashboardLayout: api.getLayout, apiSaveDashboardLayout: api.saveLayout }));
vi.mock('@/hooks/auth/useCan', () => ({ can: () => true }));
vi.mock('@/components/comman/charts', () => ({ AreaChart: ({ title }: { title: string }) => <div>chart: {title}</div> }));

import { PerformancePanel } from './PerformancePanel';

const overview = {
  totalRevenue: 500, totalRevenueChangePercent: 10, totalOrders: 3, totalOrdersChange: 1, avgOrderValue: 166, avgOrderValueChangePercent: null,
  newCustomersCount: 2, returningCustomersCount: 0, repeatBuyerPercent: 0, refundRatePercent: 0,
};
const sessions = { trackingSince: '2026-01-01', sessions: 59, sessionsChangePercent: null, visitors: 40, pageViews: 90, conversionRate: 5.1, conversionRateChange: 0, series: [], granularity: 'day' };

const setup = (layout: unknown = null) => {
  api.overview.mockResolvedValue({ data: overview });
  api.sessions.mockResolvedValue({ data: sessions });
  api.revenue.mockResolvedValue({ data: { series: [] } });
  api.getLayout.mockResolvedValue({ data: { layout } });
  api.saveLayout.mockResolvedValue({ data: { layout: null } });
  render(<PerformancePanel storeId="s1" currency="USD" activeProducts={10} />);
};

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('PerformancePanel', () => {
  it('shows the four standard numbers and ignores an old drag-and-drop layout', async () => {
    setup({ preset: null, columns: 3, widgets: [{ id: 'metric.refund_rate_30d' }] });
    for (const label of ['Sales', 'Orders', 'Sessions', 'Conversion rate']) expect(await screen.findByText(label)).toBeTruthy();
    expect(screen.queryByText('Refund rate')).toBeNull();
    expect(screen.getByText('chart: Sales over time')).toBeTruthy();
  });

  it('Today asks for the single day and hides the chart', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Today' }));
    await waitFor(() => expect(api.overview).toHaveBeenLastCalledWith(expect.objectContaining({ range: 'custom' })));
    const params = api.overview.mock.calls.at(-1)![0];
    expect(params.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(params.to).toBe(params.from);
    expect(screen.queryByText(/^chart:/)).toBeNull();
  });

  it('saves four chosen numbers', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Change numbers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sessions', pressed: true }));
    fireEvent.click(screen.getByRole('button', { name: 'Visitors', pressed: false }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.saveLayout).toHaveBeenCalled());
    const [, layout] = api.saveLayout.mock.calls[0];
    expect(layout.preset).toBe('home_metrics');
    expect(layout.widgets.map((w: { id: string }) => w.id)).toEqual(['metric.revenue_30d', 'metric.orders_30d', 'metric.conversion_rate', 'metric.visitors']);
  });
});
