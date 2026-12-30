import { isPreviewSample, sampleImage } from './previewSample';
import client from '../client';
import { ENDPOINTS } from '../endpoints';
import { apiUploadPrivateFile } from '../upload';
import type { ContentTranslations } from '@/utils/localize';

export type SellerType  = 'creator' | 'educator' | 'retailer' | 'brand_business' | 'freelancer' | 'mix';
export type ProductType = 'physical_products' | 'digital_downloads' | 'educational_resources' | 'services_bookings' | 'in_person_pos';

// Was a literal `'PKR' | 'USD'` union — now a real, admin-configurable
// Markets list (see AdminConfigService.getEnabledCurrencies on the backend),
// so it's a plain string validated at runtime against the fetched enabled-
// currency list (apiGetEnabledCurrencies below), never a fixed compile-time set.
export type SupportedCurrency = string;

/** Floating contact bar shown on every storefront theme (see FloatingContactBar). */
export interface FloatingContactConfig {
  enabled: boolean; position: 'right' | 'left' | 'center'; vertical: 'top' | 'middle' | 'bottom'; size: 'sm' | 'md' | 'lg';
  style: 'brand' | 'theme'; showLabels: boolean; labelMode?: 'hover' | 'always' | 'none'; labelPlacement?: 'side' | 'top' | 'bottom'; device: 'all' | 'desktop' | 'mobile';
  phone: string; phoneLabel: string; whatsapp: string; whatsappMessage: string; whatsappLabel: string; email: string; emailLabel: string;
  facebook: string; instagram: string; tiktok: string; youtube: string; x: string; snapchat: string; linkedin: string;
  /** Seller-built buttons (any link or popup with their own QR), shown after the built-in ones. */
  items: import('@/features/storefront/chrome/chromeTypes').ChromeItem[];
  shape: 'flush' | 'round'; bubbleText: string; customBg: string; customFg: string;
  /** Exact button size px (0 = by `size`), distance from the edge px, space between buttons px (-1 = automatic). */
  sizePx: number; edgeOffset: number; bottomOffset?: number; gapPx: number;
  /** `anchor` = the nine fixed spots, `free` = anywhere on the screen (percent of the viewport). */
  posMode?: 'anchor' | 'free'; freeX?: number; freeY?: number;
}

export interface EnabledCurrency {
  code: string;
  sanityBandMin: number | null;
  sanityBandMax: number | null;
}

/** Tax override: a different rate for specific collections/categories (optionally per country/state) — Shopify "tax overrides". */
export interface TaxOverride {
  id: string;
  name: string;
  country: string | null;
  state: string | null;
  rate: number;
  collectionIds: string[];
  categoryIds: string[];
}

/** One manual "Tax region" entry — see `UpdateStorePayload.taxRegions`. */
export interface TaxRegion {
  country: string;
  state: string | null;
  rate: number;
  /** true/false overrides the store-wide "prices include tax" for buyers in this region; null/absent = follow the store. */
  pricesIncludeTax?: boolean | null;
}

/** GET /api/store/public/enabled-currencies — the platform's real, dynamic
 *  Markets currency list (always includes 'USD' first). Public/no-auth —
 *  used by Onboarding's currency step, a store's "Markets" card, and the
 *  buyer currency switcher, none of which can assume a seller session. */
export function apiGetEnabledCurrencies() {
  return client.get<never, { success: boolean; data: EnabledCurrency[] }>(ENDPOINTS.STORE.ENABLED_CURRENCIES);
}

/** GET /api/store/suggest-location — seller-authenticated. IP-detected
 *  country + a suggested currency (null if the country's natural currency
 *  isn't currently platform-enabled) — a pre-fill suggestion only, never
 *  enforced. Used by Onboarding's currency step. */
export function apiSuggestLocation() {
  return client.get<never, { success: boolean; data: { country: string | null; suggestedCurrency: string | null } }>(ENDPOINTS.STORE.SUGGEST_LOCATION);
}

export type CapabilityStatus = 'available' | 'separate_app' | 'coming_soon';
export type CapabilityId = 'physical_products' | 'digital_downloads' | 'courses' | 'suppliers' | 'pos' | 'services_bookings' | 'dropshipping';
export interface SellerCapability { id: CapabilityId; status: CapabilityStatus }
export type SetupFocusTaskId = 'first_product_physical' | 'first_product_digital' | 'first_course' | 'enable_license_keys' | 'load_key_stock' | 'first_membership_plan' | 'first_service' | 'first_supplier' | 'shipping' | 'verify' | 'domain';

/** What kind of digital things a seller sells. Guidance only (setup checklist, Digital page tab order). */
export type DigitalKind = 'ebooks_printables' | 'templates_design' | 'media' | 'software' | 'courses' | 'memberships' | 'keys_vouchers';
export type DigitalTabId = 'overview' | 'plans' | 'subscribers' | 'courses' | 'licenses' | 'reports' | 'log';

/** GET /api/store/seller-profiles — seller-type defaults for "What you sell" + what is really shipped (usable before a store exists). */
export function apiGetSellerProfiles() {
  return client.get<never, { success: boolean; data: { profiles: Record<string, { defaultProductTypes: ProductType[]; defaultDigitalKinds?: DigitalKind[] }>; capabilities: SellerCapability[] } }>(
    ENDPOINTS.STORE.SELLER_PROFILES,
  );
}

export interface SellerPersonalization {
  sellerType: SellerType | null;
  productTypes: ProductType[];
  digitalKinds?: DigitalKind[];
  /** Order of the Digital page tabs for this seller (every tab stays reachable). */
  digitalTabOrder?: DigitalTabId[];
  enabledTools: string[];
  /** `done: null` = the dashboard already has its own real signal for this task. */
  focusTasks: { id: SetupFocusTaskId; done: boolean | null }[];
  themeCategories: string[];
  recommendedApps: { id: 'pos'; reason: 'seller_type' | 'product_type' }[];
  capabilities: SellerCapability[];
}

/** GET /api/store/:storeId/personalization — guidance from seller type + selling categories + the store's real data. */
export function apiGetSellerPersonalization(storeId: string) {
  return client.get<never, { success: boolean; data: SellerPersonalization }>(ENDPOINTS.STORE.PERSONALIZATION(storeId));
}

export type TrafficStepId = 'seo_basics' | 'search_console' | 'pixel' | 'signup_form' | 'first_subscribers' | 'first_campaign' | 'first_discount' | 'review_emails';
export interface TrafficSetup { steps: { id: TrafficStepId; done: boolean; count?: number }[]; doneCount: number; total: number }

/** GET /api/store/:storeId/traffic-setup — the "Get traffic" steps; every done-state is read from the store's own data. */
export function apiGetTrafficSetup(storeId: string) {
  return client.get<never, { success: boolean; data: TrafficSetup }>(ENDPOINTS.STORE.TRAFFIC_SETUP(storeId));
}

/** GET /api/store/public/:storeId/suggest-location — public/no-auth. Same
 *  IP-detected suggestion as `apiSuggestLocation`, but scoped to what THIS
 *  store actually accepts (its own "Markets" restriction) — a real buyer
 *  landing on a store's own subdomain, usually before logging in, is what
 *  calls this. */
export function apiSuggestLocationForStore(storeId: string) {
  return client.get<never, { success: boolean; data: { country: string | null; suggestedCurrency: string | null } }>(
    ENDPOINTS.STORE.SUGGEST_LOCATION_FOR_STORE(storeId),
  );
}

export interface CreateStorePayload {
  name:         string;
  logo?:        string;
  description?: string;
  sellerType?:  SellerType;
  productTypes: ProductType[];
  digitalKinds?: DigitalKind[];
  /** The currency this seller prices their products in — chosen once here,
   *  required, and locked forever the moment the store has its first
   *  product (see backend StoreService.createStore's comment). */
  baseCurrency: SupportedCurrency;
  /** Store country (ISO-3166 alpha-2) — decides which payment providers the store can use. */
  country?: string;
  /** Which PlatformPlan to trial for 3 days — omitted falls back to the
   *  cheapest real paid plan (see backend ensureDefaultSubscription). */
  platformPlanId?: string;
}

