import { usePublicCollections, usePublicPages } from '../../core/hooks/usePublicLists';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cased } from '../../textCase';
import { NavMoreList } from '../../navigation/NavMoreList';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarCheck, ChevronDown, ChevronRight, Heart, Menu, User, X } from 'lucide-react';
import { HeaderIconButton, HeaderIconStyles, resolveIconPrefs } from '../../navigation/headerIcons';
import { SVC_ICON_SETS, svcIconSkin } from '../headerIconSets';
import { ts } from '@/utils/tStatic';
import { useStorefront, type ResolvedStorefrontNavItem, type StorefrontNavItemSettings } from '@/features/storefront/StorefrontContext';
import { useContentLocale } from '@/features/storefront/storefrontMarket';
import { useCartContext } from '@/contexts/CartContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { TokenStorage } from '@/api/services/auth';
import { useCartDrawer } from '../../cartDrawerContext';
import { buildNavImageLookup, isMegaItem, navHasSchedule, normalizeNavItems } from '../../navigation/megaNav';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavScrollRow } from '../../navigation/NavScrollRow';
import { NavBadge } from '../../navigation/NavBadge';
import { MobileAccordion, mobileMenuOptions } from '../../navigation/mobileMenu';
import { MegaPromoCards } from '../../navigation/MegaPromoCards';
import { useNavRuleContext } from '../../navigation/useNavRuleContext';
import { useInlineEditActive } from '../../inlineEdit';
import { useHeaderScroll } from '../../navigation/useHeaderScroll';
import { useInlineEdit } from '../../inlineEdit';
import { DragZones } from '../../navigation/HeaderDragZones';
import { headerPopupCss, logoImageProps, readHeaderOptions } from '../../navigation/headerOptions';
import { svcTheme as t } from '../theme.config';
import { SvcSectionRenderer } from '../sections/SvcSectionRenderer';
import { ChromeTopStrip } from '@/features/storefront/chrome/ChromeTopStrip';
import type { ChromeItem } from '@/features/storefront/chrome/chromeTypes';
import { SvcPredictiveSearch } from './SvcPredictiveSearch';

type TopBarData = NonNullable<ReturnType<typeof readHeaderOptions>['topBar']>;

/** Slim strip above the header. Everything in it is typed by the seller: hours and showroom line (Theme settings), text, phone and email (Header settings). */
function TopBar({ bar }: { bar: TopBarData }) {
  const text = [bar.text, t.topBarShowroom].filter(Boolean).join('   ·   ') || null;
  const hours: ChromeItem[] = t.topBarHours
    ? [{ id: 'svc-hours', kind: 'text', zone: 'left', label: t.topBarHours, icon: 'clock', iconUrl: '', url: '', newTab: false, bg: '', fg: '', device: 'desktop', fontSize: 0, bold: false, popup: null }]
    : [];
  return (
    <ChromeTopStrip bar={{ ...bar, text, items: [...hours, ...bar.items] }} fallbackBg={t.colors.highlight} fallbackColor={t.colors.highlightInk}
      fontFamily={t.fonts.body} maxWidth={t.layout.maxWidth} padX={t.layout.containerPadX} radius="0px"
      displayFont={t.fonts.display} borderColor={t.colors.border} buttonRadius={t.buttonRadiusPx}
      popup={{ variant: 'panel', accentColor: t.colors.accent }} />
  );
}

