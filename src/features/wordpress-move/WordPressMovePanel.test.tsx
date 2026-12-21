import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { WooMove, WooMoveApi } from '@/api/services/wooMigration';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

import { WordPressMovePanel } from './WordPressMovePanel';

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const sources = { products: null, collections: null, customers: null, orders: null, pages: null, blogs: null, redirects: 'links', discounts: null } as const;
const uploadCannotBring: WooMove['uploadCannotBring'] = [
  { step: 'customers', message: 'Customers come over only with the REST API keys: WooCommerce has no export file for them.' },
  { step: 'orders', message: 'Orders come over only with the REST API keys: WooCommerce has no export file for them.' },
  { step: 'discounts', message: 'Coupons come over only with the REST API keys: WooCommerce has no export file for them.' },
];
const notConnected: WooMove = { connected: false, api: null, uploads: { productsCsv: null, wordpressXml: null }, sources, uploadCannotBring, storeCurrency: 'PKR' };
const connected: WooMove = {
  ...notConnected, connected: true, siteUrl: 'https://teagarden.pk', status: 'connected',
  api: {
    siteUrl: 'https://teagarden.pk', keyHint: 'ck_…a1b2', authMode: 'header', routeMode: 'pretty', connectedAt: '2026-12-01T09:00:00Z',
    site: { name: 'Tea Garden', currency: 'USD', wcVersion: '9.4.1', wpVersion: '6.7', counts: { products: 120, customers: 40, orders: 900, coupons: 3, pages: 8, posts: 12 } },
  },
  sources: { products: 'api', collections: 'api', customers: 'api', orders: 'api', pages: 'api', blogs: 'api', redirects: 'links', discounts: 'api' },
  steps: {}, problems: [], startedAt: null, finishedAt: null, syncedFrom: null, error: null, startedBy: null, invites: null, canCatchUp: false,
};
const uploadedOnly: WooMove = {
  ...notConnected, connected: true, siteUrl: null, status: 'connected', steps: {}, problems: [], startedAt: null, canCatchUp: false,
  uploads: { productsCsv: { fileName: 'wc-product-export.csv', uploadedAt: '2026-12-01T09:00:00Z', counts: { products: 50, variations: 20, categories: 6 }, warnings: ['Row 7: no WooCommerce ID; skipped. Export again with the ID column.'], units: { weight: 'kg', dimension: 'cm' } }, wordpressXml: null },
  sources: { ...sources, products: 'upload', collections: 'upload' },
};
const report = {
  rows: [{ id: 'products', label: 'Products', woocommerce: 120, solvexo: 118 }, { id: 'orders', label: 'Orders', woocommerce: 900, solvexo: 900 }, { id: 'redirects', label: 'Old links redirected', woocommerce: null, solvexo: 130 }],
  sales: { woocommerce: { USD: 1250.5 }, solvexo: { USD: 1250.5 } }, problems: 1, notAvailable: [], uploadCannotBring,
};
const fakeApi = (over: Partial<WooMoveApi> = {}): WooMoveApi => ({
  get: vi.fn(async () => notConnected), connect: vi.fn(), upload: vi.fn(), start: vi.fn(), disconnect: vi.fn(),
  report: vi.fn(async () => report), invitePreview: vi.fn(), sendInvites: vi.fn(), defaultZone: vi.fn(), sourceAddress: vi.fn(), ...over,
});