export interface UpdateStorePayload {
  storeId:      string;
  /** IANA time zone for reports (Shopify Settings > General). Null = automatic from the store country. */
  timezone?:    string | null;
  /** Store country (ISO-3166 alpha-2). Owner-only; refused while a payment provider is connected. */
  country?:     string;
  /** How prices read on the storefront: symbol (Rs 1,200), code (PKR 1,200) or both. */
  currencyDisplay?: CurrencyDisplay;
  /** The language the store's content is written in (no URL prefix); other languages are translations. */
  defaultLanguage?: string;
  name?:        string;
  logo?:        string;
  faviconUrl?:  string | null;
  /** Checkout branding (logo, accent colour, footer links) shown on every theme's checkout. `null` clears it. */
  checkoutBranding?: { logoUrl: string | null; accentColor: string | null; footerLinks: { label: string; url: string }[] } | null;
  description?: string;
  tagline?:      string;
  contactEmail?: string;
  contactPhone?: string;
  /** Postal address printed in the footer of marketing emails. */
  mailingAddress?: string | null;
  sellerType?:  SellerType;
  productTypes?: ProductType[];
  digitalKinds?: DigitalKind[];
  codEnabled?:  boolean;
  paymentCaptureMethod?: 'automatic' | 'manual';
  /** Shopify "Customer accounts" — 'optional' allows guest checkout. */
  customerAccounts?: 'optional' | 'required';
  /** Which address fields checkout shows / requires (phone, addressLine2, city, state, zipCode). null = defaults. */
  checkoutForm?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode' | 'orderNote' | 'discountBox' | 'marketingBox' | 'registerPhone' | 'registerAddress', 'required' | 'optional' | 'hidden'>> | null;

  checkoutLabels?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', string>> | null;


  checkoutThankYou?: string;



  cartSettings?: { freeShippingAbove?: number | null; message?: string } | null;

  checkoutFields?: { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }[];
  /** Only approved wholesale (B2B) buyers may buy (wholesale-only store). */
  wholesaleOnly?: boolean;
  /** Tip options at checkout; absent or null = the store takes no tips. */
  tipping?: { enabled: boolean; presets: number[] } | null;
  dashboardMetrics?: string[] | null;
  reviewModerationEnabled?: boolean;
  lowStockThreshold?: number;
  taxRate?: number;
  /** Shopify-"Tax regions"-style manual per-destination rates — checked
   *  before `taxRate` at checkout. `state: null` matches every state within
   *  that country. `country` is an ISO-3166 alpha-2 code (e.g. 'US', 'PK'). */
  taxRegions?: TaxRegion[];
  /** Shopify "Charge tax on shipping rates". */
  taxShipping?: boolean;
  /** The seller's own tax registration number (NTN/STRN, TRN, VAT no...), printed on invoices. */
  taxId?: string;
  /** false = not tax-registered: checkout charges no tax (saved rates are kept). */
  taxRegistered?: boolean;
  /** Shopify "Include tax in all prices": checkout extracts the tax from prices instead of adding it. */
  taxPricesIncludeTax?: boolean;
  digitalEuVat?: boolean;
  /** Shopify "Tax overrides" (per collection / category). */
  taxOverrides?: TaxOverride[];
  /** Show the "duties and import taxes may be charged on delivery" notice at international checkouts (default true). */
  showDutiesNotice?: boolean;
  /** "Markets" — which of the platform's supported currencies buyers may
   *  check out in on this store. Must include the store's own baseCurrency.
   *  `null` explicitly means "no restriction — every platform currency is
   *  accepted" (the schema default); omit this field entirely to leave it
   *  untouched. A caller must never collapse `null` into an array (e.g.
   *  `[baseCurrency]`) just because "nothing is set yet" — that silently
   *  narrows a store that was previously unrestricted. */
  enabledCurrencies?: SupportedCurrency[] | null;
  /** Customer Privacy — see `StoreData`'s identical fields for the doc comment. */
  cookieBannerEnabled?: boolean;
  cookieBannerMessage?: string | null;
  cookieBannerRegionMode?: 'all' | 'eu_uk_only';
  cookieBannerPosition?: 'bottom_bar' | 'bottom_corner';
  cookieBannerColorMode?: 'dark' | 'light' | 'brand';
  showDoNotSellLink?: boolean;
  floatingContact?: FloatingContactConfig;
}

export interface StoreData {
  _id:          string;
  sellerId:     string;
  name:         string;
  slug:         string;
  logo:         string | null;
  faviconUrl:   string | null;
  checkoutBranding?: { logoUrl: string | null; accentColor: string | null; footerLinks: { label: string; url: string }[] } | null;
  categoryId:   string;
  description:  string;
  /** Short marketing line — distinct from `description`, shown alongside the store name. */
  tagline:      string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  /** Postal address printed in the footer of marketing emails (typed by the seller; never the private verification address). */
  mailingAddress?: string | null;
  /** Store-configurable "low stock" cutoff used by InventoryService's stats/alerts — was previously a fixed 10 for every store. */
  lowStockThreshold: number;
  /** The DEFAULT flat percentage — used only when no `taxRegions` entry (or live TaxJar quote) matches the buyer's destination. 0 = no tax. */
  taxRate: number;
  /** Manual per-country/state tax rates — see `UpdateStorePayload.taxRegions`. */
  taxRegions: TaxRegion[];
  /** Shipping fee is part of the taxable base. */
  taxShipping?: boolean;
  taxId?: string;
  taxRegistered?: boolean;
  taxPricesIncludeTax?: boolean;
  digitalEuVat?: boolean;
  taxOverrides?: TaxOverride[];
  /** Public store data: countries whose buyers see tax-inclusive / tax-exclusive prices regardless of the store default. */
  taxIncludedCountries?: string[];
  taxExcludedCountries?: string[];
  showDutiesNotice?: boolean;
  sellerType:   SellerType;
  productTypes: ProductType[];
  digitalKinds?: DigitalKind[];
  baseCurrency: SupportedCurrency;
  /** Report time zone (IANA). Null/absent = automatic from the store country. */
  timezone?: string | null;
  currencyDisplay?: CurrencyDisplay;
  /** The language the store's content is written in (no URL prefix); other languages are translations. */
  defaultLanguage?: string;
  /** "Markets" — real, seller-configurable subset of `SUPPORTED_CURRENCIES`
   *  a buyer may check out in on this store. Null/absent (a pre-existing
   *  store that never touched this setting) means every supported currency
   *  is accepted — treat a null/empty value as "all", never as "none". */
  enabledCurrencies: SupportedCurrency[] | null;
  /** Per-seller Cash-on-Delivery opt-out — defaults to true. Not yet enforced
   *  by checkout (a multi-vendor cart's COD eligibility isn't scoped per
   *  seller there yet); this only persists the seller's preference so far. */
  codEnabled:   boolean;
  /** Shopify-equivalent "Payment capture method" — 'automatic' (default,
   *  every existing store's unchanged behavior) charges the buyer the
   *  instant checkout succeeds; 'manual' authorizes the card and holds a
   *  real "Capture Payment" action for the seller (Order.paymentStatus
   *  'authorized' → 'paid'), auto-captured if the seller ships/completes
   *  it first (see OrdersService.updateSellerOrderStatus). Only takes
   *  effect for a single-store checkout. */
  paymentCaptureMethod: 'automatic' | 'manual';
  /** Shopify "Customer accounts" setting; absent on older stores = 'optional'. */
  customerAccounts?: 'optional' | 'required';
  checkoutForm?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', 'required' | 'optional' | 'hidden'>> | null;

  checkoutLabels?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', string>> | null;


  checkoutThankYou?: string;



  cartSettings?: { freeShippingAbove?: number | null; message?: string } | null;

