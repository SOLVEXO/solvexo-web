import { afterEach, describe, expect, it } from 'vitest';
import { applyMerchantThemeOverrides } from '../theme.config';
import { svcCssVars } from './svcStyle';

afterEach(() => applyMerchantThemeOverrides(null));

const vars = () => svcCssVars() as Record<string, string>;

describe('svcCssVars follows the shape', () => {
  it('uses the Service radius levels by default', () => {
    applyMerchantThemeOverrides(null);
    expect(vars()['--sv-r-lg']).toBe('28px');
    expect(vars()['--sv-r-md']).toBe('20px');
    expect(vars()['--sv-r-sm']).toBe('16px');
  });

  it('removes all rounding for the square shape', () => {
    applyMerchantThemeOverrides({ themeSettings: { svcShape: 'square' } } as never);
    expect(vars()['--sv-r-lg']).toBe('0px');
    expect(vars()['--sv-r-md']).toBe('0px');
  });

  it('keeps the palette vars in sync with the highlight setting', () => {
    applyMerchantThemeOverrides({ themeSettings: { svcHighlight: '#FF8800' } } as never);
    expect(vars()['--sv-lime'].toLowerCase()).toBe('#ff8800');
  });

  it('caps the brand shape so a huge Brand Kit radius cannot make cards a blob', () => {
    applyMerchantThemeOverrides({ productCardRadius: 'full', buttonRadius: 'none' } as never);
    expect(parseFloat(vars()['--sv-r-lg'])).toBeLessThanOrEqual(32);
    expect(parseFloat(vars()['--sv-r-md'])).toBeLessThanOrEqual(24);
  });
});
