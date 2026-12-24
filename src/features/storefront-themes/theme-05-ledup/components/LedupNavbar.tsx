import { logoSrc } from '@/utils/cloudinaryImage';
import { useEffect, useState, type CSSProperties } from 'react';
import { cased } from '../../textCase';
import { NavMoreList } from '../../navigation/NavMoreList';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useHeaderScroll } from '../../navigation/useHeaderScroll';
import { ChevronDown, Search, User, Menu, X, ArrowUpRight, Phone } from 'lucide-react';
import { HeaderIconButton, HeaderIconStyles, resolveIconPrefs } from '../../navigation/headerIcons';
import { LEDUP_ICON_SETS, LEDUP_ICON_SKIN } from '../headerIconSets';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCartDrawer } from '../../cartDrawerContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavBadge } from '../../navigation/NavBadge';
import { MobileAccordion, mobileMenuOptions, desktopMenuItems } from '../../navigation/mobileMenu';
import { NavScrollRow } from '../../navigation/NavScrollRow';
import { headerPopupCss, headerLogoChoice, withLogoFilter, logoImageProps, logoDeliveryWidth, readHeaderOptions } from '../../navigation/headerOptions';
import { useHeaderDrag } from '../../navigation/HeaderDragZones';
import { ChromeTopStrip } from '@/features/storefront/chrome/ChromeTopStrip';
import { ledupTheme } from '../theme.config';
import { LedupMegaMenu } from './LedupMegaMenu';
import { LedupSearchPanel } from './LedupSearchPanel';
import { LedupAuthPopover } from './LedupAuthPopover';
import { LedupLanguageSwitcher } from './LedupLocaleControls';
import { useLedupNav } from './useLedupNav';
import { LedupSectionRenderer } from '../sections';
import { splitAtBar } from '../../navigation/splitAtBar';

