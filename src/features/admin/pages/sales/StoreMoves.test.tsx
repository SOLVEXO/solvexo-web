import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const api = vi.hoisted(() => ({ apiShopifyMoves: vi.fn() }));
const woo = vi.hoisted(() => ({ apiWooMoves: vi.fn() }));
vi.mock('@/api/services/shopifyMigration', async (orig) => ({ ...(await orig<typeof import('@/api/services/shopifyMigration')>()), ...api }));
vi.mock('@/api/services/wooMigration', async (orig) => ({ ...(await orig<typeof import('@/api/services/wooMigration')>()), ...woo }));

import { StoreMovesTab } from './StoreMovesTab';

// Reduced motion: the number cards show their final value at once instead of counting up.
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (q: string) => ({ matches: q.includes('prefers-reduced-motion'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
  });
});
beforeEach(() => { woo.apiWooMoves.mockResolvedValue([]); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const row = (over: Record<string, unknown> = {}) => ({
  storeId: 's1', storeName: 'Paper Mill', shopDomain: 'paper-mill.myshopify.com', shopName: 'Paper Mill PK', status: 'done', stuck: false,
  startedAt: '2026-12-01T10:00:00Z', finishedAt: '2026-12-01T10:30:00Z', updatedAt: '2026-12-01T10:30:00Z',
  startedBy: { kind: 'admin', name: 'Sara' }, brought: 1060, notBrought: 2, problems: 2, giftCardsToReissue: 0,
  invites: { status: 'done', sent: 40, total: 40 }, caughtUpAt: null, error: null, ...over,
});
const renderTab = () => render(
  <MemoryRouter initialEntries={['/admin/sales?tab=moves']}>
    <Routes>
      <Route path="/admin/sales" element={<StoreMovesTab />} />
      <Route path="/admin/shopify-move/:storeId" element={<p>Move page</p>} />
      <Route path="/admin/wordpress-move/:storeId" element={<p>WordPress move page</p>} />
    </Routes>
  </MemoryRouter>,
);

describe('Sales Ops → Store moves', () => {
  it('lists every move with its progress and opens a store’s move', async () => {
    api.apiShopifyMoves.mockResolvedValue([row(), row({ storeId: 's2', storeName: 'Ink House', status: 'running', stuck: true, problems: 0, invites: null, startedBy: { kind: 'seller', name: null } })]);
    renderTab();
    expect((await screen.findAllByText('Paper Mill')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('No progress for 20 minutes').length).toBeGreaterThan(0);
    expect(screen.getAllByText('40 of 40').length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText('Needs a look').parentElement).toHaveTextContent(/^Needs a look2/));
    expect(screen.getAllByRole('link', { name: 'Ink House' })[0]).toHaveAttribute('href', '/admin/shopify-move/s2'); // reachable from the keyboard
    fireEvent.click(screen.getAllByText('Ink House')[0]);
    expect(await screen.findByText('Move page')).toBeInTheDocument();
  });

  it('says so when nothing is connected yet, and offers a retry when loading fails', async () => {
    api.apiShopifyMoves.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    renderTab();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No store has started a move yet')).toBeInTheDocument();
  });

  it('lists WordPress moves next to Shopify ones, with how each is connected, and opens the WordPress move page', async () => {
    api.apiShopifyMoves.mockResolvedValue([row()]);
    woo.apiWooMoves.mockResolvedValue([{
      ...row({ storeId: 's3', storeName: 'Tea Garden', updatedAt: '2026-12-02T09:00:00Z', problems: 0 }),
      shopDomain: undefined, shopName: undefined, giftCardsToReissue: undefined,
      siteUrl: 'https://teagarden.pk', siteName: 'Tea Garden PK', via: { api: true, uploads: ['wordpress_xml'] },
    }]);
    renderTab();
    expect((await screen.findAllByText('Tea Garden')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('WordPress').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Shopify').length).toBeGreaterThan(0);
    expect(screen.getAllByText('API keys + WordPress export').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Tea Garden PK · https://teagarden.pk').length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText('Stores connected').parentElement).toHaveTextContent(/^Stores connected2/));
    expect(screen.getAllByRole('link', { name: 'Tea Garden' })[0]).toHaveAttribute('href', '/admin/wordpress-move/s3');
    fireEvent.click(screen.getAllByText('Tea Garden')[0]);
    expect(await screen.findByText('WordPress move page')).toBeInTheDocument();
  });

  it('still shows the Shopify moves when the WordPress list fails, and says the list is not complete', async () => {
    api.apiShopifyMoves.mockResolvedValue([row()]);
    woo.apiWooMoves.mockRejectedValue(new Error('offline'));
    renderTab();
    expect((await screen.findAllByText('Paper Mill')).length).toBeGreaterThan(0);
    expect(await screen.findByText(/WordPress moves could not be loaded/)).toBeInTheDocument();
    expect(screen.getByText('Needs a look').parentElement).toHaveTextContent(/^Needs a look—/);
  });
});
