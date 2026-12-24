import { logoSrc } from '@/utils/cloudinaryImage';
import { BLOCK_STYLE_CSS, blockStyle } from '../../blockStyle';
import { usePublicCollections, usePublicPages } from '../../core/hooks/usePublicLists';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cased, textCaseOf } from '../../textCase';
import { NavMoreList } from '../../navigation/NavMoreList';
import { ts } from '@/utils/tStatic';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { HeaderIconButton, HeaderIconStyles, resolveIconPrefs } from '../../navigation/headerIcons';
import { MAISON_ICON_SETS, maisonIconSkin } from '../headerIconSets';
import { useStorefront, type StorefrontNavItemSettings, type ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { useContentLocale } from '@/features/storefront/storefrontMarket';
import { useCartContext } from '@/contexts/CartContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { TokenStorage } from '@/api/services/auth';
import { useCartDrawer } from '../../cartDrawerContext';
import { blocksNeedSources, buildMegaColumns, buildNavImageLookup, isMegaLetter, isMegaItem, navHasSchedule, normalizeNavItems } from '../../navigation/megaNav';
import { MegaViewAll, SharedMegaBody, megaPanelStyle, megaWidthStyle, megaSkinStyle, megaSkinAttrs, usesSharedMegaLayout } from '../../navigation/MegaLayouts';
import { useNavSources } from '../../navigation/useNavSources';
import { NavBadge } from '../../navigation/NavBadge';
import { DesktopSubMenu, deskPanel, deskSubStyle, desktopMenuItems, mobileMenuOptions } from '../../navigation/mobileMenu';
import { MegaPromoCards } from '../../navigation/MegaPromoCards';
import { useNavRuleContext } from '../../navigation/useNavRuleContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavScrollRow } from '../../navigation/NavScrollRow';
import { useHeaderScroll } from '../../navigation/useHeaderScroll';
import { headerNavCss, headerPopupCss, headerLogoChoice, withLogoFilter, logoImageProps, logoDeliveryWidth, readHeaderOptions } from '../../navigation/headerOptions';
import { fashionTheme as t } from '../theme.config';
import { FashionPredictiveSearch } from './browse/FashionPredictiveSearch';
import { FashionLocaleControls } from './FashionLocaleControls';
import { FashionMobileNav } from './nav/MobileNavPanel';
import { FashionSectionRenderer } from '../sections';
import { EditableText, useInlineEditActive } from '../../inlineEdit';
import { useHeaderDrag } from '../../navigation/HeaderDragZones';
import { HeaderCta, HeaderTopBar } from './nav/HeaderExtras';
import { splitAtBar } from '../../navigation/splitAtBar';

/** Fashion header: centered wordmark between the menu (left) and the icons (right), thin rule, calm hover states. */
/** Maison renders a "No link" top-level item as a <span>; give it the same size/underline as the <a> items. */
function maisonNoLinkNavCss(scope: string, o: { navFontSize: 'sm' | 'md' | 'lg'; navHoverStyle: string }): string {
  const sel = `[data-sx-header="${scope}"] nav [data-nav-group]>span`;
  const rules: string[] = [];
  if (o.navFontSize !== 'md') rules.push(`${sel}{font-size:${o.navFontSize === 'sm' ? 13 : 16}px!important}`);
  if (o.navHoverStyle === 'underline') {
    rules.push(`${sel}{background-image:linear-gradient(currentColor,currentColor);background-size:0 1.5px;background-repeat:no-repeat;background-position:0 100%;transition:background-size .25s ease;padding-bottom:2px}`);
    rules.push(`${sel}:hover,${sel}:focus-visible{background-size:100% 1.5px}`);
  }
  return rules.join('');
}

/** A menu link's own Style (Header editor -> link -> Style), merged onto the link: no wrapper, the menu layout is untouched. */
const deskLook = {
  label: (it: ResolvedStorefrontNavItem) => <>{cased('megaLink', it.label)}<NavBadge badge={it.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></>,
  link: (d: number) => ({ className: d === 0 ? 'block rounded-xl px-4 py-2.5 text-sm no-underline hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]' : 'block rounded-xl py-1.5 text-[13px] no-underline hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]', style: d === 0 ? { color: t.colors.ink } : { color: t.colors.inkMuted, paddingInlineStart: 16 + d * 12 } }),
  toggle: { className: 'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent', style: { color: t.colors.ink } },
};

function styledNav(raw: unknown, className: string, style: React.CSSProperties) {
  const bs = blockStyle(raw);
  return { className: `${className} ${bs?.className ?? ''}`.trim(), style: { ...style, ...bs?.style } };
}

export function FashionNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const locale = useContentLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { cartCount } = useCartContext();
  const { wishlistCount } = useWishlistContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const collections = usePublicCollections(store.storeId);
  // Click/touch toggle for a menu with children (hover and keyboard focus still open it on desktop).
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  // A menu the shopper just closed (chevron click / Esc): stays shut even while the pointer or focus is still on it, until they leave and come back.
  const [dismissedMenu, setDismissedMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const lastPointer = useRef<string>('mouse');
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement | null)?.closest('[data-open="true"]')) setOpenMenu(null); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenMenu(null);
      const group = navRef.current?.querySelector<HTMLElement>('[data-nav-group]:hover, [data-nav-group]:focus-within');
      if (group) {
        setDismissedMenu(group.dataset.navGroup ?? null);
        if (group.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, []);
  const toggleMenu = (id: string, button: HTMLElement) => {
    // Mouse: the panel is usually already open from hovering, so a click closes what is visible. Touch: the tap's emulated hover would make it look open, so use the click state instead.
    const panel = button.closest<HTMLElement>('[data-nav-group]')?.querySelector<HTMLElement>('[data-nav-panel]');
    const visible = lastPointer.current === 'touch' ? openMenu === id : !!panel && getComputedStyle(panel).visibility === 'visible';
    if (visible) { setOpenMenu(null); setDismissedMenu(id); button.blur(); }
    else { setDismissedMenu(null); setOpenMenu(id); }
  };
  const pages = usePublicPages(store.storeId);

  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.journal', 'Journal'));
  const transparent = o.transparentOnHome && (o.transparentOnAllPages || pathname === '/');
  const scroll = useHeaderScroll(o.stickyMode, transparent);


  // Menu items can carry show-when rules (signed-in state, country, language, schedule). The editor always shows every item.
  const editing = useInlineEditActive();
  const hd = useHeaderDrag({ centerIcons: false });
  const ruleCtx = useNavRuleContext(!!header?.blocks?.some(b => b.type === 'nav_link' && navHasSchedule([b.settings as StorefrontNavItemSettings])));
  const sources = useNavSources(store.storeId, blocksNeedSources(header?.blocks));
  const items: ResolvedStorefrontNavItem[] = useMemo(() => {
    const lookup = buildNavImageLookup([], collections, sources);
    const authored = (header?.blocks ?? []).filter(b => b.type === 'nav_link' && b.enabled !== false);
    if (authored.length > 0) {
      return normalizeNavItems(authored.map(b => b.settings as StorefrontNavItemSettings), resolveLink, lookup, 'nav', locale, editing ? undefined : ruleCtx);
    }
    const auto: StorefrontNavItemSettings[] = [];
    if (o.showShopMenu) {
      auto.push({
        label: o.shopLabel, linkType: 'search',
        children: collections.slice(0, 8).map(c => ({ label: c.name, linkType: 'collection', collectionId: c.slug || c._id })),
      });
    }
    if (o.includePagesInNav) pages.filter(p => p.showInNav).forEach(p => auto.push({ label: p.title, linkType: 'page', pageSlug: p.slug }));
    if (o.showDefaultBlogLink) auto.push({ label: o.blogLabel, linkType: 'blog' });
    return normalizeNavItems(auto, resolveLink, lookup, 'auto', locale);
  }, [header?.blocks, resolveLink, locale, editing, ruleCtx, o.showShopMenu, o.shopLabel, o.includePagesInNav, o.showDefaultBlogLink, o.blogLabel, collections, pages, sources]);

  const bg = o.bgColor ?? t.colors.bg;
  const fg = transparent && scroll.clear ? o.transparentTextColor : o.textColor ?? t.colors.ink;
  const headerBg = transparent && scroll.clear ? 'transparent' : bg;
  const lc = headerLogoChoice(header, store.logo, o, transparent && scroll.clear);
  const logoUrl = logoSrc(lc.raw, logoDeliveryWidth(o));
  const logo = withLogoFilter(logoImageProps(o), lc.filter);
  // The slide-out menu keeps the theme's own background, so it always uses the normal (solid) logo.
  const lcSolid = headerLogoChoice(header, store.logo, o, false);
  const solidUrl = logoSrc(lcSolid.raw, logoDeliveryWidth(o));
  const solidLogo = withLogoFilter(logoImageProps(o), lcSolid.filter);
  const accountTo = TokenStorage.isLoggedIn() ? '/account' : '/login';
  const scope = 'fx-header';
  const padY = 18 + o.paddingDelta;

  // Seller's header layout (Customize > Header > Layout): logo position, menu position and menu alignment are independent.
  const searchBar = o.showSearch && o.searchStyle === 'bar';
  // "In the logo row" needs a free middle: logo on the left (the menu then drops to its own row). Otherwise it falls back to its own row.
  const rowBar = searchBar && o.searchPosition === 'row' && o.logoPosition === 'left';
  const iconsLeft = o.iconsPosition === 'left';
  const below = o.menuPosition === 'below' || rowBar || (iconsLeft && o.logoPosition !== 'left');
  const navJustify = o.navAlignment === 'right' ? '[justify-content:safe_flex-end]' : o.navAlignment === 'center' ? '[justify-content:safe_center]' : 'justify-start';
  // Search box (seller option): next to the icons, or centered on its own row between the logo row and the menu row.
  const centerBar = searchBar && (o.searchPosition === 'center' || (o.searchPosition === 'row' && !rowBar));
  const layout = {
    grid: iconsLeft && o.logoPosition === 'left' ? 'lg:grid-cols-[auto_auto_minmax(0,1fr)]' : o.logoPosition === 'left' ? 'lg:grid-cols-[auto_1fr_auto]' : o.logoPosition === 'center' ? 'lg:grid-cols-[1fr_auto_1fr]' : 'lg:grid-cols-[1fr_auto_auto]',
    logo: iconsLeft && o.logoPosition === 'left' ? 'lg:col-start-2' : o.logoPosition === 'left' ? '' : 'lg:col-start-2 lg:justify-center',
    nav: `${navJustify} ${below
      ? `lg:col-span-3 lg:col-start-1 lg:pt-2 ${centerBar ? 'lg:row-start-3' : 'lg:row-start-2'}`
      : iconsLeft && o.logoPosition === 'left' ? 'lg:col-start-3 lg:row-start-1 lg:px-6' : o.logoPosition === 'left' ? 'lg:col-start-2 lg:row-start-1 lg:px-6' : 'lg:col-start-1 lg:row-start-1'}`,
    rows: below || centerBar ? 'lg:gap-y-1.5' : '',
    icons: iconsLeft ? 'lg:col-start-1 lg:row-start-1 lg:justify-start' : '',
  };

  const openCart = () => (drawerMounted ? openDrawer() : navigate('/cart'));
  const iconPrefs = resolveIconPrefs(o, MAISON_ICON_SETS);
  const iconSkin = maisonIconSkin(t);

  const iconBtn = 'relative flex size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]';
  const badge = (n: number) => n > 0 && (
    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center px-1 text-[10px] font-semibold" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: 9999 }}>{n > 99 ? '99+' : n}</span>
  );

  const wordmark = logoUrl
    ? <img src={logoUrl} alt={store.name} className={logo.className} style={logo.style} />
    : <span className="whitespace-nowrap text-xl font-semibold leading-none tracking-tight md:text-2xl" style={{ fontFamily: t.fonts.display, color: fg }}>{store.name}</span>;

  return (
    <>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').above.length > 0 && <FashionSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').above} />}
      {o.topBar && <HeaderTopBar bar={o.topBar} fallbackBg={t.colors.ink} fallbackColor={t.colors.bg} fontFamily={t.fonts.body} maxWidth={t.layout.maxWidth} padX={t.layout.containerPadX} />}
      <header className="relative" ref={el => scroll.attach(el)} data-sx-header={scope} style={{ ...scroll.style, background: headerBg, color: fg, borderBottom: o.showDivider && !(transparent && scroll.clear) ? `1px solid ${t.colors.border}` : '1px solid transparent', fontFamily: t.fonts.body, backdropFilter: o.stickyMode !== 'off' ? 'saturate(1.4) blur(10px)' : undefined }}>
        <style>{headerNavCss(scope, { ...o, navHoverStyle: o.navHoverStyle === 'pill' ? 'none' : o.navHoverStyle }) + maisonNoLinkNavCss(scope, o) + headerPopupCss(o, { bg: t.colors.accent, ink: t.colors.accentInk }) + BLOCK_STYLE_CSS}</style>
        <div className={`relative mx-auto grid grid-cols-[1fr_auto_1fr] items-center ${layout.grid} ${layout.rows}`} style={{ maxWidth: t.layout.maxWidth, padding: `${padY}px ${t.layout.containerPadX}`, columnGap: 16 }}>
          {hd.zones}
          <div className={`col-start-1 row-start-1 flex min-w-0 items-center gap-2 ${layout.logo}`} {...hd.logoProps}>
            <button type="button" className={`${iconBtn} lg:hidden`} aria-label={ts('nav.openMenu', 'Open menu')} onClick={() => setMobileOpen(true)} style={{ color: fg }}><Menu size={22} /></button>
            <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="flex items-center no-underline" aria-label={store.name}>{wordmark}</NavAnchor>
          </div>

          <div className={`hidden min-w-0 lg:flex ${layout.nav}`}>
            {hd.menuHandle}
            <NavScrollRow mode={o.menuOverflow} more={{ label: ts('nav.more', 'More'), render: from => <NavMoreList items={items.slice(from)} accent={t.colors.accent} accentInk={t.colors.accentInk} /> }} navRef={navRef} ariaLabel={ts('pg.main', 'Main')} navClassName="items-center gap-1 [&>*]:shrink-0" wrapClassName="flex flex-wrap justify-center"
              arrow={{ bg: t.colors.bg, fg: t.colors.ink, border: t.colors.border, radius: Math.min(parseInt(String(t.buttonRadiusPx), 10) || 0, 14), fade: headerBg }}>
              {desktopMenuItems(items, isMegaItem).map(item => (
                <div key={item.id} className="group relative" {...hd.navItemProps(item.id, !header?.menuId)} data-open={openMenu === item.id} data-dismissed={dismissedMenu === item.id} data-nav-group={item.id}
                  onMouseEnter={() => { if (dismissedMenu === item.id) setDismissedMenu(null); }} onFocus={() => { if (dismissedMenu === item.id) setDismissedMenu(null); }}>
                  <div className={`inline-flex items-center rounded-full transition-colors ${o.navHoverStyle !== 'underline' ? 'group-hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)] group-data-[open=true]:bg-[color-mix(in_srgb,currentColor_8%,transparent)] group-data-[dismissed=true]:bg-transparent!' : ''}`}>
                  <NavAnchor link={item.link} {...styledNav(item.style, `inline-block whitespace-nowrap rounded-full py-2 text-sm font-medium no-underline ${item.children.length > 0 ? 'pl-4 pr-1' : 'px-4'}`, { color: fg })}>{/^nav-\d+$/.test(item.id) && !header?.menuId ? <EditableText value={item.label} settingKey="label" blockId={item.id} /> : cased('menu', item.label)}<NavBadge badge={item.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
                  {item.children.length > 0 && (
                    <button type="button" aria-expanded={openMenu === item.id} aria-label={openMenu === item.id ? ts('pg.close_label_menu', 'Close {{label}} menu', { label: item.label }) : ts('pg.open_label_menu', 'Open {{label}} menu', { label: item.label })} onPointerDown={e => { lastPointer.current = e.pointerType; }} onClick={e => toggleMenu(item.id, e.currentTarget)}
                      className="mr-2 inline-grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 align-middle" style={{ color: fg }}>
                      <ChevronDown size={14} aria-hidden className="transition-transform duration-200 group-hover:rotate-180 group-has-[:focus-visible]:rotate-180 group-data-[open=true]:rotate-180 group-data-[dismissed=true]:rotate-0!" />
                    </button>
                  )}
                  </div>
                  {isMegaItem(item) && (() => {
                    // Columns come from the shared builder: groups (and picture items) stay their own column, plain links share one, long lists split, A-Z when the seller chose it.
                    const cols = buildMegaColumns(item, t.mega.columns, { imageColumns: true });
                    const tok = { ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, bg: t.colors.bg, bgAlt: t.colors.bgAlt, accent: t.colors.accent, accentInk: t.colors.accentInk, radius: 16, fontDisplay: t.fonts.display };
                    return (
                      <MegaPanel fixedMode={o.menuOverflow !== 'wrap'} className="invisible absolute top-full z-50 pt-3 opacity-0 transition-all duration-200 group-data-[open=true]:visible group-data-[open=true]:opacity-100 group-hover:visible group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-data-[dismissed=true]:invisible! group-data-[dismissed=true]:opacity-0!">
                        <div style={{ padding: "0 24px" }}>
                          <div data-nav-card className="mx-auto flex gap-8 p-6" style={{ maxWidth: 1840, width: t.mega.width === 'fit' ? 'fit-content' : undefined, ...megaPanelStyle(item, '72vh'), ...megaWidthStyle(item), background: t.colors.bg, border: `1px solid ${t.colors.border}`, borderRadius: 24, ...megaSkinStyle(item) }} {...megaSkinAttrs(item)}>
                            <div className="flex min-w-0 flex-1 flex-col">
                            <MegaPromoCards promos={item.promos} side={item.megaPromoSide} slot="top" tokens={tok} />
                            {usesSharedMegaLayout(item) ? <SharedMegaBody item={item} tokens={tok} /> : (
                            <div className="grid min-w-0 flex-1 content-start gap-x-8 gap-y-6" style={{ gridTemplateColumns: t.mega.width === 'fit' ? `repeat(${Math.min(cols.length, item.megaColumns || t.mega.columns)}, minmax(150px, max-content))` : `repeat(${Math.min(cols.length, item.megaColumns || t.mega.columns)}, minmax(0, 1fr))` }}>
                              {cols.map(c => (
                                <div key={c.id}>
                                  {c.title && <MegaHeading label={c.title} link={c.link} imageUrl={c.imageUrl} badge={c.badge} />}
                                  {c.links.map(g => isMegaLetter(g) ? (
                                    <div key={`l-${g.letter}`} aria-hidden className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider" style={{ color: t.colors.inkMuted }}>{g.letter}</div>
                                  ) : (
                                    <NavAnchor key={g.id} link={g.link} navStyle={g.style} className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] no-underline hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]" style={{ color: t.colors.inkMuted }}>
                                      {g.imageUrl && <img src={g.imageUrl} alt="" loading="lazy" className="shrink-0 object-cover" style={{ width: { square: 28, landscape: 36, portrait: 24 }[t.mega.photo], height: { square: 28, landscape: 26, portrait: 34 }[t.mega.photo], borderRadius: 8, background: t.colors.bgAlt }} />}
                                      <span>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></span>
                                    </NavAnchor>
                                  ))}
                                </div>
                              ))}
                            </div>
                            )}
                            <MegaViewAll item={item} tokens={tok} />
                            <MegaPromoCards promos={item.promos} side={item.megaPromoSide} slot="bottom" tokens={tok} />
                            </div>
                            <MegaPromoCards promos={item.promos} side={item.megaPromoSide} tokens={tok} />
                            {item.imageUrl && t.mega.featured && (
                              <NavAnchor link={item.link} navStyle={item.style} className="relative hidden shrink-0 self-stretch overflow-hidden no-underline lg:block" style={{ width: 300, minHeight: 240, borderRadius: 16, background: t.colors.bgAlt }}>
                                <img src={item.imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                                <span className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-4" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,.6))', color: '#fff' }}>
                                  <span className="text-base font-semibold" style={{ fontFamily: t.fonts.display }}>{item.label}</span>
                                  <span className="rounded-full px-4 py-1.5 text-xs font-semibold uppercase" style={{ background: '#fff', color: '#111', letterSpacing: '.06em' }}>{ts('pg.shop_now', 'Shop now')}</span>
                                </span>
                              </NavAnchor>
                            )}
                          </div>
                        </div>
                      </MegaPanel>
                    );
                  })()}
                  {item.children.length > 0 && !isMegaItem(item) && (
                    <div data-nav-panel className="invisible absolute left-0 top-full z-50 min-w-[220px] pt-3 opacity-0 transition-all duration-200 group-data-[open=true]:visible group-data-[open=true]:opacity-100 group-hover:visible group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-data-[dismissed=true]:invisible! group-data-[dismissed=true]:opacity-0!">
                      <ul data-nav-card className="m-0 list-none p-2" style={{ background: t.colors.bg, border: `1px solid ${t.colors.border}`, borderRadius: 16, ...deskPanel() }}>
                        {mobileMenuOptions.desktopCustom ? <DesktopSubMenu items={item.children} parent={item} look={deskLook} card={{ background: t.colors.bg, border: `1px solid ${t.colors.border}`, borderRadius: 16, color: t.colors.ink }} /> : item.children.map(c => (
                          <li key={c.id}>
                            <NavAnchor link={c.link} navStyle={c.style} className="block rounded-xl px-4 py-2.5 text-sm no-underline hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]" style={{ color: t.colors.ink }}>{cased('megaLink', c.label)}<NavBadge badge={c.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
                            {c.children.map(g => (
                              <NavAnchor key={g.id} link={g.link} navStyle={g.style} className="block rounded-xl px-4 py-1.5 pl-7 text-[13px] no-underline hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]" style={{ color: t.colors.inkMuted, ...deskSubStyle() }}>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
                            ))}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </NavScrollRow>
          </div>

          {rowBar && (
            <div className="hidden min-w-0 lg:col-start-2 lg:row-start-1 lg:block lg:px-6" style={{ color: t.colors.ink }}>
              <div className="mx-auto w-full max-w-[560px]">
                <FashionPredictiveSearch inputId="fx-search-bar" placeholder={ts('pg.search_the_collection', 'Search the collection')} maxWidth="100%" />
              </div>
            </div>
          )}

          {centerBar && (
            <div className="hidden lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:block" style={{ color: t.colors.ink }}>
              <div className="mx-auto w-full max-w-[560px]">
                <FashionPredictiveSearch inputId="fx-search-bar" placeholder={ts('pg.search_the_collection', 'Search the collection')} maxWidth="100%" />
              </div>
            </div>
          )}

          <div className={`col-start-3 row-start-1 flex items-center justify-end gap-0.5 ${layout.icons}`} style={{ color: fg }} {...hd.iconsProps}>
            {o.cta && <HeaderCta cta={o.cta} bg={t.colors.accent} color={t.colors.accentInk} radius={t.buttonRadiusPx} fontFamily={t.fonts.body} />}
            <span className="hidden md:block"><FashionLocaleControls /></span>
            {searchBar && !centerBar && !rowBar && (
              <div className="mr-1 hidden w-[240px] lg:block" style={{ color: t.colors.ink }}>
                <FashionPredictiveSearch inputId="fx-search-bar" placeholder={ts('pg.search_the_collection', 'Search the collection')} maxWidth="100%" />
              </div>
            )}
            <HeaderIconStyles />
            {o.showSearch && <HeaderIconButton kind="search" prefs={iconPrefs} skin={iconSkin} label={ts('nav.search', 'Search')} wrapClassName={searchBar ? 'lg:hidden' : undefined} className={iconBtn} style={{ color: fg }} onClick={() => setSearchOpen(s => !s)} expanded={searchOpen} glyph={searchOpen ? <X size={20} aria-hidden /> : undefined} />}
            {o.showAccount && <HeaderIconButton kind="account" prefs={iconPrefs} skin={iconSkin} label={TokenStorage.isLoggedIn() ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')} ariaLabel={ts('nav.account', 'Account')} to={accountTo} wrapClassName="hidden sm:inline-flex" className={iconBtn} style={{ color: fg }} />}
            {o.showWishlist && <HeaderIconButton kind="wishlist" prefs={iconPrefs} skin={iconSkin} label={ts('nav.wishlist', 'Wishlist')} to="/wishlist" wrapClassName="hidden sm:inline-flex" className={iconBtn} style={{ color: fg }} badge={badge(wishlistCount)} />}
            {o.showCart && <HeaderIconButton kind="cart" prefs={iconPrefs} skin={iconSkin} label={cartCount > 0 ? ts('nav.cartTip', 'Cart ({{count}})', { count: cartCount }) : ts('nav.cart', 'Cart')} ariaLabel={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })} align="end" className={iconBtn} style={{ color: fg }} onClick={openCart} badge={badge(cartCount)} />}
          </div>
        </div>

        {searchOpen && o.showSearch && (
          <div style={{ background: t.colors.bg, borderTop: `1px solid ${t.colors.border}`, borderBottom: `1px solid ${t.colors.border}`, color: t.colors.ink }}>
            <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth, padding: `20px ${t.layout.containerPadX}` }}>
              <FashionPredictiveSearch inputId="fx-search" placeholder={ts('pg.search_the_collection', 'Search the collection')} maxWidth="720px" onDone={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').below.length > 0 && <FashionSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').below} />}

      <FashionMobileNav
        open={mobileOpen} onClose={() => setMobileOpen(false)} storeName={store.name} brand={solidUrl ? <img src={solidUrl} alt={store.name} className={solidLogo.className} style={solidLogo.style} /> : wordmark}
        items={items} shop={null} showSearch={o.showSearch} onSearch={() => setSearchOpen(true)}
        showAccount={o.showAccount} accountTo={accountTo} showWishlist={o.showWishlist} wishlistCount={wishlistCount}
        footer={<FashionLocaleControls />}
      />
    </>
  );
}

/** Mega panel shell: sits under its menu item but is stretched (left/width measured against the header) to span the full header, like a real mega menu. */
/** Column heading of the mega menu; a column's photo shows as a small picture beside it, so rows always line up. */
function MegaHeading({ label, link, imageUrl, badge }: { label: string; link?: ResolvedStorefrontNavItem['link']; imageUrl?: string | null; badge?: ResolvedStorefrontNavItem['badge'] }) {
  const size = { square: [40, 40], landscape: [52, 38], portrait: [36, 48] }[t.mega.photo];
  // the seller's "Text case → Mega menu headings" choice; unset = the old Column headings switch (capitals by default)
  const mode = textCaseOf('megaHeading') || (t.mega.heading === 'upper' ? 'uppercase' : 'none');
  const upper = mode === 'uppercase';
  const text = <span className={upper ? 'text-[12px] font-semibold' : 'text-sm font-semibold'} style={{ color: t.colors.ink, letterSpacing: upper ? '.08em' : undefined }}>{cased('megaHeading', label, mode)}<NavBadge badge={badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></span>;
  return (
    <div className="mb-2 flex items-center gap-3 px-3" style={{ minHeight: 48 }}>
      {imageUrl && <img src={imageUrl} alt="" loading="lazy" className="shrink-0 object-cover" style={{ width: size[0], height: size[1], borderRadius: 10, background: t.colors.bgAlt }} />}
      {link ? <NavAnchor link={link} className="no-underline" style={{ color: t.colors.ink }}>{text}</NavAnchor> : text}
    </div>
  );
}

function MegaPanel({ className, children, fixedMode }: { className: string; children: ReactNode; fixedMode?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    // In scroll-row mode NavScrollRow places the panel (position: fixed) so the scrolling menu cannot clip it.
    if (fixedMode) return;
    const group = ref.current?.parentElement;
    const header = group?.closest('header');
    if (!group || !header) return;
    const measure = () => {
      const g = group.getBoundingClientRect();
      const h = header.getBoundingClientRect();
      setBox(prev => (prev && prev.left === h.left - g.left && prev.width === h.width ? prev : { left: h.left - g.left, width: h.width }));
    };
    measure();
    window.addEventListener('resize', measure);
    group.addEventListener('mouseenter', measure);
    group.addEventListener('focusin', measure);
    return () => {
      window.removeEventListener('resize', measure);
      group.removeEventListener('mouseenter', measure);
      group.removeEventListener('focusin', measure);
    };
  }, [fixedMode]);
  return <div ref={ref} data-nav-panel data-nav-mega className={className} style={!fixedMode && box ? { left: box.left, width: box.width } : undefined}>{children}</div>;
}
