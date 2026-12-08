// THEME 08 - "Service" (any service business: cleaning, coaching, agency, clinic, salon...)
// Colours and sizes below were read from the exported design frames (see docs/svc-theme-tokens.md for the method and margin of
// error). Merchant overrides go through `applyMerchantThemeOverrides`, the only writer of the singleton. Until every route is
// native it also feeds the base settings engine (`baseTheme`, theme.base.ts), which the shared section renderers read.
import { applyMerchantThemeOverrides as applyBase, baseTheme, mixHex, relativeLuminance, type BaseMerchantColors } from './theme.base';

/** Shape system: one choice sets the corners of buttons, form fields, cards, images and badges together. */
export const SVC_SHAPES = {
  /** The default: pill buttons, softly rounded fields, cards and photos. */
  svc: { button: '9999px', field: '12px', card: '24px', image: '20px', badge: '9999px', maison: { button: 'full', input: 'medium', card: 'large', image: 'large', section: 'large' } },
  pill: { button: '9999px', field: '22px', card: '14px', image: '14px', badge: '9999px', maison: { button: 'full', input: 'large', card: 'medium', image: 'medium', section: 'large' } },
  rounded: { button: '12px', field: '12px', card: '16px', image: '16px', badge: '8px', maison: { button: 'medium', input: 'medium', card: 'large', image: 'large', section: 'medium' } },
  square: { button: '0px', field: '0px', card: '0px', image: '0px', badge: '0px', maison: { button: 'none', input: 'none', card: 'none', image: 'none', section: 'none' } },
  /** "Brand Kit": corners come from the seller's Brand Kit radii (the values below are only the fallback). */
  brand: { button: '9999px', field: '4px', card: '4px', image: '4px', badge: '4px', maison: { button: 'full', input: 'small', card: 'none', image: 'none', section: 'none' } },
} as const;
export type SvcShapeId = keyof typeof SVC_SHAPES;

/** Container widths (the design's content column is about 1400px wide on a 1920px frame). */
const SVC_WIDTH = { narrow: '1120px', standard: '1400px', wide: '1680px' } as const;
/** Button heights: the design's primary button is about 50px tall. */
const BUTTON_HEIGHT = { sm: '42px', md: '50px', lg: '56px' } as const;

