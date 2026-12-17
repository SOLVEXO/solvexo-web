import { createContext, useContext, type ReactNode } from 'react';
import type { PublicStoreData } from '@/api/services/store';
import type {
  StoreThemeData, ThemeBorderRadius, ThemeButtonStyle, ThemeButtonWidth, ThemeScale, ThemeCardStyle, ThemeButtonSize,
  ThemeHeroStyle, ThemeHeroAlignment, ThemeProductImageRatio, ThemeProductImageHover, ThemeProductGridDensity,
  ThemeTestimonialStyle, ThemeFaqStyle, ThemeHeaderStyle, ThemeFooterStyle,
} from '@/api/services/storeTheme';

export interface StorefrontCfg {
  primaryColor: string;
  bgColor:      string;
  textColor:    string;
  accentColor:  string;
  font:         string;
  buttonStyle:  ThemeButtonStyle;
  buttonSize:   ThemeButtonSize;
  /** `theme.buttonRadius` resolved to a real CSS value — `ThemedButton` only. */
  buttonRadiusPx: string;
  /** `theme.buttonWidth` — `ThemedButton` only (never applied to forced-size
   *  inline nav/footer "highlight" links, only real section CTAs). */
  buttonWidth:    ThemeButtonWidth;
  /** `theme.imageRadius` resolved to a real CSS value — standalone content
   *  images only (`ImageWithTextSection`), never buttons/cards. */
  imageRadiusPx:  string;

  // Each section keeps its own base container-width/vertical-spacing/heading
  // font-size literal (they're genuinely different values across sections —
  // Faq is narrower than Video is narrower than Testimonials, by design) —
  // these are the shared multipliers a section applies to ITS OWN base value,
  // so `typeScale`/`containerWidth`/`sectionSpacing` move every section
  // together while preserving their existing relative proportions. All three
  // resolve to exactly 1 at the default setting, so a pre-existing store
  // (or any section not yet touched by this pass) renders pixel-identical.
  typeScaleFactor:      number;
  containerWidthScale:  number;
  sectionSpacingScale:  number;

  /** Product Cards scope — `ProductCardShell` only. Independent from
   *  testimonial cards even though both use the same 3 style names. */
  productCardStyle:     ThemeCardStyle;
  productCardRadiusPx:  string;
  /** Testimonials scope — the `cards` variant only. Independent from
   *  product cards. */
  testimonialCardStyle:    ThemeCardStyle;
  testimonialCardRadiusPx: string;

  heroStyle:          ThemeHeroStyle;
  heroAlignment:      ThemeHeroAlignment;
  productImageRatio:  ThemeProductImageRatio;
  productImageHover:  ThemeProductImageHover;
  productGridDensity: ThemeProductGridDensity;
  testimonialStyle:   ThemeTestimonialStyle;
  faqStyle:           ThemeFaqStyle;
  headerStyle:        ThemeHeaderStyle;
  footerStyle:        ThemeFooterStyle;
  /** Derived from `bgColor`'s luminance — lets the few chrome pieces that
   *  aren't already colored via `cfg` (the navbar's background/text, which
   *  are otherwise hardcoded light) flip to a dark treatment for a
   *  deliberately dark theme (e.g. "Luxury Noir") without needing a new
   *  stored field. A light theme's `bgColor` (every pre-existing store)
   *  always resolves this to `false`, so nothing changes for them. */
  isDarkTheme:        boolean;
}

export const RADIUS_PX_MAP: Record<ThemeBorderRadius, string> = {
  none:   '0px',
  small:  '6px',
  medium: '12px',
  large:  '20px',
  full:   '9999px',
};

export const STOREFRONT_CFG_DEFAULT: StorefrontCfg = {
  primaryColor: '#D97757',
  bgColor:      '#FAF9F5',
  textColor:    '#2C2A28',
  accentColor:  '#B95A3A',
  font:         'Poppins',
  buttonStyle:    'solid',
  buttonSize:     'md',
  buttonRadiusPx: RADIUS_PX_MAP.medium,
  buttonWidth:    'auto',
  imageRadiusPx:  RADIUS_PX_MAP.medium,
  typeScaleFactor:     1,
  containerWidthScale: 1,
  sectionSpacingScale: 1,
  productCardStyle:        'outlined',
  productCardRadiusPx:     RADIUS_PX_MAP.medium,
  testimonialCardStyle:    'outlined',
  testimonialCardRadiusPx: RADIUS_PX_MAP.medium,
  heroStyle:          'overlay',
  heroAlignment:      'left',
  productImageRatio:  'square',
  productImageHover:  'none',
  productGridDensity: 'cozy',
  testimonialStyle:   'cards',
  faqStyle:           'accordion',
  headerStyle:        'standard',
  footerStyle:        'columns',
  isDarkTheme:        false,
};

