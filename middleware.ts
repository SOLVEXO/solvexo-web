import { next, rewrite } from '@vercel/functions';
import { NOT_FOUND_FILE, prerenderedFile, stripCountryPrefix } from './src/seo/prerender';
import { isUnknownPublicPath } from './src/seo/knownPaths';

// Platform pages that live under a country prefix (`/pk/pricing`). Dashboards (/store, /admin, ...) never get one.
const COUNTRY_PAGES = new Set(['/', '/login', '/register', '/signup', '/forgot-password', '/new-password', '/verify-otp', '/onboard', '/pricing', '/about', '/contact', '/contact-us', '/faq', '/help', '/terms-of-service', '/privacy-policy', '/cookie-policy', '/mobile-app', '/start', '/sellers', '/products', '/book-demo', '/security', '/manuals']);
// Crawlers and link-preview fetchers never get the country redirect: they must see the plain address they asked for.
// "google" covers Google-InspectionTool (Search Console's URL Inspection / Request indexing) and GoogleOther, whose
// user agents do not contain "bot"; "inspection" and the named engines are belt and braces.
const BOT_UA = /bot|crawl|spider|slurp|google|inspection|bing|yandex|baidu|duckduck|facebookexternalhit|whatsapp|preview|lighthouse|pingdom|headless|monitor/i;

const PLATFORM_HOSTS = new Set(['solvexo.store', 'www.solvexo.store', 'solvexo.com', 'www.solvexo.com']);
const RESERVED_SUBDOMAINS = new Set(['www', 'staging', 'api', 'admin', 'superadmin', 'app', 'seller', 'dashboard', 'cdn', 'assets', 'mail']);
const SEO_API_ORIGIN = 'https://api.solvexo.store';

export default function middleware(request: Request) {
  const hostname = request.headers.get('host')?.split(':')[0]?.toLowerCase();
  const pathname = new URL(request.url).pathname;
  // robots/sitemap for crawlers, plus Shopify-shaped public JSON (`/products.json`, `/products/<handle>.json`, `/collections.json`, `/cart.js`).
  const crawlerFile = pathname === '/robots.txt' || pathname === '/products.json' || pathname === '/collections.json' || pathname === '/cart.js' || /^\/products\/[^/]+\.json$/.test(pathname) || pathname === '/sitemap.xml' || /^\/sitemap-\d+\.xml$/.test(pathname);
  if (crawlerFile && hostname && isStorefrontHost(hostname)) {
    const target = new URL(`${SEO_API_ORIGIN}/api/storefront-seo${pathname}`);
    new URL(request.url).searchParams.forEach((value, key) => { if (key !== 'host') target.searchParams.set(key, value); });
    target.searchParams.set('host', hostname);
    return rewrite(target);
  }
  // The seller panel, super admin and staging hosts are private apps: keep every search engine out.
  // (The public site's own robots.txt and sitemap.xml are static files from the build.)
  if (pathname === '/robots.txt' && hostname && isPlatformHost(hostname) && !PLATFORM_HOSTS.has(hostname)) {
    return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  }
  // Public receipt links (`/r/...`, printed in till QR codes) are the API's own page: vercel.json proxies them, nothing here may touch them.
  if (pathname.startsWith('/r/')) return next();
  const toCountry = countryRedirect(request, hostname, pathname);
  if (toCountry) return toCountry;
  // Public marketing pages: serve the copy pre-built for that page (its own title, description, canonical and
  // plain-HTML content) instead of the generic app shell. Country addresses (/pk/pricing) get the same page.
  if (hostname && PLATFORM_HOSTS.has(hostname) && (request.method === 'GET' || request.method === 'HEAD')) {
    const file = prerenderedFile(stripCountryPrefix(pathname));
    if (file) return rewrite(new URL(file, request.url));
    // No such page: a real 404 status (an unknown address answering 200 is a "soft 404" to search engines).
    if (isUnknownPublicPath(stripCountryPrefix(pathname))) return notFound(request);
  }
  if (pathname.startsWith('/_solvexo/')) return next(); // platform marker script — must never be rewritten to the HTML shell
  // The service worker file and the bare app shell are static build files: on a store's own host they must not become the store's HTML
  // page, or the service worker never registers there ("This browser cannot keep a store offline") and the shell it saves is a store page.
  if (pathname === '/sw.js' || pathname === '/index.html') return next();
  if (!hostname || isPlatformHost(hostname) || hostname.endsWith('.vercel.app') || hostname === 'localhost' || pathname.startsWith('/api/') || pathname.startsWith('/assets/') || pathname === '/favicon.ico' || pathname === '/favicon.png') {
    return next();
  }
  if (pathname === '/manifest.webmanifest' || pathname === '/site.webmanifest') return next();

  const target = new URL('/api/storefront-document', request.url);
  target.searchParams.set('host', hostname);
  target.searchParams.set('path', pathname);
  // Test switches for ONE request while SSR is not switched on for everyone: `?__ssr=1` server render with a long wait, `?__ssr=2` the
  // real production path (memory copy + time budget), `?__ssr=0` skip it.
  const ssrParam = new URL(request.url).searchParams.get('__ssr');
  if (ssrParam === '1' || ssrParam === '2' || ssrParam === '0') target.searchParams.set('ssr', ssrParam);
  return rewrite(target);
}

