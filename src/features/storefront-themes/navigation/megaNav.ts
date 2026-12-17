import { useCallback, useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import type { StorefrontLinkSettings, StorefrontNavItemSettings, ResolvedStorefrontNavItem, ResolvedMegaPromo } from '@/features/storefront/StorefrontContext';
import { sectionAllowed, type SectionRuleContext } from '../sectionRules';
import type { CategoryNode } from '@/api/services/categories';
import type { PublicCollectionSummary } from '@/api/services/collections';
import { localizeMenuItemLabel } from '@/utils/localize';

/** Theme-agnostic navigation logic shared by every theme's navbar. The
 *  PRESENTATION (a mega panel, its columns, tiles, motion, the mobile
 *  accordion) lives in each theme's own component — only the data shaping and
 *  open/close behaviour are shared here. */

export interface NavImageLookup {
  category: Map<string, string>;
  collection: Map<string, string>;
  /** The store's collections and brands (vendors), for a mega panel the seller set to fill itself. */
  collections: PublicCollectionSummary[];
  vendors: { value: string; count: number; logoUrl?: string | null }[];
  categories: { id: string; name: string; slug: string; count: number }[];
}

/** What the navbar loads from the catalog for panels set to fill themselves (see useNavSources). */
export interface NavCatalogSources {
  vendors: { value: string; count: number; logoUrl?: string | null }[];
  categories: { id: string; name: string; slug: string; count: number }[];
}

/** Category/collection images by id, so a mega tile linked to a category or
 *  collection shows that image automatically when the seller set none. */
export function buildNavImageLookup(categories: CategoryNode[], collections: PublicCollectionSummary[], sources: NavCatalogSources = { vendors: [], categories: [] }): NavImageLookup {
  const category = new Map<string, string>();
  const walk = (nodes: CategoryNode[]) => {
    for (const node of nodes) {
      if (node.image) category.set(node._id, node.image);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(categories);
  const collection = new Map<string, string>();
  for (const c of collections) if (c.image) collection.set(c._id, c.image);
  return { category, collection, collections, vendors: sources.vendors, categories: sources.categories };
}

/** The store-wide mega panel design (Theme Settings → Mega menu): layout, columns, width, height, "View all", promo side. It is the DEFAULT for every mega item; an item that sets its own value (Navigation) overrides it, one left on "Same as theme" follows it. Set by `readMobileMenu`. */
export const megaDefaults = { layout: 'columns' as 'columns' | 'az' | 'grid' | 'sidebar', columns: 0, width: 0, maxHeight: 0, viewAll: false, promoSide: 'auto' as 'auto' | 'left' | 'right' | 'top' | 'bottom' };

const EMPTY_LOOKUP: NavImageLookup = { category: new Map(), collection: new Map(), collections: [], vendors: [], categories: [] };

/** Turns saved nav settings (inline header blocks or a standalone Menu — the
 *  same recursive shape) into render-ready items. Items saved without an id
 *  (inline header children) get a stable positional one so React keys and
 *  open-state ids never collide on duplicate labels. */
export function normalizeNavItems(
  items: StorefrontNavItemSettings[],
  resolveLink: (link: StorefrontLinkSettings) => { to?: string; href?: string; newTab?: boolean },
  lookup: NavImageLookup = EMPTY_LOOKUP,
  idPrefix = 'nav',
  locale = 'en',
  /** The visitor (signed in?, country, language, time): items whose show-when rules say no are left out, with their sub-items. Absent = show everything (the editor). */
  rules?: SectionRuleContext,
): ResolvedStorefrontNavItem[] {
  const out: ResolvedStorefrontNavItem[] = [];
  items.forEach((item, index) => {
    if (rules && !sectionAllowed(item as unknown as Record<string, unknown>, rules)) return;
    const id = item.id || `${idPrefix}-${index}`;
    const linkedImage = item.linkType === 'category' && item.categoryId ? lookup.category.get(item.categoryId)
      : item.linkType === 'collection' && item.collectionId ? lookup.collection.get(item.collectionId)
      : undefined;
    out.push({
      id,
      style: item.style && typeof item.style === 'object' ? item.style : undefined,
      label: localizeMenuItemLabel(item, locale),
      link: resolveLink(item),
      menuStyle: item.menuStyle === 'mega' ? 'mega' : 'dropdown',
      imageUrl: item.imageUrl || linkedImage || null,
      badge: normalizeBadge(item),
      megaLayout: item.megaLayout === 'az' || item.megaLayout === 'grid' || item.megaLayout === 'sidebar' || item.megaLayout === 'columns' ? item.megaLayout : megaDefaults.layout,
      megaWidth: typeof item.megaWidth === 'number' && item.megaWidth >= 300 && item.megaWidth <= 2400 ? Math.round(item.megaWidth) : megaDefaults.width,
      megaMaxHeight: typeof item.megaMaxHeight === 'number' && item.megaMaxHeight >= 100 && item.megaMaxHeight <= 2000 ? Math.round(item.megaMaxHeight) : megaDefaults.maxHeight,
      megaPromoSide: item.megaPromoSide === 'left' || item.megaPromoSide === 'right' || item.megaPromoSide === 'top' || item.megaPromoSide === 'bottom' ? item.megaPromoSide : megaDefaults.promoSide,
      megaHeading: typeof item.megaHeading === 'string' ? item.megaHeading.trim().slice(0, 120) : '',
      megaFooter: typeof item.megaFooterLabel === 'string' && item.megaFooterLabel.trim()
        ? { label: item.megaFooterLabel.trim().slice(0, 120), link: item.megaFooterLink ? resolveLink(item.megaFooterLink) : resolveLink(item) }
        : null,
      megaViewAll: item.megaViewAll === true || megaDefaults.viewAll,
      megaColumns: typeof item.megaColumns === 'number' && item.megaColumns >= 2 && item.megaColumns <= 8 ? Math.round(item.megaColumns) : megaDefaults.columns,
      megaSkin: normalizeSkin(item),
      promos: normalizePromos(item, resolveLink),
      children: autoSourceChildren(item, id, lookup) ?? normalizeNavItems(item.children ?? [], resolveLink, lookup, id, locale, rules),
    });
  });
  return out;
}

/** A mega panel the seller set to fill itself: its links come from the catalog (collections, or brands as search links) instead of the hand-made list. null = use the seller's own children. */
function autoSourceChildren(item: StorefrontNavItemSettings, id: string, lookup: NavImageLookup): ResolvedStorefrontNavItem[] | null {
  const leaf = (key: string, label: string, to: string, imageUrl: string | null = null): ResolvedStorefrontNavItem => ({ id: `${id}-${key}`, label, link: { to }, imageUrl, badge: null, children: [] });
  if (item.megaSource === 'collections') return lookup.collections.map(c => leaf(c._id, c.name, `/collections/${c.slug || c._id}`, c.image || null));
  if (item.megaSource === 'categories') return lookup.categories.map(c => leaf(c.id, c.name, `/category/${c.slug || c.id}`));
  if (item.megaSource === 'vendors') return lookup.vendors.map(v => leaf(v.value, v.value, `/search?filter.p.vendor=${encodeURIComponent(v.value)}`, v.logoUrl || null));
  return null;
}

/** Which catalog lists do the items ask to be filled from? The navbar then fetches only those, once. */
export function navNeedsSources(items: StorefrontNavItemSettings[]): { vendors: boolean; categories: boolean } {
  // a COLUMN (a first-level item of a mega panel) can fill itself too, so look at every level
  const has = (list: StorefrontNavItemSettings[], source: 'vendors' | 'categories'): boolean => list.some(i => i.megaSource === source || has(i.children ?? [], source));
  return { vendors: has(items, 'vendors'), categories: has(items, 'categories') };
}

/** The header's menu items (blocks as saved on the theme header) → which catalog lists they need. */
export function blocksNeedSources(blocks: { type: string; settings: unknown }[] | undefined): { vendors: boolean; categories: boolean } {
  return navNeedsSources((blocks ?? []).filter(b => b.type === 'nav_link').map(b => b.settings as StorefrontNavItemSettings));
}

const HEX6 = /^#[0-9a-fA-F]{6}$/;

export function normalizeBadge(item: StorefrontNavItemSettings): ResolvedStorefrontNavItem['badge'] {
  const text = typeof item.badge === 'string' ? item.badge.trim().slice(0, 12) : '';
  if (!text) return null;
  return { text, color: typeof item.badgeColor === 'string' && HEX6.test(item.badgeColor) ? item.badgeColor : null };
}

const hex = (v: unknown): string | undefined => (typeof v === 'string' && HEX6.test(v) ? v : undefined);

/** The seller's own panel look, only the parts they set (absent = the theme's own). */
function normalizeSkin(item: StorefrontNavItemSettings): ResolvedStorefrontNavItem['megaSkin'] {
  const bg = hex(item.megaPanelBg), border = hex(item.megaPanelBorder), text = hex(item.megaPanelText);
  const radius = typeof item.megaPanelRadius === 'number' && item.megaPanelRadius > 0 && item.megaPanelRadius <= 48 ? Math.round(item.megaPanelRadius) : undefined;
  return bg || border || text || radius !== undefined ? { bg, border, text, radius } : undefined;
}

function normalizePromos(item: StorefrontNavItemSettings, resolveLink: (link: StorefrontLinkSettings) => { to?: string; href?: string; newTab?: boolean }): ResolvedMegaPromo[] {
  const https = (v: unknown) => (typeof v === 'string' && /^https:\/\//i.test(v.trim()) ? v.trim() : null);
  return (Array.isArray(item.megaPromos) ? item.megaPromos : []).slice(0, 12).flatMap(p => {
    const imageUrl = https(p?.imageUrl);
    const title = typeof p?.title === 'string' ? p.title.trim() : '';
    if (!imageUrl && !title) return [];
    return [{ imageUrl, title, text: typeof p?.text === 'string' ? p.text.trim() : '', buttonLabel: typeof p?.buttonLabel === 'string' ? p.buttonLabel.trim() : '', badge: typeof p?.badge === 'string' ? p.badge.trim().slice(0, 30) : '', link: p?.link ? resolveLink(p.link) : {},
      bgColor: hex(p?.bgColor), textColor: hex(p?.textColor), buttonBg: hex(p?.buttonBg), buttonText: hex(p?.buttonText), badgeBg: hex(p?.badgeBg), badgeText: hex(p?.badgeText),
      align: p?.align === 'center' ? 'center' as const : undefined, fill: p?.fill === true ? true : undefined }];
  });
}

/** Does any item (at any level) have a schedule? Then the navbar re-checks the clock once a minute. */
export function navHasSchedule(items: StorefrontNavItemSettings[]): boolean {
  return items.some(i => !!i.showFrom || !!i.showUntil || navHasSchedule(i.children ?? []));
}

/** A top-level item renders as a mega panel only when the seller chose it AND
 *  it actually has children — an empty mega is just a link. */
export function isMegaItem(item: ResolvedStorefrontNavItem): boolean {
  return item.menuStyle === 'mega' && item.children.length > 0;
}

const CLOSE_DELAY_MS = 160;

/** Open/close state for the desktop mega panel. Hover opens (with a short
 *  close delay so the pointer can cross the gap into the panel), a chevron
 *  button toggles for keyboard/touch, Escape / outside click / focus leaving
 *  / navigating all close it. */
export function useMegaNav() {
  const { pathname } = useLocation();
  // Remember the path the panel was opened on: a route change then closes it
  // without a state-sync effect.
  const [state, setState] = useState<{ id: string; path: string } | null>(null);
  const openId = state && state.path === pathname ? state.id : null;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const open = useCallback((id: string) => {
    clearTimer();
    setState({ id, path: pathname });
  }, [clearTimer, pathname]);
  const closeNow = useCallback(() => {
    clearTimer();
    setState(null);
  }, [clearTimer]);
  const scheduleClose = useCallback(() => {
    clearTimer();
    timer.current = setTimeout(() => { setState(null); timer.current = null; }, CLOSE_DELAY_MS);
  }, [clearTimer]);
  const toggle = useCallback((id: string) => {
    clearTimer();
    setState(cur => (cur && cur.id === id && cur.path === pathname ? null : { id, path: pathname }));
  }, [clearTimer, pathname]);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeNow(); };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) closeNow();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [openId, closeNow]);

  /** Spread on the `<header>`: ref for outside-click, onBlur closes when keyboard focus leaves the header entirely. */
  const headerProps = {
    ref: rootRef as RefObject<HTMLElement | null>,
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (openId && !e.currentTarget.contains(e.relatedTarget as Node | null)) closeNow();
    },
  };

  return { openId, open, toggle, scheduleClose, closeNow, keepOpen: clearTimer, headerProps };
}