/** Floating header like ledup.pt: logo, a frosted-glass menu pill, then search / account / cart circles. Opening the mega menu or the search turns the header into a panel over a dimmed, blurred page. */
export function LedupNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { cartCount } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { items } = useLedupNav();

  const [megaId, setMegaId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAuth, setMobileAuth] = useState(false);

  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.label', 'Blog'));
  const transparent = o.transparentOnHome && (o.transparentOnAllPages || pathname === '/');
  const scroll = useHeaderScroll('always', transparent);
  const clearNow = transparent && scroll.clear;
  const lc = headerLogoChoice(header, store.logo, o, clearNow);
  const logoUrl = logoSrc(lc.raw, logoDeliveryWidth(o));
  const logo = withLogoFilter(logoImageProps(o), lc.filter);
  const hd = useHeaderDrag({ below: false, centerIcons: false });
  const cta = o.cta;
  const iconPrefs = resolveIconPrefs(o, LEDUP_ICON_SETS);
  const panelOpen = megaId !== null || searchOpen;

  // The logo turns white while the header sits over a dark section (marked data-ld-dark), like ledup.pt.
  const [onDark, setOnDark] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const hit = document.elementsFromPoint(80, 36).some(e => e instanceof HTMLElement && !!e.closest('[data-ld-dark]'));
      setOnDark(prev => (prev === hit ? prev : hit));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    document.addEventListener('scroll', on, true);
    window.addEventListener('resize', on);
    on();
    return () => { document.removeEventListener('scroll', on, true); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, []);

  // A page change or Esc closes every panel.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the open panels when the route changes
    setMegaId(null); setSearchOpen(false); setMobileOpen(false); setAuthOpen(false); setMobileAuth(false);
  }, [pathname]);
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMegaId(null); setSearchOpen(false); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  const openCart = () => (drawerMounted ? openDrawer() : navigate('/cart'));
  const closeAll = () => { setMegaId(null); setSearchOpen(false); setMobileOpen(false); };

  return (
    <>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').above.length > 0 && <div style={{ paddingTop: 0 }}><LedupSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').above} /></div>}
      {o.topBar && (
        <ChromeTopStrip bar={o.topBar} fallbackBg={ledupTheme.colors.dark} fallbackColor={ledupTheme.colors.darkInk}
          fontFamily={ledupTheme.fonts.body} maxWidth={ledupTheme.layout.maxWidth} padX={ledupTheme.layout.containerPadX} radius="20px"
          displayFont={ledupTheme.fonts.display} borderColor={ledupTheme.colors.border} buttonRadius={ledupTheme.buttonRadiusPx}
          popup={{ variant: 'glass' }} />
      )}
      {panelOpen && <div className="ld-backdrop" aria-hidden onClick={closeAll} />}
      <header ref={el => scroll.attach(el)} data-clear={clearNow && !megaId && !searchOpen ? '1' : undefined} data-hfg={!clearNow && o.textColor ? '1' : undefined} data-hbg={!clearNow && o.bgColor ? '1' : undefined} style={{ ...scroll.style, zIndex: 100, ...(clearNow && !megaId && !searchOpen ? { color: o.transparentTextColor } : null), ...(o.textColor ? { '--sx-hfg': o.textColor } : null), ...(o.bgColor ? { '--sx-hbg': o.bgColor } : null) } as CSSProperties} className={`ld-header ${megaId ? 'ld-header--menu' : ''} ${searchOpen ? 'ld-header--glass' : ''}`} onMouseLeave={() => setMegaId(null)}>
        <div className="ld-header-row" data-logo={header?.logoPosition ?? undefined} data-navalign={header?.navAlignment ?? undefined} data-icons={header?.iconsPosition ?? undefined} style={{ position: 'relative' }}>
          {hd.zones}
          <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="flex shrink-0 items-center text-stone-900 no-underline" dragProps={hd.logoProps}>
            {logoUrl
              ? <img src={logoUrl} alt={store.name} className={logo.className} style={{ ...logo.style, transition: 'filter .3s ease', ...(!lc.filter && onDark ? { filter: 'brightness(0) invert(1)' } : {}) }} />
              : <span className="whitespace-nowrap text-2xl font-bold tracking-tight" style={{ color: onDark ? '#fff' : 'var(--ld-accent)', transition: 'color .3s ease' }}>{store.name}</span>}
          </NavAnchor>

          <NavScrollRow mode={o.menuOverflow} more={{ label: ts('nav.more', 'More'), render: from => <NavMoreList items={items.slice(from)} accent="#4b423b" accentInk="#ffffff" /> }} ariaLabel={ts('nav.main', 'Main')} className="ld-glass-pill" navClassName="items-center [justify-content:safe_center] [&>*]:shrink-0" wrapClassName="flex-wrap justify-center"
            arrow={{ bg: '#ffffff', fg: '#4b423b', border: '#e2dedb', radius: 9999, fade: 'rgba(246,246,246,.96)' }}>
            {hd.menuHandle}
            {desktopMenuItems(items, () => false).map(it => {
              const hasKids = it.children.length > 0;
              if (!hasKids) {
                return <NavAnchor key={it.id} link={it.link} navStyle={it.style} className="ld-navlink" dragProps={hd.navItemProps(it.id, !header?.menuId)} onMouseEnter={() => setMegaId(null)}>{cased('menu', it.label)}<NavBadge badge={it.badge} fallbackBg="#4b423b" fallbackInk="#ffffff" /></NavAnchor>;
              }
              const open = megaId === it.id;
              return (
                <button key={it.id} type="button" className="ld-navlink inline-flex items-center gap-1" {...hd.navItemProps(it.id, !header?.menuId)} aria-expanded={open} aria-haspopup="true"
                  onClick={() => { setSearchOpen(false); setMegaId(open ? null : it.id); }} onMouseEnter={() => { setSearchOpen(false); setMegaId(it.id); }}>
                  {cased('menu', it.label)}<NavBadge badge={it.badge} fallbackBg="#4b423b" fallbackInk="#ffffff" />
                  <ChevronDown size={13} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
                </button>
              );
            })}
          </NavScrollRow>

          <div className="ld-header-actions flex shrink-0 items-center gap-2" {...hd.iconsProps}>
            {cta && (
              <Link to={cta.link} className="ld-ctabtn ld-cta-desktop">{cta.label} <ArrowUpRight size={13} aria-hidden /></Link>
            )}
            <HeaderIconStyles />
            <style>{headerPopupCss(o, { bg: '#4b423b', ink: '#ffffff' })}</style>
            <span className="ld-hide-md"><LedupLanguageSwitcher /></span>
            {o.showSearch && <HeaderIconButton kind="search" prefs={iconPrefs} skin={LEDUP_ICON_SKIN} base={16} label={ts('nav.search', 'Search')} wrapClassName="ld-hide-md" className="ld-iconbtn" expanded={searchOpen} onClick={() => { setMegaId(null); setSearchOpen(v => !v); }} glyph={searchOpen ? <X size={16} aria-hidden /> : undefined} />}
            {o.showAccount && (
              <div className="relative ld-hide-md">
                <HeaderIconButton kind="account" prefs={iconPrefs} skin={LEDUP_ICON_SKIN} base={16} label={TokenStorage.isLoggedIn() ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')} ariaLabel={ts('nav.account', 'Account')} className="ld-iconbtn" expanded={authOpen} onClick={() => setAuthOpen(v => !v)} />
                <LedupAuthPopover isOpen={authOpen} onClose={() => setAuthOpen(false)} />
              </div>
            )}
            {o.showCart && (
              <HeaderIconButton kind="cart" prefs={iconPrefs} skin={LEDUP_ICON_SKIN} base={16} label={cartCount > 0 ? ts('nav.cartTip', 'Cart ({{count}})', { count: cartCount }) : ts('nav.cart', 'Cart')} ariaLabel={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })} align="end" className="ld-iconbtn" onClick={openCart}
                badge={cartCount > 0 ? <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold shadow-sm" style={{ color: 'var(--ld-accent)' }}>{cartCount > 99 ? '99+' : cartCount}</span> : undefined} />
            )}
            <button type="button" className="ld-iconbtn ld-burger" aria-expanded={mobileOpen} aria-label={ts('nav.openMenu', 'Open menu')} onClick={() => { setSearchOpen(false); setMobileOpen(v => !v); }}>
              {mobileOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
            </button>
          </div>
        </div>

        <div className="hidden lg:block"><LedupMegaMenu items={items} activeId={megaId} onClose={closeAll} /></div>
        <LedupSearchPanel visible={searchOpen} onClose={closeAll} suggestions={items.filter(i => i.link.to || i.link.href)} />

        {mobileOpen && (
          <div className="ld-mobile-panel lg:hidden" role="dialog" aria-modal="true" aria-label={ts('nav.openMenu', 'Open menu')}>
            <div className="flex justify-end">
              <button type="button" onClick={closeAll} aria-label={ts('common.close', 'Close')} className="cursor-pointer border-0 bg-transparent p-1" style={{ color: 'var(--ld-banner)' }}><X size={30} strokeWidth={1.25} aria-hidden /></button>
            </div>
            <ul className="m-0 mt-4 flex list-none flex-col gap-1 p-0">
              <MobileAccordion flat={mobileMenuOptions.phoneFlat} items={items} onNavigate={closeAll} look={{
                label: it => <>{cased('mobile', it.label)}<NavBadge badge={it.badge} fallbackBg="#4b423b" fallbackInk="#ffffff" /></>,
                link: d => ({ className: d === 0 ? 'ld-mobile-item' : 'ld-mobile-sub' }),
                toggle: { className: 'grid size-11 shrink-0 cursor-pointer place-items-center border-0 bg-transparent', style: { color: 'var(--ld-banner)' } },
                panel: () => ({ paddingInlineStart: 12, marginBottom: 8 }),
              }} />
            </ul>
            <div className="mt-4 flex items-center gap-3 border-t border-[#efeded] pt-5">
              {store.contactPhone && <a href={`tel:${store.contactPhone}`} className="ld-iconbtn" style={{ width: '2.9rem', height: '2.9rem' }} aria-label={ts('ld.callUs', 'Call us')}><Phone size={18} aria-hidden /></a>}
              <button type="button" className="ld-iconbtn" style={{ width: '2.9rem', height: '2.9rem' }} aria-label={ts('nav.search', 'Search')} onClick={() => { setMobileOpen(false); setSearchOpen(true); }}><Search size={18} aria-hidden /></button>
              {TokenStorage.isLoggedIn() ? (
                <Link to="/account" onClick={closeAll} className="flex h-[2.9rem] flex-1 items-center justify-between rounded-full px-6 text-base text-white no-underline" style={{ background: 'var(--ld-accent)' }}>
                  {ts('nav.account', 'Account')}<User size={18} aria-hidden />
                </Link>
              ) : (
                <button type="button" aria-expanded={mobileAuth} onClick={() => setMobileAuth(v => !v)} className="flex h-[2.9rem] flex-1 cursor-pointer items-center justify-between rounded-full border-0 px-6 text-base text-white" style={{ background: 'var(--ld-accent)' }}>
                  {ts('auth.signInBtn', 'Sign In')}<User size={18} aria-hidden />
                </button>
              )}
            </div>
            {!TokenStorage.isLoggedIn() && mobileAuth && <div ref={el => { el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}><LedupAuthPopover isOpen inline onClose={() => setMobileAuth(false)} /></div>}
            {cta && <Link to={cta.link} onClick={closeAll} className="ld-ctabtn mt-4 w-full justify-center">{cta.label} <ArrowUpRight size={14} aria-hidden /></Link>}
          </div>
        )}
      </header>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').below.length > 0 && <div style={{ paddingTop: 96 }}><LedupSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').below} /></div>}
    </>
  );
}