  checkoutFields?: { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }[];
  wholesaleOnly?: boolean;
  /** Tip options at checkout; absent or null = the store takes no tips. */
  tipping?: { enabled: boolean; presets: number[] } | null;
  /** Real Shopify-equivalent "customize your dashboard metrics" — which
   *  metric cards the seller's own Store Dashboard shows, and in what
   *  order. `null` (every pre-existing store) means "show the default 4"
   *  — see DASHBOARD_METRIC_CATALOG in dashboardMetrics.const.ts, the one
   *  place both this default and the full picker list are defined. */
  dashboardMetrics: string[] | null;
  /** Colour theme of the dashboard sidebar. `null`/missing = default (Carbon). */
  sidebarTheme?: StoredSidebarTheme | null;
  /** Opt-in review moderation gate — off by default (reviews publish
   *  instantly). On: new reviews start pending and need seller/admin
   *  approval before they're publicly visible. See RatingService. */
  reviewModerationEnabled: boolean;
  enabledTools: string[];
  plan:         string;
  aiCredits:    number;
  customDomain: string | null;
  customDomainStatus: 'unverified' | 'verified';
  /** Every connected custom domain (optional — only present when the backend returns it). */
  customDomains?: { domain: string; status: 'unverified' | 'verified'; isPrimary?: boolean }[];
  whiteLabelEnabled: boolean;
  /** Real storefront access gate — see `apiUpdateStorePrivacy`. Never
   *  includes the password itself (bcrypt hash, `select:false` server-side). */
  privacyMode: 'public' | 'password' | 'coming_soon';
  /** The seller's own words on the password / coming-soon page. */
  passwordMessage?: string | null;
  /** Real Shopify-equivalent "Customer Privacy" — cookie-consent banner
   *  (gates tracking-pixel script injection on the storefront, see
   *  `StorefrontLayout.tsx`) + a CCPA-style disclosure link. Both default
   *  false — a pre-existing store's storefront behaves unchanged until its
   *  seller opts in. */
  cookieBannerEnabled: boolean;
  cookieBannerMessage: string | null;
  showDoNotSellLink: boolean;
  /** Real Shopify-equivalent "regions with consent laws" scoping for the
   *  cookie banner — 'all' (default) shows it to every visitor; 'eu_uk_only'
   *  shows it only to a visitor whose IP resolves to the EU/UK (resolved
   *  server-side, see `shapePublicStoreResponse`). */
  cookieBannerRegionMode: 'all' | 'eu_uk_only';
  /** Purely cosmetic — where/how the banner renders, no effect on consent
   *  logic. Both default to the original fixed look (`'bottom_bar'`/`'dark'`). */
  cookieBannerPosition: 'bottom_bar' | 'bottom_corner';
  cookieBannerColorMode: 'dark' | 'light' | 'brand';
  floatingContact?: FloatingContactConfig | null;
  /** Real Shopify "data sale opt-out requests" — submitted via the
   *  storefront's "Do Not Sell My Personal Information" dialog, reviewed/
   *  resolved here. Genuinely tiny in practice for most stores. */
  privacyRequests: StorePrivacyRequest[];
  /** Marketplace listing lifecycle — independent of `verificationStatus`
   *  below (see store.schema.ts). Only `'active'` unlocks product creation
   *  and public storefront/marketplace visibility. */
  status:       'pending' | 'active' | 'rejected' | 'suspended';
  /** KYC/business-verification review state — see store.schema.ts's
   *  VERIFICATION_TRANSITIONS. Drives seller-workspace nav gating. */
  verificationStatus: SellerVerificationStatus;
  /** Server-computed only (determineVerificationLevel) — never trust a
   *  client-side guess of this value. */
  verificationLevel: 'basic' | 'business' | 'enhanced' | null;
  /** Store country (ISO-3166 alpha-2) — null for older stores that never chose one. */
  country:      string | null;
  businessType: 'individual' | 'company' | 'partnership' | null;
  /** Set by an admin when rejecting a pending lead — see AdminMarketplaceService.rejectLead. */
  rejectionReason: string | null;
  isDelete:     boolean;
  registers:    unknown[];
  shifts:       unknown[];
  pinnedProductIds: string[];
  announcementBar: StoreAnnouncementBar;
  createdAt:    string;
  updatedAt:    string;
}

export interface MyStoreItem extends StoreData {
  sellerName:    string;
  sellerEmail:   string;
  /** Active, non-deleted product count for this store. */
  productCount:  number;
  /** All-time net revenue (gross minus refunds) across non-cancelled orders. */
  totalSalesUSD: number;
  /** This store's own platform-plan state (trialing / trial_ended / active / past_due / locked / canceled); null when unknown. */
  planStatus?:   string | null;
}

export interface MyStoresSummary {
  storeCount:      number;
  totalProducts:   number;
  totalRevenueUSD: number;
}

interface ApiResponse<T>      { success: boolean; message?: string; data: T }
interface MyStoresResponse    { success: boolean; count: number; summary: MyStoresSummary; data: MyStoreItem[] }

/** POST /api/store/create-store */
export function apiCreateStore(payload: CreateStorePayload) {
  return client.post<never, ApiResponse<StoreData>>(ENDPOINTS.STORE.CREATE, payload);
}

/** POST /api/store/update-store */
export function apiUpdateStore(payload: UpdateStorePayload) {
  return client.post<never, ApiResponse<StoreData>>(ENDPOINTS.STORE.UPDATE, payload);
}

/** GET /api/store/getStoreById/:id */
export function apiGetStoreById(id: string) {
  return client.get<never, ApiResponse<StoreData>>(ENDPOINTS.STORE.GET_BY_ID(id));
}

export type CustomDomainStatus = 'unverified' | 'verified';

export interface StoreDomainEntry {
  domain: string;
  status: CustomDomainStatus;
  sslStatus: 'none' | 'pending' | 'active' | 'failed';
  isPrimary: boolean;
  addedAt: string | null;
  verifiedAt: string | null;
  lastCheckedAt: string | null;
  dnsError: string | null;
  /** Ownership TXT record to add (only while unverified). `host` is the full name, e.g. `_solvexo-challenge.shop.example.com`. */
  txt: { host: string; value: string } | null;
}

export interface StoreDomainsData {
  defaultDomain: string;
  primaryDomain: string | null;
  canonicalHost: string;
  domains: StoreDomainEntry[];
  dns: { cnameTarget: string; aRecord: string | null };
  httpsAutomation: boolean;
  maxDomains: number;
}

/** GET /api/store/:storeId/domains */
export function apiListStoreDomains(storeId: string) {
  return client.get<never, ApiResponse<StoreDomainsData>>(ENDPOINTS.STORE.DOMAINS(storeId));
}

/** POST /api/store/:storeId/domains — connects a domain (starts unverified). */
export function apiAddStoreDomain(storeId: string, domain: string) {
  return client.post<never, ApiResponse<StoreDomainsData>>(ENDPOINTS.STORE.DOMAINS(storeId), { domain });
}

/** POST /api/store/:storeId/domains/:domain/verify — runs the DNS check now. */
export function apiVerifyStoreDomain(storeId: string, domain: string) {
  return client.post<never, ApiResponse<StoreDomainsData & { verified: boolean; reason: string | null }>>(
    ENDPOINTS.STORE.DOMAIN_VERIFY(storeId, domain), {},
  );
}

export interface DomainGuideRecord {
  type: 'A' | 'CNAME';
  /** The "Name/Host" value for the registrar form: `@`, `www`, `shop`… */
  name: string;
  fqdn: string;
  expected: string;
  current: string[];
  action: 'ok' | 'add' | 'update';
}
export interface DomainGuideRemove { type: 'A' | 'AAAA' | 'CNAME'; name: string; fqdn: string; value: string }
export interface DomainGuide {
  domain: string;
  registrable: string;
  records: DomainGuideRecord[];
  remove: DomainGuideRemove[];
  provider: { name: string; url: string | null } | null;
  nameservers: string[];
  allSet: boolean;
}

/** GET /api/store/:storeId/domains/:domain/guide — what to add / change / delete at the DNS host (read live from DNS). */
export function apiGetStoreDomainGuide(storeId: string, domain: string) {
  return client.get<never, ApiResponse<DomainGuide>>(ENDPOINTS.STORE.DOMAIN_GUIDE(storeId, domain));
}

/** POST /api/store/:storeId/domains/primary — `null` = the free address. */
export function apiSetPrimaryStoreDomain(storeId: string, domain: string | null) {
  return client.post<never, ApiResponse<StoreDomainsData>>(ENDPOINTS.STORE.DOMAIN_PRIMARY(storeId), { domain });
}

/** DELETE /api/store/:storeId/domains/:domain */
export function apiRemoveStoreDomain(storeId: string, domain: string) {
  return client.delete<never, ApiResponse<StoreDomainsData>>(ENDPOINTS.STORE.DOMAIN_ITEM(storeId, domain));
}

/** GET /api/store/public/resolve-domain?host=... — resolves a VERIFIED
 *  custom domain straight to the same shape `apiGetPublicStore` returns, so
 *  a request arriving on an arbitrary hostname can still load the right
 *  storefront (see `StorefrontLayout.tsx`). 404s for an unverified/unknown
 *  domain. */
export function apiResolveStoreByDomain(host: string) {
  return client.get<never, ApiResponse<PublicStoreData>>(ENDPOINTS.STORE.RESOLVE_DOMAIN, { params: { host } });
}

/** GET /api/store/public/bootstrap - store + live theme + home page in one request (theme/home are null for a gated store). */
export function apiGetStorefrontBootstrap(params: { slug?: string | null; host?: string }) {
  return client.get<never, ApiResponse<{ store: PublicStoreData; theme: unknown; home: unknown }>>(ENDPOINTS.STORE.PUBLIC_BOOTSTRAP, { params });
}

