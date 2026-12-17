import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Minus, Plus } from 'lucide-react';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';
import type { ThemeSettingsFieldDef } from '../themeManifest';
import { NavAnchor } from './NavAnchor';
import { megaDefaults } from './megaNav';

/** Menu options shared by every theme (seller settings `custom.menuStyleDesktop`, `custom.mobileMenu*`). Set by each theme's settings reader. */
export const mobileMenuOptions = { onlyOneOpen: true, viewAll: true, desktopAccordion: false, desktopFlyout: false, desktopFlyoutClick: false, desktopColumns: false, desktopDrill: false, desktopCustom: false, desktopParentsOnly: false, desktopArrow: 'chevron' as 'chevron' | 'plus' | 'none', desktopWidth: 'auto', desktopRadius: 'default', desktopShadow: 'default', desktopSubSize: 'default', desktopSubIndent: 'default', phoneFlat: false };

/** `phoneDefault` = how the theme's phone menu looked before this option existed, so saved stores do not change. */
export function readMobileMenu(ts: Record<string, unknown> | undefined | null, phoneDefault: 'accordion' | 'flat' = 'accordion'): void {
  mobileMenuOptions.onlyOneOpen = ts?.mobileMenuOpen !== 'many';
  mobileMenuOptions.viewAll = ts?.mobileMenuViewAll !== 'hide';
  const desk = ts?.menuStyleDesktop;
  mobileMenuOptions.desktopAccordion = desk === 'accordion';
  mobileMenuOptions.desktopFlyout = desk === 'flyout' || desk === 'flyout-click';
  mobileMenuOptions.desktopFlyoutClick = desk === 'flyout-click';
  mobileMenuOptions.desktopColumns = desk === 'columns';
  mobileMenuOptions.desktopDrill = desk === 'drill';
  mobileMenuOptions.desktopCustom = mobileMenuOptions.desktopAccordion || mobileMenuOptions.desktopFlyout || mobileMenuOptions.desktopColumns || mobileMenuOptions.desktopDrill;
  mobileMenuOptions.desktopParentsOnly = desk === 'parents';
  const pick = (v: unknown) => (typeof v === 'string' && v ? v : 'default');
  mobileMenuOptions.desktopArrow = ts?.menuArrowDesktop === 'plus' || ts?.menuArrowDesktop === 'none' ? ts.menuArrowDesktop : 'chevron';
  mobileMenuOptions.desktopWidth = pick(ts?.menuPanelWidth);
  mobileMenuOptions.desktopRadius = pick(ts?.menuPanelRadius);
  mobileMenuOptions.desktopShadow = pick(ts?.menuPanelShadow);
  mobileMenuOptions.desktopSubSize = pick(ts?.menuSubSize);
  mobileMenuOptions.desktopSubIndent = pick(ts?.menuSubIndent);
  const num = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : 0);
  const lay = ts?.megaLayout;
  megaDefaults.layout = lay === 'az' || lay === 'grid' || lay === 'sidebar' ? lay : 'columns';
  megaDefaults.columns = num(ts?.megaColumns);
  megaDefaults.width = num(ts?.megaWidth);
  megaDefaults.maxHeight = num(ts?.megaMaxHeight);
  megaDefaults.viewAll = ts?.megaViewAll === 'show';
  megaDefaults.promoSide = ts?.megaPromoSide === 'left' || ts?.megaPromoSide === 'right' || ts?.megaPromoSide === 'top' || ts?.megaPromoSide === 'bottom' ? ts.megaPromoSide : 'auto';
  const phone = ts?.mobileMenuStyle;
  mobileMenuOptions.phoneFlat = (phone === 'flat' || phone === 'accordion' ? phone : phoneDefault) === 'flat';
}

const opt = (value: string, label: string) => ({ value, label });
const DESK_HELP = 'How a menu item with sub-items opens on computers. Mega menu items keep their own layout.';
const NORMAL = opt('normal', 'Normal dropdown (all sub-items shown)');
const ACCORDION = opt('accordion', 'Accordion list (tap the arrow to open)');
const PARENTS = opt('parents', 'Main names only (no sub-items)');
const deskSelect = (options: { value: string; label: string }[], helpText: string): ThemeSettingsFieldDef => ({ key: 'custom.menuStyleDesktop', label: 'Dropdown style (large screens)', group: 'Mega menu', control: { kind: 'select', options }, helpText });
const sel = (key: string, label: string, options: { value: string; label: string }[], helpText?: string): ThemeSettingsFieldDef => ({ key: `custom.${key}`, label, group: 'Mega menu', control: { kind: 'select', options }, helpText });

