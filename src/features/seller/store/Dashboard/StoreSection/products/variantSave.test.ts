import { describe, expect, it } from 'vitest';
import { changedVariantFields, planRestructure } from './variantSave';

const opt = (name: string, value: string) => ({ name, value });

describe('changedVariantFields', () => {
  it('sends only what changed, so stock and per-variant data are left alone', () => {
    const base = { price: 10, stock: 5, options: [], shippingWeight: '1 kg' };
    expect(changedVariantFields({ ...base }, base)).toEqual({});
    expect(changedVariantFields({ ...base, price: 12 }, base)).toEqual({ price: 12 });
  });
});

describe('planRestructure', () => {
  it('keeps the only variant when a single product gets its first option', () => {
    const plan = planRestructure([{ id: 'a', options: [] }], [
      { key: 'r', options: [opt('Color', 'Red')] },
      { key: 'b', options: [opt('Color', 'Blue')] },
    ]);
    expect(plan).toEqual([{ variantId: 'a', key: 'r', options: [opt('Color', 'Red')] }]);
  });

  it('keeps every size when a second option is added or an option is renamed', () => {
    const existing = [{ id: 's', options: [opt('Size', 'S')] }, { id: 'm', options: [opt('Size', 'M')] }];
    const added = planRestructure(existing, [
      { key: 'sr', options: [opt('Size', 'S'), opt('Color', 'Red')] },
      { key: 'mr', options: [opt('Size', 'M'), opt('Color', 'Red')] },
    ]);
    expect(added?.map((p) => [p.variantId, p.key])).toEqual([['s', 'sr'], ['m', 'mr']]);
    const renamed = planRestructure(existing, [{ key: 's2', options: [opt('Sizes', 'S')] }, { key: 'm2', options: [opt('Sizes', 'M')] }]);
    expect(renamed?.map((p) => p.variantId)).toEqual(['s', 'm']);
  });

  it('keeps one variant when all options are removed, and does nothing when names are unchanged', () => {
    const existing = [{ id: 's', options: [opt('Size', 'S')] }, { id: 'm', options: [opt('Size', 'M')] }];
    expect(planRestructure(existing, [{ key: '', options: [] }])).toEqual([{ variantId: 's', key: '', options: [] }]);
    expect(planRestructure(existing, [{ key: 'x', options: [opt('Size', 'XL')] }])).toBeNull();
  });
});