export type StorePrivacyMode = 'public' | 'password' | 'coming_soon';

export interface StorePrivacyRequest {
  _id: string;
  email: string;
  status: 'pending' | 'completed';
  createdAt: string;
}

export type StoredSidebarTheme = { preset: string; bg?: string; accent?: string };

/** PATCH /api/store/:storeId/sidebar-theme — saves the dashboard sidebar colour theme (`carbon` clears it). */
export function apiUpdateSidebarTheme(storeId: string, payload: StoredSidebarTheme) {
  return client.patch<never, ApiResponse<{ sidebarTheme: StoredSidebarTheme | null }>>(ENDPOINTS.STORE.SIDEBAR_THEME(storeId), payload);
}

/** PATCH /api/store/:storeId/privacy — seller-facing storefront gate control
 *  (Settings). `password` is only read when switching into 'password' mode
 *  with a NEW password typed — see the backend's own doc comment. */
export function apiUpdateStorePrivacy(storeId: string, payload: { privacyMode: StorePrivacyMode; password?: string; passwordMessage?: string }) {
  return client.patch<never, ApiResponse<{ privacyMode: StorePrivacyMode }>>(ENDPOINTS.STORE.PRIVACY(storeId), payload);
}

/** POST /api/store/public/:storeId/privacy-requests — the storefront's real
 *  "Do Not Sell My Personal Information" submit action. */
export function apiSubmitPrivacyRequest(storeId: string, email: string) {
  return client.post<never, ApiResponse<null>>(ENDPOINTS.STORE.PRIVACY_REQUEST_SUBMIT(storeId), { email });
}

/** PATCH /api/store/:storeId/privacy-requests/:requestId/complete — seller marks a submitted request resolved. */
export function apiCompletePrivacyRequest(storeId: string, requestId: string) {
  return client.patch<never, ApiResponse<StorePrivacyRequest[]>>(ENDPOINTS.STORE.PRIVACY_REQUEST_COMPLETE(storeId, requestId));
}

/** POST /api/store/public/:storeId/verify-password — the storefront gate's
 *  own submit call (`FashionStorefrontGate`). */
export function apiVerifyStorePassword(storeId: string, password: string) {
  return client.post<never, ApiResponse<{ valid: boolean; token: string | null }>>(ENDPOINTS.STORE.VERIFY_PASSWORD(storeId), { password });
}

/** PATCH /api/store/:storeId/robots-txt — seller-facing custom robots.txt
 *  editor (SEO → Store tab). `robotsTxtOverride: null` (or blank) resets to
 *  the generated default. */
export function apiUpdateStoreRobotsTxt(storeId: string, robotsTxtOverride: string | null) {
  return client.patch<never, ApiResponse<{ robotsTxtOverride: string | null; warnings?: string[] }>>(ENDPOINTS.STORE.ROBOTS_TXT(storeId), { robotsTxtOverride });
}

export interface PosAppInfo {
  /** Google Play listing URL for Solvexo POS — null until an admin sets
   *  POS_APP_ANDROID_URL. */
  android: string | null;
  /** App Store listing URL — null until a real iOS build exists and an
   *  admin sets POS_APP_IOS_URL (see StoreService.getPosAppInfo). */
  ios: string | null;
}

/** GET /api/store/pos-app-info — store-independent, no auth-side effect.
 *  Solvexo POS is a single, already-published, PAID Google Play listing:
 *  Google Play collects payment directly from the merchant on install, so
 *  there's no Stripe flow, no PaymentIntent, and nothing to "enable" here —
 *  the dashboard just renders this URL as a QR code/link. */
export function apiGetPosAppInfo() {
  return client.get<never, ApiResponse<PosAppInfo>>(ENDPOINTS.STORE.POS_APP_INFO);
}

export type StoreAnnouncementType = 'info' | 'sale' | 'coupon' | 'warning' | 'shipping' | 'holiday';

export interface StoreAnnouncementBar {
  message:  string | null;
  type:     StoreAnnouncementType;
  ctaLabel: string | null;
  ctaLink:  string | null;
  isActive: boolean;
  startAt:  string | null;
  endAt:    string | null;
  messageHidden?: boolean;
  couponCode?:    string | null;
  messageIcon?:   string | null;
  messageBg?:     string | null;
  messageFg?:     string | null;
  /** Up to 9 extra rotating messages. Optional: a bar saved before these existed omits them. */
  moreMessages?:  { message: string; ctaLabel?: string | null; ctaLink?: string | null; hidden?: boolean; couponCode?: string | null; icon?: string | null; bg?: string | null; fg?: string | null }[];
  animation?:     'slide' | 'fade' | 'marquee';
  marqueeSpeed?:  'slow' | 'normal' | 'fast';
  marqueeSeconds?: number | null;
  fontSizePx?: number | null;
  bgColor2?:      string | null;
  fontSize?:      'sm' | 'md' | 'lg';
  uppercase?:     boolean;
  bold?:          boolean;
  showIcon?:      boolean;
  device?:        'all' | 'mobile' | 'desktop';
  dismissFor?:    'forever' | 'day' | 'session';
  countdownEndAt?: string | null;
  preset?:        string | null;
  linkStyle?:     'underline' | 'button';
  barHeight?:     'sm' | 'md' | 'lg';
  showOn?:        'all' | 'home';
  borderColor?:   string | null;
  rotateSeconds?: number;
  closable?:      boolean;
  bgColor?:       string | null;
  textColor?:     string | null;
  placement?:     'above' | 'below';
  align?:         'left' | 'center';
}

/** PATCH /api/store/:storeId/pinned-products */
export function apiUpdatePinnedProducts(storeId: string, productIds: string[]) {
  return client.patch<never, ApiResponse<{ pinnedProductIds: string[] }>>(ENDPOINTS.STORE.PINNED_PRODUCTS(storeId), { productIds });
}

/** PATCH /api/store/:storeId/announcement */
export function apiUpdateAnnouncementBar(storeId: string, payload: Partial<StoreAnnouncementBar>) {
  return client.patch<never, ApiResponse<StoreAnnouncementBar>>(ENDPOINTS.STORE.ANNOUNCEMENT(storeId), payload);
}

/** The unpublished announcement bar (null = none, the live bar is current). */
export function apiGetAnnouncementDraft(storeId: string) {
  return client.get<never, ApiResponse<StoreAnnouncementBar | null>>(ENDPOINTS.STORE.ANNOUNCEMENT_DRAFT(storeId));
}

/** Saves the announcement bar as a draft: the storefront does not change until it is published. */
export function apiSaveAnnouncementDraft(storeId: string, payload: Partial<StoreAnnouncementBar>) {
  return client.put<never, ApiResponse<StoreAnnouncementBar>>(ENDPOINTS.STORE.ANNOUNCEMENT_DRAFT(storeId), payload);
}

/** Makes the saved draft the live announcement bar. */
export function apiPublishAnnouncementDraft(storeId: string) {
  return client.post<never, ApiResponse<StoreAnnouncementBar | null>>(ENDPOINTS.STORE.ANNOUNCEMENT_PUBLISH(storeId));
}

export function apiDiscardAnnouncementDraft(storeId: string) {
  return client.delete<never, ApiResponse<null>>(ENDPOINTS.STORE.ANNOUNCEMENT_DRAFT(storeId));
}

/** GET /api/store/my-stores */
export function apiGetMyStores() {
  return client.get<never, MyStoresResponse>(ENDPOINTS.STORE.MY_STORES);
}

// ── Builder ───────────────────────────────────────────────────────────────────

export interface SaveBuilderConfigPayload {
  storeId:       string;
  builderConfig: Record<string, unknown>;
}

export interface BuilderConfigData {
  builderConfig: Record<string, unknown> | null;
  storeName:     string;
  description:   string;
}

/** POST /api/store/save-builder-config */
export function apiSaveBuilderConfig(payload: SaveBuilderConfigPayload) {
  return client.post<never, ApiResponse<StoreData>>(ENDPOINTS.STORE.SAVE_BUILDER_CONFIG, payload);
}

/** GET /api/store/builder-config/:storeId */
export function apiGetBuilderConfig(storeId: string) {
  return client.get<never, ApiResponse<BuilderConfigData>>(ENDPOINTS.STORE.GET_BUILDER_CONFIG(storeId));
}

// ── Public Storefront ─────────────────────────────────────────────────────────

