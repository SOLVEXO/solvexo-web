import { describe, expect, it } from 'vitest';
import { buildMegaColumns, isMegaLetter, normalizeNavItems, buildNavImageLookup, megaDefaults, type MegaColumnLink } from './megaNav';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';

const leaf = (label: string): ResolvedStorefrontNavItem => ({ id: label, label, link: { to: '/' }, children: [] });
const mega = (children: ResolvedStorefrontNavItem[], extra: Partial<ResolvedStorefrontNavItem> = {}): ResolvedStorefrontNavItem =>
  ({ id: 'shop', label: 'Shop', link: { to: '/' }, menuStyle: 'mega', children, ...extra });
const brands = (n: number) => Array.from({ length: n }, (_, i) => leaf(`${String.fromCharCode(65 + (i % 26))}rand ${i}`));

describe('buildMegaColumns', () => {
  it('splits a long flat list into several columns instead of one endless column', () => {
    const cols = buildMegaColumns(mega(brands(80)), 4);
    expect(cols.length).toBeGreaterThanOrEqual(2);
    expect(cols.length).toBeLessThanOrEqual(4);
    expect(cols.reduce((n, c) => n + c.links.length, 0)).toBe(80);
  });
  it('keeps a short flat list as one column titled with the item', () => {
    const cols = buildMegaColumns(mega(brands(5)), 4);
    expect(cols).toHaveLength(1);
    expect(cols[0].title).toBe('Shop');
  });
  it('keeps groups as their own columns', () => {
    const group = { ...leaf('Men'), children: [leaf('Shirts'), leaf('Shoes')] };
    const cols = buildMegaColumns(mega([group, leaf('Sale')]), 4);
    expect(cols.map(c => c.title)).toEqual(['Shop', 'Men']);
  });
  it('honours the seller\'s own column count for the item', () => {
    expect(buildMegaColumns(mega(brands(80), { megaColumns: 2 }), 6)).toHaveLength(2);
  });
  it('A-Z layout groups under sorted letters, with # last', () => {
    const item = mega([leaf('Zara'), leaf('adidas'), leaf('Apple'), leaf('9Lives')], { megaLayout: 'az' });
    const flat: MegaColumnLink[] = buildMegaColumns(item, 1).flatMap(c => c.links);
    expect(flat.filter(isMegaLetter).map(l => l.letter)).toEqual(['A', 'Z', '#']);
    expect(flat.filter(l => !isMegaLetter(l)).map(l => (l as { label: string }).label)).toEqual(['adidas', 'Apple', 'Zara', '9Lives']);
  });
  it('A-Z over several columns never loses a link', () => {
    const cols = buildMegaColumns(mega(brands(60), { megaLayout: 'az' }), 4);
    expect(cols.length).toBeGreaterThan(1);
    expect(cols.flatMap(c => c.links).filter(l => !isMegaLetter(l))).toHaveLength(60);
  });
});

describe('automatic mega sources', () => {
  const resolve = (l: { linkType: string }) => ({ to: `/${l.linkType}` });
  it('fills a panel from the store\'s brands, ignoring hand-made children', () => {
    const lookup = buildNavImageLookup([], [], { vendors: [{ value: 'Nike', count: 3 }, { value: 'Puma & Co', count: 1 }], categories: [] });
    const [item] = normalizeNavItems([{ label: 'Brands', linkType: 'home', menuStyle: 'mega', megaSource: 'vendors', children: [{ label: 'Hand', linkType: 'home' }] }], resolve, lookup);
    expect(item.children.map(c => c.label)).toEqual(['Nike', 'Puma & Co']);
    expect(item.children[1].link.to).toBe('/search?filter.p.vendor=Puma%20%26%20Co');
  });
  it('fills a panel from collections', () => {
    const lookup = buildNavImageLookup([], [{ _id: 'c1', name: 'Summer', slug: 'summer', image: null }] as never);
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaSource: 'collections' }], resolve, lookup);
    expect(item.children[0].link.to).toBe('/collections/summer');
  });
  it('fills a panel from the store\'s categories', () => {
    const lookup = buildNavImageLookup([], [], { vendors: [], categories: [{ id: 'k1', name: 'Shoes', slug: 'shoes', count: 4 }] });
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaSource: 'categories' }], resolve, lookup);
    expect(item.children[0].link.to).toBe('/category/shoes');
  });
  it('reads layout, height and View all from Theme Settings, and keeps up to 12 promo cards', () => {
    const promo = { imageUrl: 'https://x.com/a.jpg', title: 't' };
    Object.assign(megaDefaults, { layout: 'grid', maxHeight: 420, viewAll: true });
    try {
      const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaPromos: [promo, promo, promo, promo, promo] }], resolve);
      expect([item.megaLayout, item.megaMaxHeight, item.megaViewAll, item.promos?.length]).toEqual(['grid', 420, true, 5]);
    } finally { Object.assign(megaDefaults, { layout: 'columns', maxHeight: 0, viewAll: false }); }
  });
  it('ignores an out-of-range height and an unknown layout', () => {
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', megaLayout: 'spiral' as never, megaMaxHeight: 50 }], resolve);
    expect([item.megaLayout, item.megaMaxHeight]).toEqual(['columns', 0]);
  });
  it('leaves the seller\'s own links alone by default', () => {
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', children: [{ label: 'Hand', linkType: 'home' }] }], resolve);
    expect(item.children.map(c => c.label)).toEqual(['Hand']);
  });
});
