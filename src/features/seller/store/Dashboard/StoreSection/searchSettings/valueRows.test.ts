import { describe, expect, it } from 'vitest';
import { toRows, toSetting } from './valueRows';

describe('filter value rows', () => {
  it('saves groups, swatches and order, and reads them back', () => {
    const rows = [{ value: 'Navy', group: 'Blue', color: '#0000ff' }, { value: 'Red', group: '', color: '' }, { value: 'Sky', group: 'Blue', color: '#0000ff' }];
    const s = toSetting('opt:Color', rows, false, true);
    expect(s.order).toEqual(['Blue', 'Red']);
    expect(s.groups).toEqual([{ label: 'Blue', values: ['Navy', 'Sky'] }]);
    expect(s.swatches).toEqual([{ value: 'Blue', color: '#0000ff' }]);
    expect(toRows(['Navy', 'Red', 'Sky'], s).find((r) => r.value === 'Sky')).toEqual({ value: 'Sky', group: 'Blue', color: '#0000ff' });
  });
  it('keeps the automatic order unless the seller chose their own', () => {
    expect(toSetting('tags', [{ value: 'a', group: '', color: '' }], true, false)).toMatchObject({ order: [], logic: 'and' });
  });
});