export type CurrencyDisplay = 'symbol' | 'code' | 'symbol_code';

export interface PublicStoreData {
  currencyDisplay?: CurrencyDisplay;
  /** The language the store's content is written in (no URL prefix); other languages are translations. */
  defaultLanguage?: string;
  storeId:        string;
  sellerId:       string;
  name:           string;
  slug:           string;
  logo:           string | null;
  /** Dedicated browser-tab icon override — falls back to `logo`, then the
   *  platform default, when null. See `StorefrontLayout.tsx`'s `useStorefrontFavicon`. */
  faviconUrl:     string | null;
  description:    string | null;
  tagline:        string | null;
  contactEmail:   string | null;
  contactPhone:   string | null;
  /** Store "low stock" cutoff (public) — drives the product page low-stock text. */
  lowStockThreshold?: number;
  /** The store's single fixed root category — needed to resolve its own
   *  subcategory tree for `/category/:slugOrId` (`apiGetCategoryTree`). */
  categoryId:     string | null;
  followersCount: number;
  averageRating:  number;
  reviewCount:    number;
  builderConfig:  Record<string, unknown> | null;
  /** Every product in this storefront is priced in this currency (locked
   *  per store) — use this to convert listed prices to the buyer's chosen
   *  display currency. */
  baseCurrency:   SupportedCurrency;
  /** "Markets" — null means every supported currency is accepted. */
  enabledCurrencies: SupportedCurrency[] | null;
  sellerType:     string | null;
  /** True when the store sells digital downloads or educational resources. */
  sellsDigital?:  boolean;
  sellsBookings?: boolean;
  badges:         string[];
  createdAt:      string;
  announcementBar: (Omit<StoreAnnouncementBar, 'isActive' | 'startAt' | 'endAt' | 'messageHidden' | 'preset'>) | null;
  /** Real storefront access gate — 'public' (default) means every visitor
   *  sees the real site, same as before this field existed. See
   *  `StorefrontLayout.tsx` for where this is enforced. */
  privacyMode: 'public' | 'password' | 'coming_soon';
  /** True when visitors need the storefront password (server-enforced via `x-storefront-token`). */
  passwordProtected?: boolean;
  /** Only on a locked store: the seller's message and the live theme's look, for the password page. */
  passwordMessage?: string | null;
  gateTheme?: { themeDefinitionId: string | null; theme: Record<string, unknown> } | null;
  /** Customer Privacy — see `StoreData`'s identical fields for the full doc
   *  comment. `cookieBannerEnabled`/`showDoNotSellLink` default false. */
  cookieBannerEnabled: boolean;
  cookieBannerMessage: string | null;
  /** Purely cosmetic banner appearance — see `StoreData`'s identical fields. */
  cookieBannerPosition: 'bottom_bar' | 'bottom_corner';
  cookieBannerColorMode: 'dark' | 'light' | 'brand';
  showDoNotSellLink: boolean;
  floatingContact?: FloatingContactConfig | null;
  /** Shopify "Customer accounts" setting: true unless the store requires accounts. */
  guestCheckoutEnabled: boolean;
  /** Seller-chosen address fields at checkout (null = the default form). */
  checkoutForm?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', 'required' | 'optional' | 'hidden'>> | null;

  checkoutLabels?: Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', string>> | null;


  checkoutThankYou?: string;



  cartSettings?: { freeShippingAbove?: number | null; message?: string } | null;

  checkoutFields?: { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }[];
  /** Only approved wholesale (B2B) buyers may buy; everyone else sees no prices or buy buttons. */
  wholesaleOnly?: boolean;
  /** Tip options at checkout; absent or null = the store takes no tips. */
  tipping?: { enabled: boolean; presets: number[] } | null;
  /** The store's primary custom domain (null when the free address is primary). */
  primaryDomain: string | null;
  /** Host every other domain redirects to (null = no redirect configured). */
  canonicalHost: string | null;
}

export interface PublicStoreProductsParams {
  page?:         number;
  limit?:        number;
  sort?:         'newest' | 'oldest' | 'title_asc' | 'title_desc' | 'price_asc' | 'price_desc' | 'best_rated' | 'best_selling' | 'trending';
  availability?: 'in_stock' | 'out_of_stock';
  minPrice?:     number;
  maxPrice?:     number;
  /** Buyer currency + market: min/maxPrice are in this currency and the server filters/sorts by the price the buyer sees. */
  currency?:     string;
  marketId?:     string;
  type?:         'all' | 'physical' | 'digital';
  categoryId?:   string;
  collectionId?: string;
  tag?:          string;
  search?:       string;
  onSale?:       boolean;
  /** Multi-value filters (any-of within a group). */
  tags?:         string[];
  /** Brand / author names: only products whose vendor is one of these. */
  vendors?:      string[];
  /** A seller's search preview: not counted in the no-results report. */
  preview?:      boolean;
  productTypes?: string[];
  /** Variant option filters, e.g. { Color: ['Red','Blue'] } (any-of within a name, all names must match). */
  options?:      Record<string, string[]>;
  /** Ask for facet counts (disjunctive) alongside the page. */
  facets?:       boolean;
  /** Hand-picked product ids; results keep this order. */
  ids?:          string[];
}

export interface PublicStoreFacets {
  availability: { in_stock: number; out_of_stock: number };
  /** Cheapest-variant price range of the currently matching products, in `currency` (the buyer's currency when the request sent one, else the STORE currency). */
  price: { min: number | null; max: number | null; currency: string | null };
  productTypes: { value: string; count: number }[];
  tags: { value: string; count: number }[];
  /** Brand / author names with their product counts. */
  vendors?: { value: string; count: number }[];
  /** A name starting with `m.` is a product custom-field filter; `label` is what shoppers see for it. */
  options: { name: string; label?: string; values: { value: string; count: number; swatch?: string }[] }[];
}

export interface PublicStoreProduct {
  /** Seller translations per language (see utils/localize). */
  translations?: ContentTranslations;
  _id:         string;
  slug:        string;
  name:        string;
  vendor?:     string;
  /** Biggest saving of the product's quantity offer, in whole %. */
  quantityOfferPct?: number;
  /** Colours the seller chose for option values (Shopify: the colour entry of a Color value). */
  optionSwatches?: { option: string; value: string; color: string }[];
  /** Names for the card's info line (filled by the public product list). */
  categoryName?:    string;
  subCategoryName?: string;
  /** The seller's own card badge ("New", "Grade-3"). Empty = none. */
  cardBadgeText?:   string;
  cardBadgeColor?:  string;
  images?:     string[];
  videoUrl?:         string;
  type?:       'physical' | 'digital';
  productType?: 'physical' | 'digital' | 'educational';
  tags?:       string[];
  averageRating?: number;
  defaultVariantPrice: number | null;
  // Cheapest active variant's own id/stock/compare-at — needed to drive a
  // real Add-to-Cart/wishlist action via the shared ProductCard component.
  variantId?:          string | null;
  stock?:              number | null;
  /** True when any active variant can be bought (unlimited or stock > 0). */
  inStock?:            boolean;
  compareAtPrice?:     number | null;
  /** Every active variant (the list endpoint already returns them); used for card swatches. */
  variants?:           { _id?: string; options?: { name: string; value: string }[]; images?: string[] }[];
}

export interface PublicStoreProductsData {
  pagination: { page: number; limit: number; total: number; totalPages: number };
  products:   PublicStoreProduct[];
  facets?:    PublicStoreFacets;
}

/** GET /api/store/public/:slug */
export function apiGetPublicStore(slug: string) {
  return client.get<never, ApiResponse<PublicStoreData>>(ENDPOINTS.STORE.PUBLIC_BY_SLUG(slug));
}

/** Inside the seller dashboard the same product list is asked for again and again (editor preview, scope switches):
 *  keep each answer for a few seconds so it comes back at once. Buyers' storefronts are never cached here. */
const EDITOR_PRODUCT_CACHE = new Map<string, { at: number; p: Promise<ApiResponse<PublicStoreProductsData>> }>();
const inSellerDashboard = () => typeof window !== 'undefined' && /^\/store\/[^/]+\//.test(window.location.pathname);

