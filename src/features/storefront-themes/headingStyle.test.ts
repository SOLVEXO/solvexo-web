import { describe, it, expect } from 'vitest';
import { headingStyle, TEXT_STYLE_CSS } from './textStyle';
import { sectionSpacing } from './sectionSpacing';

describe('headingStyle', () => {
  it('uses own th-* classes and vars, never the section ts-* ones', () => {
    const r = headingStyle({ textSize: 96, fontWeight: 900, letterSpacing: -4 });
    expect(r.classes).toContain('th-h');
    expect(r.classes).toContain('th-tsz');
    expect(r.vars['--th-tsz']).toBe('96px');
    expect(Object.keys(r.vars).some(k => k.startsWith('--ts-'))).toBe(false);
    expect(TEXT_STYLE_CSS).toContain('.th-tsz.th-h');
  });
  it('is empty when nothing is set and flows through the section wrapper', () => {
    expect(headingStyle({}).classes).toEqual([]);
    const sp = sectionSpacing({ headingStyle: { textSize: 80 } } as never);
    expect(sp.className).toContain('th-h');
    expect((sp.style as Record<string, string>)['--th-tsz']).toBe('80px');
  });
});
