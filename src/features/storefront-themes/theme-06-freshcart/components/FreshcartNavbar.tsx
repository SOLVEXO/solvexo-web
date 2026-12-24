import { logoSrc } from '@/utils/cloudinaryImage';
import { useEffect, useState } from 'react';
import { cased } from '../../textCase';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, Menu, X, Phone, ShoppingCart, Heart } from 'lucide-react';
import { HeaderIconStyles } from '../../navigation/headerIcons';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useStorefrontMarketOptional } from '@/features/storefront/storefrontMarket';
import { useCartContext } from '@/contexts/CartContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { useCartDrawer } from '../../cartDrawerContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { MobileAccordion, desktopMenuItems, mobileMenuOptions } from '../../navigation/mobileMenu';
import { headerPopupCss, headerPaint, headerLogoChoice, withLogoFilter, logoImageProps, logoDeliveryWidth, readHeaderOptions } from '../../navigation/headerOptions';
import { useHeaderDrag } from '../../navigation/HeaderDragZones';
import { useHeaderScroll } from '../../navigation/useHeaderScroll';
import { ChromeTopStrip } from '@/features/storefront/chrome/ChromeTopStrip';
import { freshcartTheme } from '../theme.config';
import { FreshcartSearchPanel } from './FreshcartSearchPanel';
import { FreshcartAuthPopover } from './FreshcartAuthPopover';
import { FreshcartLanguageSwitcher } from './FreshcartLocaleControls';
import { FreshcartMegaMenu } from './FreshcartMegaMenu';
import { useFreshcartNav } from './useFreshcartNav';
import { FreshcartSectionRenderer } from '../sections';
import { splitAtBar } from '../../navigation/splitAtBar';