const STATIC_DEFAULTS = {
  id: 'theme-08-service',
  name: 'Service',
  fonts: { display: `'Sora', system-ui, sans-serif`, body: `'Plus Jakarta Sans', system-ui, sans-serif` },
  colors: {
    bg: '#FBFAF6',
    bgAlt: '#F2F0E8',
    ink: '#0B1B3A',
    inkMuted: '#566480',
    border: '#E5E1D5',
    /** Form field outline (a step darker than the layout rules, as in the design). */
    borderStrong: '#CFC9B8',
    accent: '#0B7A5A',
    accentInk: '#FFFFFF',
    /** Selected / active states (chosen option, step badge, count badge). Follows the accent unless the seller sets one. */
    selected: '#0B7A5A',
    selectedInk: '#FFFFFF',
    /** Near-black blocks (top bar, footer, dark feature bands). */
    dark: '#0B1B3A',
    darkInk: '#FFFFFF',
    /** The signature mint-lime highlight: the header Book button, hero chips, badges. Always paired with the dark ink. */
    highlight: '#C6F36B',
    highlightInk: '#0B1B3A',
    star: '#E9A426',
    starOff: '#C4C4C4',
    success: '#78A962',
    danger: '#DC2626',
    /** Low-stock, pre-order and other "heads up" text. */
    warning: '#B45309',
    price: '#0B1B3A',
  },
  layout: { maxWidth: SVC_WIDTH.standard as string, containerPadX: 'clamp(16px, 4vw, 40px)', sectionPadY: 'clamp(32px, 5vw, 64px)' },
  shape: 'svc' as SvcShapeId,
  buttonRadiusPx: '9999px',
  buttonHeightPx: BUTTON_HEIGHT.md as string,
  cardRadiusPx: '24px',
  fieldRadiusPx: '12px',
  imageRadiusPx: '20px',
  badgeRadiusPx: '9999px',
  /** Bigger corner levels for panels (lg), tiles (md) and chips/slots (sm); follow the shape, or the Brand Kit's card corner. */
  radiusLg: '28px',
  radiusMd: '20px',
  radiusSm: '16px',
  /** `custom.svc*` seller settings. */
  topBar: true,
  stickyHeader: true,
  /** The mint-lime "Book now" pill in the header (hidden by the seller if they only sell products). */
  bookButton: true,
  /** Where the header Book now button sits: with the menu, at the right next to the icons, or 'auto' (right when the seller set their own header layout). */
  bookPosition: 'auto' as 'auto' | 'menu' | 'right',
  /** Headline of the call-to-action row at the top of the footer card (empty = row hidden). */
  footerCta: 'Ready when you are?',
  productCardStyle: 'flat' as 'flat' | 'outlined' | 'shadow',
  showCardRating: true,
  megaFeatured: true,
  /** Mega menu: first-level links on the left (sub-links appear on hover), or every group as its own column. */
  megaStyle: 'sidebar' as 'sidebar' | 'columns',
  /** Columns per row in the mega menu's column layout: 0 = one per group (up to 6). */
  megaColumns: 0 as 0 | 3 | 4 | 5,
  /** Header layout: standard (logo + menu + icons), compact, centered (logo in the middle, menu below), search-first (wide search bar). */
  header: 'standard' as 'standard' | 'compact' | 'centered' | 'search-first',
  /** Seller-typed top bar texts (opening hours, showroom line). Empty = not shown. */
  topBarHours: '',
  topBarShowroom: '',
  footerTone: 'dark' as 'dark' | 'light',
  /** Footer columns on large screens: 0 = as many as fit, or a fixed 2 to 4. */
  footerColumns: 0 as 0 | 2 | 3 | 4,
  /** Product description sections: a tab bar, or stacked open/close sections. */
  productTabs: 'tabs' as 'tabs' | 'accordion',
  /** "You may also like" in the mini cart (the store's best sellers that are not in the cart yet). */
  cartUpsell: true,
  /** Listing filters: a sidebar on large screens, or only the slide-in panel. */
  filterLayout: 'sidebar' as 'sidebar' | 'drawer',
  /** Product page thumbnails: below the photo or in a column beside it. */
  gallery: 'bottom' as 'bottom' | 'left',
  /** Checkout order summary: right of the steps (default) or left. */
  checkoutSummary: 'right' as 'right' | 'left',
  /** Client-side compare (up to 4 products, stored in the browser). */
  compare: true,
  /** Listing sizes and the way shoppers move on (seller settings under Pagination). */
  pagination: { productsPerPage: 12, mode: 'pages' as 'pages' | 'more' | 'infinite', postsPerPage: 9, reviewsPerPage: 5 },
  /** Quick view pop-up on product cards (seller setting). */
  quickView: true,
  quickViewSize: 'standard' as 'compact' | 'standard' | 'large',
};

export const svcTheme: typeof STATIC_DEFAULTS = structuredClone(STATIC_DEFAULTS);
export type SvcTheme = typeof svcTheme;
export type SvcColors = typeof STATIC_DEFAULTS.colors;
export const SVC_STATIC_DEFAULTS = STATIC_DEFAULTS;

/** What a freshly installed Svc store starts with (also the values a seller sees as "default" in Theme Settings). */
export const SVC_INSTALL_DEFAULTS = {
  primaryColor: STATIC_DEFAULTS.colors.accent,
  bgColor: STATIC_DEFAULTS.colors.bg,
  textColor: STATIC_DEFAULTS.colors.ink,
  font: 'Plus Jakarta Sans',
  buttonStyle: 'solid' as const,
  buttonRadius: 'full' as const,
};

export type SvcMerchantColors = BaseMerchantColors;

const HEX6 = /^#[0-9a-f]{6}$/i;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback);
/** The seller's own shape choice wins. With none, corner sizes saved by the Brand Kit (any that differ from the Service defaults) switch the theme to "brand", so the kit always takes effect. */
const shapeOf = (c: SvcMerchantColors | null | undefined): SvcShapeId => {
  const chosen = c?.themeSettings?.svcShape;
  if (typeof chosen === 'string' && chosen in SVC_SHAPES) return chosen as SvcShapeId;
  const base = SVC_SHAPES.svc.maison;
  const kit = c as unknown as Record<string, unknown> | null | undefined;
  const set = (k: keyof typeof base, key: string) => typeof kit?.[key] === 'string' && kit[key] !== '' && kit[key] !== base[k];
  return set('button', 'buttonRadius') || set('input', 'inputRadius') || set('card', 'productCardRadius') || set('image', 'imageRadius') || set('section', 'sectionRadius') ? 'brand' : 'svc';
};

