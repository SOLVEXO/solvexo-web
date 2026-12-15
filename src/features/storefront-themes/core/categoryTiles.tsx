import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { CategoryNode } from '@/api/services/categories';
import type { StorefrontLinkSettings } from '@/features/storefront/StorefrontContext';

/** One card of a "Category Grid" section. Every theme draws its own look; the WHAT (which categories, in which order, with which
 *  name / photo / link) is decided here once, so all themes behave the same. */
export interface CategoryTile extends CategoryNode {
  /** The seller's own title for this card (blank = the category's name). */
  titleOverride?: string;
  /** Where the card goes: the seller's own link, or (blank) the category's page. */
  to?: string;
  href?: string;
  newTab?: boolean;
}

type Resolve = (link: StorefrontLinkSettings) => { to?: string; href?: string; newTab?: boolean } | null | undefined;

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');

interface TileOverride { categoryId?: unknown; title?: unknown; imageUrl?: unknown; link?: unknown }

/** The cards of a Category Grid: the categories the seller picked (in that order), with the optional per-card overrides in
 *  `settings.tiles` (title, photo, link). With nothing picked: the first `fallbackCount` top-level categories. */
export function buildCategoryTiles(settings: Record<string, unknown>, all: CategoryNode[], fallback: CategoryNode[], resolveLink: Resolve): CategoryTile[] {
  const chosen = (Array.isArray(settings.categoryIds) ? settings.categoryIds : []).filter((x): x is string => typeof x === 'string');
  const overrides = new Map<string, TileOverride>();
  for (const t of Array.isArray(settings.tiles) ? (settings.tiles as TileOverride[]) : []) {
    if (t && typeof t === 'object' && typeof t.categoryId === 'string') overrides.set(t.categoryId, t);
  }
  const base = chosen.length
    ? chosen.map(id => all.find(c => c._id === id)).filter((c): c is CategoryNode => !!c)
    : fallback;
  return base.map(c => {
    const o = overrides.get(c._id);
    if (!o) return c;
    const link = o.link && typeof o.link === 'object' ? resolveLink(o.link as StorefrontLinkSettings) : null;
    const hasLink = !!(link && (link.to || link.href));
    return {
      ...c,
      image: str(o.imageUrl) || c.image,
      titleOverride: str(o.title) || undefined,
      ...(hasLink ? { to: link!.to, href: link!.href, newTab: !!link!.newTab } : {}),
    };
  });
}

/** The card's link: the seller's own link when set, otherwise the category page. Outside links open as a plain anchor. */
export function TileLink({ tile, children, ...rest }: { tile: CategoryTile; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  if (tile.href) {
    return <a href={tile.href} {...(tile.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{children}</a>;
  }
  return <Link to={tile.to || `/category/${tile.slug || tile._id}`} {...(tile.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{children}</Link>;
}
