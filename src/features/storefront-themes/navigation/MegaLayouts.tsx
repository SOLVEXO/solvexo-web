import { useState, type CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';
import { cased } from '../textCase';
import { NavAnchor } from './NavAnchor';
import { NavBadge } from './NavBadge';
import type { PromoTokens } from './MegaPromoCards';

/**
 * The mega panel layouts that are the same in every theme: the picture grid, the sidebar (hovered link on the left, its links on the
 * right), the "View all" link and the panel's height limit. Each theme passes its own colours/corner radius (`PromoTokens`), so
 * the shape is shared but the look stays the theme's. The plain column layouts come from `buildMegaColumns` (megaNav.ts).
 */

/** Height limit chosen for this item, else the theme's own (`fallback`, any CSS size). */
export function megaPanelStyle(item: ResolvedStorefrontNavItem, fallback?: string): CSSProperties {
  const max = item.megaMaxHeight ? `${item.megaMaxHeight}px` : fallback;
  return max ? { maxHeight: max, overflowY: 'auto' } : {};
}

/** The seller's own panel width (px, never wider than the screen); nothing when they left it on the theme's own. */
export function megaWidthStyle(item: ResolvedStorefrontNavItem): CSSProperties {
  return item.megaWidth ? { width: `min(${item.megaWidth}px, 96vw)`, maxWidth: '96vw' } : {};
}

/** The seller's own panel look (background, border, text colour, corner radius), only the parts they set. Spread AFTER the theme's own
 *  panel style so it wins, and put `megaSkinAttrs(item)` on the same element: it switches on the text-colour rule in index.css
 *  (theme links set their colour inline, so inheritance alone would not reach them). Nothing set = nothing changes. */
export function megaSkinStyle(item: Pick<ResolvedStorefrontNavItem, 'megaSkin'>): CSSProperties {
  const s = item.megaSkin;
  if (!s) return {};
  return {
    ...(s.bg ? { background: s.bg } : {}),
    ...(s.border ? { border: `1px solid ${s.border}` } : {}),
    ...(s.text ? { color: s.text, ['--mega-ink' as string]: s.text } : {}),
    ...(s.radius !== undefined ? { borderRadius: s.radius } : {}),
  };
}
export function megaSkinAttrs(item: Pick<ResolvedStorefrontNavItem, 'megaSkin'>): { 'data-mega-skin'?: string } {
  return item.megaSkin?.text ? { 'data-mega-skin': '' } : {};
}

/** CSS `order` for the promo cards: the seller's side choice (auto = leave it where the theme puts it). Works because the panel body is a flex row. */
export function megaPromoOrder(item: { megaPromoSide?: 'auto' | 'left' | 'right' | 'top' | 'bottom' }): CSSProperties {
  // on the left the card needs room on its inside edge instead of its outside one, or it touches the column next to it
  return item.megaPromoSide === 'left' ? { order: -1, paddingInlineStart: 0, paddingInlineEnd: 24 } : item.megaPromoSide === 'right' ? { order: 99 } : {};
}

/** Does this item use one of the layouts drawn by this file (and not the columns)? */
export const usesSharedMegaLayout = (item: ResolvedStorefrontNavItem): boolean => item.megaLayout === 'grid' || item.megaLayout === 'sidebar';

export function MegaViewAll({ item, tokens: t }: { item: ResolvedStorefrontNavItem; tokens: Pick<PromoTokens, 'ink' | 'accent'> }) {
  const own = item.megaFooter;
  const link = own?.link ?? item.link;
  if ((!item.megaViewAll && !own) || !(link.to || link.href)) return null;
  return (
    <div className="mt-4 border-t pt-3" style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)' }}>
      <NavAnchor link={link} navStyle={item.style} className="inline-flex items-center gap-1 text-sm font-semibold no-underline" style={{ color: t.accent }}>
        {own ? own.label : ts('pg.view_all_label', 'View all {{label}}', { label: item.label })}<ChevronRight size={14} aria-hidden className="rtl:rotate-180" />
      </NavAnchor>
    </div>
  );
}

