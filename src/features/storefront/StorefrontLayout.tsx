import { Suspense, lazy, useEffect, useLayoutEffect, useState, useMemo, type ComponentType } from 'react';
import { globalTypographyCss } from '../storefront-themes/globalTypography';
import { Outlet } from 'react-router-dom';
import { useStoreFonts } from '@/utils/customFonts';
import { useLocation } from 'react-router-dom';
import { SkeletonBox } from '@/components/comman/ui/SkeletonBox';
import { apiGetPublicStore, apiGetStorefrontBootstrap, apiResolveStoreByDomain, type PublicStoreData } from '@/api/services/store';
import { seedDedupedGet } from '@/utils/dedupedGet';
import { putSsr } from '@/utils/ssrData';
import { apiGetPublicStoreTheme, type StoreThemeData } from '@/api/services/storeTheme';
import { getStoreSlugFromHost } from '@/utils/storefrontUrl';
import { CartProvider } from '@/contexts/CartContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { StorefrontMarketProvider } from './StorefrontMarketContext';
import { setCurrencyDisplay } from '@/features/storefront-themes/core/money';
import { BOOT_HAS_PREFIX, BOOT_LOCALE, DEFAULT_LOCALE, activateLanguage, applyUiOverrides, registerThemeTranslations } from '@/i18n';
import { apiGetPublicTextStrings } from '@/api/services/storeTextTranslations';
import { indexTextStrings, localizeStoreText, localizeThemeText, type TextStrings } from '@/utils/storeText';
import { StoreTextCtx } from './storeTextContext';
import { ErrorBoundary } from '@/components/comman/ErrorBoundary';
import { StoreCrashScreen } from './errors/StoreCrashScreen';
import { StoreMissingScreen } from './errors/StoreMissingScreen';
import { GatePageSections } from './errors/GatePageSections';
import { setActiveStoreText } from '@/utils/activeStoreText';
import { StorefrontProvider, resolveStorefrontCfg, resolveStorefrontLink, type StorefrontContextValue } from './StorefrontContext';
import { NEW_THEME_REGISTRY, DEFAULT_THEME_ID, prefetchLikelyStorefrontPages } from '@/features/storefront-themes/registry';
import { apiGetPublicHomePage, apiListPublicStorePages } from '@/api/services/storePages';
import { apiGetPublicCollections } from '@/api/services/collections';
import { apiGetPublicStoreMarkets } from '@/api/services/markets';
import { useFavicon } from '@/hooks/useFavicon';
import { useAutoImageAlt } from '@/features/storefront-themes/core/seo/useAutoImageAlt';
import { setPwaManifest } from '@/utils/pwaManifest';
import { isOfflineSyncFrame } from '@/utils/offlineSyncFrame';
import { apiGetPublicTrackingPixelSettings } from '@/api/services/trackingPixels';
import { loadPixelScripts, trackPixelEvent, type CookieConsentCategories } from '@/utils/trackingPixels';
import { setStorefrontAnalyticsConsent, trackStorefrontPageView } from '@/utils/storefrontAnalytics';
import { loadExperiments, reportExposure, useExperimentAssignments } from '@/features/storefront-themes/core/experiments/experimentsStore';
import { rolloutTheme } from '@/utils/rolloutVisitor';
import { CookieConsentBanner } from './CookieConsentBanner';
import { activeLocale } from '@/features/storefront-themes/core/locale';
import { FloatingContactBar } from './FloatingContactBar';
import { FEATURES } from '@/constants/features';
import { captureAffiliateRef } from '@/utils/affiliateAttribution';
import { setCurrentStorefrontStoreId, setStorefrontGuestCheckout, getStorefrontToken, setStorefrontToken } from '@/utils/currentStorefront';
import { useAuthGate } from '@/contexts/AuthGateContext';
import { ReferralWatcher } from '../storefront-themes/core/loyalty/ReferralWatcher';
import { RewardsButton } from '../storefront-themes/core/loyalty/RewardsButton';
import { isLiquidStorefrontRoute } from './liquidStorefrontRouting';
import { readBootSnapshot, writeBootSnapshot, clearBootSnapshot } from '@/utils/storefrontBootCache';
import { preloadThemeShell } from '@/features/storefront-themes/preloadThemeShell';
import { SsrSnapshot } from '@/components/comman/SsrSnapshot';
import { startLinkPrefetch } from './linkPrefetch';
import { THEME_MANIFESTS } from '../storefront-themes/themeManifest';
import { migrateThemeSettings } from '../storefront-themes/settingsMigrations';