/** Unset merchant values fall back to the Svc look (not Maison's), so the Maison pages Svc still reuses match. */
function withSvcDefaults(c: SvcMerchantColors | null | undefined): SvcMerchantColors {
  const d = STATIC_DEFAULTS;
  const shape = SVC_SHAPES[shapeOf(c)].maison;
  return {
    ...c,
    bgColor: c?.bgColor || d.colors.bg,
    textColor: c?.textColor || d.colors.ink,
    primaryColor: c?.primaryColor || d.colors.accent,
    font: c?.font || 'Plus Jakarta Sans',
    headingFont: c?.headingFont || 'Sora',
    mutedColor: c?.mutedColor || d.colors.inkMuted,
    borderColor: c?.borderColor || d.colors.border,
    starColor: c?.starColor || d.colors.star,
    successColor: c?.successColor || d.colors.success,
    ...(shapeOf(c) === 'brand' ? {} : {
      buttonRadius: shape.button,
      productCardRadius: shape.card,
      imageRadius: shape.image,
      sectionRadius: shape.section,
      inputRadius: shape.input,
    }),
    cardRating: c?.cardRating || 'show',
    cardTag: c?.cardTag || 'hide',
    headingWeight: c?.headingWeight || 'semibold',
    cardStyle: c?.cardStyle || 'flat',
    cardHover: c?.cardHover ?? (c?.themeSettings?.svcCardStyle === 'shadow' ? 'shadow' : 'none'),
  };
}

