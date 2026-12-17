import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { MegaPromoCards, isPromoStrip, promoSlotOf, type PromoTokens } from './MegaPromoCards';
import { megaSkinAttrs, megaSkinStyle } from './MegaLayouts';
import { GravityMegaMenu } from '../theme-07-gravity/components/GravityMegaMenu';
import { buildNavImageLookup, navNeedsSources, normalizeNavItems } from './megaNav';
import { resolveStorefrontLink, type ResolvedMegaPromo, type ResolvedStorefrontNavItem, type StorefrontNavItemSettings } from '@/features/storefront/StorefrontContext';
import type { PublicCollectionSummary } from '@/api/services/collections';

const tokens: PromoTokens = { ink: '#111111', inkMuted: '#666666', border: '#dddddd', bg: '#ffffff', bgAlt: '#eeeeee', accent: '#222222', accentInk: '#ffffff', radius: 12 };
const html = (node: React.ReactElement) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const promo = (over: Partial<ResolvedMegaPromo> = {}): ResolvedMegaPromo => ({ imageUrl: null, title: 'All lots', text: '119 lots', buttonLabel: 'Browse all', badge: 'WHOLESALE', link: { to: '/collections/all' }, ...over });
const resolve = (l: Parameters<typeof resolveStorefrontLink>[0]) => resolveStorefrontLink(l);

describe('promo card look and place', () => {
  it('uses the seller\'s card colours, and the theme\'s own when none are set', () => {
    const own = html(<MegaPromoCards promos={[promo({ bgColor: '#b8a4ff', textColor: '#000001', buttonBg: '#000002', buttonText: '#fffff1', badgeBg: '#000003', badgeText: '#22c55e' })]} tokens={tokens} />).toLowerCase();
    for (const c of ['#b8a4ff', '#000001', '#000002', '#fffff1', '#000003', '#22c55e']) expect(own).toContain(c);
    const plain = html(<MegaPromoCards promos={[promo()]} tokens={tokens} />).toLowerCase();
    expect(plain).toContain('#222222'); // theme accent for the button
    expect(plain).not.toContain('#b8a4ff');
  });

  it('centres the text and keeps the button at the bottom when asked', () => {
    const out = html(<MegaPromoCards promos={[promo({ align: 'center', fill: true })]} tokens={tokens} />);
    expect(out).toContain('text-align:center');
    expect(out).toContain('margin-top:auto');
  });

  it('draws only in the slot the seller picked', () => {
    const cards = [promo()];
    const draw = (slot: 'side' | 'top' | 'bottom', side?: 'auto' | 'left' | 'right' | 'top' | 'bottom') => html(<MegaPromoCards promos={cards} tokens={tokens} slot={slot} side={side} />).includes('data-mega-promos');
    expect(draw('side', 'right')).toBe(true);
    expect(draw('side')).toBe(true);
    expect(draw('top', 'right')).toBe(false);
    expect(draw('top', 'top')).toBe(true);
    expect(draw('side', 'top')).toBe(false);
    expect(draw('bottom', 'bottom')).toBe(true);
    expect(draw('top', 'bottom')).toBe(false);
    expect(promoSlotOf('left')).toBe('side');
    expect(isPromoStrip('bottom') && isPromoStrip('top') && !isPromoStrip('left') && !isPromoStrip('auto') && !isPromoStrip(undefined)).toBe(true);
  });

  it('a row of cards is wide and wraps; the side column keeps its width', () => {
    expect(html(<MegaPromoCards promos={[promo(), promo()]} tokens={tokens} slot="top" side="top" />)).toContain('flex-row');
    expect(html(<MegaPromoCards promos={[promo()]} tokens={tokens} width={240} />)).toContain('width:240px');
  });

  it('draws nothing without cards', () => {
    expect(html(<MegaPromoCards promos={[]} tokens={tokens} />)).toBe('');
  });
});

describe('panel look', () => {
  it('only the parts the seller set; nothing set = nothing changes', () => {
    expect(megaSkinStyle({})).toEqual({});
    expect(megaSkinAttrs({})).toEqual({});
    const skin = { bg: '#1a1033', border: '#b8a4ff', text: '#ffffff', radius: 24 };
    expect(megaSkinStyle({ megaSkin: skin })).toMatchObject({ background: '#1a1033', border: '1px solid #b8a4ff', color: '#ffffff', borderRadius: 24, '--mega-ink': '#ffffff' });
    expect(megaSkinAttrs({ megaSkin: skin })).toEqual({ 'data-mega-skin': '' });
    expect(megaSkinAttrs({ megaSkin: { bg: '#000000' } })).toEqual({}); // the text-colour rule is only switched on when a text colour is chosen
  });

  it('is read from the saved menu item, ignoring bad values', () => {
    const [good] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaPanelBg: '#1a1033', megaPanelBorder: '#b8a4ff', megaPanelText: '#ffffff', megaPanelRadius: 24, children: [{ label: 'A', linkType: 'home' }] }], resolve);
    expect(good.megaSkin).toEqual({ bg: '#1a1033', border: '#b8a4ff', text: '#ffffff', radius: 24 });
    const [bad] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaPanelBg: 'red', megaPanelText: 'url(x)', megaPanelRadius: 99, children: [] }], resolve);
    expect(bad.megaSkin).toBeUndefined();
  });
});