const SAMPLE_NAMES = ['Classic everyday piece', 'Signature collection item', 'Best-selling favourite', 'New season arrival', 'Limited edition', 'Gift-ready set', 'Weekend essential', 'Premium pick'];
function sampleProducts(params?: PublicStoreProductsParams): ApiResponse<PublicStoreProductsData> {
  const limit = Math.min(Math.max(params?.limit ?? 8, 1), 12);
  const products: PublicStoreProduct[] = Array.from({ length: limit }, (_, i) => ({
    _id: `sample-${i}`, slug: `sample-${i}`, name: SAMPLE_NAMES[i % SAMPLE_NAMES.length], images: [sampleImage(i)], type: 'physical', productType: 'physical',
    defaultVariantPrice: 1500 + i * 350, compareAtPrice: i % 3 === 0 ? 2400 + i * 350 : null, variantId: `sample-v-${i}`, stock: 20, inStock: true, averageRating: 4.5,
  }) as PublicStoreProduct);
  return { success: true, data: { pagination: { page: 1, limit, total: limit, totalPages: 1 }, products } } as ApiResponse<PublicStoreProductsData>;
}

/** GET /api/store/public/:storeId/products */
export function apiGetPublicStoreProducts(storeId: string, params?: PublicStoreProductsParams, signal?: AbortSignal) {
  if (isPreviewSample()) return Promise.resolve(sampleProducts(params));
  if (!inSellerDashboard()) return fetchPublicStoreProducts(storeId, params, signal);
  const key = storeId + JSON.stringify(params ?? {});
  const hit = EDITOR_PRODUCT_CACHE.get(key);
  if (hit && Date.now() - hit.at < 20_000) return hit.p;
  const p = fetchPublicStoreProducts(storeId, params);
  EDITOR_PRODUCT_CACHE.set(key, { at: Date.now(), p });
  p.catch(() => EDITOR_PRODUCT_CACHE.delete(key));
  if (EDITOR_PRODUCT_CACHE.size > 60) EDITOR_PRODUCT_CACHE.delete(EDITOR_PRODUCT_CACHE.keys().next().value as string);
  return p;
}

function fetchPublicStoreProducts(storeId: string, params?: PublicStoreProductsParams, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (params?.page)       query.set('page',       String(params.page));
  if (params?.limit)      query.set('limit',      String(params.limit));
  if (params?.sort)       query.set('sort',        params.sort);
  if (params?.type)       query.set('type',        params.type);
  if (params?.categoryId)   query.set('categoryId',   params.categoryId);
  if (params?.collectionId) query.set('collectionId', params.collectionId);
  if (params?.tag)          query.set('tag',          params.tag);
  if (params?.search)       query.set('search',       params.search);
  if (params?.onSale)       query.set('onSale',       'true');
  if (params?.availability) query.set('availability', params.availability);
  if (params?.minPrice != null) query.set('minPrice', String(params.minPrice));
  if (params?.maxPrice != null) query.set('maxPrice', String(params.maxPrice));
  if (params?.currency)         query.set('currency',     params.currency);
  if (params?.marketId)         query.set('marketId',     params.marketId);
  if (params?.tags?.length)         query.set('tags',        params.tags.join(','));
  if (params?.vendors?.length)      query.set('vendors',     params.vendors.join(','));
  if (params?.preview)              query.set('preview',     '1');
  if (params?.productTypes?.length) query.set('productType', params.productTypes.join(','));
  for (const [name, values] of Object.entries(params?.options ?? {})) {
    if (values.length) query.set('option.' + name, values.join(','));
  }
  if (params?.facets)       query.set('facets',       'true');
  if (params?.ids?.length)  query.set('ids',          params.ids.join(','));
  const qs = query.toString();
  return client.get<never, ApiResponse<PublicStoreProductsData>>(
    `${ENDPOINTS.STORE.PUBLIC_PRODUCTS(storeId)}${qs ? `?${qs}` : ''}`,
    { signal },
  );
}

/** GET /api/store/public/:storeId/filters */
export function apiGetPublicStoreFilters(storeId: string) {
  return client.get<never, ApiResponse<{ tags: string[]; categories: { id: string; name: string; slug: string; count: number }[] }>>(
    ENDPOINTS.STORE.PUBLIC_FILTERS(storeId),
  );
}

// ── Public store browse / discovery ────────────────────────────────────────────

export interface PublicStoreListItem {
  storeId:        string;
  name:           string;
  slug:           string;
  logo:           string | null;
  description:    string | null;
  categoryId:     string | null;
  followersCount: number;
  averageRating:  number;
  reviewCount:    number;
  sellerType:     SellerType | null;
  badges:         string[];
  productCount?:  number;
}

export interface ListPublicStoresParams {
  page?:       number;
  limit?:      number;
  categoryId?: string;
  q?:          string;
  sort?:       'rating' | 'followers' | 'newest';
}

export interface PublicStoresListData {
  pagination: { page: number; limit: number; total: number; totalPages: number };
  stores:     PublicStoreListItem[];
}

/** GET /api/store/public — browse/search public stores. */
export function apiListPublicStores(params?: ListPublicStoresParams) {
  const query = new URLSearchParams();
  if (params?.page)       query.set('page',       String(params.page));
  if (params?.limit)      query.set('limit',      String(params.limit));
  if (params?.categoryId) query.set('categoryId', params.categoryId);
  if (params?.q)          query.set('q',          params.q);
  if (params?.sort)       query.set('sort',       params.sort);
  const qs = query.toString();
  return client.get<never, ApiResponse<PublicStoresListData>>(
    `${ENDPOINTS.STORE.PUBLIC_LIST}${qs ? `?${qs}` : ''}`,
  );
}

/** GET /api/store/public/top — cached top-stores row (home screen). */
export function apiGetTopStores(limit = 10) {
  return client.get<never, ApiResponse<{ stores: PublicStoreListItem[] }>>(
    `${ENDPOINTS.STORE.PUBLIC_TOP}?limit=${limit}`,
  );
}

export interface PlatformStats {
  storesCount:  number;
  sellersCount: number;
  buyersCount:  number;
  gmv:          number;
  avgRating:    number;
  ratingCount:  number;
}

/** GET /api/store/public/platform-stats — real, cached homepage stat strip. */
export function apiGetPlatformStats() {
  return client.get<never, ApiResponse<PlatformStats>>(ENDPOINTS.STORE.PUBLIC_PLATFORM_STATS);
}

// ── Customers (staff-facing) ──────────────────────────────────────────────────

export type StoreCustomerSegment = 'new' | 'returning' | 'vip' | 'at_risk' | 'no_orders';

export type StoreCustomerView = 'active' | 'archived' | 'all';
/** Shopify's email-marketing states. Campaigns only reach `subscribed`. */
export type StoreCustomerMarketingStatus = 'subscribed' | 'pending' | 'unsubscribed' | 'not_subscribed';
/** Shopify's customer account status: `enabled` = signed up (password, Google, Facebook...), `not_signed_in` = no account yet. */
export type StoreCustomerAccountFilter = 'enabled' | 'not_signed_in';
export type StoreCustomerSortBy ='name' | 'totalSpent' | 'orderCount' | 'lastOrderAt' | 'createdAt';

export interface StoreCustomer {
  _id:            string;
  name:           string;
  email:          string;
  phone:          string;
  createdAt:      string | null;
  orderCount:     number;
  totalSpent:     number;
  lastOrderAt:    string | null;
  /** Appointments this person booked (stores that take bookings); absent on older API versions. */
  bookingCount?:  number;
  bookingSpent?:  number;
  lastBookingAt?: string | null;
  /** Computed at read time from order stats — never stored, see backend StoreCustomerMeta's doc comment. */
  segment:        StoreCustomerSegment;
  /** Seller-private, scoped to this store only. */
  tags:           string[];
  notes:          string;
  isArchived:     boolean;
  /** Checkout collects no tax from this customer. */
  taxExempt?:     boolean;
  marketingOptIn: boolean;
  marketingStatus: StoreCustomerMarketingStatus;
  marketingSource?: string;
  marketingConsentAt?: string | null;
  marketingUnsubscribedAt?: string | null;
  /** SMS / WhatsApp marketing consent recorded per store (from a customer import). Nothing sends these yet. */
  smsMarketingOptIn?: boolean;
  whatsappMarketingOptIn?: boolean;
  /** Signed up for marketing email but has no account/orders yet — `_id` is `sub:<subscriberId>`; only unsubscribe/remove apply. */
  isSubscriberOnly: boolean;
  /** Has a real customer account (signed up). Missing on an older API. */
  accountEnabled?: boolean;
  /** How the account was made, as the sign-in recorded it: `google`, `facebook`, `apple`, `email`, or any future provider; null = no account yet. */
  signUpMethod?: string | null;
  /** Last time the customer signed in to the store (null = never, or before this was recorded). */
  lastSignInAt?: string | null;
  /** Real GDPR erasure marker — this store's own data for this customer has been scrubbed (see apiEraseCustomerData). */
  isErased:       boolean;
}

