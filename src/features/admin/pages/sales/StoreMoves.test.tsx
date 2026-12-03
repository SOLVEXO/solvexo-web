import '@testing-library/jest-dom/vitest';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const api = vi.hoisted(() => ({ apiShopifyMoves: vi.fn() }));
vi.mock('@/api/services/shopifyMigration', async (orig) => ({ ...(await orig<typeof import('@/api/services/shopifyMigration')>()), ...api }));

import { StoreMovesTab } from './StoreMovesTab';

// Reduced motion: the number cards show their final value at once instead of counting up.
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (q: string) => ({ matches: q.includes('prefers-reduced-motion'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
  });
});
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
    expect(await screen.findByText('No store has connected Shopify yet')).toBeInTheDocument();
  });
});
