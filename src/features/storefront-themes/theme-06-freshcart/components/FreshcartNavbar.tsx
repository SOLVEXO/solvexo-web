import { useEffect, useState } from 'react';
import { cased } from '../../textCase';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, Menu, X, Phone, ShoppingCart, Heart } from 'lucide-react';
import { HeaderIconStyles } from '../../navigation/headerIcons';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { useCartDrawer } from '../../cartDrawerContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { headerPopupCss, logoImageProps, readHeaderOptions } from '../../navigation/headerOptions';
import { ChromeTopStrip } from '@/features/storefront/chrome/ChromeTopStrip';
import { freshcartTheme } from '../theme.config';
import { FreshcartSearchPanel } from './FreshcartSearchPanel';
import { FreshcartAuthPopover } from './FreshcartAuthPopover';
import { FreshcartLanguageSwitcher } from './FreshcartLocaleControls';
import { useFreshcartNav } from './useFreshcartNav';

/** theme-1 FreshCart navbar: white bar, logo, plain menu links, then search / wishlist / cart / account on the right. */
export function FreshcartNavbar() {
  const { store, theme, resolveLink } = useStorefront();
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
  const logoUrl = header?.logoSource === 'custom' && header.customLogoUrl ? header.customLogoUrl : store.logo;
  const logo = logoImageProps(o);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the open panels when the route changes
    setSearchOpen(false); setMobileOpen(false); setAuthOpen(false); setMobileAuth(false);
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

  const badge = (n: number) => n > 0
    ? <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-400 px-1 text-[10px] font-bold text-white">{n > 99 ? '99+' : n}</span>
    : null;

  return (
    <>
      {o.topBar && (
        <ChromeTopStrip bar={o.topBar} fallbackBg={freshcartTheme.colors.dark} fallbackColor={freshcartTheme.colors.darkInk}
          fontFamily={freshcartTheme.fonts.body} maxWidth={freshcartTheme.layout.maxWidth} padX={freshcartTheme.layout.containerPadX} radius="20px"
          displayFont={freshcartTheme.fonts.display} borderColor={freshcartTheme.colors.border} buttonRadius={freshcartTheme.buttonRadiusPx}
          popup={{ variant: 'glass' }} />
      )}
      <header className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-screen-xl flex-wrap items-center gap-5 p-4">
          <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="flex shrink-0 items-center no-underline">
            {logoUrl
              ? <img src={logoUrl} alt={store.name} className={logo.className} style={logo.style} />
              : <span className="whitespace-nowrap text-2xl font-bold tracking-tight text-green-600">{store.name}</span>}
          </NavAnchor>

          <nav className="hidden lg:flex items-center gap-8" aria-label={ts('nav.main', 'Main')}>
            {items.map(it => (
              <NavAnchor key={it.id} link={it.link} navStyle={it.style} className="text-gray-900 hover:text-green-700">
                {cased('menu', it.label)}
              </NavAnchor>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-4">
            <span className="hidden lg:flex"><FreshcartLanguageSwitcher /></span>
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
              {items.map(it => (
                <li key={it.id}>
                  <NavAnchor link={it.link} navStyle={it.style} onClick={closeAll} className="block py-2 text-gray-900 hover:text-green-700">{cased('mobile', it.label)}</NavAnchor>
                  {it.children.length > 0 && (
                    <div className="mb-2 ps-3">
                      {it.children.map(c => <NavAnchor key={c.id} link={c.link} navStyle={c.style} onClick={closeAll} className="block py-1 text-sm text-gray-600 hover:text-green-700">{cased('mobile', c.label)}</NavAnchor>)}
                    </div>
                  )}
                </li>
              ))}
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
        <style>{headerPopupCss(o, { bg: '#16A34A', ink: '#ffffff' })}</style>
        <HeaderIconStyles />
      </header>
    </>
  );
}