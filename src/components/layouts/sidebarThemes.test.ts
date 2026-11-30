import { describe, it, expect } from 'vitest';
import { SIDEBAR_PRESETS, resolveSidebarTheme, contrastRatio, customThemeWarning } from './sidebarThemes';

describe('sidebar themes', () => {
  it('has at least 15 presets with unique ids', () => {
    expect(SIDEBAR_PRESETS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(SIDEBAR_PRESETS.map(p => p.id)).size).toBe(SIDEBAR_PRESETS.length);
  });

  it('keeps Carbon exactly like the sidebar always looked', () => {
    const t = resolveSidebarTheme(null);
    expect(t.id).toBe('carbon');
    expect(t.vars).toMatchObject({ '--sb-bg': '#141413', '--sb-active': '#1E1C1A', '--sb-hover': '#1A1917', '--sb-accent': '#D97757' });
    expect(resolveSidebarTheme({ preset: 'does-not-exist' }).id).toBe('carbon');
  });

  it('every preset has readable text (>= 4.5:1) and a visible accent (>= 3:1)', () => {
    for (const p of SIDEBAR_PRESETS) {
      const t = resolveSidebarTheme({ preset: p.id });
      const text = t.isLight ? '#1F1D1B' : '#FFFFFF';
      expect(contrastRatio(text, p.bg), `${p.id} text`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, p.bg), `${p.id} accent`).toBeGreaterThanOrEqual(3);
    }
  });

  it('light themes get an edge line, dark ones do not', () => {
    expect(resolveSidebarTheme({ preset: 'light' }).vars).not.toMatchObject({ '--sb-edge': 'transparent' });
    expect(resolveSidebarTheme({ preset: 'midnight' }).vars).toMatchObject({ '--sb-edge': 'transparent' });
  });

  it('custom colours: text follows the background, an unreadable accent falls back to the text colour', () => {
    const dark = resolveSidebarTheme({ preset: 'custom', bg: '#102030', accent: '#102535' });
    expect(dark.isLight).toBe(false);
    expect(dark.accent).toBe('#FFFFFF');
    const light = resolveSidebarTheme({ preset: 'custom', bg: '#FAFAFA', accent: '#B91C1C' });
    expect(light.isLight).toBe(true);
    expect(light.accent).toBe('#B91C1C');
  });

  it('custom with bad hex values falls back to Carbon', () => {
    expect(resolveSidebarTheme({ preset: 'custom', bg: 'red', accent: '#fff' }).id).toBe('carbon');
  });

  it('warns only when the accent is hard to see', () => {
    expect(customThemeWarning('#102030', '#102535')).toMatch(/hard to see/);
    expect(customThemeWarning('#102030', '#F59E0B')).toBeNull();
  });
});
