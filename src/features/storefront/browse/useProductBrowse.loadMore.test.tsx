import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';

const getProducts = vi.fn();
vi.mock('@/api/services/store', () => ({ apiGetPublicStoreProducts: (...a: unknown[]) => getProducts(...a) }));
vi.mock('@/features/storefront/StorefrontContext', () => ({ useStorefront: () => ({ store: { storeId: 'S1', baseCurrency: 'USD' } }) }));
vi.mock('@/contexts/CurrencyPreferenceContext', () => ({ useCurrencyPreference: () => ({ currency: 'USD', convert: (n: number) => n }) }));
vi.mock('@/features/storefront/storefrontMarket', () => ({ useStorefrontMarketOptional: () => null }));
import { useProductBrowse } from './useProductBrowse';

const at = (url: string) => ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;
const pagesAsked = () => getProducts.mock.calls.map(c => (c[1] as { page: number }).page);

beforeEach(() => {
  getProducts.mockReset();
  getProducts.mockImplementation((_s: string, q: { page: number }) => Promise.resolve({ data: { products: [{ _id: `p${q.page}` }], pagination: { total: 5, totalPages: 5 }, facets: null } }));
});
afterEach(cleanup);

describe('load more', () => {
  it('arriving on page 3 (Back, shared link) brings pages 1 to 3, then "load more" only asks for page 4', async () => {
    const { result } = renderHook(() => useProductBrowse({ syncUrl: true, accumulate: true }), { wrapper: at('/shop?page=3') });
    await waitFor(() => expect(result.current.products?.map(p => p._id)).toEqual(['p1', 'p2', 'p3']));
    getProducts.mockClear();
    act(() => result.current.update(s => ({ ...s, page: 4 })));
    await waitFor(() => expect(result.current.products?.map(p => p._id)).toEqual(['p1', 'p2', 'p3', 'p4']));
    expect(pagesAsked()).toEqual([4]);
  });

  it('numbered pages still ask for the one page', async () => {
    const { result } = renderHook(() => useProductBrowse({ syncUrl: true }), { wrapper: at('/shop?page=3') });
    await waitFor(() => expect(result.current.products?.map(p => p._id)).toEqual(['p3']));
    expect(pagesAsked()).toEqual([3]);
  });
});
