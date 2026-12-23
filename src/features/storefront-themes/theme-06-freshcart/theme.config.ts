// THEME 06 - "Freshcart" (Grocery & Supermarket Theme)
// A bright, clean grocery storefront: white surfaces, fresh green accents, a big rotating hero
// slider with side banners, a horizontal category strip, and product cards with a category label,
// price + strike-through discount, a yellow star rating, a wishlist heart and a hover add-to-cart button.

import { readProductsPerPage } from '../themeManifest';
import { setVendorPrefix } from '../core/VendorLink';
import { readableOn } from '../core/readableColor';
import { applyMerchantThemeOverrides as applyBase, baseTheme,  relativeLuminance, type BaseMerchantColors } from './theme.base';

export const FRESHCART_SHAPES = {
  freshcart: { button: '14px', field: '10px', card: '18px', image: '14px', badge: '9999px' },
  pill: { button: '9999px', field: '9999px', card: '24px', image: '20px', badge: '9999px' },
  rounded: { button: '12px', field: '10px', card: '12px', image: '12px', badge: '6px' },
  square: { button: '0px', field: '0px', card: '0px', image: '0px', badge: '0px' },
} as const;

export type FreshcartShapeId = keyof typeof FRESHCART_SHAPES;

const FRESHCART_WIDTH = { narrow: '1140px', standard: '1320px', wide: '1600px' } as const;
const BUTTON_HEIGHT = { sm: '38px', md: '46px', lg: '54px' } as const;

const STATIC_DEFAULTS = {
  id: 'theme-06-freshcart',
  name: 'Freshcart',
  fonts: { display: `'Poppins', system-ui, sans-serif`, body: `'Poppins', system-ui, sans-serif` },
  colors: {
    bg: '#FFFFFF',
    bgAlt: '#F6F8F7',
    ink: '#1F2937',
    inkMuted: '#6B7280',
    border: '#E5E7EB',
    borderStrong: '#D1D5DB',
    accent: '#16A34A',
    banner: '#15803D',
    footer: '#14532D',
    accentInk: '#FFFFFF',
    accentGradient: 'linear-gradient(135deg, #22C55E 0%, #16A34A 55%, #15803D 100%)',
    footerBg: 'linear-gradient(180deg, #166534 0%, #14532D 100%)',
    footerInk: '#FFFFFF',
    cardBg: '#FFFFFF',
    tagBg: '#DCFCE7',
    tagInk: '#166534',
    selected: '#16A34A',
    selectedInk: '#FFFFFF',
    dark: '#14532D',
    darkInk: '#FFFFFF',
    star: '#F59E0B',
    starOff: '#E5E7EB',
    success: '#16A34A',
    danger: '#DC2626',
    warning: '#D97706',
    price: '#1F2937',
  },
  layout: {
    maxWidth: FRESHCART_WIDTH.standard as string,
    containerPadX: 'clamp(16px, 4vw, 48px)',
    sectionPadY: 'clamp(36px, 5vw, 72px)',
  },
  shape: 'freshcart' as FreshcartShapeId,
  buttonRadiusPx: '14px',
  buttonHeightPx: BUTTON_HEIGHT.md as string,
  cardRadiusPx: '18px',
  fieldRadiusPx: '10px',
  imageRadiusPx: '14px',
  badgeRadiusPx: '9999px',
  // Custom seller settings
  topBar: true,
  stickyHeader: true,
  curvedFooterRadiusPx: '0px',
  showDatasheetButton: false,
  showCharacteristicsTable: true,
  footerVideo: '',
  reveal: true,
  preloader: { mode: 'once' as 'once' | 'always' | 'hide', bg: '#16A34A', logo: '', video: '', tone: 'light' as 'light' | 'original', style: 'fade' as 'fade' | 'bar' | 'pulse', seconds: 1.2 },
  checkoutSummary: 'right' as 'right' | 'left',
  cartUpsell: true,
  /** Products per page on collection/category/search; seller settings `custom.productsPerPage` / `custom.productShowAll`. */
  pagination: { productsPerPage: 12 },
};

/** Blend two #rrggbb colours: weight = share of the first. */
function mixHex(a: string, b: string, weight: number): string {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a);
  const [r2, g2, b2] = p(b);
  const m = (x: number, y: number) => Math.round(x * weight + y * (1 - weight)).toString(16).padStart(2, '0');
  return `#${m(r1, r2)}${m(g1, g2)}${m(b1, b2)}`;
}

export const freshcartTheme = { ...STATIC_DEFAULTS };
/** Colours before any store customisation: reset on every apply so one store's colours never leak into the next store opened in the same tab. */
const DEFAULT_COLORS = { ...STATIC_DEFAULTS.colors };

export type FreshcartColors = typeof freshcartTheme.colors;

