import { describe, expect, it } from 'vitest';
import { computeHeaderSlots, slotColumns } from './headerSlots';

describe('computeHeaderSlots', () => {
  it('default: logo left, menu in the middle, icons right', () => {
    const s = computeHeaderSlots({ logoPosition: 'left', menuPosition: 'beside', iconsPosition: null });
    expect(s).toMatchObject({ left: ['logo'], center: ['menu'], right: ['icons'], below: false });
    expect(slotColumns(s)).toBe('auto minmax(0,1fr) auto');
  });

  it('logo in the middle keeps the menu on the left', () => {
    const s = computeHeaderSlots({ logoPosition: 'center', menuPosition: 'beside', iconsPosition: null });
    expect(s).toMatchObject({ left: ['menu'], center: ['logo'], right: ['icons'] });
  });

  it('icons on the left of the logo', () => {
    const s = computeHeaderSlots({ logoPosition: 'left', menuPosition: 'beside', iconsPosition: 'left' });
    expect(s).toMatchObject({ left: ['icons', 'logo'], center: ['menu'], right: [] });
  });

  it('logo on the right edge with icons beside it', () => {
    const s = computeHeaderSlots({ logoPosition: 'right', menuPosition: 'beside', iconsPosition: null });
    expect(s.right).toEqual(['icons', 'logo']);
    expect(s.left).toEqual(['menu']);
  });

  it('menu below leaves the row to the logo and the icons', () => {
    const s = computeHeaderSlots({ logoPosition: 'left', menuPosition: 'below', iconsPosition: 'center' });
    expect(s).toMatchObject({ left: ['logo'], center: ['icons'], right: [], below: true });
    expect(s.left.concat(s.center, s.right)).not.toContain('menu');
  });

  it('every item lands in exactly one part', () => {
    for (const logo of ['left', 'center', 'right'] as const) for (const icons of ['left', 'center', 'right', null] as const) for (const menu of ['beside', 'below'] as const) {
      const s = computeHeaderSlots({ logoPosition: logo, menuPosition: menu, iconsPosition: icons });
      const all = [...s.left, ...s.center, ...s.right];
      expect(new Set(all).size).toBe(all.length);
      expect(all).toContain('logo'); expect(all).toContain('icons');
      expect(all.includes('menu')).toBe(menu === 'beside');
    }
  });
});
