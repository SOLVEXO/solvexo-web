import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PublishingCard } from './PublishingCard';

const api = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock('@/api/services/salesChannels', () => ({
  FEED_CHANNELS: ['google', 'meta', 'tiktok'],
  CHANNEL_LABELS: { google: 'Google', meta: 'Facebook & Instagram', tiktok: 'TikTok' },
  apiGetProductPublishing: api.get,
  apiSetProductPublishing: api.set,
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ success: () => {}, error: () => {} }) }));

afterEach(cleanup);

describe('PublishingCard', () => {
  it('shows the saved channels and saves a switch at once', async () => {
    api.get.mockResolvedValue({ physical: true, channels: { google: true, meta: false, tiktok: true } });
    api.set.mockResolvedValue({ matched: 1 });
    render(<PublishingCard storeId="s1" productId="p1" canEdit />);
    const google = await screen.findByRole('switch', { name: 'Publish to Google' });
    expect(google.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('switch', { name: 'Publish to Facebook & Instagram' }).getAttribute('aria-checked')).toBe('false');
    fireEvent.click(google);
    await waitFor(() => expect(google.getAttribute('aria-checked')).toBe('false'));
    expect(api.set).toHaveBeenCalledWith('s1', ['p1'], ['google'], false);
  });
  it('a role without edit rights cannot change it', async () => {
    api.get.mockResolvedValue({ physical: true, channels: { google: true, meta: true, tiktok: true } });
    render(<PublishingCard storeId="s1" productId="p2" canEdit={false} />);
    expect((await screen.findByRole('switch', { name: 'Publish to TikTok' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
