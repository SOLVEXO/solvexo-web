import { cased } from '../../textCase';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { buildMegaColumns, isMegaLetter } from '../../navigation/megaNav';
import { MegaViewAll, SharedMegaBody, megaPanelStyle, megaWidthStyle, megaSkinStyle, megaSkinAttrs, usesSharedMegaLayout } from '../../navigation/MegaLayouts';
import { NavAnchor } from '../../navigation/NavAnchor';
import { MegaPromoCards } from '../../navigation/MegaPromoCards';
import { NavBadge } from '../../navigation/NavBadge';
import '../gravity-chrome.css';

/**
 * Gravity mega menu for ONE top-level item: its children are the column headings, their children the links,
 * and the item's image (or first promo image) is the tall picture on the right with its caption.
 * Opening and closing is pure CSS (hover or keyboard focus inside), exactly like the bar's other menus.
 */
/** Gravity's colours for the picture grid, sidebar and "View all" link. */
const TOK = { ink: '#252525', inkMuted: '#6b6b6b', border: '#e5e5e5', bg: '#ffffff', bgAlt: '#f4f4f4', accent: '#252525', accentInk: '#ffffff', radius: 0 };

export function GravityMegaMenu({ item }: { item: ResolvedStorefrontNavItem }) {
  const columns = buildMegaColumns(item, 4);
  const promos = item.promos ?? [];
  // The tall picture on the right is the item's own photo. A first promo that is only a picture (no text, button or colours) can still serve as it,
  // as it always did; every other promo is a card, placed where the seller chose.
  const first = promos[0];
  const legacy = !item.imageUrl && first?.imageUrl && !first.text && !first.buttonLabel && !first.bgColor ? first : null;
  const extra = legacy ? promos.slice(1) : promos;
  const image = item.imageUrl ?? legacy?.imageUrl ?? null;
  const caption = legacy?.title || item.label;
  const imgLink = legacy?.link ?? item.link;
  const cols = Math.min(Math.max(columns.length, 1), 6);
  return (
    <div className="gx-mega">
      <div className="gx-mega-in" style={{ ...megaWidthStyle(item), ...megaSkinStyle(item) }} {...megaSkinAttrs(item)}>
        {usesSharedMegaLayout(item) ? (
          <div className="min-w-0 flex-1" style={megaPanelStyle(item)}><MegaPromoCards promos={extra} side={item.megaPromoSide} slot="top" tokens={TOK} /><SharedMegaBody item={item} tokens={TOK} /><MegaViewAll item={item} tokens={TOK} /><MegaPromoCards promos={extra} side={item.megaPromoSide} slot="bottom" tokens={TOK} /></div>
        ) : (
        <div className="gx-mega-cols" style={{ ['--gv-mega-cols' as string]: cols, ...megaPanelStyle(item) }}>
          <MegaPromoCards promos={extra} side={item.megaPromoSide} slot="top" tokens={TOK} style={{ gridColumn: '1 / -1' }} />
          {columns.map(col => (
            <div key={col.id} className="gx-mega-col">
              {col.title && <h4><NavAnchor link={col.link} navStyle={col.style}>{cased('megaHeading', col.title)}<NavBadge badge={col.badge} fallbackBg="#ffffff" fallbackInk="#252525" /></NavAnchor></h4>}
              <ul>
                {col.links.map(l => isMegaLetter(l) ? (
                  <li key={`l-${l.letter}`} aria-hidden style={{ fontSize: 12, fontWeight: 700, opacity: 0.55, marginTop: 6 }}>{l.letter}</li>
                ) : (
                  <li key={l.id}><NavAnchor link={l.link} navStyle={l.style}>{cased('megaLink', l.label)}<NavBadge badge={l.badge} fallbackBg="#ffffff" fallbackInk="#252525" /></NavAnchor></li>
                ))}
              </ul>
            </div>
          ))}
          <div style={{ gridColumn: '1 / -1' }}><MegaViewAll item={item} tokens={TOK} /></div>
          <MegaPromoCards promos={extra} side={item.megaPromoSide} slot="bottom" tokens={TOK} style={{ gridColumn: '1 / -1' }} />
        </div>
        )}
        <MegaPromoCards promos={extra} side={item.megaPromoSide} tokens={TOK} width={240} style={{ marginInlineStart: 24 }} />
        {image && (
          <NavAnchor link={imgLink} className="gx-mega-img">
            <img src={image} alt="" loading="lazy" />
            <span>{cased('megaHeading', caption)}</span>
          </NavAnchor>
        )}
      </div>
    </div>
  );
}