// Not needed for the first screen (or only by some stores): each is its own chunk.
const SignupPopup = lazy(() => import('./SignupPopup').then(m => ({ default: m.SignupPopup })));
const CampaignHost = lazy(() => import('./campaigns/CampaignHost').then(m => ({ default: m.CampaignHost })));
const PublishedLiquidStorefront = lazy(() => import('./PublishedLiquidStorefront').then(m => ({ default: m.PublishedLiquidStorefront })));

/** Older saved theme settings are brought up to the theme's settings version (a copy; nothing is written until the seller saves). */
function migrateStoredTheme<T extends { themeDefinitionId?: string | null; theme?: { themeSettings?: Record<string, string | number | boolean> } | null } | null | undefined>(theme: T): T {
  const manifest = theme?.themeDefinitionId ? THEME_MANIFESTS[theme.themeDefinitionId] : undefined;
  if (!theme || !theme.theme || !manifest?.settingsMigrations?.length) return theme;
  const r = migrateThemeSettings(theme.theme.themeSettings, manifest.settingsVersion, manifest.settingsMigrations);
  return r.changed ? { ...theme, theme: { ...theme.theme, themeSettings: r.settings } } : theme;
}

function cookieConsentKey(storeId: string) { return `solvexo:cookie-consent:${storeId}`; }

const FULL_CONSENT: CookieConsentCategories = { analytics: true, marketing: true };

/** URL to redirect to when the visitor is not on the store's canonical
 *  (primary) host; null when no redirect should happen. Never redirects on
 *  localhost / *.localhost / *.vercel.app, non-http(s), or when already on the
 *  canonical host. */
function canonicalRedirectUrl(canonicalHost: string | null | undefined): string | null {
  if (!canonicalHost || typeof window === 'undefined') return null;
  const { protocol, hostname, pathname, search, hash } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return null;
  const current = hostname.toLowerCase();
  const target = canonicalHost.trim().toLowerCase();
  if (!target || current === target) return null;
  if (current === 'localhost' || current.endsWith('.localhost') || current.endsWith('.vercel.app')) return null;
  if (target === 'localhost' || target.endsWith('.localhost') || /[\s/]/.test(target)) return null;
  return `${protocol}//${target}${pathname}${search}${hash}`;
}