/** theme-1 FreshCart navbar: white bar, logo, plain menu links, then search / wishlist / cart / account on the right. */
export function FreshcartNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const market = useStorefrontMarketOptional();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { cartCount } = useCartContext();
  const { wishlistCount } = useWishlistContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { items } = useFreshcartNav();

  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAuth, setMobileAuth] = useState(false);

  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.label', 'Blog'));
  const hd = useHeaderDrag({ below: false, centerIcons: false });
  const transparent = o.transparentOnHome && (o.transparentOnAllPages || pathname === '/');
  const scroll = useHeaderScroll(o.stickyMode, transparent);
  const clearNow = transparent && scroll.clear;
  const paint = headerPaint(o, { bg: '#ffffff', ink: '#111827' }, clearNow);
  const seller = clearNow || !!o.textColor || !!o.bgColor;
  const lc = headerLogoChoice(header, store.logo, o, clearNow);
  const logoUrl = logoSrc(lc.raw, logoDeliveryWidth(o));
  const logo = withLogoFilter(logoImageProps(o), lc.filter);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the open panels when the route changes
    setSearchOpen(false); setMobileOpen(false); setAuthOpen(false); setMobileAuth(false); setMega(null);
  }, [pathname]);
  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSearchOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  const openCart = () => (drawerMounted ? openDrawer() : navigate('/cart'));
  const loggedIn = TokenStorage.isLoggedIn();
  const closeAll = () => { setSearchOpen(false); setMobileOpen(false); };
  const [mega, setMega] = useState<string | null>(null);
  const parents = items.filter(i => i.children.length > 0);

  const badge = (n: number) => n > 0
    ? <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-400 px-1 text-[10px] font-bold text-white">{n > 99 ? '99+' : n}</span>
    : null;

  return (
    <>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').above.length > 0 && <FreshcartSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').above} />}
      {o.topBar ? (
        <ChromeTopStrip bar={o.topBar} fallbackBg={freshcartTheme.colors.dark} fallbackColor={freshcartTheme.colors.darkInk}
          fontFamily={freshcartTheme.fonts.body} maxWidth={freshcartTheme.layout.maxWidth} padX={freshcartTheme.layout.containerPadX} radius="20px"
          displayFont={freshcartTheme.fonts.display} borderColor={freshcartTheme.colors.border} buttonRadius={freshcartTheme.buttonRadiusPx}
          popup={{ variant: 'glass' }} />
      ) : (
        // No built-in promo text any more: the seller writes their own in Header -> Top info strip.
        (market?.languages.length ?? 0) > 1 && (
          <div className="hidden border-b border-gray-200 bg-gray-100 py-1 lg:block">
            <div className="mx-auto flex max-w-screen-xl items-center justify-end px-4">
              <FreshcartLanguageSwitcher />
            </div>
          </div>
        )
      )}
      <header ref={el => scroll.attach(el)} className={`${clearNow ? 'border-b border-transparent' : o.bgColor ? 'border-b border-gray-200' : 'bg-white border-b border-gray-200'}${seller ? ' fc-paint' : ''}`} style={{ ...scroll.style, ...(seller ? { color: paint.fg } : null), ...(clearNow ? { background: 'transparent' } : o.bgColor ? { background: paint.bg } : null) }}>
        <div className="fc-row relative mx-auto flex max-w-screen-xl flex-wrap items-center gap-5 p-4" data-logo={header?.logoPosition ?? undefined} data-navalign={header?.navAlignment ?? undefined} data-icons={header?.iconsPosition ?? undefined}>
          {hd.zones}
          <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="fc-logo flex shrink-0 items-center no-underline" dragProps={hd.logoProps}>
            {logoUrl
              ? <img src={logoUrl} alt={store.name} className={logo.className} style={logo.style} />
              : <span className="whitespace-nowrap text-2xl font-bold tracking-tight text-green-600">{store.name}</span>}
          </NavAnchor>

          {parents.length > 0 && (
            <button type="button" className="hidden lg:inline-flex items-center gap-2 rounded-lg border border-green-600 bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:border-green-700 hover:bg-green-700"
              aria-expanded={mega !== null} onClick={() => setMega(m => (m ? null : parents[0].id))} onMouseEnter={() => setMega(m => m ?? parents[0].id)}>
              <Menu size={16} aria-hidden /> {ts('nav.allDepartments', 'All Departments')}
            </button>
          )}

          <nav className="fc-nav hidden lg:flex items-center gap-8" aria-label={ts('nav.main', 'Main')}>
            {hd.menuHandle}
            {desktopMenuItems(items, () => false).map(it => (
              <NavAnchor key={it.id} link={it.link} navStyle={it.style} dragProps={hd.navItemProps(it.id, !header?.menuId)}
                onMouseEnter={it.children.length > 0 ? () => setMega(it.id) : undefined}
                onFocus={it.children.length > 0 ? () => setMega(it.id) : undefined}
                className="text-gray-900 hover:text-green-700">
                {cased('menu', it.label)}
              </NavAnchor>
            ))}
          </nav>

          <div className="fc-actions ms-auto flex items-center gap-4" {...hd.iconsProps}>
            {o.showSearch && (
              <button type="button" aria-label={ts('nav.search', 'Search')} onClick={() => { setSearchOpen(v => !v); setMobileOpen(false); }}
                className="text-gray-600 hover:text-green-700">
                {searchOpen ? <X size={22} aria-hidden /> : <Search size={22} aria-hidden />}
              </button>
            )}
            {o.showAccount && (
              loggedIn
                ? <Link to="/account" aria-label={ts('nav.account', 'Account')} className="text-gray-600 hover:text-green-700"><User size={22} aria-hidden /></Link>
                : <div className="relative hidden lg:block">
                    <button type="button" aria-label={ts('nav.signIn', 'Sign in')} aria-expanded={authOpen} onClick={() => setAuthOpen(v => !v)} className="text-gray-600 hover:text-green-700"><User size={22} aria-hidden /></button>
                    <FreshcartAuthPopover isOpen={authOpen} onClose={() => setAuthOpen(false)} />
                  </div>
            )}
            {o.showWishlist && (
              <Link to="/wishlist" aria-label={ts('nav.wishlist', 'Wishlist')} className="relative text-red-600 hover:scale-110">
                <Heart size={22} aria-hidden />{badge(wishlistCount)}
              </Link>
            )}
            {o.showCart && (
              <button type="button" onClick={openCart} aria-label={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })} className="relative text-green-600 hover:scale-110">
                <ShoppingCart size={24} aria-hidden />{badge(cartCount)}
              </button>
            )}
            {!loggedIn && (
              <div className="hidden lg:flex items-center gap-4">
                <Link to="/login" className="text-gray-900 hover:text-green-700 no-underline">{ts('auth.login', 'Login')}</Link>
                <Link to="/register" className="text-gray-900 hover:text-green-700 no-underline">{ts('auth.register', 'Register')}</Link>
              </div>
            )}
            <button type="button" className="lg:hidden text-gray-700" aria-expanded={mobileOpen} aria-label={ts('nav.openMenu', 'Open menu')} onClick={() => { setSearchOpen(false); setMobileOpen(v => !v); }}>
              {mobileOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
            </button>
          </div>
        </div>

        <FreshcartSearchPanel visible={searchOpen} onClose={closeAll} suggestions={items.filter(i => i.link.to || i.link.href)} />

        {mobileOpen && (
          <div className="lg:hidden border-t border-gray-200 bg-white px-4 py-4" role="dialog" aria-modal="true" aria-label={ts('nav.openMenu', 'Open menu')}>
            <div className="flex justify-end">
              <button type="button" onClick={closeAll} aria-label={ts('common.close', 'Close')} className="cursor-pointer border-0 bg-transparent p-1 text-gray-500"><X size={28} strokeWidth={1.5} aria-hidden /></button>
            </div>
            <ul className="m-0 mt-4 flex list-none flex-col gap-1 p-0">
              <MobileAccordion flat={mobileMenuOptions.phoneFlat} items={items} onNavigate={closeAll} look={{
                label: it => cased('mobile', it.label),
                link: d => ({ className: d === 0 ? 'block py-2 text-gray-900 hover:text-green-700' : 'block py-1.5 text-sm text-gray-600 hover:text-green-700' }),
                toggle: { className: 'grid size-10 shrink-0 cursor-pointer place-items-center border-0 bg-transparent text-gray-600' },
                panel: () => ({ paddingInlineStart: 12, marginBottom: 8 }),
              }} />
            </ul>
            <div className="mt-4 flex items-center gap-3 border-t border-gray-100 pt-5">
              <FreshcartLanguageSwitcher />
              {store.contactPhone && <a href={`tel:${store.contactPhone}`} className="text-green-600" aria-label={ts('ld.callUs', 'Call us')}><Phone size={18} aria-hidden /></a>}
              <Link to="/wishlist" onClick={closeAll} className="relative text-red-600" aria-label={ts('nav.wishlist', 'Wishlist')}><Heart size={20} aria-hidden />{badge(wishlistCount)}</Link>
              {loggedIn ? (
                <Link to="/account" onClick={closeAll} className="flex h-11 flex-1 items-center justify-between rounded-lg bg-green-600 px-6 text-base text-white no-underline">
                  {ts('nav.account', 'Account')}<User size={18} aria-hidden />
                </Link>
              ) : (
                <button type="button" aria-expanded={mobileAuth} onClick={() => setMobileAuth(v => !v)} className="flex h-11 flex-1 cursor-pointer items-center justify-between rounded-lg border-0 bg-green-600 px-6 text-base text-white">
                  {ts('auth.signInBtn', 'Sign In')}<User size={18} aria-hidden />
                </button>
              )}
            </div>
            {!loggedIn && mobileAuth && <div className="mt-4" ref={el => { el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}><FreshcartAuthPopover isOpen inline onClose={() => setMobileAuth(false)} /></div>}
          </div>
        )}
        <FreshcartMegaMenu items={items} activeId={mega} onClose={() => setMega(null)} />
        {mega !== null && <button type="button" aria-label={ts('common.close', 'Close')} onClick={() => setMega(null)} className="fixed inset-0 z-[1] cursor-default border-0 bg-transparent" />}
        <style>{headerPopupCss(o, { bg: '#16A34A', ink: '#ffffff' })}</style>
        <HeaderIconStyles />
      </header>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').below.length > 0 && <FreshcartSectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').below} />}
    </>
  );
}