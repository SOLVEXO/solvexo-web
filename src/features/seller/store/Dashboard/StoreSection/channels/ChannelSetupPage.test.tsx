import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ChannelSetupPage from './ChannelSetupPage';

const api = vi.hoisted(() => ({ feed: vi.fn(), pixels: vi.fn(), save: vi.fn() }));
vi.mock('@/api/client', () => ({ default: { get: api.feed } }));
vi.mock('@/api/services/trackingPixels', () => ({ apiGetTrackingPixelSettings: api.pixels, apiUpdateTrackingPixelSettings: api.save }));
vi.mock('@/api/services/seo/seller/integrations.service', () => ({ apiListSeoIntegrations: () => Promise.resolve({ data: [] }) }));
vi.mock('@/components/layouts/StoreLayout', () => ({
  useStoreWorkspace: () => ({ storeId: 's1', entitlements: null }),
  StorePageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ success: () => {}, error: () => {} }) }));
vi.mock('@/hooks/auth/useCan', () => ({ can: () => true }));

afterEach(cleanup);

const open = (channel: string) => render(
  <MemoryRouter initialEntries={[`/sales-channels/${channel}`]}>
    <Routes><Route path="/sales-channels/:channelId" element={<ChannelSetupPage />} /></Routes>
  </MemoryRouter>,
);

describe('ChannelSetupPage', () => {
  it('shows the feed address of the channel and saves its pixel ID', async () => {
    api.feed.mockResolvedValue({ enabled: true, urls: { googleXml: 'https://x/google.xml', metaCsv: 'https://x/meta.csv' } });
    api.pixels.mockResolvedValue({ data: { facebookPixelId: null } });
    api.save.mockResolvedValue({});
    open('meta');
    expect(await screen.findByText('https://x/meta.csv')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Meta pixel ID'), { target: { value: ' 123 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith('s1', { facebookPixelId: '123' }));
  });
  it('an unknown channel says so', async () => {
    api.feed.mockResolvedValue({ enabled: false, urls: {} });
    api.pixels.mockResolvedValue({ data: {} });
    open('amazon');
    expect(screen.getByText('No such channel')).toBeTruthy();
  });
});
