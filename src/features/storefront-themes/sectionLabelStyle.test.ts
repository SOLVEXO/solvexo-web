import { describe, expect, it } from 'vitest';
import { SECTION_SPACING_CSS, sectionSpacing } from './sectionSpacing';

describe('section small label + text colour', () => {
  it('turns label settings into classes and vars', () => {
    const r = sectionSpacing({ eyebrowSize: 18, eyebrowSizeMobile: 14, eyebrowWeight: 700, eyebrowSpacing: 2, eyebrowCase: 'none', catalogLabelColor: '#ff0000' });
    expect(r.className).toEqual(expect.stringContaining('sx-ebs'));
    expect(r.className).toEqual(expect.stringContaining('sx-ebc'));
    expect(r.className).toEqual(expect.stringContaining('sx-eb'));
    expect(r.style).toMatchObject({ '--sx-ebs': '18px', '--sx-ebsm': '14px', '--sx-ebw': '700', '--sx-ebl': '2px', '--sx-ebc': 'none', '--sx-eb': '#ff0000' });
  });
  it('ignores bad values', () => {
    const r = sectionSpacing({ eyebrowSize: 1, eyebrowCase: 'bogus' });
    expect(r.className).not.toContain('sx-ebs');
    expect(r.className).not.toContain('sx-ebc');
  });
  it('text colour reaches headings and tile text, heading colour still wins', () => {
    const css = SECTION_SPACING_CSS;
    expect(css.indexOf('.sx-tc :is(h1,h2,h3,h4,h5,h6)')).toBeGreaterThan(-1);
    expect(css.indexOf('.sx-tc :is(h1,h2,h3,h4,h5,h6)')).toBeLessThan(css.indexOf('.sx-hc :is(h1,h2,h3,h4,h5,h6)'));
    expect(css).toContain('[data-sx-tt]');
    expect(sectionSpacing({ textColor: '#ffffff' }).className).toContain('sx-tc');
  });
});
