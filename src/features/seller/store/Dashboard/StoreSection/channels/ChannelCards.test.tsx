import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { TrackingPixelSettings } from '@/api/services/trackingPixels';
import type { SeoIntegrationRow } from '@/api/services/seo/seller/integrations.service';

const api = vi.hoisted(() => ({ pixels: vi.fn(), integrations: vi.fn() }));
vi.mock('@/api/services/trackingPixels', () => ({ apiGetTrackingPixelSettings: api.pixels }));
vi.mock('@/api/services/seo/seller/integrations.service', () => ({ apiListSeoIntegrations: api.integrations }));

import { ChannelCards } from './ChannelCards';
import { buildChannels, channelStatus } from './channelFacts';

const noPixels: TrackingPixelSettings = { facebookPixelId: null, googleAnalyticsId: null, googleAdsId: null, googleAdsConversionLabel: null, tiktokPixelId: null };
const gsc = (status: string, scope: 'store' | 'platform' = 'store') => ({ provider: 'gsc', status, scope }) as SeoIntegrationRow;
const row = (id: 'google' | 'meta' | 'tiktok', rowId: string, ch = buildChannels({ feedOn: false, pixels: noPixels, integrations: [] })) =>
  ch.find(c => c.id === id)!.rows.find(r => r.id === rowId)!;

describe('buildChannels', () => {
  it('a new store has nothing set up', () => {
    const ch = buildChannels({ feedOn: false, pixels: noPixels, integrations: [] });
    expect(ch.flatMap(c => c.rows).every(r => r.state === 'todo')).toBe(true);
    expect(ch.map(channelStatus).map(s => s.label)).toEqual(['Not set up', 'Not set up', 'Not set up']);
  });

  it('reads each fact from the right place', () => {
    const ch = buildChannels({ feedOn: true, pixels: { ...noPixels, facebookPixelId: '123', googleAnalyticsId: 'G-1' }, integrations: [gsc('connected')] });
    expect(row('google', 'feed', ch).state).toBe('done');
    expect(row('google', 'gsc', ch).state).toBe('done');
    expect(row('google', 'ga4', ch).state).toBe('done');
    expect(row('google', 'ads', ch).state).toBe('todo');
    expect(row('meta', 'pixel', ch).state).toBe('done');
    expect(row('tiktok', 'pixel', ch).state).toBe('todo');
  });

  it('only a connected STORE Search Console counts (not an error, not the platform one)', () => {
    expect(row('google', 'gsc', buildChannels({ feedOn: false, pixels: noPixels, integrations: [gsc('error')] })).state).toBe('todo');
    expect(row('google', 'gsc', buildChannels({ feedOn: false, pixels: noPixels, integrations: [gsc('connected', 'platform')] })).state).toBe('todo');
  });

  it('a blank or spaces-only id is not set up', () => {
    expect(row('meta', 'pixel', buildChannels({ feedOn: false, pixels: { ...noPixels, facebookPixelId: '   ' }, integrations: [] })).state).toBe('todo');
  });

  it('what could not be read is "unknown", never "not set up"', () => {
    const ch = buildChannels({ feedOn: null, pixels: null, integrations: null });
    expect(ch.flatMap(c => c.rows).every(r => r.state === 'unknown')).toBe(true);
    expect(channelStatus(ch[0]).label).toBe("Can't check");
  });

  it('a plan without Search Console says so and does not count that step', () => {
    const ch = buildChannels({ feedOn: true, pixels: { ...noPixels, googleAnalyticsId: 'G-1', googleAdsId: 'AW-1' }, integrations: null, searchConsoleLocked: true });
    expect(row('google', 'gsc', ch)).toMatchObject({ state: 'locked', cta: 'See plans', path: 'plan-billing' });
    expect(channelStatus(ch[0])).toEqual({ label: 'Ready', color: 'green' });
  });

  it('never says "Ready" while a step could not be read', () => {
    const ch = buildChannels({ feedOn: true, pixels: { ...noPixels, googleAnalyticsId: 'G-1', googleAdsId: 'AW-1' }, integrations: null });
    expect(channelStatus(ch[0])).toEqual({ label: '3 of 4 set up', color: 'yellow' });
  });

  it('partly set up shows the real count', () => {
    const ch = buildChannels({ feedOn: true, pixels: noPixels, integrations: [] });
    expect(channelStatus(ch[0])).toEqual({ label: '1 of 4 set up', color: 'yellow' });
    expect(channelStatus(ch[1])).toEqual({ label: '1 of 2 set up', color: 'yellow' });
  });

  it('TikTok has its own feed row that follows the same switch as the other feeds', () => {
    expect(row('tiktok', 'feed', buildChannels({ feedOn: true, pixels: noPixels, integrations: [] })).state).toBe('done');
    expect(row('tiktok', 'feed').state).toBe('todo');
  });
});

function Where() { const l = useLocation(); return <div data-testid="where">{l.pathname}</div>; }
const view = (onOpenFeed = vi.fn()) => render(
  <MemoryRouter initialEntries={['/store/s1/sales-channels']}>
    <Routes><Route path="/store/:storeId/*" element={<><ChannelCards storeId="s1" feedOn={false} onOpenFeed={onOpenFeed} /><Where /></>} /></Routes>
  </MemoryRouter>,
);

describe('ChannelCards', () => {
  afterEach(() => { cleanup(); api.pixels.mockReset(); api.integrations.mockReset(); });

  it('shows the three channels and opens the right page', async () => {
    api.pixels.mockResolvedValue({ data: noPixels });
    api.integrations.mockResolvedValue({ data: [] });
    view();
    expect(await screen.findByText('Facebook & Instagram')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add pixel' })[0]);
    expect(screen.getByTestId('where')).toHaveTextContent('/store/s1/marketing/pixels');
  });

  it('the feed button scrolls on this page instead of leaving it', async () => {
    api.pixels.mockResolvedValue({ data: noPixels });
    api.integrations.mockResolvedValue({ data: [] });
    const open = vi.fn();
    view(open);
    await screen.findByText('Google');
    fireEvent.click(screen.getAllByRole('button', { name: 'Show feed address' })[0]);
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('where')).toHaveTextContent('/store/s1/sales-channels');
  });

  it('a role that cannot read pixels still sees the card, with "Open" instead of a guess', async () => {
    api.pixels.mockRejectedValue(new Error('403'));
    api.integrations.mockResolvedValue({ data: [] });
    view();
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Open' }).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/can't check/i).length).toBeGreaterThan(0);
  });
});
