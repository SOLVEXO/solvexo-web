import { useEffect, useState } from 'react';
import { cased } from '../../textCase';
import { NavMoreList } from '../../navigation/NavMoreList';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Search, User, Menu, X, ArrowUpRight, Phone } from 'lucide-react';
import { HeaderIconButton, HeaderIconStyles, resolveIconPrefs } from '../../navigation/headerIcons';
import { FRESHCART_ICON_SETS, FRESHCART_ICON_SKIN } from '../headerIconSets';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCartDrawer } from '../../cartDrawerContext';
import { NavAnchor } from '../../navigation/NavAnchor';
import { NavBadge } from '../../navigation/NavBadge';
import { NavScrollRow } from '../../navigation/NavScrollRow';
import { headerPopupCss, logoImageProps, readHeaderOptions } from '../../navigation/headerOptions';
import { ChromeTopStrip } from '@/features/storefront/chrome/ChromeTopStrip';
import { freshcartTheme } from '../theme.config';
import { FreshcartMegaMenu } from './FreshcartMegaMenu';
import { FreshcartSearchPanel } from './FreshcartSearchPanel';
import { FreshcartAuthPopover } from './FreshcartAuthPopover';
import { useFreshcartNav } from './useFreshcartNav';

/** Floating grocery header: logo, a frosted-glass menu pill, then search / account / cart circles. Opening the mega menu or the search turns the header into a panel over a dimmed, blurred page. */
export function FreshcartNavbar() {
  const { store, theme, resolveLink } = useStorefront();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { cartCount } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { items } = useFreshcartNav();

  const [megaId, setMegaId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAuth, setMobileAuth] = useState(false);

  const header = theme?.header;
  const o = readHeaderOptions(header, ts('blog.label', 'Blog'));
  const logoUrl = header?.logoSource === 'custom' && header.customLogoUrl ? header.customLogoUrl : store.logo;
  const logo = logoImageProps(o);
  const cta = o.cta;
  const iconPrefs = resolveIconPrefs(o, FRESHCART_ICON_SETS);
  const panelOpen = megaId !== null || searchOpen;

  // The logo turns white while the header sits over a dark section (marked data-fc-dark).
  const [onDark, setOnDark] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const hit = document.elementsFromPoint(80, 36).some(e => e instanceof HTMLElement && !!e.closest('[data-fc-dark]'));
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
      {o.topBar && (
        <ChromeTopStrip bar={o.topBar} fallbackBg={freshcartTheme.colors.dark} fallbackColor={freshcartTheme.colors.darkInk}
          fontFamily={freshcartTheme.fonts.body} maxWidth={freshcartTheme.layout.maxWidth} padX={freshcartTheme.layout.containerPadX} radius="20px"
          displayFont={freshcartTheme.fonts.display} borderColor={freshcartTheme.colors.border} buttonRadius={freshcartTheme.buttonRadiusPx}
          popup={{ variant: 'glass' }} />
      )}
      {panelOpen && <div className="fc-backdrop" aria-hidden onClick={closeAll} />}
      <header className={`fc-header ${megaId ? 'fc-header--menu' : ''} ${searchOpen ? 'fc-header--glass' : ''}`} onMouseLeave={() => setMegaId(null)}>
        <div className="fc-header-row">
          <NavAnchor link={resolveLink(header?.logoLink ?? { linkType: 'home' })} className="flex shrink-0 items-center text-gray-900 no-underline">
            {logoUrl
              ? <img src={logoUrl} alt={store.name} className={logo.className} style={{ ...logo.style, transition: 'filter .3s ease', ...(onDark ? { filter: 'brightness(0) invert(1)' } : {}) }} />
              : <span className="whitespace-nowrap text-2xl font-bold tracking-tight" style={{ color: onDark ? '#fff' : 'var(--fc-accent)', transition: 'color .3s ease' }}>{store.name}</span>}
          </NavAnchor>

          <NavScrollRow mode={o.menuOverflow} more={{ label: ts('nav.more', 'More'), render: from => <NavMoreList items={items.slice(from)} accent="#1F2937" accentInk="#ffffff" /> }} ariaLabel={ts('nav.main', 'Main')} className="fc-glass-pill" navClassName="items-center [justify-content:safe_center] [&>*]:shrink-0" wrapClassName="flex-wrap justify-center"
            arrow={{ bg: '#ffffff', fg: '#1F2937', border: '#E5E7EB', radius: 9999, fade: 'rgba(243,244,246,.96)' }}>
            {items.map(it => {
              const hasKids = it.children.length > 0;
              if (!hasKids) {
                return <NavAnchor key={it.id} link={it.link} navStyle={it.style} className="fc-navlink" onMouseEnter={() => setMegaId(null)}>{cased('menu', it.label)}<NavBadge badge={it.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" /></NavAnchor>;
              }
              const open = megaId === it.id;
              return (
                <button key={it.id} type="button" className="fc-navlink inline-flex items-center gap-1" aria-expanded={open} aria-haspopup="true"
                  onClick={() => { setSearchOpen(false); setMegaId(open ? null : it.id); }} onMouseEnter={() => { setSearchOpen(false); setMegaId(it.id); }}>
                  {cased('menu', it.label)}<NavBadge badge={it.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" />
                  <ChevronDown size={13} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
                </button>
              );
            })}
          </NavScrollRow>

          <div className="flex shrink-0 items-center gap-2">
            {cta && (
              <Link to={cta.link} className="fc-ctabtn fc-cta-desktop">{cta.label} <ArrowUpRight size={13} aria-hidden /></Link>
            )}
            <HeaderIconStyles />
            <style>{headerPopupCss(o, { bg: '#1F2937', ink: '#ffffff' })}</style>
            {o.showSearch && <HeaderIconButton kind="search" prefs={iconPrefs} skin={FRESHCART_ICON_SKIN} base={16} label={ts('nav.search', 'Search')} wrapClassName="fc-hide-md" className="fc-iconbtn" expanded={searchOpen} onClick={() => { setMegaId(null); setSearchOpen(v => !v); }} glyph={searchOpen ? <X size={16} aria-hidden /> : undefined} />}
            {o.showAccount && (
              <div className="relative fc-hide-md">
                <HeaderIconButton kind="account" prefs={iconPrefs} skin={FRESHCART_ICON_SKIN} base={16} label={TokenStorage.isLoggedIn() ? ts('nav.account', 'Account') : ts('nav.signIn', 'Sign in')} ariaLabel={ts('nav.account', 'Account')} className="fc-iconbtn" expanded={authOpen} onClick={() => setAuthOpen(v => !v)} />
                <FreshcartAuthPopover isOpen={authOpen} onClose={() => setAuthOpen(false)} />
              </div>
            )}
            {o.showCart && (
              <HeaderIconButton kind="cart" prefs={iconPrefs} skin={FRESHCART_ICON_SKIN} base={16} label={cartCount > 0 ? ts('nav.cartTip', 'Cart ({{count}})', { count: cartCount }) : ts('nav.cart', 'Cart')} ariaLabel={ts('nav.cartAria', 'Cart, {{count}} items', { count: cartCount })} align="end" className="fc-iconbtn" onClick={openCart}
                badge={cartCount > 0 ? <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold shadow-sm" style={{ color: 'var(--fc-accent)' }}>{cartCount > 99 ? '99+' : cartCount}</span> : undefined} />
            )}
            <button type="button" className="fc-iconbtn fc-burger" aria-expanded={mobileOpen} aria-label={ts('nav.openMenu', 'Open menu')} onClick={() => { setSearchOpen(false); setMobileOpen(v => !v); }}>
              {mobileOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
            </button>
          </div>
        </div>

        <div className="hidden lg:block"><FreshcartMegaMenu items={items} activeId={megaId} onClose={closeAll} /></div>
        <FreshcartSearchPanel visible={searchOpen} onClose={closeAll} suggestions={items.filter(i => i.link.to || i.link.href)} />

        {mobileOpen && (
          <div className="fc-mobile-panel lg:hidden" role="dialog" aria-modal="true" aria-label={ts('nav.openMenu', 'Open menu')}>
            <div className="flex justify-end">
              <button type="button" onClick={closeAll} aria-label={ts('common.close', 'Close')} className="cursor-pointer border-0 bg-transparent p-1" style={{ color: 'var(--fc-banner)' }}><X size={30} strokeWidth={1.25} aria-hidden /></button>
            </div>
            <ul className="m-0 mt-4 flex list-none flex-col gap-1 p-0">
              {items.map(it => (
                <li key={it.id}>
                  <NavAnchor link={it.link} navStyle={it.style} onClick={closeAll} className="fc-mobile-item">{cased('mobile', it.label)}<NavBadge badge={it.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" /></NavAnchor>
                  {it.children.length > 0 && (
                    <div className="mb-2 ps-3">
                      {it.children.map(c => <NavAnchor key={c.id} link={c.link} navStyle={c.style} onClick={closeAll} className="fc-mobile-sub">{cased('mobile', c.label)}<NavBadge badge={c.badge} fallbackBg="#1F2937" fallbackInk="#ffffff" /></NavAnchor>)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-3 border-t border-[#efeded] pt-5">
              {store.contactPhone && <a href={`tel:${store.contactPhone}`} className="fc-iconbtn" style={{ width: '2.9rem', height: '2.9rem' }} aria-label={ts('ld.callUs', 'Call us')}><Phone size={18} aria-hidden /></a>}
              <button type="button" className="fc-iconbtn" style={{ width: '2.9rem', height: '2.9rem' }} aria-label={ts('nav.search', 'Search')} onClick={() => { setMobileOpen(false); setSearchOpen(true); }}><Search size={18} aria-hidden /></button>
              {TokenStorage.isLoggedIn() ? (
                <Link to="/account" onClick={closeAll} className="flex h-[2.9rem] flex-1 items-center justify-between rounded-full px-6 text-base text-white no-underline" style={{ background: 'var(--fc-accent)' }}>
                  {ts('nav.account', 'Account')}<User size={18} aria-hidden />
                </Link>
              ) : (
                <button type="button" aria-expanded={mobileAuth} onClick={() => setMobileAuth(v => !v)} className="flex h-[2.9rem] flex-1 cursor-pointer items-center justify-between rounded-full border-0 px-6 text-base text-white" style={{ background: 'var(--fc-accent)' }}>
                  {ts('auth.signInBtn', 'Sign In')}<User size={18} aria-hidden />
                </button>
              )}
            </div>
            {!TokenStorage.isLoggedIn() && mobileAuth && <div ref={el => { el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}><FreshcartAuthPopover isOpen inline onClose={() => setMobileAuth(false)} /></div>}
            {cta && <Link to={cta.link} onClick={closeAll} className="fc-ctabtn mt-4 w-full justify-center">{cta.label} <ArrowUpRight size={14} aria-hidden /></Link>}
          </div>
        )}
      </header>
    </>
  );
}