export interface GetStoreCustomersParams {
  page?:            number;
  limit?:           number;
  search?:          string;
  segment?:         StoreCustomerSegment;
  marketing?:       StoreCustomerMarketingStatus;
  account?:         StoreCustomerAccountFilter;
  sortBy?:          StoreCustomerSortBy;
  sortDir?:         'asc' | 'desc';
  dateFrom?:        string;
  dateTo?:          string;
  view?:            StoreCustomerView;
  /** Scopes the list/export to exactly these customer ids — used by "export selected". */
  ids?:             string[];
  /** Narrow the list/export to a saved customer segment of this store. */
  segmentId?:       string;
}

export interface UpdateStoreCustomerPayload {
  name?:  string;
  phone?: string;
  email?: string;
}

export interface UpdateStoreCustomerMetaPayload {
  tags?:           string[];
  notes?:          string;
  marketingOptIn?: boolean;
  taxExempt?:      boolean;
}

export interface BulkTagCustomersPayload {
  customerIds: string[];
  addTags?:    string[];
  removeTags?: string[];
}

export interface BulkArchiveCustomersPayload {
  customerIds: string[];
  archived:    boolean;
}

interface PaginatedCustomers {
  pagination: { page: number; limit: number; total: number; totalPages: number };
  summary:    { totalOrders: number; totalRevenue: number; subscribed: number };
  customers:  StoreCustomer[];
}

function customerQueryString(params: GetStoreCustomersParams) {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page ?? 1));
  qs.set('limit', String(params.limit ?? 20));
  if (params.search)   qs.set('search', params.search);
  if (params.segment)  qs.set('segment', params.segment);
  if (params.marketing) qs.set('marketing', params.marketing);
  if (params.account)  qs.set('account', params.account);
  if (params.sortBy)   qs.set('sortBy', params.sortBy);
  if (params.sortDir)  qs.set('sortDir', params.sortDir);
  if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params.dateTo)   qs.set('dateTo', params.dateTo);
  if (params.view)     qs.set('view', params.view);
  if (params.ids?.length) qs.set('ids', params.ids.join(','));
  if (params.segmentId) qs.set('segmentId', params.segmentId);
  return qs.toString();
}

/** GET /api/store/:storeId/customers  (seller only) */
export function apiGetStoreCustomers(storeId: string, params: GetStoreCustomersParams = {}) {
  return client.get<never, ApiResponse<PaginatedCustomers>>(
    `${ENDPOINTS.STORE.CUSTOMERS.LIST(storeId)}?${customerQueryString(params)}`,
  );
}

/** GET /api/store/:storeId/customers/export  (seller only) — CSV of the same filtered set as the list above. */
export function apiExportStoreCustomers(storeId: string, params: GetStoreCustomersParams = {}) {
  return client.get<never, Blob>(
    `${ENDPOINTS.STORE.CUSTOMERS.EXPORT(storeId)}?${customerQueryString(params)}`,
    { responseType: 'blob' },
  );
}

/** POST /api/store/:storeId/customers — real "Create customer profile"
 *  (previously edit-only, no seller-initiated create). Finds an existing
 *  account by email first rather than always creating a new one. */
export function apiCreateStoreCustomer(storeId: string, payload: { name?: string; email: string; phone?: string; marketingConsent?: boolean }) {
  return client.post<never, ApiResponse<{ _id: string; name: string; email: string; phone: string | null; createdAt: string; marketingSubscribed: boolean }>>(
    ENDPOINTS.STORE.CUSTOMERS.CREATE(storeId), payload,
  );
}

/** POST /api/store/:storeId/customers/bulk-tag  (seller only) */
export function apiBulkTagCustomers(storeId: string, payload: BulkTagCustomersPayload) {
  return client.post<never, ApiResponse<{ updated: number }>>(
    ENDPOINTS.STORE.CUSTOMERS.BULK_TAG(storeId), payload,
  );
}

/** POST /api/store/:storeId/customers/bulk-marketing — subscribe/unsubscribe the selected customers from email marketing.
 *  Customers who opted out (or have not confirmed) are never re-subscribed; they are counted in `skipped`. */
export function apiBulkCustomerMarketing(storeId: string, payload: { customerIds: string[]; subscribed: boolean }) {
  return client.post<never, ApiResponse<{ updated: number; skipped: number }> & { message: string }>(
    ENDPOINTS.STORE.CUSTOMERS.BULK_MARKETING(storeId), payload,
  );
}

/** POST /api/store/:storeId/customers/merge — merge `secondaryId` INTO `primaryId` (cannot be undone; refused when either has store credit). */
export function apiMergeCustomers(storeId: string, payload: { primaryId: string; secondaryId: string }) {
  return client.post<never, ApiResponse<{ primaryId: string; secondaryId: string; movedOrders: number; skippedOrders: number }>>(
    ENDPOINTS.STORE.CUSTOMERS.MERGE(storeId), payload,
  );
}

/** PATCH /api/store/:storeId/customers/bulk-archive  (seller only) */
export function apiBulkArchiveCustomers(storeId: string, payload: BulkArchiveCustomersPayload) {
  return client.patch<never, ApiResponse<{ updated: number }>>(
    ENDPOINTS.STORE.CUSTOMERS.BULK_ARCHIVE(storeId), payload,
  );
}

/** PATCH /api/store/:storeId/customers/:customerId  (seller only) */
export function apiUpdateStoreCustomer(storeId: string, customerId: string, payload: UpdateStoreCustomerPayload) {
  return client.patch<never, ApiResponse<StoreCustomer>>(
    ENDPOINTS.STORE.CUSTOMERS.UPDATE(storeId, customerId), payload,
  );
}

/** PATCH /api/store/:storeId/customers/:customerId/meta  (seller only) — tags/notes/marketing opt-in, private to this store. */
export function apiUpdateStoreCustomerMeta(storeId: string, customerId: string, payload: UpdateStoreCustomerMetaPayload) {
  return client.patch<never, ApiResponse<{ tags: string[]; notes: string; taxExempt?: boolean; marketingOptIn: boolean; marketingStatus?: StoreCustomerMarketingStatus }>>(
    ENDPOINTS.STORE.CUSTOMERS.UPDATE_META(storeId, customerId), payload,
  );
}

/** GET /api/store/:storeId/customers/:customerId/export-data  (seller only) —
 *  real GDPR "right to access": a downloadable JSON bundle of everything
 *  THIS store holds about one customer (profile, this store's own tags/
 *  notes, orders placed here, reviews left here). */
export function apiExportCustomerData(storeId: string, customerId: string) {
  return client.get<never, Blob>(
    ENDPOINTS.STORE.CUSTOMERS.EXPORT_DATA(storeId, customerId), { responseType: 'blob' },
  );
}

/** POST /api/store/:storeId/customers/:customerId/erase-data  (seller only) —
 *  real GDPR "right to erasure", scoped to this store's own data only (tags/
 *  notes + this store's own order shipping-address snapshots) — never the
 *  buyer's shared platform account, which isn't this store's data to erase.
 *  Irreversible. */
export function apiEraseCustomerData(storeId: string, customerId: string) {
  return client.post<never, ApiResponse<{ isErased: boolean; ordersScrubbed: number }>>(
    ENDPOINTS.STORE.CUSTOMERS.ERASE_DATA(storeId, customerId),
  );
}

// ── Seller business verification ("Verify your business") ─────────────────────
// Every verification call the seller dashboard makes lives here, so the
// request/response shapes can be adjusted in one place. The backend is the
// authority on every rule (required fields/documents, NTN/CNIC formats,
// deadlines, limits); the dashboard only renders what these return.

export type SellerVerificationStatus = 'not_started' | 'pending' | 'under_review' | 'needs_info' | 'verified' | 'rejected';
export type BusinessType = 'individual' | 'company' | 'partnership';
export type IdDocumentType = 'cnic' | 'passport' | 'national_id';
export type VerificationDocType =
  | 'owner_id' | 'tax_registration' | 'address_proof' | 'business_registration'
  | 'authorization_proof' | 'brand_authorization' | 'product_licence';

