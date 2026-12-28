// Ad-platform pixel firing — the client-side half of the Tracking Pixels
// feature (backend: src/tracking-pixels, settings service: api/services/
// trackingPixels.ts). Each platform's script talks straight from the
// buyer's browser to that platform's own servers — there is no Solvexo
// "track event" endpoint in this loop, exactly like a Shopify store's own
// Pixels integration. `loadPixelScripts` is called once by
// `StorefrontLayout` after it resolves which store is being viewed;
// `trackPixelEvent` is called from `CartContext` (AddToCart) and from each
// theme's checkout-return page (Purchase). It is a no-op for any platform
// the seller hasn't connected an id for.

import type { GoogleUserData } from '@/api/services/trackingPixels';

export interface TrackingPixelIds {
  facebookPixelId:          string | null;
  googleAnalyticsId:        string | null;
  googleAdsId:               string | null;
  googleAdsConversionLabel: string | null;
  tiktokPixelId:             string | null;
  /** The seller also reports purchases from our server (Meta Conversions API). Just a switch: no secret is in it. */
  metaCapi?:                 boolean;
  /** The seller also reports purchases from our server (TikTok Events API). Just a switch: no secret is in it. */
  tiktokEvents?:             boolean;
  /** Google Ads enhanced conversions: attach the buyer's own details (Google hashes them) to the Purchase conversion. */
  googleEnhancedConversions?: boolean;
}

export type PixelEventName = 'PageView' | 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';

/** One product line of an event — what the ad platforms need to match it to your product catalog. */
export interface PixelItem {
  /** The PRODUCT id (never an order id). */
  id:        string;
  /** The VARIANT id: our Meta / TikTok feeds use it as the catalog item `id`, so Meta and TikTok get this one (as Shopify does). */
  variantId?: string | null;
  name?:     string;
  price?:    number;
  quantity?: number;
}

export interface PixelEventParams {
  value?:       number;
  currency?:    string;
  contentIds?:  string[];
  contentName?: string;
  numItems?:    number;
  items?:       PixelItem[];
  /** Purchase: the order number(s), so Google Analytics can de-duplicate a reloaded confirmation page. */
  transactionId?: string;
  /** Purchase: the placed order ids, so our server can report the same sale to Meta (Conversions API). */
  orderIds?: string[];
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    ttq?: {
      load: (id: string) => void;
      page: () => void;
      track: (event: string, params?: Record<string, unknown>, options?: { event_id?: string }) => void;
      [key: string]: unknown;
    };
  }
}

/** Real Customer-Privacy consent categories (Shopify's own cookie-banner
 *  "Manage Preferences" model — Necessary is always on/never asked about;
 *  Analytics and Marketing are the two real, separately-consentable
 *  buckets, and every pixel below is mapped to exactly one). Callers that
 *  never enabled the cookie banner (or a store where it's disabled) pass
 *  `{ analytics: true, marketing: true }` — the old unconditional behavior. */
export interface CookieConsentCategories {
  analytics: boolean;
  marketing: boolean;
}

// Strict per-provider id formats (mirrors the backend DTO). Ids end up inside
// script source / URLs, so anything outside these alphabets is dropped.
export const PIXEL_ID_PATTERNS = {
  facebookPixelId: /^\d{5,20}$/,
  googleAnalyticsId: /^(?:G|GT)-[A-Za-z0-9]{4,20}$/,
  googleAdsId: /^AW-\d{5,15}$/,
  googleAdsConversionLabel: /^[A-Za-z0-9_-]{4,64}$/,
  tiktokPixelId: /^[A-Za-z0-9]{10,30}$/,
} as const;

function validPixelId(kind: keyof typeof PIXEL_ID_PATTERNS, value: string | null | undefined): string | null {
  return typeof value === 'string' && PIXEL_ID_PATTERNS[kind].test(value.trim()) ? value.trim() : null;
}

/** Returns a copy of the settings with every malformed id nulled out. */
export function sanitizePixelIds(settings: TrackingPixelIds): TrackingPixelIds {
  return {
    facebookPixelId: validPixelId('facebookPixelId', settings.facebookPixelId),
    googleAnalyticsId: validPixelId('googleAnalyticsId', settings.googleAnalyticsId),
    googleAdsId: validPixelId('googleAdsId', settings.googleAdsId),
    googleAdsConversionLabel: validPixelId('googleAdsConversionLabel', settings.googleAdsConversionLabel),
    tiktokPixelId: validPixelId('tiktokPixelId', settings.tiktokPixelId),
  };
}

