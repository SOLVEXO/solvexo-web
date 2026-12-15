import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const list = vi.fn();
const create = vi.fn();
vi.mock('@/api/services/admin/adminDemoStores', () => ({
  apiListDemoStores: () => list(),
  apiCreateDemoStore: (...a: unknown[]) => create(...a),
}));
const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() };
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

import { DemoStoresTab } from './DemoStoresTab';

const kinds = [{ key: 'skin-clinic', name: 'Skin & aesthetic clinic', description: 'A dermatology and aesthetics clinic.', storeName: 'Noor Skin & Aesthetics' }];
const store = { id: 's1', name: 'Noor Skin & Aesthetics', slug: 'noor-skin-aesthetics', kind: 'skin-clinic', storefrontUrl: 'https://noor-skin-aesthetics.solvexo.store', sellerEmail: 'owner@example.com', createdAt: '2026-12-12T10:00:00Z' };

describe('DemoStoresTab', () => {
  beforeEach(() => { list.mockReset(); create.mockReset(); toast.success.mockReset(); });

  it('lists the kinds that can be built and the demo stores already built', async () => {
    list.mockResolvedValue({ kinds, assetsBaseUrl: 'https://www.solvexo.store', stores: [store] });
    render(<DemoStoresTab />);
    expect((await screen.findAllByText('Skin & aesthetic clinic')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Noor Skin & Aesthetics').length).toBeGreaterThan(0);
    expect(screen.getAllByText('owner@example.com').length).toBeGreaterThan(0);
    const link = screen.getAllByText('noor-skin-aesthetics')[0].closest('a');
    expect(link?.getAttribute('href')).toBe('https://noor-skin-aesthetics.solvexo.store');
  });

  it('refuses to build without a valid owner e-mail', async () => {
    list.mockResolvedValue({ kinds, assetsBaseUrl: '', stores: [] });
    render(<DemoStoresTab />);
    fireEvent.click((await screen.findAllByRole('button', { name: /Build a demo store/ }))[0]);
    fireEvent.change(screen.getAllByLabelText("Owner's e-mail")[0], { target: { value: 'nope' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Build it/ })[0]);
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThan(0);
    expect(create).not.toHaveBeenCalled();
  });

  it('builds the store and shows what was created with a link to the storefront', async () => {
    list.mockResolvedValue({ kinds, assetsBaseUrl: '', stores: [] });
    create.mockResolvedValue({ id: 's1', name: 'Noor Skin & Aesthetics', slug: 'noor-skin-aesthetics', storefrontUrl: 'https://noor-skin-aesthetics.solvexo.store', sellerEmail: 'owner@example.com', sellerCreated: true,
      counts: { pages: 5, posts: 3, services: 7, packages: 5, providers: 3, reviews: 6, products: 3, plans: 1 } });
    render(<DemoStoresTab />);
    fireEvent.click((await screen.findAllByRole('button', { name: /Build a demo store/ }))[0]);
    fireEvent.change(screen.getAllByLabelText("Owner's e-mail")[0], { target: { value: 'Owner@Example.com ' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Build it/ })[0]);
    await waitFor(() => expect(create).toHaveBeenCalledWith('skin-clinic', 'Owner@Example.com'));
    expect((await screen.findAllByText('“Noor Skin & Aesthetics” is ready.')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/A seller account was created for owner@example.com/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Open the storefront')[0].closest('a')?.getAttribute('href')).toBe('https://noor-skin-aesthetics.solvexo.store');
    expect(toast.success).toHaveBeenCalled();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it('shows the server error when building fails', async () => {
    list.mockResolvedValue({ kinds, assetsBaseUrl: '', stores: [] });
    create.mockRejectedValue(new Error('No currencies are enabled on the platform yet'));
    render(<DemoStoresTab />);
    fireEvent.click((await screen.findAllByRole('button', { name: /Build a demo store/ }))[0]);
    fireEvent.change(screen.getAllByLabelText("Owner's e-mail")[0], { target: { value: 'owner@example.com' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Build it/ })[0]);
    expect((await screen.findAllByText('No currencies are enabled on the platform yet')).length).toBeGreaterThan(0);
  });
});
