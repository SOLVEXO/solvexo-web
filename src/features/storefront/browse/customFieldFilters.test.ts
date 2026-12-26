import { describe, expect, it } from 'vitest';
import { configKeyOf, arrangeFilterGroups } from './filterConfig';
import { parseBrowseState, writeBrowseState } from './browseState';

describe('custom field filters', () => {
  it('uses the filter.p.m.custom.<key> address and reads it back', () => {
    const state = parseBrowseState(new URLSearchParams('filter.p.m.custom.material=Cotton&filter.v.option.Color=Red'));
    expect(state.options).toEqual({ 'm.material': ['Cotton'], Color: ['Red'] });
    const out = writeBrowseState(new URLSearchParams(), state);
    expect(out.get('filter.p.m.custom.material')).toBe('Cotton');
    expect(out.get('filter.v.option.Color')).toBe('Red');
  });
  it("follows the seller's order for a custom field filter", () => {
    expect(configKeyOf('opt:m.material')).toBe('mf:material');
    const groups = [{ id: 'price' }, { id: 'opt:m.material' }];
    expect(arrangeFilterGroups(groups, [{ key: 'mf:material', enabled: true }, { key: 'price', enabled: true }]).map((g) => g.id)).toEqual(['opt:m.material', 'price']);
  });
});
