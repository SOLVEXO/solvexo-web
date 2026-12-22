import { useEffect } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useStorefrontMarketOptional } from '@/features/storefront/storefrontMarket';
import { DEFAULT_LOCALE } from '@/i18n/localeConfig';
import { applyHreflangLinks, buildHreflangLinks } from '@/utils/storefrontSeoLinks';

/**
 * The address the browser first opened. The server already chose that page's canonical address (the seller's canonical rules and
 * overrides live there), so on that first page the browser must keep it instead of replacing it with the page's own address.
 */
const FIRST_PATH = typeof window !== 'undefined' ? window.location.pathname : '';

/** The one title rule (same as the server's `composeSeoTitle`): a title the seller wrote is used exactly as written, any other page name gets " – Store" behind it. */
export function composeStorefrontTitle(title: string | undefined, storeName: string, exact?: boolean): string {
  if (!title) return storeName;
  if (exact || title === storeName) return title;
  return `${title} – ${storeName}`;
}

/** A page set to "noindex" stays out of search results but its links are still followed ("noindex, nofollow" would also cut the link value it passes to your products). */
export function storefrontRobots(noindex: boolean | undefined): string | null {
  return noindex ? 'noindex, follow' : null;
}

/** A meta description is one short line of plain text (search engines cut it near 160 characters); same cut as the server. */
export function composeStorefrontDescription(text: string | null | undefined): string {
  const plain = String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length <= 160 ? plain : `${plain.slice(0, 159).trimEnd()}…`;
}

/** Shopify-style tab title ("Page – Store", home = the store's own title) plus description / social tags / noindex. */
export function useStorefrontSeo({ title, exact, description, image, noindex, disabled }: { title?: string; /** The title is the seller's own SEO title: show it exactly as written. */ exact?: boolean; description?: string | null; image?: string | null; noindex?: boolean; /** Draw nothing into the document head (editor preview). */ disabled?: boolean }) {
  const { store } = useStorefront();
  const market = useStorefrontMarketOptional();
  const languagesKey = (market?.languages ?? []).join(',');
  const sourceLanguage = market?.defaultLanguage ?? DEFAULT_LOCALE;
  const contentLanguage = market?.language ?? DEFAULT_LOCALE;
  const storeName = store.name;
  const fallbackDescription = store.description ?? store.tagline ?? '';

  useEffect(() => {
    if (disabled) return;
    const previousTitle = document.title;
    const full = composeStorefrontTitle(title, storeName, exact);
    document.title = full;
    const desc = composeStorefrontDescription(description ?? fallbackDescription);
    const restore: (() => void)[] = [];
    const meta = (attr: 'name' | 'property', key: string, content: string | null) => {
      if (!content) return;
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      const created = !el;
      const before = el?.content ?? null;
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.content = content;
      restore.push(() => { if (created) el!.remove(); else if (before !== null) el!.content = before; });
    };
    meta('name', 'description', desc || null);
    meta('property', 'og:title', full);
    meta('property', 'og:description', desc || null);
    meta('property', 'og:image', image ?? store.logo ?? null);
    meta('name', 'robots', storefrontRobots(noindex));
    meta('property', 'og:site_name', storeName);
    meta('property', 'og:type', 'website');
    const serverCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"][data-sx-canonical="server"]');
    const keepServerCanonical = !!serverCanonical && window.location.pathname === FIRST_PATH;
    if (!keepServerCanonical) meta('property', 'og:url', `${window.location.origin}${window.location.pathname}`);
    meta('name', 'twitter:card', (image ?? store.logo) ? 'summary_large_image' : 'summary');
    meta('name', 'twitter:title', full);
    meta('name', 'twitter:description', desc || null);
    // One canonical address per page (no query string), so filters and tracking parameters never split the page's ranking.
    if (!keepServerCanonical) {
      let canon = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      const canonCreated = !canon;
      const canonBefore = canon?.href ?? null;
      const hadServerMark = canon?.getAttribute('data-sx-canonical') === 'server';
      if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon); }
      canon.removeAttribute('data-sx-canonical');
      canon.href = `${window.location.origin}${window.location.pathname}`;
      restore.push(() => {
        if (canonCreated) canon!.remove();
        else {
          if (canonBefore !== null) canon!.href = canonBefore;
          if (hadServerMark) canon!.setAttribute('data-sx-canonical', 'server');
        }
      });
    }
    // The same page in every language the store offers (hreflang + x-default = the unprefixed URL, in the store's own language).
    if (!noindex) {
      applyHreflangLinks(buildHreflangLinks(window.location.origin, window.location.pathname, languagesKey ? languagesKey.split(',') : [], sourceLanguage));
      restore.push(() => applyHreflangLinks([]));
    }
    meta('property', 'og:locale', contentLanguage);
    return () => { document.title = previousTitle; restore.forEach(fn => fn()); };
  }, [disabled, title, exact, description, image, noindex, storeName, fallbackDescription, store.logo, languagesKey, contentLanguage, sourceLanguage]);
}