/** The one place the Svc singleton (and, for reused routes, Maison's) is written. `null` resets to the Svc defaults. */
export function applyMerchantThemeOverrides(c: SvcMerchantColors | null | undefined): void {
  const merged = withSvcDefaults(c);
  applyBase(merged);
  const d = STATIC_DEFAULTS;
  const m = baseTheme.colors;
  // Panels and rules follow the Svc palette unless the seller changed the base colours; derived values stay otherwise.
  const customBg = !!c?.bgColor && c.bgColor.toLowerCase() !== d.colors.bg.toLowerCase();
  if (!customBg) m.bgAlt = d.colors.bgAlt;
  const widthKey = oneOf(c?.containerWidth, ['narrow', 'standard', 'wide'] as const, 'standard');
  baseTheme.layout.maxWidth = SVC_WIDTH[widthKey];
  const colors = svcTheme.colors;
  colors.bg = m.bg;
  colors.ink = m.ink;
  colors.accent = m.accent;
  colors.accentInk = m.accentInk;
  colors.selected = m.selected;
  colors.selectedInk = m.selectedInk;
  colors.bgAlt = m.bgAlt;
  colors.inkMuted = m.inkMuted;
  colors.border = m.border;
  colors.danger = m.danger;
  colors.success = m.success;
  colors.star = m.star;
  colors.price = m.price;
  colors.starOff = d.colors.starOff;
  colors.borderStrong = relativeLuminance(m.bg) < 0.5 ? mixHex(m.bg, 'white', 0.3) : customBg ? mixHex(m.bg, 'black', 0.35) : d.colors.borderStrong;
  const ts = c?.themeSettings;
  const pick = (v: unknown, fallback: string) => (typeof v === 'string' && HEX6.test(v) ? v : fallback);
  colors.dark = pick(ts?.svcDarkColor, d.colors.dark);
  colors.darkInk = '#FFFFFF';
  colors.highlight = pick(ts?.svcHighlight, d.colors.highlight);
  colors.highlightInk = relativeLuminance(colors.highlight) > 0.45 ? '#0B1B3A' : '#FFFFFF';
  colors.warning = pick(ts?.svcWarning, d.colors.warning);
  svcTheme.fonts.body = baseTheme.fonts.body;
  svcTheme.fonts.display = baseTheme.fonts.display;
  svcTheme.shape = shapeOf(c);
  const shape = SVC_SHAPES[svcTheme.shape];
  svcTheme.buttonRadiusPx = shape.button;
  svcTheme.cardRadiusPx = shape.card;
  svcTheme.fieldRadiusPx = shape.field;
  svcTheme.imageRadiusPx = shape.image;
  svcTheme.badgeRadiusPx = shape.badge;
  if (svcTheme.shape === 'brand') {
    svcTheme.buttonRadiusPx = baseTheme.buttonRadiusPx;
    svcTheme.cardRadiusPx = baseTheme.productCardRadiusPx;
    svcTheme.fieldRadiusPx = baseTheme.inputRadiusPx;
    svcTheme.imageRadiusPx = baseTheme.imageRadiusPx;
    svcTheme.badgeRadiusPx = baseTheme.buttonRadiusPx;
  }
  {
    const levels: Record<string, [string, string, string]> = { svc: ['28px', '20px', '16px'], pill: ['26px', '18px', '14px'], rounded: ['20px', '16px', '12px'], square: ['0px', '0px', '0px'] };
    const [lg, md, sm] = levels[svcTheme.shape] ?? (() => { const px = parseFloat(svcTheme.cardRadiusPx) || 0; return [`${Math.min(32, Math.round(px * 1.75))}px`, `${Math.min(24, Math.round(px * 1.25))}px`, `${Math.round(px)}px`] as [string, string, string]; })();
    svcTheme.radiusLg = lg; svcTheme.radiusMd = md; svcTheme.radiusSm = sm;
  }
  svcTheme.buttonHeightPx = BUTTON_HEIGHT[c?.buttonSize ?? 'md'] ?? BUTTON_HEIGHT.md;
  svcTheme.layout.maxWidth = SVC_WIDTH[widthKey];
  svcTheme.layout.containerPadX = baseTheme.layout.containerPadX;
  svcTheme.layout.sectionPadY = baseTheme.layout.sectionPadY;
  svcTheme.topBar = ts?.svcTopBar !== 'hide';
  svcTheme.stickyHeader = ts?.svcStickyHeader !== 'off';
  svcTheme.bookButton = ts?.svcBookButton !== 'hide';
  svcTheme.bookPosition = ts?.svcBookPosition === 'menu' || ts?.svcBookPosition === 'right' ? ts.svcBookPosition : 'auto';
  svcTheme.footerCta = typeof ts?.svcFooterCta === 'string' ? ts.svcFooterCta.trim().slice(0, 80) : 'Ready when you are?';
  svcTheme.productCardStyle = oneOf(ts?.svcCardStyle, ['flat', 'outlined', 'shadow'] as const, 'flat');
  svcTheme.showCardRating = baseTheme.cardRating;
  svcTheme.megaColumns = ({ '3': 3, '4': 4, '5': 5 } as Record<string, 3 | 4 | 5>)[String(ts?.svcMegaColumns)] ?? 0;
  svcTheme.megaStyle = oneOf(ts?.svcMegaStyle, ['sidebar', 'columns'] as const, 'sidebar');
  svcTheme.megaFeatured = ts?.svcMegaFeatured !== 'hide';
  svcTheme.header = oneOf(ts?.svcHeader, ['standard', 'compact', 'centered', 'search-first'] as const, 'standard');
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
  svcTheme.topBarHours = text(ts?.svcTopHours);
  svcTheme.topBarShowroom = text(ts?.svcTopShowroom);
  svcTheme.footerTone = oneOf(ts?.svcFooterTone, ['dark', 'light'] as const, 'dark');
  svcTheme.cartUpsell = ts?.svcCartUpsell !== 'hide';
  svcTheme.productTabs = oneOf(ts?.svcProductTabs, ['tabs', 'accordion'] as const, 'tabs');
  svcTheme.footerColumns = ({ '2': 2, '3': 3, '4': 4 } as Record<string, 2 | 3 | 4>)[String(ts?.svcFooterColumns)] ?? 0;
  svcTheme.filterLayout = oneOf(ts?.svcFilterLayout, ['sidebar', 'drawer'] as const, 'sidebar');
  svcTheme.gallery = oneOf(ts?.svcGallery, ['bottom', 'left'] as const, 'bottom');
  svcTheme.checkoutSummary = oneOf(ts?.svcCheckoutSummary, ['right', 'left'] as const, 'right');
  svcTheme.compare = ts?.svcCompare === 'show';
  svcTheme.pagination = { ...baseTheme.pagination };
  svcTheme.quickView = baseTheme.quickView;
  svcTheme.quickViewSize = baseTheme.quickViewSize;
}

/** Same readable-label rule as Maison, for fills the seller can recolour. */
export { mixHex, relativeLuminance } from './theme.base';