/** `full`: every style (normal, accordion, side flyout, columns, two-column, main names) plus the look controls.
 *  `panel`: themes whose desktop menu is a full-width panel (normal, accordion, main names). `minimal`: normal or main names only. */
export type DesktopMenuMode = 'full' | 'panel' | 'minimal';
const ARROW_FIELD = sel('menuArrowDesktop', 'Dropdown arrow', [opt('chevron', 'Arrow  >'), opt('plus', 'Plus / minus  +  \u2212'), opt('none', 'No arrow (flyout opens on hover only)')], 'The mark beside an item that has sub-items, in the accordion and side flyout styles.');
const desktopFields = (mode: DesktopMenuMode): ThemeSettingsFieldDef[] => {
  if (mode === 'minimal') return [deskSelect([NORMAL, PARENTS], DESK_HELP + ' Main names only hides the sub-items.')];
  if (mode === 'panel') return [deskSelect([NORMAL, ACCORDION, PARENTS], DESK_HELP + ' Accordion: each arrow opens just its own sub-items. Main names only hides the sub-items.'), ARROW_FIELD];
  return [
    deskSelect([NORMAL, ACCORDION, opt('flyout', 'Side flyout (opens on hover)'), opt('flyout-click', 'Side flyout (opens on click)'), opt('columns', 'Columns (sub-items grouped under headings)'), opt('drill', 'Two-column (main items left, sub-items right)'), PARENTS],
      DESK_HELP + ' Accordion: each arrow opens its own sub-items. Side flyout: sub-items open in a panel beside the item. Columns and two-column show everything in one wide panel.'),
    ARROW_FIELD,
    sel('menuPanelWidth', 'Dropdown width', [opt('default', 'Automatic'), opt('narrow', 'Narrow'), opt('wide', 'Wide'), opt('extra-wide', 'Extra wide')], 'How wide a plain dropdown panel is.'),
    sel('menuPanelRadius', 'Dropdown corners', [opt('default', 'Theme default'), opt('square', 'Square'), opt('soft', 'Slightly rounded'), opt('round', 'Rounded'), opt('pill', 'Very rounded')], 'The corner roundness of a dropdown panel.'),
    sel('menuPanelShadow', 'Dropdown shadow', [opt('default', 'Theme default'), opt('none', 'None'), opt('soft', 'Soft'), opt('strong', 'Strong')], 'The shadow under a dropdown panel.'),
    sel('menuSubSize', 'Sub-item text size', [opt('default', 'Theme default'), opt('small', 'Small'), opt('medium', 'Medium'), opt('large', 'Large')], 'The text size of sub-items inside a dropdown.'),
    sel('menuSubIndent', 'Sub-item indent', [opt('default', 'Theme default'), opt('none', 'No indent'), opt('small', 'Small'), opt('large', 'Large')], 'How far sub-items are pushed in from the left.'),
  ];
};

const MEGA_HELP = 'Applies to every Mega menu item. Each item only sets its own links, heading and promo cards (Online Store → Navigation).';
const megaFields = (): ThemeSettingsFieldDef[] => [
  sel('megaLayout', 'Mega panel layout', [opt('columns', 'Columns'), opt('az', 'A\u2013Z directory'), opt('grid', 'Picture grid'), opt('sidebar', 'Sidebar (parents left)')], MEGA_HELP),
  sel('megaColumns', 'Mega panel columns', [opt('0', 'Automatic'), opt('2', '2'), opt('3', '3'), opt('4', '4'), opt('5', '5'), opt('6', '6'), opt('7', '7'), opt('8', '8')], 'How many columns the links are split into. Automatic picks a good number.'),
  sel('megaWidth', 'Mega panel width', [opt('0', 'Theme default'), opt('700', 'Narrow (700px)'), opt('960', 'Medium (960px)'), opt('1200', 'Wide (1200px)'), opt('1600', 'Extra wide (1600px)')], 'The big mega panel. "Dropdown width" above is for plain dropdowns.'),
  sel('megaMaxHeight', 'Mega panel max height', [opt('0', 'No limit'), opt('320', 'Short (scrolls)'), opt('480', 'Medium (scrolls)'), opt('640', 'Tall (scrolls)'), opt('800', 'Very tall (scrolls)')], 'A taller panel scrolls inside instead of running off the screen.'),
  sel('megaViewAll', 'Mega panel "View all" link', [opt('hide', 'Hide'), opt('show', 'Show at the bottom')], 'A link under the links that opens the menu item\'s own page.'),
  sel('megaPromoSide', 'Promo cards side', [opt('auto', 'Theme default'), opt('left', 'Left'), opt('right', 'Right'), opt('top', 'Above the links'), opt('bottom', 'Below the links')], 'Which side the promo cards sit on. Promo cards themselves are added per item in Navigation.'),
];