/** The pre-built not-found page with a 404 status. The app boots from it as usual and shows its own not-found page. */
async function notFound(request: Request): Promise<Response> {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'X-Robots-Tag': 'noindex' };
  try {
    const page = await fetch(new URL(NOT_FOUND_FILE, request.url));
    if (page.ok) return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers });
  } catch { /* fall through to the plain page */ }
  return new Response('<!doctype html><title>Page not found | Solvexo</title><h1>Page not found</h1><p><a href="/">Go to the Solvexo home page</a></p>', { status: 404, headers });
}

/** First visit to a platform page without a country: send the visitor to `/<cc>/...` (cookie they chose, else the
 *  IP country Vercel detected). Never for crawlers, non-page requests or paths that already carry a country. */
function countryRedirect(request: Request, hostname: string | undefined, pathname: string) {
  if (!hostname || !PLATFORM_HOSTS.has(hostname) || request.method !== 'GET') return null;
  if (!request.headers.get('accept')?.includes('text/html')) return null;
  if (BOT_UA.test(request.headers.get('user-agent') ?? '')) return null;
  const base = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (!(COUNTRY_PAGES.has(base) || base.startsWith('/solutions') || base.startsWith('/products/') || base.startsWith('/onboard/'))) return null;
  const cookie = /(?:^|;\s*)sx_country=([a-z]{2})(?:;|$)/.exec(request.headers.get('cookie') ?? '')?.[1];
  const ip = request.headers.get('x-vercel-ip-country')?.toLowerCase();
  const code = cookie ?? (ip && /^[a-z]{2}$/.test(ip) ? ip : null);
  if (!code) return null;
  const url = new URL(request.url);
  url.pathname = `/${code}${base === '/' ? '/' : base}`;
  return new Response(null, { status: 307, headers: { Location: url.toString(), 'Cache-Control': 'private, no-store', Vary: 'Cookie' } });
}

function isPlatformHost(host: string) {
  if (PLATFORM_HOSTS.has(host)) return true;
  if (host.endsWith('.solvexo.store')) {
    const subdomain = host.slice(0, -'.solvexo.store'.length);
    return !subdomain || subdomain.includes('.') || RESERVED_SUBDOMAINS.has(subdomain);
  }
  return false;
}

function isStorefrontHost(host: string) {
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.vercel.app')) return false;
  if (host === 'solvexo.store' || host === 'www.solvexo.store') return false;
  if (host.endsWith('.solvexo.store')) {
    const subdomain = host.slice(0, -'.solvexo.store'.length);
    return !subdomain.includes('.') && !RESERVED_SUBDOMAINS.has(subdomain);
  }
  return true;
}

export const config = { matcher: '/:path*' };
