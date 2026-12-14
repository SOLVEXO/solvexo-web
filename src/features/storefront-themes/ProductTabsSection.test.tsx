import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { ProductTabsSection } from './ProductTabsSection';

const getProducts = vi.fn();
vi.mock('@/api/services/store', () => ({ apiGetPublicStoreProducts: (...a: unknown[]) => getProducts(...a) }));
vi.mock('./previewInspector', () => ({ PreviewBlock: ({ children }: { children: ReactNode }) => children }));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 's1' } }) }));
vi.mock('@/contexts/CurrencyPreferenceContext', () => ({ useCurrencyPreference: () => ({ currency: 'USD' }) }));
vi.mock('./core/pageHooks', async () => {
  const React = await import('react');
  return {
    useLoad: <T,>(load: () => Promise<T>, deps: unknown[]) => {
      const [data, setData] = React.useState<T | null>(null);
      const [error, setError] = React.useState(false);
      React.useEffect(() => {
        let live = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- test double of the real loader
        setData(null);
        load().then(d => { if (live) setData(d); }, () => { if (live) setError(true); });
        return () => { live = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, deps);
      return { data, loading: data === null && !error, error, retry: () => undefined };
    },
  };
});

const colors = { ink: '#111', inkMuted: '#666', border: '#ddd', bg: '#fff', bgAlt: '#eee', accent: '#236' };
const Shell = ({ heading, children }: { heading?: string; children: ReactNode }) => <section><h2>{heading}</h2>{children}</section>;
const tab = (heading: string, settings: Record<string, unknown>, i: number) => ({ _id: `t${i}`, type: 'collection_column', enabled: true, settings: { heading, ...settings } } as unknown as Block);
const section = (settings: Record<string, unknown> = {}) => ({ _id: 'sec', type: 'product_tabs', settings: { heading: 'New products', ...settings } } as unknown as Section);
const renderCard = (p: { _id: string; name?: string }) => <div key={p._id} data-testid="card">{p.name}</div>;

function mount(s: Section, blocks: Block[]) {
  return render(<ProductTabsSection section={s} blocks={blocks} colors={colors} Shell={Shell} renderCard={renderCard as never} />);
}

beforeEach(() => {
  getProducts.mockReset();
  getProducts.mockImplementation((_store: string, q: { collectionId?: string; sort?: string }) => Promise.resolve({
    data: { products: [{ _id: `${q.collectionId ?? q.sort}-1`, name: `P:${q.collectionId ?? q.sort}` }] },
  }));
});
afterEach(cleanup);

describe('ProductTabsSection', () => {
  it('shows one tab per block and loads only the first tab\'s products', async () => {
    mount(section(), [tab('Fruits', { source: 'collection', collectionId: 'c-fruit' }, 1), tab('Snacks', { source: 'collection', collectionId: 'c-snack' }, 2)]);
    expect(screen.getAllByRole('tab').map(t => t.textContent)).toEqual(['Fruits', 'Snacks']);
    expect(screen.getByRole('tab', { name: 'Fruits' }).getAttribute('aria-selected')).toBe('true');
    await waitFor(() => expect(screen.getByText('P:c-fruit')).toBeTruthy());
    expect(getProducts).toHaveBeenCalledTimes(1);
    expect(getProducts.mock.calls[0][1]).toMatchObject({ collectionId: 'c-fruit' });
  });

  it('switching tabs loads that tab\'s own source', async () => {
    mount(section(), [tab('Fruits', { source: 'collection', collectionId: 'c-fruit' }, 1), tab('Best', { source: 'bestsellers' }, 2)]);
    await waitFor(() => expect(screen.getByText('P:c-fruit')).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'Best' }));
    await waitFor(() => expect(screen.getByText('P:best_selling')).toBeTruthy());
    expect(screen.queryByText('P:c-fruit')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Best' }).getAttribute('aria-selected')).toBe('true');
  });

  it('a tab that still needs a pick shows nothing (never "all products")', async () => {
    mount(section(), [tab('Pick me', { source: 'collection' }, 1)]);
    await waitFor(() => expect(getProducts).toHaveBeenCalled());
    expect(getProducts.mock.calls[0][1].ids).toEqual(['000000000000000000000000']);
  });

  it('uses the section limit unless the tab sets its own, skips disabled tabs, and shows nothing with no tabs', async () => {
    const off = { ...tab('Hidden', { source: 'newArrivals' }, 9), enabled: false } as Block;
    mount(section({ limit: 5 }), [tab('A', { source: 'newArrivals' }, 1), tab('B', { source: 'newArrivals', limit: 2 }, 2), off]);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    await waitFor(() => expect(getProducts.mock.calls[0][1].limit).toBe(5));
    fireEvent.click(screen.getByRole('tab', { name: 'B' }));
    await waitFor(() => expect(getProducts.mock.calls[1][1].limit).toBe(2));
    cleanup();
    const { container } = mount(section(), []);
    expect(container.innerHTML).toBe('');
  });
});