/** Two-level mega panel: first-level links on the left, the hovered link's own children on the right. The menu allows 3 levels in total. */
function MegaColumns({ item }: { item: ResolvedStorefrontNavItem }) {
  const cols = item.children;
  const perRow = item.megaColumns || t.megaColumns || Math.min(Math.max(cols.length, 1), 6);
  return (
    <div data-nav-card className="sv-pop" style={{ background: t.colors.bg, border: `1px solid ${t.colors.border}`, color: t.colors.ink, boxShadow: '0 12px 32px -12px rgba(2,2,3,.25)' }}>
      <div className="grid gap-x-8 gap-y-6 p-6" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))${item.promos?.length ? ' 260px' : ''}${t.megaFeatured && item.imageUrl ? ' 260px' : ''}` }}>
        {cols.map(c => (
          <div key={c.id} className="min-w-0">
            <NavAnchor link={c.link} navStyle={c.style} className="block pb-2 text-sm font-semibold no-underline" style={{ color: t.colors.ink, borderBottom: `2px solid ${t.colors.accent}` }}>{cased('megaHeading', c.label)}<NavBadge badge={c.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
            <ul className="m-0 mt-2 list-none p-0">
              {c.children.map(g => <li key={g.id}><NavAnchor link={g.link} navStyle={g.style} className="block py-1.5 text-sm no-underline hover:underline" style={{ color: t.colors.inkMuted }}>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor></li>)}
            </ul>
          </div>
        ))}
        <MegaPromoCards promos={item.promos} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, bg: t.colors.bg, bgAlt: t.colors.bgAlt, accent: t.colors.accent, accentInk: t.colors.accentInk, radius: parseInt(t.cardRadiusPx, 10) || 0, fontDisplay: t.fonts.display }} />
        {t.megaFeatured && item.imageUrl && (
          <NavAnchor link={item.link} navStyle={item.style} className="relative hidden overflow-hidden no-underline lg:block" style={{ background: t.colors.bgAlt, minHeight: 180 }}>
            <img src={item.imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 p-4 text-sm font-semibold" style={{ background: 'linear-gradient(transparent, rgba(2,2,3,.65))', color: '#fff' }}>{item.label}</span>
          </NavAnchor>
        )}
      </div>
    </div>
  );
}

function MegaPanel({ item }: { item: ResolvedStorefrontNavItem }) {
  return t.megaStyle === 'columns' ? <MegaColumns item={item} /> : <MegaSidebar item={item} />;
}

function MegaSidebar({ item }: { item: ResolvedStorefrontNavItem }) {
  const [active, setActive] = useState(() => item.children.find(c => c.children.length > 0)?.id ?? item.children[0]?.id);
  const current = item.children.find(c => c.id === active) ?? item.children[0];
  return (
    <div data-nav-card className="sv-pop" style={{ background: t.colors.bg, border: `1px solid ${t.colors.border}`, color: t.colors.ink, boxShadow: '0 12px 32px -12px rgba(2,2,3,.25)' }}>
      <div className="grid" style={{ gridTemplateColumns: `280px 1fr${item.promos?.length ? ' 260px' : ''}${t.megaFeatured && item.imageUrl ? ' 280px' : ''}`, minHeight: 220 }}>
        <ul className="m-0 list-none p-0" style={{ borderRight: `1px solid ${t.colors.border}` }}>
          {item.children.map(c => (
            <li key={c.id} onMouseEnter={() => setActive(c.id)}>
              <NavAnchor link={c.link} navStyle={c.style} onFocus={() => setActive(c.id)} className="flex items-center justify-between px-6 py-3 text-sm font-semibold no-underline"
                style={{ color: t.colors.ink, background: c.id === current?.id ? t.colors.bgAlt : 'transparent' }}>
                {c.label}<NavBadge badge={c.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} />{c.children.length > 0 && <ChevronRight size={14} aria-hidden className="sv-flip-rtl" />}
              </NavAnchor>
            </li>
          ))}
        </ul>
        <ul className="m-0 grid list-none content-start gap-x-6 p-6 sm:grid-cols-2">
          {current?.children.map(g => (
            <li key={g.id}>
              <NavAnchor link={g.link} navStyle={g.style} className="block py-2 text-sm no-underline hover:underline" style={{ color: t.colors.ink }}>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
            </li>
          ))}
          {current && current.children.length === 0 && (
            <li><NavAnchor link={current.link} navStyle={current.style} className="block py-2 text-sm font-semibold no-underline hover:underline" style={{ color: t.colors.accent }}>{ts('pg.shop_now', 'Shop now')}</NavAnchor></li>
          )}
        </ul>
        <MegaPromoCards promos={item.promos} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, bg: t.colors.bg, bgAlt: t.colors.bgAlt, accent: t.colors.accent, accentInk: t.colors.accentInk, radius: parseInt(t.cardRadiusPx, 10) || 0, fontDisplay: t.fonts.display }} />
        {t.megaFeatured && item.imageUrl && (
          <NavAnchor link={item.link} navStyle={item.style} className="relative hidden overflow-hidden no-underline lg:block" style={{ background: t.colors.bgAlt }}>
            <img src={item.imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 p-4 text-sm font-semibold" style={{ background: 'linear-gradient(transparent, rgba(2,2,3,.65))', color: '#fff' }}>{item.label}</span>
          </NavAnchor>
        )}
      </div>
    </div>
  );
}

const deskLook = {
  label: (it: ResolvedStorefrontNavItem) => <>{cased('megaLink', it.label)}<NavBadge badge={it.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></>,
  link: (d: number) => ({ className: d === 0 ? 'block px-4 py-2.5 text-sm no-underline hover:underline' : 'block py-1.5 text-[13px] no-underline hover:underline', style: d === 0 ? { color: t.colors.ink } : { color: t.colors.inkMuted, paddingInlineStart: 16 + d * 12 } }),
  toggle: { className: 'grid size-8 shrink-0 cursor-pointer place-items-center border-0 bg-transparent', style: { color: t.colors.ink } },
};

function MobileNav({ open, onClose, items, logo, accountTo, wishlistCount }: { open: boolean; onClose: () => void; items: ResolvedStorefrontNavItem[]; logo: React.ReactNode; accountTo: string; wishlistCount: number }) {
  const { pathname } = useLocation();
  const first = useRef(pathname);
  useEffect(() => { if (first.current !== pathname) { first.current = pathname; onClose(); } }, [pathname, onClose]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={ts('nav.menu', 'Menu')}>
      <button type="button" aria-label={ts('nav.closeMenu', 'Close menu')} onClick={onClose} className="absolute inset-0 border-0" style={{ background: 'rgba(2,2,3,.5)' }} />
      <div className="absolute inset-y-0 start-0 flex w-[min(88vw,360px)] flex-col overflow-y-auto rounded-e-[28px]" style={{ background: t.colors.bg, color: t.colors.ink, fontFamily: t.fonts.body }}>
        <div className="flex items-center justify-between p-4" style={{ background: t.colors.dark, color: t.colors.darkInk }}>
          {logo}
          <button type="button" onClick={onClose} aria-label={ts('nav.closeMenu', 'Close menu')} className="grid size-10 cursor-pointer place-items-center border-0 bg-transparent" style={{ color: 'inherit' }}><X size={22} /></button>
        </div>
        <ul className="m-0 list-none p-0">
          <MobileAccordion flat={mobileMenuOptions.phoneFlat} items={items} onNavigate={onClose} look={{
            label: it =><>{cased('mobile', it.label)}<NavBadge badge={it.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></>,
            link: d => d === 0 ? { className: 'block px-5 py-3.5 text-[15px] font-medium no-underline', style: { color: t.colors.ink } } : d === 1 ? { className: 'block px-8 py-2.5 text-sm font-medium no-underline', style: { color: t.colors.ink } } : { className: 'block py-2 text-[13px] no-underline', style: { color: t.colors.inkMuted, paddingInlineStart: 24 + d * 12 } },
            toggle: { className: 'grid size-12 cursor-pointer place-items-center border-0 bg-transparent', style: { color: t.colors.ink } },
            panel: d => ({ background: t.colors.bgAlt, paddingBottom: d === 0 ? 8 : 0 }),
            row: d => d === 0 ? { style: { borderBottom: `1px solid ${t.colors.border}` } } : {},
          }} />
        </ul>
        <div className="mt-auto flex flex-col gap-2 p-5">
          {t.bookButton && <Link to="/book" onClick={onClose} className="sv-book mb-2 justify-center no-underline"><CalendarCheck size={16} aria-hidden />{ts('nav.bookNow', 'Book now')}</Link>}
          <Link to={accountTo} onClick={onClose} className="no-underline" style={{ color: t.colors.ink }}><User size={16} className="me-2 inline" aria-hidden />{ts('nav.account', 'Account')}</Link>
          <Link to="/wishlist" onClick={onClose} className="no-underline" style={{ color: t.colors.ink }}><Heart size={16} className="me-2 inline" aria-hidden />{ts('nav.wishlist', 'Wishlist')}{wishlistCount > 0 ? ` (${wishlistCount})` : ''}</Link>
        </div>
      </div>
    </div>
  );
}

export function SvcNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const locale = useContentLocale();
  const navigate = useNavigate();
  const { cartCount } = useCartContext();
  const { wishlistCount } = useWishlistContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const collections = usePublicCollections(store.storeId);
  const pages = usePublicPages(store.storeId);
  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.label', 'Blog'));
  const inline = useInlineEdit();
  const [dragKind, setDragKind] = useState<'logo' | 'menu' | null>(null);
  const [navFrom, setNavFrom] = useState<string | null>(null);
  const scroll = useHeaderScroll(t.stickyHeader ? 'always' : 'off', false);
  const variant = t.header;
  const centered = variant === 'centered';
  const searchFirst = variant === 'search-first';
  const padY = variant === 'compact' ? 3 : 8;
  const tall = (variant === 'centered' || variant === 'search-first') || (header?.menuPosition === 'below');


  // Menu items can carry show-when rules (signed-in state, country, language, schedule). The editor always shows every item.
  const editing = useInlineEditActive();
  const ruleCtx = useNavRuleContext(!!header?.blocks?.some(b => b.type === 'nav_link' && navHasSchedule([b.settings as StorefrontNavItemSettings])));
  const items: ResolvedStorefrontNavItem[] = useMemo(() => {
    const lookup = buildNavImageLookup([], collections);
    const authored = (header?.blocks ?? []).filter(b => b.type === 'nav_link' && b.enabled !== false);
    if (authored.length > 0) return normalizeNavItems(authored.map(b => b.settings as StorefrontNavItemSettings), resolveLink, lookup, 'nav', locale, editing ? undefined : ruleCtx);
    const auto: StorefrontNavItemSettings[] = [];
    if (o.showShopMenu) auto.push({ label: o.shopLabel, linkType: 'search', menuStyle: 'mega', children: collections.slice(0, 8).map(c => ({ label: c.name, linkType: 'collection', collectionId: c.slug || c._id })) });
    if (o.includePagesInNav) pages.filter(p => p.showInNav).forEach(p => auto.push({ label: p.title, linkType: 'page', pageSlug: p.slug }));
    if (o.showDefaultBlogLink) auto.push({ label: o.blogLabel, linkType: 'blog' });
    return normalizeNavItems(auto, resolveLink, lookup, 'auto', locale);
  }, [header?.blocks, resolveLink, locale, editing, ruleCtx, o.showShopMenu, o.shopLabel, o.includePagesInNav, o.showDefaultBlogLink, o.blogLabel, collections, pages]);

  const logoUrl = header?.logoSource === 'custom' && header.customLogoUrl ? header.customLogoUrl : store.logo;
  const logo = logoImageProps(o);
  const accountTo = TokenStorage.isLoggedIn() ? '/account' : '/login';
  const openCart = () => (drawerMounted ? openDrawer() : navigate('/cart'));
  const wordmark = logoUrl
    ? <img src={logoUrl} alt={store.name} className={logo.className} style={logo.style} />
    : <span className="whitespace-nowrap text-xl font-bold leading-none" style={{ fontFamily: t.fonts.display }}>{store.name}</span>;
  const iconPrefs = resolveIconPrefs(o, SVC_ICON_SETS);
  const iconSkin = svcIconSkin(t, t.buttonRadiusPx);
  const iconBtn = 'relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0';
  const badge = (n: number) => n > 0 && <span className="absolute end-0 top-0 grid h-4 min-w-4 place-items-center px-1 text-[10px] font-semibold" style={{ background: t.colors.accent, color: t.colors.accentInk, borderRadius: 9999 }}>{n > 99 ? '99+' : n}</span>;
  const cta = o.cta;
  // A top bar shows when the seller set any of its content: header text/phone/email, hours or a showroom line.
  const bar: TopBarData | null = o.topBar ?? (t.topBarHours || t.topBarShowroom ? { text: null, phone: null, email: null, bg: null, color: null, items: [], size: 'md' as const } : null);

  const logoLink = <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="flex shrink-0 items-center no-underline" style={{ color: t.colors.ink }}>{wordmark}</NavAnchor>;
  const menuButton = <button type="button" className={`${iconBtn} lg:hidden`} aria-label={ts('nav.openMenu', 'Open menu')} onClick={() => setMobileOpen(true)} style={{ color: t.colors.ink }}><Menu size={22} /></button>;

  const scrollMenu = o.menuOverflow !== 'wrap';
  const custom = header?.logoPosition != null || header?.menuPosition != null || header?.navAlignment != null;
  const ctaRight = t.bookPosition === 'right' || (t.bookPosition === 'auto' && custom);
  const bookTarget = cta ?? (t.bookButton ? { label: ts('nav.bookNow', 'Book now'), link: '/book' } : null);
  const ctaLink = bookTarget && (
    <NavAnchor link={bookTarget.link.startsWith('/') ? { to: bookTarget.link } : { href: bookTarget.link }} className="sv-book no-underline"><CalendarCheck size={16} aria-hidden />{bookTarget.label}</NavAnchor>
  );
  const navList = (className: string, justify = '', showCta = !ctaRight): ReactNode => (
    <>
    <NavScrollRow mode={o.menuOverflow} more={{ label: ts('nav.more', 'More'), render: from => <NavMoreList items={items.slice(from)} accent={t.colors.accent} accentInk={t.colors.accentInk} /> }} className={`hidden min-w-0 lg:flex ${className}`} navClassName={`items-center gap-7 [&>*]:shrink-0 ${justify ? `w-full ${justify}` : ''}`} wrapClassName="min-w-0 flex-wrap justify-center gap-y-1" ariaLabel={ts('pg.main', 'Main')}
      arrow={{ bg: t.colors.bg, fg: t.colors.ink, border: t.colors.border, radius: t.buttonRadiusPx, fade: t.colors.bg }}>
      {items.map(item => (
        <div key={item.id} className="group relative" data-nav-group={item.id}
          {...(inline && !header?.menuId ? { draggable: true, onDragStart: (e: React.DragEvent) => { e.stopPropagation(); setNavFrom(item.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', item.id); }, onDragOver: (e: React.DragEvent) => { if (navFrom) e.preventDefault(); }, onDrop: (e: React.DragEvent) => { if (!navFrom) return; e.preventDefault(); e.stopPropagation(); const to = /^nav-(\d+)$/.exec(item.id); if (to) inline.onEdit('header', navFrom, 'moveTo', to[1]); setNavFrom(null); }, onDragEnd: () => setNavFrom(null) } : {})}>
          <NavAnchor link={item.link} navStyle={item.style} className="sv-navlink inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-2 text-sm font-semibold no-underline" style={{ color: t.colors.ink }}>
            {cased('menu', item.label)}<NavBadge badge={item.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} />{item.children.length > 0 && <ChevronDown size={13} aria-hidden />}
          </NavAnchor>
          {item.children.length > 0 && (
            <div data-nav-panel className={`invisible absolute start-0 top-full z-50 pt-1 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 ${isMegaItem(item) ? 'w-[min(920px,92vw)]' : 'min-w-[220px]'}`}>
              {isMegaItem(item) ? <MegaPanel item={item} /> : (
                <ul data-nav-card className="sv-pop m-0 list-none p-2" style={{ background: t.colors.bg, border: `1px solid ${t.colors.border}`, boxShadow: '0 12px 32px -12px rgba(2,2,3,.25)', ...(mobileMenuOptions.desktopAccordion ? { maxHeight: '70vh', overflowY: 'auto', minWidth: 260 } : {}) }}>
                  {mobileMenuOptions.desktopAccordion ? <MobileAccordion items={item.children} parent={item} onNavigate={() => undefined} look={deskLook} /> : item.children.map(c => (
                    <li key={c.id}>
                      <NavAnchor link={c.link} navStyle={c.style} className="block px-4 py-2.5 text-sm no-underline hover:underline" style={{ color: t.colors.ink }}>{cased('megaLink', c.label)}<NavBadge badge={c.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>
                      {c.children.map(g => <NavAnchor key={g.id} link={g.link} navStyle={g.style} className="block px-4 py-1.5 ps-7 text-[13px] no-underline hover:underline" style={{ color: t.colors.inkMuted }}>{cased('megaLink', g.label)}<NavBadge badge={g.badge} fallbackBg={t.colors.accent} fallbackInk={t.colors.accentInk} /></NavAnchor>)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      ))}
      {showCta && !scrollMenu && ctaLink}
    </NavScrollRow>
    {showCta && scrollMenu && ctaLink && <span className="ms-4 hidden shrink-0 lg:inline-flex">{ctaLink}</span>}
    {bookTarget && <span className="ms-2 inline-flex shrink-0 lg:hidden"><NavAnchor link={bookTarget.link.startsWith('/') ? { to: bookTarget.link } : { href: bookTarget.link }} className="sv-book sv-book-icon no-underline"><CalendarCheck size={18} aria-hidden /><span className="sr-only">{bookTarget.label}</span></NavAnchor></span>}
    </>
  );

  /** The search icon: opens the search bar (always visible from the large breakpoint in the search-first and centered layouts). */
  const searchToggle = o.showSearch && (
    <HeaderIconButton kind="search" prefs={iconPrefs} skin={iconSkin} label={searchOpen ? ts('nav.closeSearch', 'Close search') : ts('nav.search', 'Search')} wrapClassName={searchFirst || centered ? 'lg:hidden' : undefined} className={iconBtn} style={{ color: searchOpen ? t.colors.accent : t.colors.ink }} expanded={searchOpen} onClick={() => setSearchOpen(s => !s)} glyph={searchOpen ? <X size={20} aria-hidden /> : undefined} />
  );
  const icons = (
    <div className="ms-auto flex items-center gap-0.5">
      <HeaderIconStyles />
      {ctaRight && ctaLink && <span className="me-2 hidden lg:inline-flex">{ctaLink}</span>}
      {searchToggle}
      {o.showWishlist && <HeaderIconButton kind="wishlist" prefs={iconPrefs} skin={iconSkin} label={ts('nav.wishlist', 'Wishlist')} to="/wishlist" wrapClassName="hidden sm:inline-flex" className={iconBtn} style={{ color: t.colors.ink }} badge={badge(wishlistCount)} />}
      {o.showCart && <HeaderIconButton kind="cart" prefs={iconPrefs} skin={iconSkin} label={cartCount > 0 ? ts('nav.cartTip', 'Cart ({{count}})', { count: cartCount }) : ts('nav.cart', 'Cart')} ariaLabel={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })} className={iconBtn} style={{ color: t.colors.ink }} onClick={openCart} badge={badge(cartCount)} />}
      {o.showAccount && <HeaderIconButton kind="account" prefs={iconPrefs} skin={iconSkin} label={TokenStorage.isLoggedIn() ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')} ariaLabel={ts('nav.account', 'Account')} to={accountTo} align="end" wrapClassName="hidden sm:inline-flex" className={iconBtn} style={{ color: t.colors.ink }} />}
    </div>
  );
  const box = { padding: `${padY}px 10px ${padY}px 22px` };
  const mobileSearch = searchOpen && o.showSearch && (
    <div className="px-4 pb-3 lg:hidden"><div className="mx-auto flex" style={{ maxWidth: t.layout.maxWidth }}><SvcPredictiveSearch inputId="sv-search-m" focusOnMount onDone={() => setSearchOpen(false)} /></div></div>
  );

  // Seller's own layout (Customize > Header > Layout): logo position, menu position and menu alignment are independent. Without any of them the theme's "Header layout" decides, as before.
  const below = o.menuPosition === 'below';
  const justify = o.navAlignment === 'right' ? '[justify-content:safe_flex-end]' : o.navAlignment === 'center' ? '[justify-content:safe_center]' : 'justify-start';
  const gridCols = o.logoPosition === 'left' ? 'lg:grid-cols-[auto_minmax(0,1fr)_auto]' : o.logoPosition === 'center' ? 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,1fr)_auto_auto]';
  const logoCell = o.logoPosition === 'left' ? '' : 'lg:col-start-2 lg:justify-self-center';
  const navCell = below
    ? 'lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:pt-1'
    : o.logoPosition === 'left' ? 'lg:col-start-2 lg:row-start-1 lg:px-4' : 'lg:col-start-1 lg:row-start-1';

  let rows: ReactNode;
  if (custom) {
    rows = (
      <>
        <div className={`mx-auto flex items-center gap-4 lg:grid ${gridCols} lg:gap-x-4`} style={box}>
          {menuButton}
          <div className={`flex items-center ${logoCell}`} {...(inline ? { draggable: true, title: 'Drag to move the logo', onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('text/plain', 'logo'); setDragKind('logo'); }, onDragEnd: () => setDragKind(null) } : {})}>{logoLink}</div>
          {searchOpen && o.showSearch ? <div className="flex min-w-0 flex-1 lg:col-span-3 lg:row-start-2"><SvcPredictiveSearch inputId="sv-search-x" focusOnMount onDone={() => setSearchOpen(false)} /></div> : <div className={`flex min-w-0 flex-1 ${navCell}`}>{inline && <span draggable title="Drag to move the menu" onDragStart={e => { e.dataTransfer.setData('text/plain', 'menu'); setDragKind('menu'); }} onDragEnd={() => setDragKind(null)} className="me-1 hidden cursor-grab select-none self-center rounded px-1 text-xs lg:inline" style={{ border: '1px dashed currentColor', opacity: 0.6 }}>⋮⋮</span>}{navList('flex-1', justify)}</div>}
          <div className="ms-auto flex lg:col-start-3 lg:row-start-1 lg:justify-self-end">{icons}</div>
        </div>
        {mobileSearch}
      </>
    );
  } else if (centered) {
    rows = (
      <>
        <div className="mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-4" style={box}>
          <div className="flex items-center gap-2">{menuButton}{o.showSearch && <div className="hidden w-[300px] lg:flex"><SvcPredictiveSearch inputId="sv-search-c" /></div>}</div>
          {logoLink}
          {icons}
        </div>
        <div className="hidden border-0 border-t lg:block" style={{ borderTopWidth: 1, borderStyle: 'solid', borderColor: t.colors.border }}><div className="mx-auto flex justify-center" style={{ maxWidth: t.layout.maxWidth, padding: `0 ${t.layout.containerPadX}` }}>{navList('')}</div></div>
        {mobileSearch}
      </>
    );
  } else if (searchFirst) {
    rows = (
      <>
        <div className="mx-auto flex items-center gap-4" style={box}>
          {menuButton}{logoLink}
          {o.showSearch ? <div className="hidden max-w-[640px] flex-1 lg:flex"><SvcPredictiveSearch inputId="sv-search-f" /></div> : <span className="flex-1" />}
          {icons}
        </div>
        <div className="hidden border-0 border-t lg:block" style={{ borderTopWidth: 1, borderStyle: 'solid', borderColor: t.colors.border }}><div className="mx-auto" style={{ maxWidth: t.layout.maxWidth, padding: `0 ${t.layout.containerPadX}` }}>{navList('')}</div></div>
        {mobileSearch}
      </>
    );
  } else {
    rows = (
      <div className="mx-auto flex items-center gap-4" style={box}>
        {menuButton}{logoLink}
        {searchOpen && o.showSearch ? <SvcPredictiveSearch inputId="sv-search" focusOnMount onDone={() => setSearchOpen(false)} /> : navList('flex-1 ps-4')}
        {icons}
      </div>
    );
  }

  return (
    <>
      {t.topBar && bar && <TopBar bar={bar} />}
      <header ref={el => scroll.attach(el)} className="sv-header" style={{ ...scroll.style, color: t.colors.ink, fontFamily: t.fonts.body }}>
      <style>{headerPopupCss(o, { bg: t.colors.accent, ink: t.colors.accentInk })}</style>
        <div className={tall ? 'sv-dock sv-dock-tall' : 'sv-dock'} style={{ maxWidth: t.layout.maxWidth, position: 'relative' }}>{rows}{inline && dragKind && <DragZones kind={dragKind} onPick={patch => { Object.entries(patch).forEach(([k, v]) => inline.onEdit('header', null, k, v)); setDragKind(null); }} />}</div>
      </header>
      {(header?.sections?.length ?? 0) > 0 && <SvcSectionRenderer sections={header?.sections ?? []} />}
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} items={items} logo={wordmark} accountTo={accountTo} wishlistCount={wishlistCount} />
    </>
  );
}

