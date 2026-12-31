import { useLocation } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { cased } from '../../textCase';
import { AutoHeading } from '../../core/seo/oneH1';
import { gravityTheme } from '../theme.config';
import { useCurrentGravityTitle } from '../ui/gravityPageTitle';
import '../gravity-page.css';

const HEIGHT: Record<string, string> = { adapt: 'auto', full: '100svh', two_third: '66svh', half: '50svh', one_third: '33svh' };

/** Paths that have no banner: the home page (it has a hero), checkout and the password page. */
export function hasPageBanner(pathname: string): boolean {
  if (pathname === '/' || pathname === '') return false;
  return !/^\/(checkout|password)(\/|$)/.test(pathname);
}

/** The title of a page that does not set its own, taken from the address. */
function defaultTitle(path: string): string {
  const p = path.replace(/\/+$/, '');
  const rules: [RegExp, () => string][] = [
    [/^\/cart$/, () => ts('cart.title', 'Cart')],
    [/^\/search$/, () => ts('nav.search', 'Search')],
    [/^\/collections$/, () => ts('pg.collections', 'Collections')],
    [/^\/blogs?(\/|$)/, () => ts('gv.blogPosts', 'Blog Posts')],
    [/^\/faqs$/, () => ts('pg.faqs', 'FAQs')],
    [/^\/wishlist$/, () => ts('nav.wishlist', 'Wishlist')],
    [/^\/login$/, () => ts('auth.login', 'Login')],
    [/^\/register$/, () => ts('auth.register', 'Register')],
    [/^\/forgot-password$/, () => ts('auth.forgot', 'Forgot password')],
    [/^\/reset-password/, () => ts('auth.resetPassword', 'Reset password')],
    [/^\/verify-otp$/, () => ts('auth.verify', 'Verify')],
    [/^\/account$/, () => ts('nav.account', 'My account')],
    [/^\/orders$/, () => ts('pg.orders', 'Orders')],
    [/^\/orders\//, () => ts('pg.order', 'Order')],
    [/^\/addresses$/, () => ts('pg.addresses', 'Addresses')],
    [/^\/product\//, () => ts('pg.product', 'Product')],
  ];
  for (const [re, f] of rules) if (re.test(p)) return f();
  return '';
}

/**
 * The banner every inner Gravity page starts with: the store's banner photo (or a dark panel) under a dark layer and a big centred title.
 * The header floats over its top edge, exactly like the hero on the home page.
 */
export function GravityPageBanner() {
  const { pathname } = useLocation();
  const own = useCurrentGravityTitle();
  if (!hasPageBanner(pathname)) return null;
  const b = gravityTheme.pageBanner;
  const title = own || defaultTitle(pathname);
  return (
    <section
      className="gx-pb"
      style={{
        ['--gx-pb-h' as string]: HEIGHT[b.height] ?? HEIGHT.adapt,
        ['--gx-pb-hm' as string]: HEIGHT[b.heightMobile] ?? HEIGHT.one_third,
        ['--gx-pb-shade' as string]: String(b.overlay / 100),
      }}
    >
      {b.image && <img className="gx-pb-img" src={b.image} alt="" loading="eager" />}
      <div className="gx-pb-shade" />
      <div className="gx-pb-in">{title && <AutoHeading className="gx-pb-title">{cased('heading', title)}</AutoHeading>}</div>
    </section>
  );
}
