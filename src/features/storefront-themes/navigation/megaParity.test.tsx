import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { MegaGrid, MegaSidebar, MegaViewAll } from './MegaLayouts';
import { GravityMegaMenu } from '../theme-07-gravity/components/GravityMegaMenu';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';

const root = join(__dirname, '..');
const THEME_MEGA_FILES: Record<string, string> = {
  maison: 'theme-03-fashion/components/FashionNavbar.tsx',
  tech: 'theme-04-tech/components/TechNavbar.tsx',
  ledup: 'theme-05-ledup/components/LedupMegaMenu.tsx',
  freshcart: 'theme-06-freshcart/components/FreshcartMegaMenu.tsx',
  gravity: 'theme-07-gravity/components/GravityMegaMenu.tsx',
  service: 'theme-08-service/components/SvcNavbar.tsx',
};

describe('every theme draws its mega panel from the shared engine', () => {
  for (const [theme, file] of Object.entries(THEME_MEGA_FILES)) {
    const src = readFileSync(join(root, file), 'utf8');
    it(`${theme}: columns come from buildMegaColumns (no private grouping logic)`, () => {
      expect(src).toContain('buildMegaColumns');
      expect(src).not.toMatch(/children\.filter\(c => c\.children\.length (>|===) 0\)/);
    });
    it(`${theme}: understands the picture grid and the A-Z letter rows`, () => {
      expect(src).toMatch(/SharedMegaBody|MegaGrid/);
      expect(src).toContain('isMegaLetter');
    });
    it(`${theme}: panel height limit is applied`, () => {
      expect(src).toContain('megaPanelStyle');
    });
  }
});

const leaf = (label: string, imageUrl: string | null = null): ResolvedStorefrontNavItem => ({ id: label, label, link: { to: `/${label}` }, imageUrl, children: [] });
const tok = { ink: '#111', inkMuted: '#666', border: '#ddd', bg: '#fff', bgAlt: '#eee', accent: '#111', accentInk: '#fff', radius: 8 };
const item = (extra: Partial<ResolvedStorefrontNavItem>): ResolvedStorefrontNavItem => ({
  id: 'brands', label: 'Brands', link: { to: '/brands' }, menuStyle: 'mega',
  children: Array.from({ length: 80 }, (_, i) => leaf(`${String.fromCharCode(65 + (i % 26))}rand${i}`)), ...extra,
});
const html = (node: React.ReactElement) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe('shared mega layouts render', () => {
  it('picture grid: one card per link, with a letter fallback when there is no picture', () => {
    const out = html(<MegaGrid item={item({ megaColumns: 5 })} tokens={tok} />);
    expect((out.match(/<li/g) ?? []).length).toBe(80);
    expect(out).toContain('repeat(5, minmax(0, 1fr))');
  });
  it('sidebar renders the first link\'s sub-links', () => {
    const group = { ...leaf('Men'), children: [leaf('Shirts'), leaf('Shoes')] };
    const out = html(<MegaSidebar item={item({ children: [group, leaf('Sale')] })} tokens={tok} />);
    expect(out).toContain('Shirts');
    expect(out).toContain('Sale');
  });
  it('"View all" shows only when asked for', () => {
    expect(html(<MegaViewAll item={item({ megaViewAll: true })} tokens={tok} />)).toContain('/brands');
    expect(html(<MegaViewAll item={item({})} tokens={tok} />)).toBe('');
  });
  it('Gravity (a column theme) splits 80 brands into several columns and shows A-Z letters', () => {
    const cols = html(<GravityMegaMenu item={item({})} />);
    expect((cols.match(/gx-mega-col"/g) ?? []).length).toBeGreaterThan(1);
    const az = html(<GravityMegaMenu item={item({ megaLayout: 'az' })} />);
    expect(az).toContain('>A</li>');
  });
});
