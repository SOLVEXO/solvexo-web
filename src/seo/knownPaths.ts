// Which addresses on www.solvexo.store are real pages, so middleware.ts can answer every other one with a true 404
// (search engines report a "soft 404" when an unknown address answers 200, even with a noindex tag).
import { SITEMAP_PAGES, normalizePath } from './publicPages';

/**
 * First path segment of every route the main app router knows (src/router/index.tsx). knownPaths.test.ts reads the
 * router and fails when a new top-level route is missing here, so a real page is never served as "not found".
 */
export const APP_ROOTS = new Set([
  'about', 'access-denied', 'admin', 'admin-invite', 'admin-reset-password', 'best-ecommerce-platform-pakistan', 'blog',
  'book-demo', 'compare', 'contact',
  'contact-us', 'cookie-policy', 'demo', 'developers', 'ecommerce-website-cost-pakistan', 'email-preferences', 'faq',
  'forgot-password', 'help',
  'invoice', 'login', 'maintenance', 'manuals', 'new-password', 'oauth', 'onboard', 'online-store-pakistan',
  'partners', 'pay-invoice', 'pos-for-retail-shops-pakistan', 'pos-software-pakistan', 'pricing', 'privacy-policy',
  'products', 'refund-policy', 'register', 'return-policy', 'security', 'seller', 'sellers', 'seo', 'shipping-policy', 'shopify-alternative-pakistan', 'signup', 'solutions',
  'staff-forgot-password', 'staff-invite', 'staff-login', 'staff-reset-password', 'start', 'store', 'terms-of-service',
  'theme-preview', 'themes', 'verify-otp', 'webx-alternative',
]);

/** Sections whose pages are all pre-built: an address under them with no pre-built page does not exist. */
const PREBUILT_SECTIONS = new Set(['blog', 'compare', 'products', 'solutions']);

/**
 * True when `pathname` (country prefix already removed) is no page of the public site. Addresses with a file
 * extension are left alone: they may be static files, which are served after the middleware runs.
 */
export function isUnknownPublicPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  if (path === '/' || /\.[a-z0-9]+$/i.test(path)) return false;
  const segments = path.slice(1).split('/');
  if (!APP_ROOTS.has(segments[0])) return true;
  if (PREBUILT_SECTIONS.has(segments[0]) && segments.length > 1) return !SITEMAP_PAGES.some(p => p.path === path);
  return false;
}
