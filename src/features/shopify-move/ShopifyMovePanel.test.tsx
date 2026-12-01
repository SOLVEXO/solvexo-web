import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ShopifyMove, ShopifyMoveApi } from '@/api/services/shopifyMigration';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

import { ShopifyMovePanel } from './ShopifyMovePanel';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const connected: ShopifyMove = {
  connected: true, shopDomain: 'pens.myshopify.com', authKind: 'client', status: 'connected',
  shop: { name: 'Pens & Co', currencyCode: 'USD', counts: { products: 120, customers: 40, orders: 900 } },
  steps: {}, problems: [], giftCardsToReissue: [], missingRequired: [], missingOptional: [{ scope: 'read_gift_cards', what: 'gift card balances' }],
  startedAt: null, finishedAt: null, syncedFrom: null, error: null, startedBy: null, storeCurrency: 'PKR',
};
const fakeApi = (over: Partial<ShopifyMoveApi> = {}): ShopifyMoveApi => ({
  get: vi.fn(async () => ({ connected: false })), connect: vi.fn(), start: vi.fn(), disconnect: vi.fn(), ...over,
});

describe('Move from Shopify', () => {
  it('connects with the store address, Client ID and secret', async () => {
    const api = fakeApi({ connect: vi.fn(async () => connected) });
    render(<ShopifyMovePanel api={api} />);
    const connect = await screen.findByRole('button', { name: 'Connect' });
    expect(connect).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Shopify store address'), { target: { value: 'pens' } });
    fireEvent.change(screen.getByLabelText('Client ID'), { target: { value: 'cid' } });
    fireEvent.change(screen.getByLabelText('Client secret or access token'), { target: { value: 'sec' } });
    fireEvent.click(connect);
    await waitFor(() => expect(api.connect).toHaveBeenCalledWith({ shopDomain: 'pens', clientId: 'cid', secret: 'sec' }));
    expect(await screen.findByText('Connected to Pens & Co')).toBeInTheDocument();
    expect(screen.getByText(/120 products · 40 customers · 900 orders/)).toBeInTheDocument();
    expect(screen.getByText(/cannot read gift card balances/)).toBeInTheDocument();
    expect(screen.getByText(/sells in USD but this store uses PKR/)).toBeInTheDocument();
  });

  it('shows why a connection failed', async () => {
    const api = fakeApi({ connect: vi.fn(async () => { throw new Error('Shopify did not accept the Client ID and secret.'); }) });
    render(<ShopifyMovePanel api={api} />);
    fireEvent.change(await screen.findByLabelText('Shopify store address'), { target: { value: 'pens' } });
    fireEvent.change(screen.getByLabelText('Client secret or access token'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('did not accept');
  });

  it('starts the move and shows each step, what to check and gift cards to reissue', async () => {
    const running: ShopifyMove = {
      ...connected, status: 'done', startedAt: '2026-12-01T10:00:00Z', finishedAt: '2026-12-01T10:20:00Z', syncedFrom: '2026-12-01T10:00:00Z',
      steps: {
        products: { status: 'done', seen: 120, created: 118, updated: 0, failed: 2, note: null },
        orders: { status: 'done', seen: 900, created: 900, updated: 0, failed: 0, note: null },
        giftCards: { status: 'skipped', seen: 0, created: 0, updated: 0, failed: 0, note: 'The Shopify app has no read_gift_cards access.' },
      },
      problems: [{ step: 'products', ref: 'Blue Pen', message: 'SKU PEN-B is used more than once in Shopify; this copy got a new SKU.' }],
      giftCardsToReissue: [{ lastCharacters: 'A1B2', balance: 25, currency: 'USD', customerEmail: 'ali@example.com', expiresOn: null }],
    };
    const api = fakeApi({ get: vi.fn(async () => connected), start: vi.fn(async () => running) });
    render(<ShopifyMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: /Start the move/ }));
    await waitFor(() => expect(api.start).toHaveBeenCalledWith(false));
    expect(await screen.findByText('Move finished')).toBeInTheDocument();
    expect(screen.getByText('118 added · 2 not brought over')).toBeInTheDocument();
    expect(screen.getByText('The Shopify app has no read_gift_cards access.')).toBeInTheDocument();
    expect(screen.getByText('1 thing to check')).toBeInTheDocument();
    expect(screen.getAllByText(/PEN-B is used more than once/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('…A1B2').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Catch up/ }));
    await waitFor(() => expect(api.start).toHaveBeenLastCalledWith(true));
  });

  it('asks before disconnecting', async () => {
    const api = fakeApi({ get: vi.fn(async () => connected), disconnect: vi.fn(async () => ({ connected: false })) });
    render(<ShopifyMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    expect(api.disconnect).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));
    await waitFor(() => expect(api.disconnect).toHaveBeenCalled());
    expect(await screen.findByText('Connect your Shopify store')).toBeInTheDocument();
  });

  it('speaks to the Solvexo team on the admin page', async () => {
    render(<ShopifyMovePanel api={fakeApi()} forSeller={false} />);
    expect(await screen.findByText('Connect the seller\u2019s Shopify store')).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const api = fakeApi({ get: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ connected: false }) });
    render(<ShopifyMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Connect your Shopify store')).toBeInTheDocument();
  });
});