export function applyMerchantThemeOverrides(colors: BaseMerchantColors | null | undefined): void {
  applyBase(colors);
  freshcartTheme.buttonRadiusPx = baseTheme.buttonRadiusPx;
  freshcartTheme.cardRadiusPx = baseTheme.productCardRadiusPx;
  freshcartTheme.imageRadiusPx = baseTheme.imageRadiusPx;
  // One page line for the whole theme: the sections that read `baseTheme.layout` and the ones that read `freshcartTheme.layout` must never differ.
  freshcartTheme.layout.maxWidth = baseTheme.layout.maxWidth;
  freshcartTheme.layout.containerPadX = baseTheme.layout.containerPadX;
  freshcartTheme.layout.sectionPadY = baseTheme.layout.sectionPadY;
  Object.assign(freshcartTheme.colors, DEFAULT_COLORS);
  const ts = (colors as { themeSettings?: Record<string, unknown> } | null | undefined)?.themeSettings;
  const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
  freshcartTheme.colors.banner = hex(ts?.bannerColor) ?? DEFAULT_COLORS.banner;
  freshcartTheme.colors.footer = hex(ts?.footerColor) ?? DEFAULT_COLORS.footer;
  const pick = <T extends string>(v: unknown, all: readonly T[], d: T): T => (typeof v === 'string' && (all as readonly string[]).includes(v) ? (v as T) : d);
  freshcartTheme.reveal = ts?.reveal !== 'off';
  const secs = Number(ts?.preloaderSeconds);
  freshcartTheme.footerVideo = typeof ts?.footerVideo === 'string' && /^https:\/\//.test(ts.footerVideo.trim()) ? ts.footerVideo.trim() : '';
  freshcartTheme.preloader = {
    mode: pick(ts?.preloader, ['once', 'always', 'hide'] as const, 'once'),
    bg: hex(ts?.preloaderBg) ?? '#16A34A',
    video: typeof ts?.preloaderVideo === 'string' && /^https:\/\//.test(ts.preloaderVideo.trim()) ? ts.preloaderVideo.trim() : '',
    logo: typeof ts?.preloaderLogo === 'string' && /^https:\/\//.test(ts.preloaderLogo.trim()) ? ts.preloaderLogo.trim() : '',
    tone: pick(ts?.preloaderTone, ['light', 'original'] as const, 'light'),
    style: pick(ts?.preloaderStyle, ['fade', 'bar', 'pulse'] as const, 'fade'),
    seconds: Number.isFinite(secs) && secs >= 0.5 && secs <= 6 ? secs : 1.5,
  };
  const themeSettings = (colors as { themeSettings?: Record<string, unknown> } | null | undefined)?.themeSettings;
  freshcartTheme.pagination.productsPerPage = readProductsPerPage(themeSettings).pageSize;
  setVendorPrefix(themeSettings?.vendorPrefix);
  freshcartTheme.fonts.body = baseTheme.fonts.body;
  freshcartTheme.fonts.display = baseTheme.fonts.display;

  if (colors?.primaryColor) {
    freshcartTheme.colors.accent = colors.primaryColor;
    const lum = relativeLuminance(colors.primaryColor);
    freshcartTheme.colors.accentInk = lum > 0.55 ? '#0A0A0A' : '#FFFFFF';
    // Follow the brand colour in every place the theme used its default green (gradients, footer, tags, selected states).
    const p = colors.primaryColor;
    const deep = mixHex(p, '#000000', 0.78);
    const deeper = mixHex(p, '#000000', 0.58);
    freshcartTheme.colors.banner = deep;
    freshcartTheme.colors.selected = p;
    freshcartTheme.colors.accentGradient = `linear-gradient(135deg, ${mixHex(p, '#FFFFFF', 0.82)} 0%, ${p} 55%, ${deep} 100%)`;
    freshcartTheme.colors.footer = deeper;
    freshcartTheme.colors.footerBg = `linear-gradient(180deg, ${deep} 0%, ${deeper} 100%)`;
    freshcartTheme.colors.dark = deeper;
    freshcartTheme.colors.tagBg = mixHex(p, '#FFFFFF', 0.12);
    freshcartTheme.colors.tagInk = deeper;
  }
  if (colors?.bgColor) {
    freshcartTheme.colors.bg = colors.bgColor;
    freshcartTheme.colors.bgAlt = mixHex(colors.bgColor, '#000000', 0.96);
  }
  if (colors?.textColor) {
    freshcartTheme.colors.ink = colors.textColor;
    freshcartTheme.colors.inkMuted = readableOn(mixHex(colors.textColor, freshcartTheme.colors.bg, 0.6), [freshcartTheme.colors.bg, freshcartTheme.colors.bgAlt]);
  }
  if (colors?.mutedColor) freshcartTheme.colors.inkMuted = colors.mutedColor;
  if (colors?.saleColor) freshcartTheme.colors.danger = colors.saleColor;
  if (colors?.borderColor) {
    freshcartTheme.colors.border = colors.borderColor;
    freshcartTheme.colors.borderStrong = mixHex(colors.borderColor, '#000000', 0.85);
  }
}