let activeSettings: TrackingPixelIds | null = null;
let activeStoreId: string | null = null;
let activeMetaCapi = false;
let activeTiktokEvents = false;
let activeGoogleEnhanced = false;
let activeConsent: CookieConsentCategories = { analytics: true, marketing: true };
// Which Google ids have been configured on the loaded gtag.js (it can be loaded for analytics first, ads later).
const gtagConfigured = { analytics: false, ads: false };

/** Injects the base script for each connected platform whose CATEGORY is
 *  consented. Real Analytics/Marketing split, not cosmetic: Google Analytics
 *  only loads under `consent.analytics`; Facebook/Google Ads/TikTok (all
 *  ad-retargeting platforms) only load under `consent.marketing`. Safe to
 *  call on every storefront page load and every time the visitor's consent
 *  changes: each platform is only ever injected once, and a platform that
 *  was not allowed yet (visitor first accepted analytics only) is loaded the
 *  moment its category is accepted later. Does not itself fire PageView;
 *  call `trackPixelEvent('PageView')` right after this returns. */
export function loadPixelScripts(rawSettings: TrackingPixelIds, consent: CookieConsentCategories = { analytics: true, marketing: true }, storeId?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const settings = sanitizePixelIds(rawSettings);
  activeSettings = settings;
  activeConsent = consent;
  activeStoreId = storeId ?? activeStoreId;
  activeMetaCapi = rawSettings.metaCapi === true;
  activeTiktokEvents = rawSettings.tiktokEvents === true;
  activeGoogleEnhanced = rawSettings.googleEnhancedConversions === true;
  if (consent.marketing && settings.tiktokPixelId) captureTtclid();

  if (consent.marketing && settings.facebookPixelId) {
    injectFacebookPixel(settings.facebookPixelId);
  }
  const analyticsId = consent.analytics ? settings.googleAnalyticsId : null;
  const adsId = consent.marketing ? settings.googleAdsId : null;
  if (analyticsId || adsId) {
    injectGoogleGtag(analyticsId, adsId);
  }
  if (consent.marketing && settings.tiktokPixelId) {
    injectTikTokPixel(settings.tiktokPixelId);
  }
}

/** TikTok's click id arrives in the landing url (?ttclid=...); keep it for the tab so the purchase, which happens on a later page, can still use it. */
function captureTtclid(): void {
  try {
    const v = new URLSearchParams(window.location.search).get('ttclid');
    if (v && /^[\w.-]{5,300}$/.test(v)) sessionStorage.setItem('sx:ttclid', v);
  } catch { /* storage blocked: the purchase is still reported, just without the click id */ }
}

function injectFacebookPixel(pixelId: string): void {
  if (document.getElementById('solvexo-fb-pixel')) return;

  // Meta's official base code: fbevents.js drains `queue` when it loads and then
  // takes over through `callMethod`. Any other property name is never read, so
  // every event would stay unsent.
  if (!window.fbq) {
    type FbqStub = ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue: unknown[][];
      push: unknown;
      loaded: boolean;
      version: string;
    };
    const stub = function fbq(...args: unknown[]) {
      if (stub.callMethod) stub.callMethod(...args);
      else stub.queue.push(args);
    } as FbqStub;
    stub.push = stub;
    stub.loaded = true;
    stub.version = '2.0';
    stub.queue = [];
    window.fbq = stub;
    window._fbq = window._fbq || stub;
  }

  const script = document.createElement('script');
  script.id = 'solvexo-fb-pixel';
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);

  window.fbq('init', pixelId);
}

