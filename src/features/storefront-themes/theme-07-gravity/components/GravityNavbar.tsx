import { logoSrc } from '@/utils/cloudinaryImage';
import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, ShoppingBag, User } from 'lucide-react';
import { GravityLanguageSwitcher } from './GravityLocaleControls';
import { cased, textCaseOf } from '../../textCase';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront, type ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { scrollRootRef } from '@/utils/scrollRoot';
import { useCartDrawer } from '../../cartDrawerContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { headerPopupCss, readableInk, headerLogoChoice, withLogoFilter, logoImageProps, logoDeliveryWidth, readHeaderOptions } from '../../navigation/headerOptions';
import { HeaderIconStyles } from '../../navigation/headerIcons';
import { GravitySearchPanel } from './GravitySearchPanel';
import { GravityMegaMenu } from './GravityMegaMenu';
import { MobileAccordion, desktopMenuItems, mobileMenuOptions } from '../../navigation/mobileMenu';
import { GravityMobileMenu } from './GravityMobileMenu';
import { GravityAnnouncement } from './GravityAnnouncement';
import { useGravityNav } from './useGravityNav';
import { useHeaderDrag } from '../../navigation/HeaderDragZones';
import '../gravity-chrome.css';
import { GravitySectionRenderer } from '../sections';
import { splitAtBar } from '../../navigation/splitAtBar';

const accordionLook = {
  label: (it: ResolvedStorefrontNavItem) => <span>{cased('menu', it.label)}</span>,
  link: (d: number) => ({ className: 'gx-dd-link', style: d > 0 ? { paddingInlineStart: 16 + d * 12, opacity: 0.85 } : undefined }),
  toggle: { className: 'grid shrink-0 cursor-pointer place-items-center border-0 bg-transparent', style: { color: 'inherit', width: 36, height: 36 } },
};

const isMega = (it: ResolvedStorefrontNavItem) => it.children.length > 0 && (it.menuStyle === 'mega' || it.children.some(c => c.children.length > 0));

/** Dropdown list for a normal (non-mega) menu: nested levels open to the right. */
function DropList({ items }: { items: ResolvedStorefrontNavItem[] }) {
  return (
    <ul className="gx-dd">
      {items.map(c => (
        <li key={c.id}>
          <NavAnchor link={c.link} navStyle={c.style} className="gx-dd-link">
            <span>{cased('menu', c.label)}</span>
            {c.children.length > 0 && <ChevronDown size={12} style={{ transform: 'rotate(-90deg)' }} aria-hidden />}
          </NavAnchor>
          {c.children.length > 0 && <DropList items={c.children} />}
        </li>
      ))}
    </ul>
  );
}