/** Picture tiles: every first-level link is a card with its picture (the linked category/collection image when none was set). */
export function MegaGrid({ item, tokens: t }: { item: ResolvedStorefrontNavItem; tokens: PromoTokens }) {
  const cols = Math.min(8, Math.max(2, item.megaColumns || 4));
  return (
    <ul data-mega-grid className="m-0 grid min-w-0 flex-1 list-none content-start gap-4 p-0" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {item.children.map(c => (
        <li key={c.id} className="min-w-0">
          <NavAnchor link={c.link} navStyle={c.style} className="block no-underline" style={{ color: t.ink }}>
            <span className="block overflow-hidden" style={{ borderRadius: t.radius, background: t.bgAlt, aspectRatio: '4 / 3', border: `1px solid ${t.border}` }}>
              {c.imageUrl
                ? <img src={c.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                : <span aria-hidden className="grid size-full place-items-center text-2xl font-semibold" style={{ color: t.inkMuted, fontFamily: t.fontDisplay }}>{c.label.trim().charAt(0).toUpperCase()}</span>}
            </span>
            <span className="mt-2 block text-sm font-medium" style={{ fontFamily: t.fontDisplay }}>{cased('megaLink', c.label)}<NavBadge badge={c.badge} fallbackBg={t.accent} fallbackInk={t.accentInk} /></span>
          </NavAnchor>
        </li>
      ))}
    </ul>
  );
}

/** First-level links on the left; hovering/focusing one shows its own links on the right. */
export function MegaSidebar({ item, tokens: t }: { item: ResolvedStorefrontNavItem; tokens: PromoTokens }) {
  const [active, setActive] = useState(() => item.children.find(c => c.children.length > 0)?.id ?? item.children[0]?.id);
  const current = item.children.find(c => c.id === active) ?? item.children[0];
  return (
    <div className="grid min-w-0 flex-1" style={{ gridTemplateColumns: '240px 1fr', minHeight: 200 }}>
      <ul className="m-0 list-none p-0 pe-2" style={{ borderInlineEnd: `1px solid ${t.border}` }}>
        {item.children.map(c => (
          <li key={c.id} onMouseEnter={() => setActive(c.id)}>
            <NavAnchor link={c.link} navStyle={c.style} onFocus={() => setActive(c.id)} className="flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-semibold no-underline"
              style={{ color: t.ink, background: c.id !== current?.id ? 'transparent' : item.megaSkin?.text ? 'color-mix(in srgb, currentColor 14%, transparent)' : t.bgAlt }}>
              <span>{cased('megaLink', c.label)}<NavBadge badge={c.badge} fallbackBg={t.accent} fallbackInk={t.accentInk} /></span>
              {c.children.length > 0 && <ChevronRight size={14} aria-hidden className="rtl:rotate-180" />}
            </NavAnchor>
          </li>
        ))}
      </ul>
      <ul className="m-0 grid list-none content-start gap-x-6 p-4 ps-6 sm:grid-cols-2">
        {current?.children.map(g => (
          <li key={g.id}>
            <NavAnchor link={g.link} navStyle={g.style} className="block py-1.5 text-sm no-underline hover:underline" style={{ color: t.ink }}>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.accent} fallbackInk={t.accentInk} /></NavAnchor>
          </li>
        ))}
        {current && current.children.length === 0 && (
          <li><NavAnchor link={current.link} navStyle={current.style} className="block py-1.5 text-sm font-semibold no-underline hover:underline" style={{ color: t.accent }}>{ts('pg.shop_now', 'Shop now')}</NavAnchor></li>
        )}
      </ul>
    </div>
  );
}

/** The shared layout for an item that picked grid or sidebar (null for the column layouts, which each theme lays out from buildMegaColumns). */
export function SharedMegaBody({ item, tokens }: { item: ResolvedStorefrontNavItem; tokens: PromoTokens }) {
  if (item.megaLayout === 'grid') return <MegaGrid item={item} tokens={tokens} />;
  if (item.megaLayout === 'sidebar') return <MegaSidebar item={item} tokens={tokens} />;
  return null;
}
