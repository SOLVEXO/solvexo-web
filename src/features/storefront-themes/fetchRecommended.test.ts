import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { fetchRecommended } from './useRecommendedProducts';

vi.mock('@/api/services/store', () => ({ apiGetPublicStoreProducts: vi.fn() }));
const get = vi.mocked(apiGetPublicStoreProducts);
const rows = (ids: string[]) => ({ data: { products: ids.map(_id => ({ _id })) } }) as never;

describe("related products and the seller's picks", () => {
  beforeEach(() => get.mockReset());
  it('shows the picks first, then fills from the category without repeating', async () => {
    get.mockResolvedValueOnce(rows(['X'])).mockResolvedValueOnce(rows(['X', 'P0', 'Y']));
    const out = await fetchRecommended('S1', { source: 'related', productId: 'P0', categoryId: 'CAT', limit: 3, ids: ['X'] });
    expect(out.map(p => p._id)).toEqual(['X', 'Y']);
  });
  it('shows only the picks when the seller says so', async () => {
    get.mockResolvedValueOnce(rows(['X']));
    const out = await fetchRecommended('S1', { source: 'related', productId: 'P0', categoryId: 'CAT', limit: 3, ids: ['X'], onlyPicks: true });
    expect(out.map(p => p._id)).toEqual(['X']);
    expect(get).toHaveBeenCalledTimes(1);
  });
});
