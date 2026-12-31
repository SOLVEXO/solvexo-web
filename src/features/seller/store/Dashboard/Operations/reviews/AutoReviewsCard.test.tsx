import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutoReviewsCard } from './AutoReviewsCard';

const api = vi.hoisted(() => ({ apiGetAutoReviews: vi.fn(), apiSaveAutoReviews: vi.fn(), apiListReviewRequests: vi.fn() }));
vi.mock('@/api/services/autoReviews', () => api);
vi.mock('@/components/layouts/StoreLayout', () => ({ useStoreWorkspace: () => ({ storeId: 's1' }) }));

const state = (enabled: boolean) => ({
  data: {
    settings: { enabled, delayDays: 3, shippedDays: 10, reminder: true, reminderDays: 5, email: true, whatsapp: true, sms: true, autoPublishVerified: false },
    channels: { whatsappConnected: false, whatsappReady: false, smsReady: false },
    link: { linkOn: true, pagePublished: true },
  },
});
const renderCard = () => render(<MemoryRouter><AutoReviewsCard /></MemoryRouter>);

beforeEach(() => {
  api.apiGetAutoReviews.mockResolvedValue(state(false));
  api.apiSaveAutoReviews.mockResolvedValue(state(true));
  api.apiListReviewRequests.mockResolvedValue({ data: { items: [], total: 0, page: 1, limit: 20, stats: { sent: 0, reviewed: 0, waiting: 0, failed: 0 } } });
});
afterEach(cleanup);

describe('AutoReviewsCard', () => {
  it('one switch turns it on and then shows the choices', async () => {
    renderCard();
    fireEvent.click(await screen.findByRole('switch', { name: 'Ask for reviews automatically' }));
    await waitFor(() => expect(api.apiSaveAutoReviews).toHaveBeenCalledWith('s1', { enabled: true }));
    expect(await screen.findByText('Ask after delivery')).toBeTruthy();
    expect(screen.getByText('Connect WhatsApp')).toBeTruthy();
    expect(screen.getByText('Set up SMS')).toBeTruthy();
  });

  it('shows a load error with a way to try again', async () => {
    let calls = 0;
    api.apiGetAutoReviews.mockImplementation(() => { calls += 1; return calls === 1 ? Promise.reject(new Error('No network')) : Promise.resolve(state(false)); });
    renderCard();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('switch', { name: 'Ask for reviews automatically' })).toBeTruthy();
  });
});
