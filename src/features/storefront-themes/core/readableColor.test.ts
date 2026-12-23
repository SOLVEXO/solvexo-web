import { describe, expect, it } from 'vitest';
import { readableOn } from './readableColor';

function ratio(a: string, b: string): number {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const l = (c: number[]) => { const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const x = l(p(a)), y = l(p(b));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('readableOn', () => {
  it('leaves a colour that already reads well', () => {
    expect(readableOn('#444444', ['#ffffff'])).toBe('#444444');
  });
  it('darkens a grey that is too light on a warm page', () => {
    const out = readableOn('#7b807e', ['#faf6ef', '#eeeae3']);
    expect(ratio(out, '#faf6ef')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(out, '#eeeae3')).toBeGreaterThanOrEqual(4.5);
  });
  it('lightens on a dark page', () => {
    const out = readableOn('#555555', ['#111111']);
    expect(ratio(out, '#111111')).toBeGreaterThanOrEqual(4.5);
  });
  it('returns the input when a colour cannot be read', () => {
    expect(readableOn('not-a-colour', ['#ffffff'])).toBe('not-a-colour');
  });
});