function readSavedConsent(storeId: string): CookieConsentCategories | null {
  try {
    const raw = localStorage.getItem(cookieConsentKey(storeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { analytics: !!parsed.analytics, marketing: !!parsed.marketing };
  } catch { return null; }
}

// Root layout for a store's own subdomain (`hello.solvexo.store`) OR a
// seller-connected Custom Domain — the router mounts this tree whenever
// EITHER `getStoreSlugFromHost()` resolved a slug at boot, OR the hostname
// is a non-platform domain (`isCustomDomainCandidate()`, see
// `router/index.tsx`). A subdomain's slug comes straight from the hostname
// (synchronous, no network call); a custom domain has no slug to parse, so
// it's resolved here via `apiResolveStoreByDomain` against the store whose
// domain has actually been DNS-verified (`DomainWhiteLabelCard`) — an
// unverified/unconnected domain lands on the "Store not found" state below,
// never a random store.
// Fetches the store + its StoreTheme ONCE, provides both via context to
// every child route (home, custom pages, blog), and renders the seller's
// own zero-Solvexo-branding navbar/footer around them.
/** The seller's header line colour and shadow, applied to the theme's own <header> whichever theme draws it. */
function HeaderExtras({ shadow, line, pad, padMobile, bgMobile }: { shadow?: string | null; line?: string | null; pad?: number | null; padMobile?: number | null; bgMobile?: string | null }) {
  const any = !!(shadow || line || pad != null || padMobile != null || bgMobile);
  useEffect(() => {
    if (!any) return;
    let mark: Element | null = null;
    const put = () => { const h = document.querySelector('header'); if (h && h !== mark) { mark?.removeAttribute('data-sx-hx'); h.setAttribute('data-sx-hx', '1'); mark = h; } };
    put();
    const timer = setInterval(put, 600);
    return () => { clearInterval(timer); mark?.removeAttribute('data-sx-hx'); };
  }, [any]);
  if (!any) return null;
  const sh = shadow === 'none' ? 'none' : shadow === 'soft' ? '0 2px 10px rgba(0,0,0,.08)' : shadow === 'strong' ? '0 6px 24px rgba(0,0,0,.18)' : null;
  return <style>{`header[data-sx-hx]{${sh ? `box-shadow:${sh}!important;` : ''}${line ? `border-bottom:1px solid ${line}!important;` : ''}${pad != null ? `padding-top:${pad}px!important;padding-bottom:${pad}px!important;` : ''}}${padMobile != null || bgMobile ? `@media(max-width:1023px){header[data-sx-hx]{${padMobile != null ? `padding-top:${padMobile}px!important;padding-bottom:${padMobile}px!important;` : ''}${bgMobile ? `background:${bgMobile}!important;` : ''}}}` : ''}`}</style>;
}

/** Mounts the theme's own sign-in prompt and tells the platform one to step aside while it is there. */
function ThemedAuthGateHost({ Gate }: { Gate: ComponentType }) {
  const { setThemed } = useAuthGate();
  useEffect(() => { setThemed(true); return () => setThemed(false); }, [setThemed]);
  return <Gate />;
}

/** `?embed=1` (the booking box another website shows in an iframe): mark the page so the store header, footer and floating bits are hidden. */
function useEmbedMode() {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('embed') !== '1') return undefined;
    document.documentElement.classList.add('sx-embed');
    return () => document.documentElement.classList.remove('sx-embed');
  }, []);
}

