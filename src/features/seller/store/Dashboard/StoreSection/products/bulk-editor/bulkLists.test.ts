import { describe, expect, it } from 'vitest';
import { optionsFor, titleFromFileName } from './bulkListUtils';
import { ADVANCED_COLUMNS, SIMPLE_COLUMNS } from './types';
import type { ProductLists } from './useProductLists';

const lists: ProductLists = {
  loading: false,
  categories: [{ id: 'c1', name: 'Clothing', children: ['T-Shirts', 'Jeans'] }, { id: 'c2', name: 'Shoes', children: [] }],
  collections: ['Summer Sale'],
  suppliers: ['Acme Wholesale'],
  shippingProfiles: ['Heavy items'],
  reload: () => undefined,
};
const col = (key: string) => [...SIMPLE_COLUMNS, ...ADVANCED_COLUMNS].find(c => c.key === key)!;

describe('bulk grid dropdown lists', () => {
  it('turns a photo file name into a readable title', () => {
    expect(titleFromFileName('red-tee_front.JPG')).toBe('Red tee front');
    expect(titleFromFileName('IMG_2041.png')).toBe('IMG 2041');
    expect(titleFromFileName('.jpg')).toBe('');
  });

  it('offers the real category list and only the chosen category\'s subcategories', () => {
    expect(optionsFor(col('Product Category'), {}, lists)).toEqual(['Clothing', 'Shoes']);
    expect(optionsFor(col('Subcategory'), { 'Product Category': 'clothing' }, lists)).toEqual(['T-Shirts', 'Jeans']);
    expect(optionsFor(col('Subcategory'), { 'Product Category': 'Nope' }, lists)).toEqual([]);
  });

  it('offers suppliers, shipping profiles and the static Status choices', () => {
    expect(optionsFor(col('Supplier'), {}, lists)).toEqual(['Acme Wholesale']);
    expect(optionsFor(col('Shipping Profile'), {}, lists)).toEqual(['Heavy items']);
    expect(optionsFor(col('Status'), {}, lists)).toEqual(['', 'active', 'draft', 'archived']);
    expect(optionsFor(col('Title'), {}, lists)).toBeNull();
  });

  it('keeps every new column key identical to the backend import columns', () => {
    for (const key of ['Subcategory', 'Collections', 'Vendor', 'Supplier', 'Shipping Profile', 'Variant Image']) {
      expect(col(key)).toBeTruthy();
    }
  });
});
