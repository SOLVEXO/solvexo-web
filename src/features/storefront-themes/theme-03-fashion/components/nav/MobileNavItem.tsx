import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { NavAnchor } from '../../../navigation/NavAnchor';
import { NavBadge } from '../../../navigation/NavBadge';
import { isMegaItem } from '../../../navigation/megaNav';
import { fashionTheme as t } from '../../theme.config';
import { blockStyle } from '../../../blockStyle';
import { ts } from '@/utils/tStatic';
import { hasOwnViewAll, mobileMenuOptions } from '../../../navigation/mobileMenu';

function Toggle({ expanded, label, controls, onClick }: { expanded: boolean; label: string; controls: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={expanded} aria-controls={controls} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${label}`}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 p-0 transition-colors" style={{ background: expanded ? t.colors.selected : t.colors.bgAlt, color: expanded ? t.colors.selectedInk : t.colors.ink }}>
      {expanded ? <Minus size={15} /> : <Plus size={15} />}
    </button>
  );
}

const hasLink = (i: ResolvedStorefrontNavItem) => !!(i.link.to || i.link.href);

/** Open/closed state for one list of siblings. "One at a time" closes the others when one opens. */
function useSiblingsOpen() {
  const [ids, setIds] = useState<string[]>([]);
  const toggle = (id: string) => setIds(cur => cur.includes(id) ? cur.filter(x => x !== id) : t.mobileMenu.onlyOneOpen ? [id] : [...cur, id]);
  return { isOpen: (id: string) => ids.includes(id), toggle };
}

/** Nested accordion for any depth: each entry with children gets a +/- toggle; deeper levels are indented. */
function SubList({ items, depth, mega, parent, onNavigate }: { items: ResolvedStorefrontNavItem[]; depth: number; mega: boolean; parent: ResolvedStorefrontNavItem; onNavigate: () => void }) {
  const baseId = useId();
  const sib = useSiblingsOpen();
  const row = `1px solid ${t.colors.border}`;
  const indent = 18 + (depth - 1) * 14;
  const childStyle = { color: t.colors.ink, fontFamily: t.fonts.body, fontSize: 15 };
  const viewAll = t.mobileMenu.viewAll && hasLink(parent) && !hasOwnViewAll(items);
  return (
    <>
      {viewAll && (
        <NavAnchor link={parent.link} onClick={onNavigate} className="block no-underline" style={{ ...childStyle, padding: `13px 18px 13px ${indent}px`, fontWeight: 600 }}>{ts('nav.viewAll', 'View all')}</NavAnchor>
      )}
      {items.map((child, ci) => {
        const panelId = `${baseId}-${child.id}`;
        const open = mobileMenuOptions.phoneFlat || sib.isOpen(child.id);
        const divider = ci > 0 || viewAll ? { borderTop: row } : undefined;
        if (child.children.length === 0) {
          return <NavAnchor key={child.id} link={child.link} navStyle={child.style} onClick={onNavigate} className="block no-underline" style={{ ...childStyle, color: depth > 1 ? t.colors.inkMuted : t.colors.ink, padding: `13px 18px 13px ${indent}px`, ...divider }}>{child.label}<NavBadge badge={child.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>;
        }
        const gridWithImages = mega && depth === 1 && child.children.some(g => g.imageUrl);
        return (
          <div key={child.id} style={divider}>
            <div className="flex items-center justify-between gap-2 py-1.5 pr-2" style={{ paddingLeft: indent }}>
              {hasLink(child)
                ? <NavAnchor link={child.link} navStyle={child.style} onClick={onNavigate} className="flex-1 py-2 no-underline" style={{ ...childStyle, fontWeight: 600 }}>{child.label}<NavBadge badge={child.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
                : <button type="button" onClick={() => sib.toggle(child.id)} aria-expanded={open} aria-controls={panelId} className="flex-1 cursor-pointer border-0 bg-transparent py-2 text-left" style={{ ...childStyle, fontWeight: 600 }}>{child.label}</button>}
              {!mobileMenuOptions.phoneFlat && <Toggle expanded={open} label={child.label} controls={panelId} onClick={() => sib.toggle(child.id)} />}
            </div>
            {open && (
              <div id={panelId}>
                {gridWithImages ? (
                  <div className="grid grid-cols-3 gap-3 px-[18px] pb-4 pt-1">
                    {child.children.map(g => (
                      <NavAnchor key={g.id} link={g.link} navStyle={g.style} onClick={onNavigate} className="flex flex-col gap-1.5 no-underline" style={childStyle}>
                        <span className="block aspect-square w-full overflow-hidden" style={{ borderRadius: 16, background: t.colors.border }}>
                          {g.imageUrl && <img src={g.imageUrl} alt="" loading="lazy" className="block size-full object-cover" />}
                        </span>
                        <span className="text-xs font-medium leading-tight">{g.label}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></span>
                      </NavAnchor>
                    ))}
                  </div>
                ) : (
                  <SubList items={child.children} depth={depth + 1} mega={mega} parent={child} onNavigate={onNavigate} />
                )}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

/** One top-level mobile nav entry: a link plus, when it has children, a round +/- toggle that opens an accordion
 *  (any depth). `open`/`onToggle` come from the panel so "one at a time" can close the other top-level items. */
export function MobileNavItem({ item, onNavigate, open, onToggle }: { item: ResolvedStorefrontNavItem; onNavigate: () => void; open: boolean; onToggle: () => void }) {
  const baseId = useId();
  const mega = isMegaItem(item);
  const row = `1px solid ${t.colors.border}`;
  // the seller's own Style for this link (Header editor -> link -> Style), merged on, no wrapper
  const bs = blockStyle(item.style);
  const sty = (className: string, style: React.CSSProperties) => ({ className: `${className} ${bs?.className ?? ""}`.trim(), style: { ...style, ...bs?.style } });
  const top = { color: t.colors.ink, fontFamily: t.fonts.body, fontSize: 20, fontWeight: 500, letterSpacing: '-0.01em' } as const;

  if (item.children.length === 0) {
    return <NavAnchor link={item.link} onClick={onNavigate} {...sty("block no-underline", { ...top, padding: '16px 4px', borderBottom: row })}>{item.label}<NavBadge badge={item.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>;
  }

  const panelId = `${baseId}-panel`;
  return (
    <div style={{ borderBottom: row }}>
      <div className="flex items-center justify-between gap-2 py-2.5 pl-1">
        {hasLink(item)
          ? <NavAnchor link={item.link} onClick={onNavigate} {...sty("flex-1 py-1.5 no-underline", top)}>{item.label}<NavBadge badge={item.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
          : <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} {...sty("flex-1 cursor-pointer border-0 bg-transparent py-1.5 text-left", top)}>{item.label}<NavBadge badge={item.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></button>}
        {!mobileMenuOptions.phoneFlat && <Toggle expanded={open} label={item.label} controls={panelId} onClick={onToggle} />}
      </div>

      {(open || mobileMenuOptions.phoneFlat) && (
        <div id={panelId} className="mb-3 overflow-hidden" style={{ background: t.colors.bgAlt, borderRadius: 20 }}>
          <SubList items={item.children} depth={1} mega={mega} parent={item} onNavigate={onNavigate} />
        </div>
      )}
    </div>
  );
}