function injectGoogleGtag(analyticsId: string | null, adsId: string | null): void {
  const loaderId = analyticsId || adsId;
  if (!loaderId) return;

  if (!document.getElementById('solvexo-ga-pixel')) {
    gtagConfigured.analytics = false;
    gtagConfigured.ads = false;
    const script = document.createElement('script');
    script.id = 'solvexo-ga-pixel';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(loaderId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    // gtag.js only reads queued commands pushed as the function's own `arguments` object (Google's snippet:
    // `function gtag(){dataLayer.push(arguments);}`). A rest-parameter array is silently ignored, so no hit is ever sent.
    // eslint-disable-next-line prefer-rest-params
    window.gtag = window.gtag || function gtag() { window.dataLayer!.push(arguments); };
    window.gtag('js', new Date());
  }
  // Each id is configured once, whenever its consent category becomes available.
  if (analyticsId && !gtagConfigured.analytics) { window.gtag!('config', analyticsId, { send_page_view: false }); gtagConfigured.analytics = true; }
  if (adsId && !gtagConfigured.ads) { window.gtag!('config', adsId); gtagConfigured.ads = true; }
}

function injectTikTokPixel(pixelId: string): void {
  if (document.getElementById('solvexo-tt-pixel') || window.ttq) return;

  const script = document.createElement('script');
  script.id = 'solvexo-tt-pixel';
  script.async = true;
  // Standard TikTok Pixel base-code loader, scoped to just this pixel id —
  // the seller's own id from Tracking Pixel Settings, not a Solvexo id.
  script.innerHTML = `
    !function (w, d, t) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = ["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
      ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (t) { var e = ttq._i[t] || []; for (var n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
      ttq.load = function (e, n) {
        var i = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i;
        ttq._t = ttq._t || {}; ttq._t[e] = +new Date();
        ttq._o = ttq._o || {}; ttq._o[e] = n || {};
        var o = d.createElement("script"); o.type = "text/javascript"; o.async = true; o.src = i + "?sdkid=" + e + "&lib=" + t;
        var a = d.getElementsByTagName("script")[0]; a.parentNode.insertBefore(o, a);
      };
      ttq.load(${JSON.stringify(pixelId)});
    }(window, document, 'ttq');
  `;
  document.head.appendChild(script);
}

const FB_EVENT: Record<PixelEventName, string> = { PageView: 'PageView', ViewContent: 'ViewContent', AddToCart: 'AddToCart', InitiateCheckout: 'InitiateCheckout', Purchase: 'Purchase' };
const GA_EVENT: Record<PixelEventName, string> = { PageView: 'page_view', ViewContent: 'view_item', AddToCart: 'add_to_cart', InitiateCheckout: 'begin_checkout', Purchase: 'purchase' };
// TikTok's own standard-events page calls the sale "Purchase". The server report (Events API) uses the same name,
// and TikTok counts the sale once only when the browser and server event names and event ids match.
const TT_EVENT: Record<Exclude<PixelEventName, 'PageView'>, string> = { ViewContent: 'ViewContent', AddToCart: 'AddToCart', InitiateCheckout: 'InitiateCheckout', Purchase: 'Purchase' };

function readCookie(name: string): string | undefined {
  try { return document.cookie.split('; ').find(c => c.startsWith(name + '='))?.slice(name.length + 1); } catch { return undefined; }
}

/** Meta Conversions API: tell our server about this purchase too, so it is still counted when an ad blocker stops the pixel.
 *  Runs only where the browser pixel itself ran (the visitor accepted marketing cookies) and the seller switched it on;
 *  once per order on this device. The server reads amounts and customer details from the order, never from here. */
function reportServerPurchase(params: PixelEventParams): void {
  if (!activeMetaCapi || !activeStoreId || !activeConsent.marketing || !params.transactionId || !params.orderIds?.length) return;
  const key = 'sx:capi:' + params.transactionId;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* storage blocked: the server still accepts each order only once */ }
  const storeId = activeStoreId;
  void import('@/api/services/trackingPixels')
    .then(m => m.apiReportMetaPurchase(storeId, {
      orderIds: params.orderIds ?? [], eventId: params.transactionId ?? '', sourceUrl: window.location.href,
      fbp: readCookie('_fbp'), fbc: readCookie('_fbc'),
    }))
    .catch(() => { /* reporting must never disturb the order confirmation page */ });
}

/** TikTok Events API: same idea as the Meta one: our server also reports the sale (TikTok counts it once: same event name and id). */
function reportServerTikTokPurchase(params: PixelEventParams): void {
  if (!activeTiktokEvents || !activeStoreId || !activeConsent.marketing || !params.transactionId || !params.orderIds?.length) return;
  const key = 'sx:ttev:' + params.transactionId;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* storage blocked: the server still accepts each order only once */ }
  const storeId = activeStoreId;
  let ttclid: string | undefined;
  try { ttclid = sessionStorage.getItem('sx:ttclid') ?? undefined; } catch { /* no click id */ }
  void import('@/api/services/trackingPixels')
    .then(m => m.apiReportTikTokPurchase(storeId, {
      orderIds: params.orderIds ?? [], eventId: params.transactionId ?? '', sourceUrl: window.location.href,
      ttp: readCookie('_ttp'), ttclid,
    }))
    .catch(() => { /* reporting must never disturb the order confirmation page */ });
}