/** Gravity header: a 1020px dark bar that floats over the hero and grows to a full-width sticky bar on the first scroll. */
export function GravityNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { cartCount } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { items } = useGravityNav();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stuck, setStuck] = useState(false);

  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.label', 'Blog'));
  const hd = useHeaderDrag({ below: false, centerIcons: false });
  const clearNow = o.transparentOnHome && (o.transparentOnAllPages || pathname === '/') && !stuck;
  const lc = headerLogoChoice(header, store.logo, o, clearNow);
  const logoUrl = logoSrc(lc.raw, logoDeliveryWidth(o));
  const logo = withLogoFilter(logoImageProps(o), lc.filter);
  const loggedIn = TokenStorage.isLoggedIn();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the panels when the route changes
    setSearchOpen(false); setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const target: HTMLElement | Window = scrollRootRef.current ?? window;
    const read = () => setStuck((scrollRootRef.current ? scrollRootRef.current.scrollTop : window.scrollY) > 0);
    target.addEventListener('scroll', read, { passive: true });
    read();
    return () => target.removeEventListener('scroll', read);
  }, []);

  const openCart = () => (drawerMounted ? openDrawer() : navigate('/cart'));
  const noCase = textCaseOf('menu') ? { textTransform: 'none' } as CSSProperties : undefined;

  return (
    <>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').above.length > 0 && <div style={{ paddingTop: 0 }}><GravitySectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').above} /></div>}
      <GravityAnnouncement storeId={String(store.storeId)} bar={o.topBar} storeBar={store.announcementBar} home={pathname === '/' || pathname === ''} full={stuck} />
      <div className="gx-hwrap">
        <header className={`gx-header ${stuck ? 'is-stuck' : ''}`} data-clear={clearNow ? '1' : undefined} style={clearNow ? { color: o.transparentTextColor } : (o.bgColor || o.textColor) ? ({ ...(o.bgColor ? { '--gv-chrome-bg': o.bgColor } : null), '--gv-chrome-ink': o.textColor ?? readableInk(o.bgColor ?? '#ffffff') } as CSSProperties) : undefined}>
          <div className="gx-header-in" data-logo={header?.logoPosition ?? undefined} data-navalign={header?.navAlignment ?? undefined} data-icons={header?.iconsPosition ?? undefined}>
            {hd.zones}
            <div className="gx-burger-slot" style={{ display: 'contents' }}>
              <button type="button" className="gx-iconbtn gx-burger" aria-label={ts('nav.openMenu', 'Open menu')} aria-expanded={menuOpen} onClick={() => { setSearchOpen(false); setMenuOpen(true); }}>
                <Menu aria-hidden />
              </button>
            </div>
            <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="gx-logo" dragProps={hd.logoProps}>
              {logoUrl ? <img src={logoUrl} alt={store.name} className={logo.className} style={logo.style} /> : <span>{store.name}</span>}
            </NavAnchor>

            <nav className="gx-nav" aria-label={ts('nav.main', 'Main')}>
              {hd.menuHandle}
              {desktopMenuItems(items, isMega).map(it => {
                const mega = isMega(it) && !(mobileMenuOptions.desktopAccordion && it.menuStyle !== 'mega');
                const hasKids = it.children.length > 0;
                return (
                  <div key={it.id} className={`gx-nav-li ${mega ? 'is-mega' : ''}`} {...hd.navItemProps(it.id, !header?.menuId)}>
                    <NavAnchor link={it.link} navStyle={it.style} className={`gx-nav-link ${!mega ? 'is-slide' : ''}`} style={noCase}>
                      <span className="gx-nav-label"><span>{cased('menu', it.label)}</span><span aria-hidden>{cased('menu', it.label)}</span></span>
                      {hasKids && <ChevronDown className="gx-chev" aria-hidden />}
                    </NavAnchor>
                    {hasKids && !mega && (mobileMenuOptions.desktopAccordion
                      ? <ul className="gx-dd" style={{ maxHeight: '70vh', overflowY: 'auto', minWidth: 280 }}><MobileAccordion items={it.children} parent={it} onNavigate={() => undefined} look={accordionLook} desktop /></ul>
                      : <DropList items={it.children} />)}
                    {hasKids && mega && <GravityMegaMenu item={it} />}
                  </div>
                );
              })}
            </nav>

            <div className="gx-actions" {...hd.iconsProps}>
              <GravityLanguageSwitcher />
              {o.showSearch && (
                <button type="button" className="gx-iconbtn" aria-label={ts('nav.search', 'Search')} onClick={() => { setMenuOpen(false); setSearchOpen(true); }}><Search aria-hidden /></button>
              )}
              {o.showAccount && (
                <Link to={loggedIn ? '/account' : '/login'} className="gx-iconbtn gx-acc-desktop" aria-label={loggedIn ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')}><User aria-hidden /></Link>
              )}
              {o.showCart && (
                <button type="button" className="gx-iconbtn" onClick={openCart} aria-label={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })}>
                  <ShoppingBag aria-hidden />
                  {cartCount > 0 && <span className="gx-count">{cartCount > 99 ? '99+' : cartCount}</span>}
                </button>
              )}
            </div>
          </div>
        </header>
      </div>
      {splitAtBar(header?.sections, header?.sectionsPosition, 'header').below.length > 0 && <div style={{ paddingTop: 96 }}><GravitySectionRenderer sections={splitAtBar(header?.sections, header?.sectionsPosition, 'header').below} /></div>}

      <GravitySearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} suggestions={items.filter(i => i.link.to || i.link.href)} />
      <GravityMobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} items={items} loggedIn={loggedIn} />
      <style>{headerPopupCss(o, { bg: '#252525', ink: '#ffffff' })}</style>
      <HeaderIconStyles />
    </>
  );
}
