import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every theme must draw header/footer sections through the same two switches, so a seller's choice works in all six themes. */
const ROOT = join(__dirname, '..');
const NAVS = ['theme-03-fashion/components/FashionNavbar', 'theme-04-tech/components/TechNavbar', 'theme-05-ledup/components/LedupNavbar', 'theme-06-freshcart/components/FreshcartNavbar', 'theme-07-gravity/components/GravityNavbar', 'theme-08-service/components/SvcNavbar'];
const FOOTS = ['theme-03-fashion/components/FashionFooter', 'theme-04-tech/components/TechFooter', 'theme-05-ledup/components/LedupFooter', 'theme-06-freshcart/components/FreshcartFooter', 'theme-07-gravity/components/GravityFooter', 'theme-08-service/components/SvcFooter'];
const read = (p: string) => readFileSync(join(ROOT, p + '.tsx'), 'utf8');

describe('header and footer section positions in every theme', () => {
  for (const n of NAVS) {
    it(`${n} draws header sections above or below the bar`, () => {
      const s = read(n);
      expect(s).toContain("splitAtBar(header?.sections, header?.sectionsPosition, 'header').above");
      expect(s).toContain("splitAtBar(header?.sections, header?.sectionsPosition, 'header').below");
    });
  }
  for (const n of FOOTS) {
    it(`${n} draws footer sections above or below the footer`, () => {
      const s = read(n);
      expect(s).toContain("splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').above");
      expect(s).toContain("splitAtBar(theme?.footer?.sections, theme?.footer?.sectionsPosition, 'footer').below");
    });
  }
});