/** Simple relative-luminance check — good enough to distinguish "a light
 *  cream/white storefront" (every existing default) from "a deliberately
 *  dark one," not a color-accessibility engine. */
function isDarkHex(hex: string): boolean {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const r = parseInt(full.substring(0, 2), 16);
  const g = parseInt(full.substring(2, 4), 16);
  const b = parseInt(full.substring(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 100;
}

// 'comfortable'/'standard' always map to 1 — the neutral, exactly-today's-look
// setting — so a field simply missing on an old store (defaulted upstream to
// 'comfortable'/'standard' anyway) can never visually drift.
const SCALE_FACTOR_MAP: Record<ThemeScale, number> = { compact: 0.9, comfortable: 1, spacious: 1.15 };
const CONTAINER_SCALE_MAP: Record<'narrow' | 'standard' | 'wide', number> = { narrow: 0.85, standard: 1, wide: 1.15 };
const SPACING_SCALE_MAP: Record<ThemeScale, number> = { compact: 0.65, comfortable: 1, spacious: 1.4 };

/** Single source of truth for turning a saved `StoreTheme` doc into the
 *  resolved `StorefrontCfg` the storefront actually renders with — used by
 *  both the real storefront (`StorefrontLayout`) and the seller's live
 *  preview (`LivePreviewPage`), so the two can never drift apart. */
export function resolveStorefrontCfg(theme: StoreThemeData | null): StorefrontCfg {
  const t = theme?.theme;
  return {
    primaryColor: t?.primaryColor ?? STOREFRONT_CFG_DEFAULT.primaryColor,
    bgColor:      t?.bgColor      ?? STOREFRONT_CFG_DEFAULT.bgColor,
    textColor:    t?.textColor    ?? STOREFRONT_CFG_DEFAULT.textColor,
    accentColor:  t?.accentColor  ?? STOREFRONT_CFG_DEFAULT.accentColor,
    font:         t?.font         ?? STOREFRONT_CFG_DEFAULT.font,
    buttonStyle:    t?.buttonStyle  ?? STOREFRONT_CFG_DEFAULT.buttonStyle,
    buttonSize:     t?.buttonSize   ?? STOREFRONT_CFG_DEFAULT.buttonSize,
    buttonRadiusPx: RADIUS_PX_MAP[t?.buttonRadius ?? 'medium'],
    buttonWidth:    t?.buttonWidth  ?? STOREFRONT_CFG_DEFAULT.buttonWidth,
    imageRadiusPx:  RADIUS_PX_MAP[t?.imageRadius ?? 'medium'],
    typeScaleFactor:     SCALE_FACTOR_MAP[t?.typeScale ?? 'comfortable'],
    containerWidthScale: CONTAINER_SCALE_MAP[t?.containerWidth ?? 'standard'],
    sectionSpacingScale: SPACING_SCALE_MAP[t?.sectionSpacing ?? 'comfortable'],
    productCardStyle:        t?.productCardStyle        ?? STOREFRONT_CFG_DEFAULT.productCardStyle,
    productCardRadiusPx:     RADIUS_PX_MAP[t?.productCardRadius ?? 'medium'],
    testimonialCardStyle:    t?.testimonialCardStyle    ?? STOREFRONT_CFG_DEFAULT.testimonialCardStyle,
    testimonialCardRadiusPx: RADIUS_PX_MAP[t?.testimonialCardRadius ?? 'medium'],
    heroStyle:          t?.heroStyle          ?? STOREFRONT_CFG_DEFAULT.heroStyle,
    heroAlignment:      t?.heroAlignment      ?? STOREFRONT_CFG_DEFAULT.heroAlignment,
    productImageRatio:  t?.productImageRatio  ?? STOREFRONT_CFG_DEFAULT.productImageRatio,
    productImageHover:  t?.productImageHover  ?? STOREFRONT_CFG_DEFAULT.productImageHover,
    productGridDensity: t?.productGridDensity ?? STOREFRONT_CFG_DEFAULT.productGridDensity,
    testimonialStyle:   t?.testimonialStyle   ?? STOREFRONT_CFG_DEFAULT.testimonialStyle,
    faqStyle:           t?.faqStyle           ?? STOREFRONT_CFG_DEFAULT.faqStyle,
    headerStyle:        theme?.header?.headerStyle ?? STOREFRONT_CFG_DEFAULT.headerStyle,
    footerStyle:        theme?.footer?.footerStyle  ?? STOREFRONT_CFG_DEFAULT.footerStyle,
    isDarkTheme:        isDarkHex(t?.bgColor ?? STOREFRONT_CFG_DEFAULT.bgColor),
  };
}

export interface StorefrontLinkSettings {
  linkType:      string;
  pageSlug?:     string;
  url?:          string;
  categoryId?:   string;
  collectionId?: string;
  productId?:    string;
  /** One appointment service (`linkType: 'bookings'`); empty = the page with every service. */
  serviceId?:    string;
  /** A document from the store's Documents library (`linkType: 'document'`). */
  documentId?:   string;
  /** Documents: open in the browser or really download. */
  documentMode?: 'view' | 'download';
  /** Open in a new tab. */
  newTab?:       boolean;
}

/** Recursive navigation item shape used by standalone Menus and inline
 *  header blocks. The backend stores up to three levels. */
export interface StorefrontNavItemSettings extends StorefrontLinkSettings {
  id?: string;
  /** The seller's no-code Style for this link (colour, size, spacing...), see storefront-themes/blockStyle.ts. */
  style?: Record<string, unknown>;
  label: string;
  /** Seller translations of the label per language (empty = source label). */
  labelTranslations?: Record<string, string | undefined> | null;
  /** Top-level only: `mega` renders the children as a full-width panel. */
  menuStyle?: 'dropdown' | 'mega';
  /** Optional mega-panel tile image. */
  imageUrl?: string | null;
  /** Small tag next to the label ("New", "Sale") and its colour (empty = the theme's accent). */
  badge?: string | null;
  badgeColor?: string | null;
  /** Show-when rules (see storefront-themes/sectionRules.ts): who sees the item and when. */
  showTo?: string | null;
  showFrom?: string | null;
  showUntil?: string | null;
  showCountries?: string | null;
  hideCountries?: string | null;
  showLanguages?: string | null;
  /** Top level, mega only: columns (0 / absent = the theme's own setting) and up to 2 promo cards beside them. */
  megaColumns?: number | null;
  /** Mega only: balanced columns (default) or A-Z letter groups. */
  megaLayout?: 'default' | 'columns' | 'az' | 'grid' | 'sidebar' | null;
  /** Mega only: fill the panel from the catalog instead of the seller's own children. */
  megaSource?: 'none' | 'collections' | 'vendors' | 'categories' | null;
  /** Mega only: panel max height in px (0 / absent = the theme's own) and a "View all" link at the end. */
  megaMaxHeight?: number | null;
  megaWidth?: number | null;
  /** Mega only: heading above the links (empty = the item's name) and the seller's own bottom link. */
  megaPromoSide?: 'auto' | 'left' | 'right' | 'top' | 'bottom' | null;
  megaHeading?: string | null;
  megaFooterLabel?: string | null;
  megaFooterLink?: StorefrontLinkSettings | null;
  megaViewAll?: boolean | null;
  /** Mega only: the panel's own look (#RRGGBB, empty = the theme's own) and corner radius in px. */
  megaPanelBg?: string | null;
  megaPanelBorder?: string | null;
  megaPanelText?: string | null;
  megaPanelRadius?: number | null;
  megaPromos?: StorefrontMegaPromo[] | null;
  children?: StorefrontNavItemSettings[];
}

/** A promo card in a mega panel: picture, title, short text and a button. */
export interface StorefrontMegaPromo {
  imageUrl?: string | null;
  title?: string | null;
  text?: string | null;
  buttonLabel?: string | null;
  /** Small tag on the card ("WHOLESALE"). */
  badge?: string | null;
  link?: StorefrontLinkSettings | null;
  /** The card's own colours (#RRGGBB; empty = the theme's own), text alignment, and "fill the panel height" (button pinned to the bottom). */
  bgColor?: string | null;
  textColor?: string | null;
  buttonBg?: string | null;
  buttonText?: string | null;
  badgeBg?: string | null;
  badgeText?: string | null;
  align?: 'left' | 'center' | null;
  fill?: boolean | null;
}

export interface ResolvedStorefrontNavItem {
  id: string;
  style?: Record<string, unknown>;
  label: string;
  link: { to?: string; href?: string; newTab?: boolean };
  menuStyle?: 'dropdown' | 'mega';
  /** Seller-set image, else the linked category/collection image, else null. */
  imageUrl?: string | null;
  /** The item's tag, when it has one. `color` null = the theme's accent. */
  badge?: { text: string; color: string | null } | null;
  /** Mega panel columns chosen for THIS item (0 / absent = the theme's own setting). */
  megaColumns?: number;
  megaLayout?: 'columns' | 'az' | 'grid' | 'sidebar';
  megaMaxHeight?: number;
  megaWidth?: number;
  megaHeading?: string;
  megaPromoSide?: 'auto' | 'left' | 'right' | 'top' | 'bottom';
  /** The seller's own bottom link; absent = the default "View all" (when megaViewAll). */
  megaFooter?: { label: string; link: { to?: string; href?: string; newTab?: boolean } } | null;
  megaViewAll?: boolean;
  /** The panel's own look; absent = the theme's own. */
  megaSkin?: { bg?: string; border?: string; text?: string; radius?: number };
  /** Mega promo cards (already resolved to real links). */
  promos?: ResolvedMegaPromo[];
  children: ResolvedStorefrontNavItem[];
}

export interface ResolvedMegaPromo {
  imageUrl: string | null;
  title: string;
  text: string;
  buttonLabel: string;
  badge: string;
  link: { to?: string; href?: string; newTab?: boolean };
  bgColor?: string;
  textColor?: string;
  buttonBg?: string;
  buttonText?: string;
  badgeBg?: string;
  badgeText?: string;
  align?: 'left' | 'center';
  fill?: boolean;
}

/** Resolves a nav_link/footer-link/CTA block's link settings into a real
 *  in-app path or external href — the one place `category`/`collection`
 *  (Phase 4) join the pre-existing `home`/`page`/`blog`/`external` types.
 *  `/category/:slugOrId` and `/collections/:slugOrId` (Phase 11) both accept
 *  a raw id as a fallback to a real slug, so routing by the block's stored
 *  `categoryId`/`collectionId` here is always valid even though a slug would
 *  render a prettier URL — matches the existing Marketplace legacy-id
 *  redirect precedent rather than requiring a second slug lookup here. */
export function resolveStorefrontLink(link: StorefrontLinkSettings): { to?: string; href?: string; newTab?: boolean } {
  if (link.linkType === 'none') return {}; // label-only menu item (no destination)
  const target = resolveLinkTarget(link);
  return link.newTab ? { ...target, newTab: true } : target;
}

function resolveLinkTarget(link: StorefrontLinkSettings): { to?: string; href?: string } {
  if (link.linkType === 'external') return { href: link.url };
  if (link.linkType === 'email' && link.url) return { href: `mailto:${link.url}` };
  if (link.linkType === 'phone' && link.url) return { href: `tel:${link.url.replace(/[^\d+]/g, '')}` };
  if (link.linkType === 'cart') return { to: `/cart` };
  if (link.linkType === 'account') return { to: `/account` };
  if (link.linkType === 'faqs') return { to: `/faqs` };
  if (link.linkType === 'bookings') return { to: link.serviceId ? `/book/${encodeURIComponent(link.serviceId)}` : `/book` };
  if (link.linkType === 'blog') return { to: `/blog` };
  if (link.linkType === 'search') return { to: `/search` };
  if (link.linkType === 'page' && link.pageSlug) return { to: `/${link.pageSlug}` };
  if (link.linkType === 'category' && link.categoryId) return { to: `/category/${link.categoryId}` };
  if (link.linkType === 'collection' && link.collectionId) return { to: `/collections/${link.collectionId}` };
  if (link.linkType === 'product' && link.productId) return { to: `/product/${link.productId}` };
  // A document from the store's library: `view` opens the PDF, `download` really downloads it.
  if (link.linkType === 'document' && link.documentId) {
    return { href: `/documents/${link.documentId}${link.documentMode === 'download' ? '/download' : '/view'}` };
  }
  return { to: `/` }; // 'home' (and any unrecognized/incomplete fallback)
}

export interface StorefrontContextValue {
  store:  PublicStoreData;
  theme:  StoreThemeData | null;
  cfg:    StorefrontCfg;
  /** Resolves a nav_link/footer-link block's link settings into a real in-app path or external href. */
  resolveLink: (link: StorefrontLinkSettings) => { to?: string; href?: string; newTab?: boolean };
  /** Editor-only selected collection used to render collection templates in
   *  the Customize preview. Public storefront pages keep using route context. */
  previewCollectionId?: string | null;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({ value, children }: { value: StorefrontContextValue; children: ReactNode }) {
  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

/** Like useStorefront() but returns null outside a StorefrontProvider (theme-editor demo previews). */
export function useStorefrontOptional(): StorefrontContextValue | null {
  return useContext(StorefrontContext);
}

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used within a StorefrontProvider (StorefrontLayout)');
  return ctx;
}