/** `desktop`: add the large-screen dropdown choice (only for themes whose desktop menu has a plain dropdown). `mode`: which styles that theme can offer. */
export const mobileMenuFields = (desktop: boolean, phone = true, mode: DesktopMenuMode = 'full'): ThemeSettingsFieldDef[] => [
  ...(desktop ? desktopFields(mode) : []),
  ...(desktop ? megaFields() : []),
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
export function MobileAccordion({ items, onNavigate, look, parent, depth = 0, flat = false, desktop = false }: { items: ResolvedStorefrontNavItem[]; onNavigate: () => void; look: Look; parent?: ResolvedStorefrontNavItem; depth?: number; flat?: boolean; desktop?: boolean }) {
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
        const lp0 = look.link(depth);
        const lp = desktop && depth > 0 ? { ...lp0, style: { ...lp0.style, ...deskSubStyle() } } : lp0;
        const row = look.row?.(depth);
        return (
          <li key={it.id} style={{ listStyle: 'none' }}>
            <div className={`flex items-center ${row?.className ?? ''}`.trim()} style={row?.style}>
              {kids && !flat && !hasLink(it)
                ? <button type="button" onClick={() => toggle(it.id)} aria-expanded={open} className={`${lp.className ?? ''} flex-1 cursor-pointer border-0 bg-transparent text-start`} style={lp.style}>{text}</button>
                : <NavAnchor link={it.link} navStyle={it.style} onClick={onNavigate} {...lp} className={`${lp.className ?? ''} flex-1`}>{text}</NavAnchor>}
              {kids && !flat && (
                <button type="button" onClick={() => toggle(it.id)} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} ${it.label}`} className={look.toggle.className} style={look.toggle.style}>
                  {desktop && mobileMenuOptions.desktopArrow === 'plus' ? (open ? <Minus size={16} aria-hidden /> : <Plus size={16} aria-hidden />) : <ChevronDown size={18} aria-hidden style={{ transition: 'transform .2s', transform: open ? 'rotate(180deg)' : undefined }} />}
                </button>
              )}
            </div>
            {kids && open && (
              <ul className="m-0 list-none p-0" style={look.panel?.(depth)}>
                <MobileAccordion items={it.children} onNavigate={onNavigate} look={look} parent={it} depth={depth + 1} flat={flat} desktop={desktop} />
              </ul>
            )}
          </li>
        );
      })}
    </>
  );
}


/** Large-screen "side flyout" menu (any depth): an entry with sub-items shows a `>` arrow and opens them in a panel
 *  beside it, on hover or on click (seller setting `custom.menuStyleDesktop`). The theme supplies the look and the card style. */
/** Pins a first-level flyout to the top of its parent dropdown (not to the hovered row) and keeps it inside the screen. */
function alignFlyout(el: HTMLUListElement | null, depth: number) {
  if (!el || typeof window === 'undefined') return;
  const li = el.parentElement;
  const parent = li?.parentElement;
  if (!li || !parent) return;
  const liTop = li.getBoundingClientRect().top;
  void depth; void parent;
  let top = -9; // starts level with the hovered row
  const h = el.offsetHeight;
  const viewBottom = window.innerHeight - 8;
  const absBottom = liTop + top + h;
  if (absBottom > viewBottom) top -= absBottom - viewBottom;
  const minTop = 8 - liTop;
  if (liTop + top < 8) top = minTop;
  el.style.top = `${Math.round(top)}px`;
}

export function DesktopFlyout({ items, look, card, onNavigate, depth = 0 }: { items: ResolvedStorefrontNavItem[]; look: Look; card: CSSProperties; onNavigate?: () => void; depth?: number }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const click = mobileMenuOptions.desktopFlyoutClick;
  return (
    <>
      {items.map(it => {
        const kids = it.children.length > 0;
        const open = openId === it.id;
        const lp0 = look.link(depth);
        const lp = depth > 0 ? { ...lp0, style: { ...lp0.style, ...deskSubStyle() } } : lp0;
        return (
          <li key={it.id} className="relative" style={{ listStyle: 'none' }}
            onMouseEnter={!click && kids ? () => setOpenId(it.id) : undefined}
            onMouseLeave={!click && kids ? () => setOpenId(null) : undefined}
            onKeyDown={kids ? e => { if (e.key === 'Escape') setOpenId(null); } : undefined}>
            <div className="flex items-center rounded-xl hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]">
              <NavAnchor link={it.link} navStyle={it.style} onClick={onNavigate} {...lp} className={`${lp.className ?? ''} flex-1`}>{look.label(it, depth)}</NavAnchor>
              {kids && mobileMenuOptions.desktopArrow !== 'none' && (
                <button type="button" onClick={() => setOpenId(open ? null : it.id)} aria-expanded={open} aria-label={`${open ? 'Close' : 'Open'} ${it.label}`}
                  className="shrink-0 cursor-pointer border-0 bg-transparent px-2 py-1 text-inherit">
                  {mobileMenuOptions.desktopArrow === 'plus' ? (open ? <Minus size={14} aria-hidden /> : <Plus size={14} aria-hidden />) : <ChevronRight size={14} aria-hidden />}
                </button>
              )}
              {kids && click && mobileMenuOptions.desktopArrow === 'none' && (
                <button type="button" onClick={() => setOpenId(open ? null : it.id)} aria-expanded={open} aria-label={`${open ? 'Close' : 'Open'} ${it.label}`} className="shrink-0 cursor-pointer border-0 bg-transparent px-2 py-1 text-inherit"><ChevronRight size={14} aria-hidden /></button>
              )}
            </div>
            {kids && open && (
              <ul ref={el => alignFlyout(el, depth)} className="absolute top-0 z-50 m-0 list-none p-2" style={{ ...card, left: 'calc(100% + 12px)', top: -9, minWidth: 220 }}>
                <span aria-hidden className="absolute inset-y-0" style={{ left: -12, width: 12 }} />
                <DesktopFlyout items={it.children} look={look} card={card} onNavigate={onNavigate} depth={depth + 1} />
              </ul>
            )}
          </li>
        );
      })}
    </>
  );
}

/** "Main names only" (large screens): drop sub-items from the desktop bar, but keep mega-menu entries as they are. The phone menu keeps using the full list. */
export const desktopMenuItems = (items: ResolvedStorefrontNavItem[], isMega: (i: ResolvedStorefrontNavItem) => boolean): ResolvedStorefrontNavItem[] =>
  mobileMenuOptions.desktopParentsOnly ? items.map(i => (isMega(i) ? i : { ...i, children: [] })) : items;

const PANEL_WIDTH: Record<string, number> = { narrow: 200, wide: 320, 'extra-wide': 400 };
const PANEL_RADIUS: Record<string, number> = { square: 0, soft: 8, round: 16, pill: 24 };
const PANEL_SHADOW: Record<string, string> = { none: 'none', soft: '0 6px 18px -8px rgba(0,0,0,.22)', strong: '0 18px 44px -10px rgba(0,0,0,.4)' };
const SUB_SIZE: Record<string, number> = { small: 12, medium: 14, large: 16 };
const SUB_INDENT: Record<string, number> = { none: 0, small: 16, large: 32 };

/** Extra style for the large-screen dropdown panel from the seller's look settings (width, corners, shadow) and the style's own needs. Spread it last into the panel's style. */
export function deskPanel(): CSSProperties {
  const o = mobileMenuOptions;
  const st: CSSProperties = {};
  if (o.desktopAccordion) Object.assign(st, { maxHeight: '70vh', overflowY: 'auto', minWidth: 260 });
  if (o.desktopColumns) st.minWidth = 'min(640px, 90vw)';
  if (o.desktopDrill) st.minWidth = 'min(560px, 90vw)';
  const w = PANEL_WIDTH[o.desktopWidth];
  if (w && !o.desktopColumns && !o.desktopDrill) st.minWidth = w;
  const r = PANEL_RADIUS[o.desktopRadius];
  if (r !== undefined) st.borderRadius = r;
  const sh = PANEL_SHADOW[o.desktopShadow];
  if (sh) st.boxShadow = sh;
  return st;
}

/** Text size and indent for sub-items (items under the first level), from the seller's settings. Empty when left on the theme default. */
export function deskSubStyle(): CSSProperties {
  const o = mobileMenuOptions;
  const st: CSSProperties = {};
  const fs = SUB_SIZE[o.desktopSubSize];
  if (fs) st.fontSize = fs;
  const ind = SUB_INDENT[o.desktopSubIndent];
  if (ind !== undefined) st.paddingInlineStart = ind + 16;
  return st;
}

/** "Columns" style: each sub-item becomes a column heading with its own sub-items listed below it, in one wide panel. */
function DesktopColumns({ items, look, onNavigate }: { items: ResolvedStorefrontNavItem[]; look: Look; onNavigate?: () => void }) {
  return (
    <li style={{ listStyle: 'none' }}>
      <div className="grid gap-x-6 gap-y-4 p-1" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        {items.map(c => {
          const head = look.link(0);
          const sub = look.link(1);
          return (
            <div key={c.id} className="min-w-0">
              <NavAnchor link={c.link} navStyle={c.style} onClick={onNavigate} {...head} style={{ ...head.style, fontWeight: 700 }}>{look.label(c, 0)}</NavAnchor>
              <ul className="m-0 list-none p-0">
                {c.children.map(g => (
                  <li key={g.id}><NavAnchor link={g.link} navStyle={g.style} onClick={onNavigate} {...sub} style={{ ...sub.style, ...deskSubStyle() }}>{look.label(g, 1)}</NavAnchor></li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </li>
  );
}

/** "Two-column" style: the main sub-items on the left; hovering one shows its own sub-items on the right. */
function DesktopDrill({ items, look, onNavigate }: { items: ResolvedStorefrontNavItem[]; look: Look; onNavigate?: () => void }) {
  const [id, setId] = useState<string | null>(items[0]?.id ?? null);
  const cur = items.find(i => i.id === id) ?? items[0];
  const sub = look.link(1);
  return (
    <li style={{ listStyle: 'none' }}>
      <div className="flex gap-4">
        <ul className="m-0 list-none p-0" style={{ minWidth: 200 }}>
          {items.map(c => (
            <li key={c.id} onMouseEnter={() => setId(c.id)} onFocus={() => setId(c.id)}>
              <div className={`flex items-center ${c.id === cur?.id ? 'bg-[color-mix(in_srgb,currentColor_8%,transparent)]' : ''}`} style={{ borderRadius: 10 }}>
                <NavAnchor link={c.link} navStyle={c.style} onClick={onNavigate} {...look.link(0)} className={`${look.link(0).className ?? ''} flex-1`}>{look.label(c, 0)}</NavAnchor>
                {c.children.length > 0 && <ChevronRight size={14} aria-hidden className="me-2 shrink-0" />}
              </div>
            </li>
          ))}
        </ul>
        <ul className="m-0 min-w-0 flex-1 list-none border-s p-0 ps-4" style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)' }}>
          {cur && cur.children.map(g => (
            <li key={g.id}><NavAnchor link={g.link} navStyle={g.style} onClick={onNavigate} {...sub} style={{ ...sub.style, ...deskSubStyle() }}>{look.label(g, 1)}</NavAnchor></li>
          ))}
          {cur && cur.children.length === 0 && (cur.link.to || cur.link.href) && (
            <li><NavAnchor link={cur.link} navStyle={cur.style} onClick={onNavigate} {...sub}><span style={{ fontWeight: 600 }}>{ts('nav.viewAll', 'View all')}</span></NavAnchor></li>
          )}
        </ul>
      </div>
    </li>
  );
}

/** The seller-chosen large-screen sub-menu (accordion, side flyout, columns or two-column) for a menu item's children.
 *  Themes render this when `mobileMenuOptions.desktopCustom` is set and otherwise keep their own normal dropdown. */
export function DesktopSubMenu({ items, parent, look, card, onNavigate }: { items: ResolvedStorefrontNavItem[]; parent?: ResolvedStorefrontNavItem; look: Look; card: CSSProperties; onNavigate?: () => void }) {
  const o = mobileMenuOptions;
  const go = onNavigate ?? (() => undefined);
  if (o.desktopAccordion) return <MobileAccordion items={items} parent={parent} onNavigate={go} look={look} desktop />;
  if (o.desktopFlyout) return <DesktopFlyout items={items} look={look} card={{ ...card, ...deskPanel() }} onNavigate={onNavigate} />;
  if (o.desktopColumns) return <DesktopColumns items={items} look={look} onNavigate={onNavigate} />;
  if (o.desktopDrill) return <DesktopDrill items={items} look={look} onNavigate={onNavigate} />;
  return null;
}