export type SourcingType = 'manufacturer' | 'reseller' | 'importer' | 'dropshipper';
export type RegulatedCategory = 'cosmetics' | 'medicines' | 'food' | 'mobile_phones';
export type PremisesType = 'shop' | 'warehouse' | 'home';
export type YearsSelling = 'lt_6m' | '6m_1y' | '1_3y' | 'gt_3y';
export type DispatchTime = 'same_day' | '1_2_days' | '3_plus_days';
export type ReturnPolicy = '7_day_returns' | 'exchange_only' | 'no_returns';
export type MonthlyOrders = 'lt_50' | '50_300' | 'gt_300';

/** `verification.businessProfile` — the "Products and services" questionnaire. */
export interface BusinessProfile {
  sourcing:             SourcingType | null;
  sellsBrandedGoods:    boolean | null;
  regulatedCategories:  RegulatedCategory[];
  premises:             PremisesType | null;
  yearsSelling:         YearsSelling | null;
  otherChannels:        string[];
  couriers:             string[];
  dispatchTime:         DispatchTime | null;
  returnPolicy:         ReturnPolicy | null;
  monthlyOrders:        MonthlyOrders | null;
  bankAccountInOwnName: boolean | null;
  /** Pakistan: "Are you registered for sales tax?" A yes makes the STRN required. */
  salesTaxRegistered:   boolean | null;
}

export interface VerificationAuthorizedContact {
  name:        string | null;
  designation: string | null;
  email:       string | null;
  phone:       string | null;
}

/** One checklist row — the API renders the full list (required + optional). */
export interface VerificationDocumentRow {
  type:       VerificationDocType;
  required:   boolean;
  state:      'uploaded' | 'missing' | 'not_required';
  fileName:   string | null;
  uploadedAt: string | null;
  /** Short-lived signed URL to the seller's own upload (null when none). */
  viewUrl:    string | null;
}

export interface VerificationHistoryItem {
  action:    string; // submitted | resubmitted | under_review | info_requested | approved | rejected | …
  note:      string | null;
  actorRole: 'seller' | 'admin';
  at:        string;
}

export interface VerificationRequirements {
  country:            string;
  businessType:       BusinessType | null;
  verificationLevel:  'basic' | 'business' | 'enhanced';
  /** Dot-paths, e.g. 'authorizedContact.email', 'cnicNumber', 'businessProfile.sourcing'. */
  requiredFields:     string[];
  requiredDocuments:  VerificationDocType[];
  optionalDocuments:  VerificationDocType[];
}

/** Enforcement deadline for this store. `enforcementStarted: false` ⇒ nothing is limited yet. */
export interface VerificationDeadline {
  dueAt:              string | null;
  limited:            boolean;
  enforcementStarted: boolean;
}

export interface SellerVerification {
  country:            string;
  businessType:       BusinessType | null;
  verificationLevel:  'basic' | 'business' | 'enhanced' | null;
  verificationStatus: SellerVerificationStatus;
  legalBusinessName:  string | null;
  registrationNumber: string | null;
  taxId:              string | null;
  cnicNumber?:        string | null;
  /** ID number for non-PK sellers (Emirates ID / national ID / passport). */
  strn?:              string | null;
  businessAddress:    string | null;
  idDocumentType:     IdDocumentType | null;
  authorizedContact:  VerificationAuthorizedContact | null;
  /** Company / partnership: the director or partner behind the business. */
  director?:          { name: string | null; idNumber: string | null } | null;
  businessProfile?:   Partial<BusinessProfile> | null;
  documents:          VerificationDocumentRow[];
  missingFields:      string[];
  missingDocuments:   VerificationDocType[];
  canSubmit:          boolean;
  history:            VerificationHistoryItem[];
  storeStatus:        string;
  rejectionReason:    string | null;
  requirements?:      VerificationRequirements;
  deadline?:          VerificationDeadline;
  /** A verified seller's waiting or decided change request (see ChangeRequestPanel); null when none. */
  change?:            VerificationChange | null;
}

export type VerificationChangeStatus = 'pending' | 'approved' | 'rejected';

/** The values a verified seller asked to change (only keys that differ) and the new files. */
export interface VerificationChange {
  status:          VerificationChangeStatus;
  fields:          Partial<Record<'legalBusinessName' | 'registrationNumber' | 'taxId' | 'strn' | 'cnicNumber' | 'businessAddress', string | null>> & {
    authorizedContact?: Partial<VerificationAuthorizedContact>;
    director?: { name?: string; idNumber?: string };
  };
  documents:       { type: VerificationDocType; fileName: string | null; uploadedAt: string | null; viewUrl: string | null }[];
  sellerNote:      string | null;
  requestedAt:     string | null;
  reviewedAt:      string | null;
  rejectionReason: string | null;
  consent:         { acceptedAt: string; version: string } | null;
}

export interface RequestVerificationChangePayload {
  legalBusinessName?:  string | null;
  registrationNumber?: string | null;
  taxId?:              string | null;
  strn?:               string | null;
  cnicNumber?:         string | null;
  businessAddress?:    string | null;
  authorizedContact?:  Partial<VerificationAuthorizedContact>;
  director?:           { name?: string; idNumber?: string };
  documents?:          { type: VerificationDocType; publicId: string; resourceType: string; fileName: string }[];
  note?:               string | null;
  declarationAccepted: boolean;
}

export interface UpdateVerificationPayload {
  businessType?:       BusinessType;
  legalBusinessName?:  string;
  registrationNumber?: string;
  taxId?:              string;
  cnicNumber?:         string;
  strn?:               string;
  businessAddress?:    string;
  idDocumentType?:     IdDocumentType;
  authorizedContact?:  Partial<VerificationAuthorizedContact>;
  director?:           { name?: string; idNumber?: string };
  businessProfile?:    Partial<BusinessProfile>;
}

/** GET /api/store/:storeId/verification  (seller only) */
export function apiGetStoreVerification(storeId: string, opts: { quiet?: boolean } = {}) {
  return client.get<never, ApiResponse<SellerVerification>>(
    ENDPOINTS.STORE.VERIFICATION(storeId), opts.quiet ? { toast: false } : undefined,
  );
}

/** GET /api/store/:storeId/verification/requirements  (seller only) — what applies
 *  for this country / business type. Used when GET verification has no `requirements`. */
export function apiGetStoreVerificationRequirements(storeId: string, params: { country?: string; businessType?: BusinessType } = {}) {
  return client.get<never, ApiResponse<VerificationRequirements>>(
    ENDPOINTS.STORE.VERIFICATION_REQUIREMENTS(storeId), { params, toast: false },
  );
}

/** PATCH /api/store/:storeId/verification  (seller only) — draft save. 400 carries a readable message (e.g. bad NTN/CNIC format). */
export function apiUpdateStoreVerification(storeId: string, payload: UpdateVerificationPayload) {
  return client.patch<never, { success: boolean; message?: string }>(ENDPOINTS.STORE.VERIFICATION(storeId), payload);
}

/** POST /api/store/:storeId/verification/documents  (seller only) — attach a file already uploaded privately. */
export function apiAttachVerificationDocument(
  storeId: string,
  doc: { type: VerificationDocType; publicId: string; resourceType: string; fileName: string },
) {
  return client.post<never, { success: boolean; message?: string }>(ENDPOINTS.STORE.VERIFICATION_DOCUMENTS(storeId), doc);
}

/** Private upload (purpose `kyc_document`) followed by attaching it to this store's verification. */
export async function apiUploadVerificationDocument(storeId: string, type: VerificationDocType, file: File) {
  const res = await apiUploadPrivateFile(file, 'kyc_document');
  const { publicId, resourceType, fileName } = res.data;
  return apiAttachVerificationDocument(storeId, { type, publicId, resourceType, fileName: fileName || file.name });
}

/** POST /api/store/:storeId/verification/submit  (seller only). A 400 lists
 *  `missingFields` / `missingDocuments` in the error's `details`. */
export function apiSubmitStoreVerification(storeId: string, declarationAccepted: boolean) {
  return client.post<never, { success: boolean; message?: string }>(ENDPOINTS.STORE.VERIFICATION_SUBMIT(storeId), { declarationAccepted });
}

/** POST /api/store/:storeId/verification/change  (seller only, VERIFIED stores). Only what changed needs to be sent. */
export function apiRequestVerificationChange(storeId: string, body: RequestVerificationChangePayload) {
  return client.post<never, { success: boolean; message?: string }>(ENDPOINTS.STORE.VERIFICATION_CHANGE(storeId), body);
}

/** DELETE /api/store/:storeId/verification/change  (seller only): withdraw the waiting request. */
export function apiCancelVerificationChange(storeId: string) {
  return client.delete<never, { success: boolean; message?: string }>(ENDPOINTS.STORE.VERIFICATION_CHANGE(storeId));
}