export function StorefrontLayout() {
  useEmbedMode();
  const location = useLocation();
  const slug = getStoreSlugFromHost();
  // Repeat visit: paint the last-known store + theme at once and refresh them in the background (see storefrontBootCache.ts).
  const [boot] = useState(() => {
    // In a theme test (version B) the saved and edge-inlined copies hold the other theme.
    const snapshot = rolloutTheme() ? null : readBootSnapshot();
    // Edge-inlined copy: hand the home page to the components that ask for it so the first paint makes no request.
    if (snapshot?.provisional) {
      const id = snapshot.store.storeId;
      seedDedupedGet(`theme:${id}`, { success: true, data: snapshot.theme });
      if (snapshot.home) { seedDedupedGet(`home:${id}`, { success: true, data: snapshot.home }); putSsr(`home:${id}`, snapshot.home); }
    }
    return snapshot;
  });
  const [store, setStore] = useState<PublicStoreData | null>(() => boot?.store ?? null);
  useStoreFonts(store?.storeId);
  const [theme, setTheme] = useState<StoreThemeData | null>(() => boot?.theme ?? null);
  // Set while rendering (not in an effect) so the very first price already follows the seller's format.
  setCurrencyDisplay(store?.currencyDisplay);
  const [loading, setLoading] = useState(() => boot === null);
  const [error, setError] = useState('');
  // The server could not be reached (network error / 5xx): a different message from a store that really does not exist.
  const [unavailable, setUnavailable] = useState(false);
  // Real Shopify-style storefront gate (`Store.privacyMode`) — a per-tab
  // unlock, checked the instant the store loads so a password-protected
  // store never flashes its real content first. See `FashionStorefrontGate`/
  // `FashionStorefrontGate`'s own doc comments for the full rationale.
  const [unlocked, setUnlocked] = useState(() => boot !== null);
  // Real Customer-Privacy cookie consent — `null` means "not yet decided,
  // show the banner"; a real object means the visitor (or a store that
  // never enabled `cookieBannerEnabled`, resolved to full consent
  // immediately) has decided, per-category, real Shopify "Manage
  // Preferences" semantics — see the pixel effect below, which now waits on
  // this instead of firing unconditionally.
  const [cookieConsent, setCookieConsent] = useState<CookieConsentCategories | null>(() => {
    const cached = boot?.store;
    if (!cached) return null;
    // Edge copy has no per-visitor cookie rule: use only a consent this visitor already gave, otherwise wait for the real response.
    if (boot?.provisional) return readSavedConsent(cached.storeId);
    return !cached.cookieBannerEnabled ? FULL_CONSENT : readSavedConsent(cached.storeId);
  });

  // Affiliate referral links land here with ?ref=CODE — remembered for
  // checkout attribution (see utils/affiliateAttribution.ts).
  useEffect(() => { if (FEATURES.affiliates) captureAffiliateRef(); }, []);
  // Publish the active store for code outside this context (AuthGateModal / social login). Layout effects: they must run
  // BEFORE any page's passive effects (e.g. the checkout starting its guest session), or a hard load of /checkout is
  // sent to /login because the store id / guest flag are not published yet.
  useLayoutEffect(() => {
    setCurrentStorefrontStoreId(store?.storeId ?? null);
    return () => setCurrentStorefrontStoreId(null);
  }, [store?.storeId]);
  useLayoutEffect(() => {
    setStorefrontGuestCheckout(store?.guestCheckoutEnabled === true);
    return () => setStorefrontGuestCheckout(false);
  }, [store?.guestCheckoutEnabled]);

  useEffect(() => {
    let cancelled = false;
    if (!boot) setLoading(true);
    setError('');
    setUnavailable(false);
    // One request for store + theme + home page; an older API without it falls back to the separate calls.
    const load = apiGetStorefrontBootstrap(slug ? { slug } : { host: window.location.hostname })
      .then(b => {
        const id = b.data.store.storeId;
        // First visit: the theme is known the moment the bootstrap arrives, so its chunks start downloading now.
        void preloadThemeShell((b.data.theme as { themeDefinitionId?: string | null } | null)?.themeDefinitionId, window.location.pathname);
        if (b.data.theme && !rolloutTheme()) seedDedupedGet(`theme:${id}`, { success: true, data: b.data.theme });
        if (b.data.home && !rolloutTheme()) seedDedupedGet(`home:${id}`, { success: true, data: b.data.home });
        return { ...b, data: b.data.store };
      })
      .catch(() => (slug ? apiGetPublicStore(slug) : apiResolveStoreByDomain(window.location.hostname)));
    load
      .then(res => {
        if (cancelled) return;
        setStore(res.data);
        const id = res.data.storeId;
        // Set now (not only in the effect) so the axios client already sends this store's access token below.
        setCurrentStorefrontStoreId(id);
        const hasToken = res.data.privacyMode === 'password' && !!getStorefrontToken(id);
        setUnlocked(hasToken);
        setCookieConsent(!res.data.cookieBannerEnabled ? FULL_CONSENT : readSavedConsent(id));
        // A password-protected store's theme is server-locked until the visitor unlocks it (fetched in onUnlocked).
        if (res.data.privacyMode === 'password' && !hasToken) return;
        // Start the data the page needs in parallel with the theme instead of after it (the components that read
        // these only mount once the theme resolves). Same calls, deduped — nothing is fetched twice.
        for (const prefetch of [apiGetPublicHomePage, apiListPublicStorePages, apiGetPublicCollections, apiGetPublicStoreMarkets]) {
          void prefetch(id).catch(() => {});
        }
        return apiGetPublicStoreTheme(id)
          .then(r => { if (!cancelled) { setTheme(r.data); if (r.data && !rolloutTheme()) writeBootSnapshot(res.data, r.data); } })
          .catch(err => {
            // Nothing unlocks a coming-soon store: keep its gate page instead of reporting a missing store.
            if (err?.status === 403 && res.data.privacyMode === 'coming_soon') return;
            // Expired/invalid access token → back to the gate instead of "Store not found".
            if (err?.status === 403 && res.data.privacyMode === 'password') { setStorefrontToken(id, null); if (!cancelled) setUnlocked(false); return; }
            throw err;
          });
      })
      .catch((err) => {
        if (cancelled) return;
        // A cached storefront stays on screen through a network blip; a real 404 clears it.
        if (boot && err?.status !== 404) return;
        const serverProblem = !!err?.isNetworkError || (typeof err?.status === 'number' && err.status >= 500);
        // Only a real 404 means the store is gone; a server problem keeps the cached copy for the next try.
        if (!serverProblem) clearBootSnapshot();
        setStore(null);
        setTheme(null);
        setUnavailable(serverProblem);
        setError(serverProblem ? 'Store unavailable' : 'Store not found');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug, boot]);

  // First-visit currency default + country/market resolution now live in StorefrontMarketProvider
  // (market currency when enabled, else the IP suggestion; an explicit buyer choice always wins).

  // Real ad-platform pixels (Facebook/Google/TikTok) — the seller's own ids
  // from Marketing → Tracking Pixels, fired straight from this buyer's
  // browser to each platform's own servers. Runs once per store resolution;
  // `loadPixelScripts` itself guards against double-injecting the scripts.
  // Held off entirely until `cookieConsent` is true — a store with the
  // cookie banner enabled must not load any tracking script before the
  // visitor accepts (real Customer-Privacy enforcement, not cosmetic).
  useEffect(() => {
    if (!store?.storeId || !cookieConsent) return;
    if (isOfflineSyncFrame()) return; // a page visited only to be saved for offline use is not a visitor
    if (!cookieConsent.analytics && !cookieConsent.marketing) return; // rejected: nothing to load
    let cancelled = false;
    // Ad scripts are the heaviest third-party JS on a store; load them once the page has painted and the browser is idle
    // (at most 4 s later) so they never compete with the first view. The PageView event still fires right after they load.
    const run = () => {
      apiGetPublicTrackingPixelSettings(store.storeId)
        .then(res => {
          if (cancelled) return;
          loadPixelScripts(res.data, cookieConsent, store.storeId);
          trackPixelEvent('PageView');
        })
        .catch(() => {});
    };
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const handle = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 4000 }) : window.setTimeout(run, 1500);
    return () => {
      cancelled = true;
      if (w.requestIdleCallback && w.cancelIdleCallback) w.cancelIdleCallback(handle); else window.clearTimeout(handle);
    };
  }, [store?.storeId, cookieConsent]);

  // First-party store analytics (sessions, conversion funnel, Live View for the seller). Same consent rule as the
  // pixels above: nothing is recorded until the visitor allows analytics where the store shows a cookie banner.
  useEffect(() => {
    setStorefrontAnalyticsConsent(!!cookieConsent?.analytics);
  }, [cookieConsent?.analytics]);

  useEffect(() => {
    if (!store?.storeId || !cookieConsent?.analytics) return;
    trackStorefrontPageView(store.storeId, location.pathname);
  }, [store?.storeId, cookieConsent?.analytics, location.pathname]);

  // A/B tests: fetch what this visitor sees (nothing without analytics consent except an applied winner).
  useEffect(() => {
    if (store?.storeId) loadExperiments(store.storeId);
  }, [store?.storeId, cookieConsent?.analytics]);
  const experimentItems = useExperimentAssignments();

  const decideCookies = (consent: CookieConsentCategories) => {
    if (store?.storeId) {
      try { localStorage.setItem(cookieConsentKey(store.storeId), JSON.stringify(consent)); } catch { /* per-viewer convenience only */ }
    }
    setCookieConsent(consent);
  };

  useFavicon(store?.faviconUrl, null, { blankWhenMissing: true });
  useAutoImageAlt();

  // A device that saved this store for offline use keeps the copy fresh in the background (every 12 h, only with signal).
  const syncStoreId = store?.storeId;
  useEffect(() => {
    if (!syncStoreId || isOfflineSyncFrame() || typeof navigator === 'undefined' || !navigator.onLine) return;
    // Installed to the home screen (or saved before): the whole store is kept complete by itself, whichever page was opened first.
    const t = setTimeout(() => { void import('@/utils/offlineStoreSync').then(m => m.autoSaveStoreIfWanted(syncStoreId)).catch(() => undefined); }, 6000);
    // The moment the store is added to the home screen, save all of it (the app's first opening would otherwise start from one page).
    const onInstalled = () => { void import('@/utils/offlineStoreSync').then(m => m.saveStoreForOffline({ storeId: syncStoreId })).catch(() => undefined); };
    window.addEventListener('appinstalled', onInstalled);
    return () => { clearTimeout(t); window.removeEventListener('appinstalled', onInstalled); };
  }, [syncStoreId]);

  // "Add to Home Screen" opens this store with its own name and logo.
  const storeName = store?.name;
  const storeIcon = store?.faviconUrl || store?.logo || null;
  const pageColor = (theme?.theme as { bgColor?: string } | undefined)?.bgColor ?? null;
  useEffect(() => {
    if (storeName) setPwaManifest({ name: storeName, iconUrl: storeIcon, themeColor: pageColor, backgroundColor: pageColor });
  }, [storeName, storeIcon, pageColor]);

  // Shopify-style: every non-primary domain redirects to the primary one.
  const redirectUrl = store ? canonicalRedirectUrl(store.canonicalHost) : null;
  useEffect(() => {
    if (redirectUrl) window.location.replace(redirectUrl);
  }, [redirectUrl]);

  const cfg = useMemo(() => resolveStorefrontCfg(theme), [theme]);

  // Active theme's locale bundles merge over the shared storefront strings.
  const activeThemeId = theme?.themeDefinitionId && NEW_THEME_REGISTRY[theme.themeDefinitionId] ? theme.themeDefinitionId : DEFAULT_THEME_ID;
  useEffect(() => { registerThemeTranslations(activeThemeId); }, [activeThemeId]);

  // Platform fingerprint (Shopify-style `window.Shopify.theme`/`_shopify_s`): lets detection tools and
  // developers identify a Solvexo store + its active theme. Public data only; the cookie carries no id.
  useEffect(() => {
    if (!store) return;
    const w = window as unknown as { Solvexo?: Record<string, unknown> };
    w.Solvexo = { ...w.Solvexo, platform: 'Solvexo', shop: { id: store.storeId, slug: store.slug, name: store.name }, theme: { id: activeThemeId, name: NEW_THEME_REGISTRY[activeThemeId]?.display.name ?? activeThemeId } };
    document.cookie = '_solvexo_s=1; path=/; SameSite=Lax' + (window.location.protocol === 'https:' ? '; Secure' : '');
  }, [store, activeThemeId]);

  // Seller-translated storefront text (store details, announcement, header, footer, sections, FAQs) for a non-default language.
  // The language of this page: the URL folder when there is one, else the language the store is written in.
  const sourceLanguage = store?.defaultLanguage ?? DEFAULT_LOCALE;
  const language = BOOT_HAS_PREFIX ? BOOT_LOCALE : sourceLanguage;
  const wantsTexts = !!store && language !== sourceLanguage;
  const [uiDone, setUiDone] = useState<string | null>(null);
  useEffect(() => {
    if (!store || BOOT_HAS_PREFIX || sourceLanguage === DEFAULT_LOCALE) return;
    let cancelled = false;
    void activateLanguage(sourceLanguage).finally(() => { if (!cancelled) setUiDone(sourceLanguage); });
    return () => { cancelled = true; };
  }, [store, sourceLanguage]);
  const uiReady = !store || BOOT_HAS_PREFIX || sourceLanguage === DEFAULT_LOCALE || uiDone === sourceLanguage;
  const [textState, setTextState] = useState<{ storeId: string; strings: TextStrings } | null>(null);
  useEffect(() => {
    const id = store?.storeId;
    if (!id) return; // also in the store's own language: the seller may have reworded built-in labels
    let cancelled = false;
    apiGetPublicTextStrings(id, language)
      .then(res => { if (!cancelled) setTextState({ storeId: id, strings: res.data?.strings ?? {} }); })
      .catch(() => { if (!cancelled) setTextState({ storeId: id, strings: {} }); }); // fail open: the original text
    return () => { cancelled = true; };
  }, [store?.storeId, language]);
  const textsReady = !wantsTexts || !store || textState?.storeId === store.storeId;
  const ownStrings = textState?.storeId === store?.storeId ? textState?.strings ?? null : null;
  const textIndex = useMemo(() => indexTextStrings(wantsTexts ? ownStrings : null), [wantsTexts, ownStrings]);
  useEffect(() => { if (ownStrings) void applyUiOverrides(language, ownStrings); }, [ownStrings, language]);
  // Blog / category fetchers (outside React) read the same language + strings.
  setActiveStoreText(wantsTexts ? language : '', textIndex);
  const localizedStore = useMemo(() => (store ? localizeStoreText(store, textIndex) : store), [store, textIndex]);
  const localizedTheme = useMemo(() => {
    const base = migrateStoredTheme(localizeThemeText(theme, textIndex));
    // Theme-settings tests: variant B (or an applied winner) overrides the matching `custom.*` settings.
    const patch: Record<string, string | number | boolean> = {};
    for (const a of experimentItems) {
      if (a.kind !== 'theme_settings' || (a.variant !== 'b' && a.variant !== 'winner')) continue;
      for (const [k, v] of Object.entries(a.overrides)) if (k.startsWith('custom.')) patch[k.slice(7)] = v;
    }
    if (!base || !base.theme || Object.keys(patch).length === 0) return base;
    return { ...base, theme: { ...base.theme, themeSettings: { ...(base.theme.themeSettings ?? {}), ...patch } } };
  }, [theme, textIndex, experimentItems]);
  useEffect(() => {
    if (!store?.storeId) return;
    for (const a of experimentItems) if (a.kind !== 'section' && a.variant !== 'winner') reportExposure(store.storeId, a.experimentId);
  }, [experimentItems, store?.storeId]);

  const contextValue: StorefrontContextValue | null = useMemo(() => {
    if (!localizedStore) return null;
    return {
      store: localizedStore,
      theme: localizedTheme,
      cfg,
      resolveLink: resolveStorefrontLink,
    };
  }, [localizedStore, localizedTheme, cfg, slug]);

  // Instant navigation: a link the shopper points at or touches gets its page code + data warmed before the click.
  const prefetchStoreId = store?.storeId;
  const prefetchThemeId = theme?.themeDefinitionId;
  useEffect(() => (prefetchStoreId ? startLinkPrefetch(prefetchStoreId, prefetchThemeId) : undefined), [prefetchStoreId, prefetchThemeId]);

  const themeReady = !!theme;
  useEffect(() => { if (themeReady) prefetchLikelyStorefrontPages(prefetchThemeId ?? undefined); }, [themeReady, prefetchThemeId]);

  if (loading || redirectUrl || !textsReady || !uiReady) {
    return (
      <div className="min-h-screen bg-white">
        <div className="h-[64px] flex items-center gap-3 px-4 sm:px-6 lg:px-10 border-b border-bone">
          <SkeletonBox width={36} height={36} rounded="8px" />
          <SkeletonBox width={120} height={16} rounded="4px" />
        </div>
      </div>
    );
  }

  if (error || !store || !contextValue) {
    return <StoreMissingScreen unavailable={unavailable} knownAddress={!!slug} />;
  }

  // Every store now renders through a genuinely independent theme (see
  // `storefront-themes/registry.ts`) — the legacy 12-theme shared engine
  // has been removed. A store whose `themeDefinitionId` doesn't match a
  // registered theme (e.g. a pre-migration row still pointing at a deleted
  // legacy theme id) falls back to `DEFAULT_THEME_ID` rather than crashing.
  // Each theme owns its own chrome entirely — no shared navbar/footer, no
  // `cfg`-driven inline styles. `store`/`theme`/`cfg` are still provided via
  // context (real store data + cart are legitimate shared infra) for any
  // theme that wants them, but nothing about this component's own rendering
  // reaches the page any more.
  // A locked store's theme stays on the server; only its name and look come with the store, for the password page.
  const themeId = theme?.themeDefinitionId ?? (store.privacyMode !== 'public' && !unlocked ? store.gateTheme?.themeDefinitionId : undefined) ?? undefined;
  const impl = (themeId && NEW_THEME_REGISTRY[themeId]) || NEW_THEME_REGISTRY[DEFAULT_THEME_ID];
  const Layout = impl.Layout;
  const BootSkeleton = impl.BootSkeleton;
  const CookieBanner = impl.CookieBanner ?? CookieConsentBanner;
  const liquidRoute = isLiquidStorefrontRoute(location.pathname);

  // The gate replaces the ENTIRE tree (no navbar/cart/footer/Outlet) — every
  // real route, including `notFound`, is meaningless on a store nobody but
  // the seller should be browsing yet.
  if (store.privacyMode !== 'public' && !unlocked) {
    const Gate = impl.GatePage;
    return (
      <StoreTextCtx.Provider value={textIndex}><StorefrontProvider value={contextValue}>
       <StorefrontMarketProvider storeId={store.storeId} allowedCurrencies={store.enabledCurrencies} baseCurrency={store.baseCurrency} sourceLanguage={sourceLanguage}>
        <Gate
          store={store}
          onUnlocked={() => {
            setUnlocked(true);
            apiGetPublicStoreTheme(store.storeId).then(r => setTheme(r.data)).catch(() => setError('Store not found'));
          }}
        />
        <GatePageSections storeId={store.storeId} themeId={themeId && NEW_THEME_REGISTRY[themeId] ? themeId : DEFAULT_THEME_ID} />
       </StorefrontMarketProvider>
      </StorefrontProvider></StoreTextCtx.Provider>
    );
  }
  return (
    <StoreTextCtx.Provider value={textIndex}><StorefrontProvider value={contextValue}>
     <StorefrontMarketProvider storeId={store.storeId} allowedCurrencies={store.enabledCurrencies} baseCurrency={store.baseCurrency} sourceLanguage={sourceLanguage}>
      <CartProvider storeId={store.storeId}>
        <WishlistProvider storeId={store.storeId}>
          {/* Popups & Banners: one renderer for every theme (top bars render here, above the theme header; the rest float over the page) */}
          <Suspense fallback={null}>
            <CampaignHost
              storeId={store.storeId} languages={[]} language={activeLocale() ?? 'en'}
              tokens={{ primary: cfg.primaryColor, bg: cfg.bgColor, text: cfg.textColor, accent: cfg.accentColor, font: cfg.font, buttonRadius: cfg.buttonRadiusPx, imageRadius: cfg.imageRadiusPx }}
            />
          </Suspense>
          {theme?.sourcePackageVersion != null && liquidRoute
            ? <Suspense fallback={<div style={{ minHeight: '100vh' }} aria-busy="true" />}><PublishedLiquidStorefront key={`${store.storeId}:${theme.sourcePackageVersion}`} storeId={store.storeId} /></Suspense>
            // A theme loaded on demand (Tech, Ledup) has a lazy Layout: show that theme's own skeleton while its chunk arrives.
            : <Suspense fallback={<SsrSnapshot fallback={BootSkeleton ? <BootSkeleton theme={theme} /> : <div style={{ minHeight: '100vh' }} aria-busy="true" />} />}><Layout>
                {/* A broken page is replaced inside the theme: its header and footer keep working. */}
                <ErrorBoundary resetKey={location.pathname} fallback={retry => <StoreCrashScreen onRetry={retry} />}><Outlet /></ErrorBoundary>
              </Layout></Suspense>}
          <style>{globalTypographyCss((theme?.theme as { themeSettings?: Record<string, unknown> } | undefined)?.themeSettings)}</style>
          <HeaderExtras shadow={theme?.header?.headerShadow} line={theme?.header?.dividerColor} pad={theme?.header?.headerPadPx} padMobile={theme?.header?.headerPadPxMobile} bgMobile={theme?.header?.headerBgMobile} />
          <ReferralWatcher storeId={store.storeId} />
          <RewardsButton storeId={store.storeId} color={cfg.primaryColor} radius={cfg.buttonRadiusPx} />
          {impl.AuthGateModal && <ThemedAuthGateHost Gate={impl.AuthGateModal} />}
          {store.floatingContact?.enabled && (
            <FloatingContactBar config={store.floatingContact} brandColor={cfg.primaryColor} font={cfg.font} radius={cfg.buttonRadiusPx} />
          )}
          <Suspense fallback={null}><SignupPopup storeId={store.storeId} brandColor={cfg.primaryColor} font={cfg.font} radius={cfg.buttonRadiusPx} /></Suspense>
          {store.cookieBannerEnabled && !cookieConsent && (
            <CookieBanner
              message={store.cookieBannerMessage}
              position={store.cookieBannerPosition}
              colorMode={store.cookieBannerColorMode}
              brandColor={cfg.primaryColor}
              onDecide={decideCookies}
            />
          )}
        </WishlistProvider>
      </CartProvider>
     </StorefrontMarketProvider>
    </StorefrontProvider></StoreTextCtx.Provider>
  );
}
