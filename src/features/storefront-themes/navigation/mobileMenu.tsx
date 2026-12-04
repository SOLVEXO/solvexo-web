import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';
import type { ThemeSettingsFieldDef } from '../themeManifest';
import { NavAnchor } from './NavAnchor';

/** Menu options shared by every theme (seller settings `custom.menuStyleDesktop`, `custom.mobileMenu*`). Set by each theme's settings reader. */
export const mobileMenuOptions = { onlyOneOpen: true, viewAll: true, desktopAccordion: false, phoneFlat: false };

/** `phoneDefault` = how the theme's phone menu looked before this option existed, so saved stores do not change. */
export function readMobileMenu(ts: Record<string, unknown> | undefined | null, phoneDefault: 'accordion' | 'flat' = 'accordion'): void {
  mobileMenuOptions.onlyOneOpen = ts?.mobileMenuOpen !== 'many';
  mobileMenuOptions.viewAll = ts?.mobileMenuViewAll !== 'hide';
  mobileMenuOptions.desktopAccordion = ts?.menuStyleDesktop === 'accordion';
  const phone = ts?.mobileMenuStyle;
  mobileMenuOptions.phoneFlat = (phone === 'flat' || phone === 'accordion' ? phone : phoneDefault) === 'flat';
}

const DESKTOP_FIELD: ThemeSettingsFieldDef = { key: 'custom.menuStyleDesktop', label: 'Dropdown style (large screens)', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'normal', label: 'Normal dropdown' }, { value: 'accordion', label: 'Accordion list (tap the arrow to open)' }] }, helpText: 'How a menu item with sub-items opens on computers. Accordion shows only the main names; each arrow opens just its own sub-items (any depth). Mega menu items keep their own layout.' };

/** `desktop`: add the large-screen dropdown choice (only for themes whose desktop menu has a plain dropdown). */
export const mobileMenuFields = (desktop: boolean, phone = true): ThemeSettingsFieldDef[] => [
  ...(desktop ? [DESKTOP_FIELD] : []),
  ...(phone ? [{ key: 'custom.mobileMenuStyle', label: 'Phone menu style', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'accordion', label: 'Accordion (tap the arrow to open)' }, { value: 'flat', label: 'Flat list (everything visible)' }] }, helpText: 'Accordion keeps the phone menu short: each arrow opens only its own sub-items. Flat shows every item at once.' } as ThemeSettingsFieldDef] : []),
  { key: 'custom.mobileMenuOpen', label: 'Accordion: open sections', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'one', label: 'One at a time' }, { value: 'many', label: 'Several at once' }] }, helpText: 'Used when the menu is an accordion (phone, or large screens if you chose it). "One at a time" closes the others when one opens.' },
  { key: 'custom.mobileMenuViewAll', label: 'Accordion: "View all" link', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'show', label: 'Show' }, { value: 'hide', label: 'Hide' }] }, helpText: 'Adds a "View all" link at the top of each opened section (only for items that have their own link).' },
];

const hasLink = (i: ResolvedStorefrontNavItem) => !!(i.link.to || i.link.href);
/** The seller already added their own "View all" entry: do not add a second one. */
export const hasOwnViewAll = (items: ResolvedStorefrontNavItem[]) => items.some(i => i.label.trim().toLowerCase().split(' ').filter(Boolean).join(' ').startsWith('view all'));

interface Look {
  /** Label (with text case + badge) of an entry. */
  label: (item: ResolvedStorefrontNavItem, depth: number) => ReactNode;
  /** className/style of the clickable text at a depth (0 = top level). */
  link: (depth: number) => { className?: string; style?: CSSProperties };
  toggle: { className: string; style?: CSSProperties };
  /** Style of the panel holding the children of an entry at a depth. */
  panel?: (depth: number) => CSSProperties;
  row?: (depth: number) => { className?: string; style?: CSSProperties };
}

/** Headless nested accordion (any depth): each entry with children gets a chevron toggle; the theme supplies only the
 *  look. Honours "one at a time" and the "View all" link. `flat` shows every level at once, with no toggles. */
export function MobileAccordion({ items, onNavigate, look, parent, depth = 0, flat = false }: { items: ResolvedStorefrontNavItem[]; onNavigate: () => void; look: Look; parent?: ResolvedStorefrontNavItem; depth?: number; flat?: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const toggle = (id: string) => setIds(cur => cur.includes(id) ? cur.filter(x => x !== id) : mobileMenuOptions.onlyOneOpen ? [id] : [...cur, id]);
  const viewAll = !flat && !!parent && mobileMenuOptions.viewAll && hasLink(parent) && !hasOwnViewAll(items);
  return (
    <>
      {viewAll && parent && (
        <li style={{ listStyle: 'none' }}>
          <NavAnchor link={parent.link} onClick={onNavigate} {...look.link(depth)}><span style={{ fontWeight: 600 }}>{ts('nav.viewAll', 'View all')}</span></NavAnchor>
        </li>
      )}
      {items.map(it => {
        const kids = it.children.length > 0;
        const open = flat || ids.includes(it.id);
        const text = look.label(it, depth);
        const lp = look.link(depth);
        const row = look.row?.(depth);
        return (
          <li key={it.id} style={{ listStyle: 'none' }}>
            <div className={`flex items-center ${row?.className ?? ''}`.trim()} style={row?.style}>
              {kids && !flat && !hasLink(it)
                ? <button type="button" onClick={() => toggle(it.id)} aria-expanded={open} className={`${lp.className ?? ''} flex-1 cursor-pointer border-0 bg-transparent text-start`} style={lp.style}>{text}</button>
                : <NavAnchor link={it.link} navStyle={it.style} onClick={onNavigate} {...lp} className={`${lp.className ?? ''} flex-1`}>{text}</NavAnchor>}
              {kids && !flat && (
                <button type="button" onClick={() => toggle(it.id)} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${it.label}`} className={look.toggle.className} style={look.toggle.style}>
                  <ChevronDown size={18} aria-hidden style={{ transition: 'transform .2s', transform: open ? 'rotate(180deg)' : undefined }} />
                </button>
              )}
            </div>
            {kids && open && (
              <ul className="m-0 list-none p-0" style={look.panel?.(depth)}>
                <MobileAccordion items={it.children} onNavigate={onNavigate} look={look} parent={it} depth={depth + 1} flat={flat} />
              </ul>
            )}
          </li>
        );
      })}
    </>
  );
}