/** One link inside a mega column: a real link, or an A-Z letter heading. */
export type MegaColumnLink = ResolvedStorefrontNavItem | { letter: string };
export const isMegaLetter = (l: MegaColumnLink): l is { letter: string } => 'letter' in l;

export interface MegaColumn {
  id: string;
  /** Column heading (absent = none). */
  title?: string;
  link: ResolvedStorefrontNavItem['link'];
  badge?: ResolvedStorefrontNavItem['badge'];
  style?: ResolvedStorefrontNavItem['style'];
  imageUrl?: string | null;
  links: MegaColumnLink[];
}

/** Roughly how many links one column holds before a long flat list is split into another column. */
const LINKS_PER_COLUMN = 8;

function chunkEvenly<T>(list: T[], parts: number): T[][] {
  const size = Math.ceil(list.length / Math.max(1, parts));
  return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
}

/** Links grouped under A-Z letters (anything else under #), split over `parts` columns without cutting a letter in half when avoidable. */
function azColumns(id: string, links: ResolvedStorefrontNavItem[], parts: number): MegaColumn[] {
  const buckets = new Map<string, ResolvedStorefrontNavItem[]>();
  [...links].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })).forEach(l => {
    const first = l.label.trim().charAt(0).toUpperCase();
    const key = /[A-Z]/.test(first) ? first : '#';
    buckets.set(key, [...(buckets.get(key) ?? []), l]);
  });
  const letters = [...buckets.entries()].sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)));
  const target = Math.ceil((links.length + letters.length) / Math.max(1, parts));
  const cols: MegaColumn[] = [];
  let cur: MegaColumnLink[] = [];
  for (const [letter, group] of letters) {
    if (cur.length > 0 && cur.length + group.length + 1 > target && cols.length < parts - 1) { cols.push({ id: `${id}-az${cols.length}`, link: {}, links: cur }); cur = []; }
    cur.push({ letter }, ...group);
  }
  if (cur.length) cols.push({ id: `${id}-az${cols.length}`, link: {}, links: cur });
  return cols;
}