describe('promo cards from the saved menu item', () => {
  it('reads colours, alignment, fill and the new places; drops bad colours', () => {
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', megaPromoSide: 'bottom', children: [{ label: 'A', linkType: 'home' }],
      megaPromos: [{ title: 'All lots', bgColor: '#b8a4ff', textColor: 'red', buttonBg: '#000000', align: 'center', fill: true }] }], resolve);
    expect(item.megaPromoSide).toBe('bottom');
    expect(item.promos?.[0]).toMatchObject({ bgColor: '#b8a4ff', buttonBg: '#000000', align: 'center', fill: true });
    expect(item.promos?.[0].textColor).toBeUndefined();
  });
});

describe('a column that fills itself', () => {
  const collections = [{ _id: 'c1', name: 'Summer', slug: 'summer', image: null }, { _id: 'c2', name: 'Winter', slug: 'winter', image: null }] as unknown as PublicCollectionSummary[];

  it('one column from the store, the others by hand', () => {
    const lookup = buildNavImageLookup([], collections, { vendors: [{ value: 'Carhartt', count: 3 }], categories: [] });
    const [item] = normalizeNavItems([{ label: 'Shop', linkType: 'home', menuStyle: 'mega', children: [
      { label: 'Collections', linkType: 'none', megaSource: 'collections' },
      { label: 'By hand', linkType: 'none', children: [{ label: 'Sale', linkType: 'home' }] },
      { label: 'Brands', linkType: 'none', megaSource: 'vendors', children: [{ label: 'ignored', linkType: 'home' }] },
    ] }], resolve, lookup);
    expect(item.children[0].children.map(c => c.label)).toEqual(['Summer', 'Winter']);
    expect(item.children[1].children.map(c => c.label)).toEqual(['Sale']);
    expect(item.children[2].children.map(c => c.label)).toEqual(['Carhartt']);
  });

  it('the navbar loads brands and categories when only a column asks for them', () => {
    const items: StorefrontNavItemSettings[] = [{ label: 'Shop', linkType: 'home', menuStyle: 'mega', children: [{ label: 'Brands', linkType: 'none', megaSource: 'vendors' }, { label: 'Cats', linkType: 'none', children: [{ label: 'deep', linkType: 'none', megaSource: 'categories' }] }] }];
    expect(navNeedsSources(items)).toEqual({ vendors: true, categories: true });
    expect(navNeedsSources([{ label: 'Shop', linkType: 'home', children: [] }])).toEqual({ vendors: false, categories: false });
  });
});

describe('Gravity mega menu with promo cards', () => {
  const base = (over: Partial<ResolvedStorefrontNavItem>): ResolvedStorefrontNavItem => ({
    id: 'shop', label: 'Shop', link: { to: '/' }, menuStyle: 'mega',
    children: [{ id: 'g', label: 'Brands', link: {}, imageUrl: null, children: [{ id: 'l', label: 'Adidas', link: { to: '/a' }, imageUrl: null, children: [] }] }],
    promos: [promo({ title: 'Tall picture', imageUrl: 'https://cdn.x/a.jpg' }), promo({ title: 'Second card', bgColor: '#b8a4ff' })], ...over,
  });
  it('the first promo stays the tall picture; the next ones are cards where the seller put them', () => {
    const side = html(<GravityMegaMenu item={base({})} />);
    expect(side).toContain('Tall picture');
    expect(side).toContain('Second card');
    expect(side.toLowerCase()).toContain('#b8a4ff');
    const top = html(<GravityMegaMenu item={base({ megaPromoSide: 'top' })} />);
    expect(top.indexOf('Second card')).toBeLessThan(top.indexOf('Adidas'));
    const bottom = html(<GravityMegaMenu item={base({ megaPromoSide: 'bottom' })} />);
    expect(bottom.indexOf('Second card')).toBeGreaterThan(bottom.indexOf('Adidas'));
  });
  it('a promo with text or a button is a card, never lost as the tall picture', () => {
    const one = html(<GravityMegaMenu item={base({ promos: [promo({ title: 'All lots', text: '119 lots', imageUrl: null })] })} />);
    expect(one).toContain('All lots');
    expect(one).toContain('Browse all');
  });
  it('the panel look is applied', () => {
    const out = html(<GravityMegaMenu item={base({ megaSkin: { bg: '#1a1033', text: '#ffffff', radius: 24 } })} />).toLowerCase();
    expect(out).toContain('#1a1033');
    expect(out).toContain('data-mega-skin');
  });
});