/** Resolves to null instead of waiting longer than `ms`: the conversion must still go out when the lookup is slow. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>(resolve => setTimeout(() => resolve(null), ms))]);
}

/** Google Ads Purchase conversion. With enhanced conversions on, the buyer's own details (from our server, read from the order) go
 *  in first as `user_data`; Google's tag normalises and hashes them itself. If that lookup fails or is slow, the plain conversion is sent. */
function fireGoogleConversion(params: PixelEventParams, sendTo: string): void {
  const send = (ud: GoogleUserData | null) => {
    if (!window.gtag) return;
    if (ud) window.gtag('set', 'user_data', ud);
    window.gtag('event', 'conversion', {
      send_to: sendTo,
      value: params.value,
      currency: params.currency,
      ...(params.transactionId ? { transaction_id: params.transactionId } : {}),
    });
  };
  if (activeGoogleEnhanced && activeStoreId && params.orderIds?.length) {
    const storeId = activeStoreId;
    const orderIds = params.orderIds;
    void withTimeout(import('@/api/services/trackingPixels').then(m => m.apiGetGoogleEnhancedData(storeId, orderIds)).then(r => r.data), 2500)
      .then(ud => send(ud ?? null), () => send(null));
    return;
  }
  send(null);
}

/** Fires a real event on every ad platform the seller has connected an id
 *  for; a no-op on any platform whose script never loaded (id not set, or
 *  `loadPixelScripts` hasn't run yet on this page). */
export function trackPixelEvent(eventName: PixelEventName, params: PixelEventParams = {}): void {
  if (typeof window === 'undefined') return;

  const ids = params.items?.map(i => i.id) ?? params.contentIds;
  // Meta and TikTok match events to the catalog by the feed item id = the variant id. Google Analytics keeps the product id.
  const catalogIds = params.items?.map(i => i.variantId || i.id) ?? params.contentIds;

  if (window.fbq) {
    // The event id is what lets Meta count a purchase once when our server reports the same sale (Conversions API).
    const fbParams = {
      value: params.value,
      currency: params.currency,
      content_ids: catalogIds,
      content_type: catalogIds ? 'product' : undefined,
      content_name: params.contentName,
      num_items: params.numItems,
      contents: params.items?.map(i => ({ id: i.variantId || i.id, quantity: i.quantity ?? 1, item_price: i.price })),
    };
    if (eventName === 'Purchase' && params.transactionId) window.fbq('track', FB_EVENT[eventName], fbParams, { eventID: params.transactionId });
    else window.fbq('track', FB_EVENT[eventName], fbParams);
    if (eventName === 'Purchase') reportServerPurchase(params);
  }

  if (window.gtag) {
    // GA4 wants item OBJECTS (item_id, item_name, price, quantity) — a list of bare id strings is ignored.
    const gaItems = params.items
      ? params.items.map(i => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity ?? 1 }))
      : ids?.map(id => ({ item_id: id }));
    window.gtag('event', GA_EVENT[eventName], {
      value: params.value,
      currency: params.currency,
      items: gaItems,
      ...(params.transactionId ? { transaction_id: params.transactionId } : {}),
    });
    if (eventName === 'Purchase' && activeConsent.marketing && activeSettings?.googleAdsId && activeSettings?.googleAdsConversionLabel) {
      fireGoogleConversion(params, `${activeSettings.googleAdsId}/${activeSettings.googleAdsConversionLabel}`);
    }
  }

  if (window.ttq) {
    if (eventName === 'PageView') {
      window.ttq.page();
    } else {
      const ttParams = {
        value: params.value,
        currency: params.currency,
        content_type: catalogIds ? 'product' : undefined,
        contents: params.items
          ? params.items.map(i => ({ content_id: i.variantId || i.id, content_name: i.name, price: i.price, quantity: i.quantity ?? 1 }))
          : catalogIds?.map(id => ({ content_id: id })),
      };
      // The event id is what lets TikTok count a purchase once when our server reports the same sale (Events API).
      if (eventName === 'Purchase' && params.transactionId) window.ttq.track(TT_EVENT[eventName], ttParams, { event_id: params.transactionId });
      else window.ttq.track(TT_EVENT[eventName], ttParams);
      if (eventName === 'Purchase') reportServerTikTokPurchase(params);
    }
  }
}