/**
 * The columns of one mega panel, the same for EVERY theme (each theme only paints them).
 * - A child with sub-links is its own column; with `imageColumns`, a child carrying a picture is too.
 * - The remaining plain links share one column under the item's own name, and a long flat list is split
 *   into several balanced columns instead of one endless column.
 * - `megaLayout: 'az'` groups every link under its first letter.
 * @param fallbackColumns the theme's own column count, used when the seller did not pick one for this item.
 */
export function buildMegaColumns(item: ResolvedStorefrontNavItem, fallbackColumns: number, opts: { imageColumns?: boolean } = {}): MegaColumn[] {
  const parts = Math.max(1, item.megaColumns || fallbackColumns);
  const isGroup = (c: ResolvedStorefrontNavItem) => c.children.length > 0 || (!!opts.imageColumns && !!c.imageUrl);
  const groups = item.children.filter(isGroup);
  const loose = item.children.filter(c => !isGroup(c));
  if (item.megaLayout === 'az') {
    return azColumns(item.id, [...loose, ...groups.flatMap(g => g.children)], parts);
  }
  const head = (): Pick<MegaColumn, 'title' | 'link' | 'badge' | 'style'> => ({ title: item.megaHeading || item.label, link: item.link, badge: item.badge, style: item.style });
  const looseColumns: MegaColumn[] = loose.length === 0 ? []
    : groups.length > 0 || loose.length <= LINKS_PER_COLUMN
      ? [{ id: `${item.id}-loose`, ...head(), links: loose }]
      : chunkEvenly(loose, Math.min(parts, Math.ceil(loose.length / LINKS_PER_COLUMN))).map((chunk, i) => ({ id: `${item.id}-loose${i}`, ...(i === 0 ? head() : { link: {} }), links: chunk }));
  return [
    ...looseColumns,
    ...groups.map(g => ({ id: g.id, title: g.label, link: g.link, badge: g.badge, style: g.style, imageUrl: g.imageUrl, links: g.children })),
  ];
}
