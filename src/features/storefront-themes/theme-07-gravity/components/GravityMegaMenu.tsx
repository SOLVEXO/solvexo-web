import { cased } from '../../textCase';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { buildMegaColumns, isMegaLetter } from '../../navigation/megaNav';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavBadge } from '../../navigation/NavBadge';
import '../gravity-chrome.css';

/**
 * Gravity mega menu for ONE top-level item: its children are the column headings, their children the links,
 * and the item's image (or first promo image) is the tall picture on the right with its caption.
 * Opening and closing is pure CSS (hover or keyboard focus inside), exactly like the bar's other menus.
 */
export function GravityMegaMenu({ item }: { item: ResolvedStorefrontNavItem }) {
  const columns = buildMegaColumns(item, 4);
  const promo = item.promos?.[0];
  const image = item.imageUrl ?? promo?.imageUrl ?? null;
  const caption = promo?.title || item.label;
  const imgLink = promo?.link ?? item.link;
  const cols = Math.min(Math.max(columns.length, 1), 6);
  return (
    <div className="gx-mega">
      <div className="gx-mega-in">
        <div className="gx-mega-cols" style={{ ['--gv-mega-cols' as string]: cols }}>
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
        </div>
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