describe('Move from WordPress', () => {
  it('connects with the site address, consumer key and secret, then shows the shop and never the secret', async () => {
    const api = fakeApi({ connect: vi.fn(async () => connected) });
    render(<WordPressMovePanel api={api} />);
    expect(await screen.findByRole('radio', { name: /WooCommerce API keys \(recommended\)/ })).toBeChecked();
    expect(screen.getByText(/WooCommerce → Settings → Advanced → REST API/)).toBeInTheDocument();
    const connect = screen.getByRole('button', { name: 'Connect' });
    expect(connect).toBeDisabled();
    expect(screen.getByLabelText('Consumer secret')).toHaveAttribute('type', 'password');
    fireEvent.change(screen.getByLabelText('Site address'), { target: { value: 'teagarden.pk' } });
    fireEvent.change(screen.getByLabelText('Consumer key'), { target: { value: 'ck_abcdefgh1234' } });
    fireEvent.change(screen.getByLabelText('Consumer secret'), { target: { value: 'cs_secretsecret99' } });
    fireEvent.click(connect);
    await waitFor(() => expect(api.connect).toHaveBeenCalledWith({ siteUrl: 'teagarden.pk', consumerKey: 'ck_abcdefgh1234', consumerSecret: 'cs_secretsecret99' }));
    expect(await screen.findByText('Connected to Tea Garden')).toBeInTheDocument();
    expect(screen.getByText(/WooCommerce 9\.4\.1 · WordPress 6\.7 · sells in USD/)).toBeInTheDocument();
    expect(screen.getByText(/120 products · 40 customers · 900 orders · 3 coupons · 8 pages · 12 blog posts/)).toBeInTheDocument();
    expect(screen.getByText('ck_…a1b2')).toBeInTheDocument();
    expect(screen.getByText(/sells in USD but this store uses PKR/)).toBeInTheDocument();
    expect(screen.queryByDisplayValue('cs_secretsecret99')).not.toBeInTheDocument();
  });

  it('shows why a connection failed, inline', async () => {
    const api = fakeApi({ connect: vi.fn(async () => { throw new Error('The Consumer key and Consumer secret are swapped. The key starts with ck_, the secret with cs_.'); }) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.change(await screen.findByLabelText('Site address'), { target: { value: 'https://teagarden.pk' } });
    fireEvent.change(screen.getByLabelText('Consumer key'), { target: { value: 'cs_x' } });
    fireEvent.change(screen.getByLabelText('Consumer secret'), { target: { value: 'ck_x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('are swapped');
  });

  it('uploads export files with their kind, shows what each held, and what files cannot bring', async () => {
    const api = fakeApi({ upload: vi.fn(async () => uploadedOnly) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('radio', { name: /Upload export files/ }));
    // What export files cannot bring, said plainly before anything is uploaded.
    expect(screen.getByText(/Customers come over only with the REST API keys/)).toBeInTheDocument();
    expect(screen.getByText(/Coupons come over only with the REST API keys/)).toBeInTheDocument();
    expect(screen.getByText(/Products → Export → Generate CSV/)).toBeInTheDocument();
    expect(screen.getByText(/Tools → Export → All content/)).toBeInTheDocument();

    const csv = new File(['ID,Type,Name\n1,simple,Green tea'], 'wc-product-export.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Choose the products CSV'), { target: { files: [csv] } });
    fireEvent.click(within(screen.getByRole('region', { name: 'Products CSV' })).getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(api.upload).toHaveBeenCalledWith('products_csv', csv));
    expect(await screen.findByText('wc-product-export.csv')).toBeInTheDocument();
    expect(screen.getByText(/50 products · 20 variations · 6 categories · weights in kg, sizes in cm/)).toBeInTheDocument();
    expect(screen.getByText(/Row 7: no WooCommerce ID/)).toBeInTheDocument();
    // The move card says what stays behind without the keys.
    expect(screen.getByText(/Not included: customers, order history, pages, blog posts, coupons/)).toBeInTheDocument();
  });

  it('turns down a wrong or too large file before uploading it', async () => {
    const api = fakeApi();
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('radio', { name: /Upload export files/ }));
    const xml = within(screen.getByRole('region', { name: 'WordPress export (XML)' }));
    fireEvent.change(xml.getByLabelText('Choose the WordPress export'), { target: { files: [new File(['x'], 'posts.csv')] } });
    expect(xml.getByRole('alert')).toHaveTextContent('needs the .xml file');
    const big = new File(['x'], 'site.xml');
    Object.defineProperty(big, 'size', { value: 101 * 1024 * 1024 });
    fireEvent.change(xml.getByLabelText('Choose the WordPress export'), { target: { files: [big] } });
    expect(xml.getByRole('alert')).toHaveTextContent('larger than 100 MB');
    expect(api.upload).not.toHaveBeenCalled();
  });

  it('shows an upload error from the server inline', async () => {
    const api = fakeApi({ upload: vi.fn(async () => { throw new Error('The file has no pages or blog posts in it.'); }) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('radio', { name: /Upload export files/ }));
    const xml = within(screen.getByRole('region', { name: 'WordPress export (XML)' }));
    const file = new File(['<rss/>'], 'site.WordPress.xml', { type: 'text/xml' });
    fireEvent.change(xml.getByLabelText('Choose the WordPress export'), { target: { files: [file] } });
    fireEvent.click(xml.getByRole('button', { name: 'Upload' }));
    await waitFor(() => expect(api.upload).toHaveBeenCalledWith('wordpress_xml', file));
    expect(await xml.findByRole('alert')).toHaveTextContent('no pages or blog posts');
  });

  it('starts the move, shows each step and what to check, and catches up when it can', async () => {
    const done: WooMove = {
      ...connected, status: 'done', startedAt: '2026-12-01T10:00:00Z', finishedAt: '2026-12-01T10:20:00Z', syncedFrom: '2026-12-01T10:00:00Z', canCatchUp: true,
      steps: {
        products: { status: 'done', seen: 120, created: 118, updated: 0, failed: 2, note: null },
        redirects: { status: 'done', seen: 130, created: 128, updated: 2, failed: 0, note: null },
        discounts: { status: 'skipped', seen: 0, created: 0, updated: 0, failed: 0, note: 'No coupons in WooCommerce.' },
      },
      problems: [{ step: 'products', ref: 'Green tea', message: 'SKU TEA-1 is used more than once in WooCommerce; this copy got a new SKU.' }],
    };
    const api = fakeApi({ get: vi.fn(async () => connected), start: vi.fn(async () => done) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: /Start the move/ }));
    await waitFor(() => expect(api.start).toHaveBeenCalledWith(false));
    expect(await screen.findByText('Move finished')).toBeInTheDocument();
    expect(screen.getByText('118 added · 2 not brought over')).toBeInTheDocument();
    expect(screen.getByText('128 added · 2 already there')).toBeInTheDocument();
    expect(screen.getByText('No coupons in WooCommerce.')).toBeInTheDocument();
    expect(screen.getByText('1 thing to check')).toBeInTheDocument();
    expect(screen.getAllByText(/TEA-1 is used more than once/).length).toBeGreaterThan(0);
    // The check report: WooCommerce's numbers next to what came over.
    expect((await screen.findAllByText('In WooCommerce')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('2 missing')).length).toBeGreaterThan(0);
    // Customers came over the API, so they can be invited; then the switch-over guide.
    expect(screen.getByText('Invite customers to set a password')).toBeInTheDocument();
    expect(screen.getByText('Switch over to Solvexo')).toBeInTheDocument();
    expect(screen.getByText(/Old links already work/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Catch up/ }));
    await waitFor(() => expect(api.start).toHaveBeenLastCalledWith(true));
  });

  it('has no catch-up without the API keys, and no invites when customers did not come over', async () => {
    const done: WooMove = { ...uploadedOnly, status: 'done', startedAt: '2026-12-01T10:00:00Z', finishedAt: '2026-12-01T10:20:00Z', steps: {} };
    render(<WordPressMovePanel api={fakeApi({ get: vi.fn(async () => done) })} />);
    expect(await screen.findByRole('button', { name: /Run the full move again/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Catch up/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Invite customers to set a password')).not.toBeInTheDocument();
    expect(screen.getByText(/upload fresh export files and run the move again/)).toBeInTheDocument();
  });

  it('a stalled move says so and can be started again; a running one cannot', async () => {
    const pending = { status: 'pending' as const, seen: 0, created: 0, updated: 0, failed: 0, note: null };
    const queued: WooMove = { ...connected, status: 'queued', startedAt: '2026-12-10T13:00:00Z', steps: { products: pending, collections: pending } };
    render(<WordPressMovePanel api={fakeApi({ get: vi.fn(async () => queued) })} />);
    expect(await screen.findByText('Moving your store')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Run the full move again/ })).toBeDisabled();
    cleanup();
    const api = fakeApi({ get: vi.fn(async () => ({ ...queued, stuck: true })), start: vi.fn(async () => queued) });
    render(<WordPressMovePanel api={api} />);
    expect(await screen.findByText('The move has stalled')).toBeInTheDocument();
    expect(screen.getByText(/background work behind it has stopped/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Run the full move again/ }));
    await waitFor(() => expect(api.start).toHaveBeenCalledWith(false));
  });

  it('asks before disconnecting', async () => {
    const api = fakeApi({ get: vi.fn(async () => connected), disconnect: vi.fn(async () => notConnected) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }));
    expect(api.disconnect).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('API keys and uploaded files are deleted');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));
    await waitFor(() => expect(api.disconnect).toHaveBeenCalled());
    expect(await screen.findByLabelText('Site address')).toBeInTheDocument();
  });

  it('speaks to the Solvexo team on the admin page', async () => {
    render(<WordPressMovePanel api={fakeApi()} forSeller={false} />);
    expect(await screen.findByText('Connect the seller’s WordPress shop')).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const api = fakeApi({ get: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(notConnected) });
    render(<WordPressMovePanel api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Connect your WordPress shop')).toBeInTheDocument();
  });
});
