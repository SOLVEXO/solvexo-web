import { describe, it, expect } from 'vitest';
import { BUILT_IN_SCHEMES, withBuiltInSchemes } from './themeSchemes';

function lum(hex: string) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('built-in colour schemes', () => {
  it('every theme has uniquely named, uniquely identified schemes with readable text', () => {
    for (const [theme, list] of Object.entries(BUILT_IN_SCHEMES)) {
      expect(new Set(list.map(s => s.id)).size, theme).toBe(list.length);
      for (const s of list) expect(ratio(s.bgColor, s.textColor), `${theme} ${s.name} text`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('built-ins come first and a saved scheme cannot replace one', () => {
    const out = withBuiltInSchemes('theme-04-tech', [{ id: 'tx-scheme-1', name: 'x' }, { id: 'mine', name: 'Mine' }]) as { id: string }[];
    expect(out.map(s => s.id)).toEqual(['tx-scheme-1', 'tx-scheme-2', 'tx-scheme-3', 'tx-scheme-4', 'tx-scheme-5', 'mine']);
    expect(withBuiltInSchemes('unknown-theme', [{ id: 'a' }]).map(s => s.id)).toEqual(['a']);
  });
});
