import { afterEach, describe, expect, it } from 'vitest';
import { applyMerchantThemeOverrides, svcTheme } from './theme.config';

afterEach(() => applyMerchantThemeOverrides(null));

describe('Service theme: shape and Brand Kit', () => {
  it('uses the Service look when nothing is set', () => {
    applyMerchantThemeOverrides(null);
    expect(svcTheme.shape).toBe('svc');
    expect(svcTheme.radiusLg).toBe('28px');
  });

  it('honours the seller\'s own shape choice', () => {
    applyMerchantThemeOverrides({ themeSettings: { svcShape: 'square' } } as never);
    expect(svcTheme.shape).toBe('square');
    expect(svcTheme.radiusLg).toBe('0px');
    expect(svcTheme.radiusSm).toBe('0px');
  });

  it('switches to the brand shape when the Brand Kit saved different corner sizes', () => {
    applyMerchantThemeOverrides({ buttonRadius: 'none', productCardRadius: 'none' } as never);
    expect(svcTheme.shape).toBe('brand');
    expect(parseFloat(svcTheme.radiusLg)).toBeLessThan(28);
  });

  it('lets an explicit shape win over Brand Kit corner sizes', () => {
    applyMerchantThemeOverrides({ buttonRadius: 'none', themeSettings: { svcShape: 'pill' } } as never);
    expect(svcTheme.shape).toBe('pill');
  });
});

describe('Service theme: highlight colour', () => {
  it('has the lime highlight with dark text by default', () => {
    applyMerchantThemeOverrides(null);
    expect(svcTheme.colors.highlight.toLowerCase()).toBe('#c6f36b');
    expect(svcTheme.colors.highlightInk).toBe('#0B1B3A');
  });

  it('picks white text on a dark highlight chosen by the seller', () => {
    applyMerchantThemeOverrides({ themeSettings: { svcHighlight: '#0B1B3A' } } as never);
    expect(svcTheme.colors.highlightInk).toBe('#FFFFFF');
  });

  it('ignores a highlight that is not a #rrggbb colour', () => {
    applyMerchantThemeOverrides({ themeSettings: { svcHighlight: 'red' } } as never);
    expect(svcTheme.colors.highlight.toLowerCase()).toBe('#c6f36b');
  });
});
