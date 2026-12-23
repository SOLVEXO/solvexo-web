// THEME 07 - "Gravity" (Fashion theme, a faithful rebuild of the Shopify theme Gravity by Theme Studio)
// Sharp corners everywhere, Figtree type, charcoal #252525 chrome, a floating pill header that grows to a full-width
// sticky bar on scroll, glass product-card panels, outline marquee text and big editorial sections.
// Measured values live in gravity-reference/DESIGN_SYSTEM.md and gravity-reference/study/.

import { readProductsPerPage } from '../themeManifest';
import { setVendorPrefix } from '../core/VendorLink';
import { readableOn } from '../core/readableColor';
import { applyGravitySettings } from './gravitySettings';
import { applyMerchantThemeOverrides as applyBase, baseTheme,  relativeLuminance, type BaseMerchantColors } from './theme.base';

export const GRAVITY_SHAPES = {
  gravity: { button: '0px', field: '0px', card: '0px', image: '0px', badge: '0px' },
  pill: { button: '9999px', field: '9999px', card: '24px', image: '20px', badge: '9999px' },
  rounded: { button: '12px', field: '10px', card: '12px', image: '12px', badge: '6px' },
  square: { button: '0px', field: '0px', card: '0px', image: '0px', badge: '0px' },
} as const;

export type GravityShapeId = keyof typeof GRAVITY_SHAPES;

const BUTTON_HEIGHT = { sm: '38px', md: '46px', lg: '54px' } as const;

const STATIC_DEFAULTS = {
  id: 'theme-07-gravity',
  name: 'Gravity',
  fonts: { display: `'Figtree', system-ui, sans-serif`, body: `'Figtree', system-ui, sans-serif` },
  // Colour tokens measured on the Gravity demo (:root): heading #252525, text #000, border #E6E6E6, input bg #F5F5F5,
  // primary button #252525, secondary button #E10600, highlight #F87239, footer wrapper #282828.
  colors: {
    bg: '#FFFFFF',
    bgAlt: '#F5F5F5',
    ink: '#252525',
    inkMuted: '#6B6B6B',
    border: '#E6E6E6',
    borderStrong: '#C9C9C9',
    accent: '#252525',
    banner: '#252525',
    footer: '#282828',
    accentInk: '#FFFFFF',
    accentGradient: 'linear-gradient(135deg, #252525 0%, #252525 100%)',
    footerBg: '#282828',
    footerInk: '#FFFFFF',
    cardBg: '#FFFFFF',
    tagBg: '#F5F5F5',
    tagInk: '#252525',
    selected: '#252525',
    selectedInk: '#FFFFFF',
    dark: '#252525',
    darkInk: '#FFFFFF',
    star: '#F59E0B',
    starOff: '#E6E6E6',
    success: '#252525',
    danger: '#E10600',
    warning: '#D4A017',
    price: '#252525',
  },
  layout: {
    maxWidth: '1720px',
    containerPadX: '50px',
    sectionPadY: 'clamp(40px, 5vw, 80px)',
  },
  shape: 'gravity' as GravityShapeId,
  buttonRadiusPx: '0px',
  buttonHeightPx: BUTTON_HEIGHT.md as string,
  cardRadiusPx: '0px',
  fieldRadiusPx: '0px',
  imageRadiusPx: '0px',
  badgeRadiusPx: '0px',
  // Custom seller settings
  topBar: true,
  stickyHeader: true,
  curvedFooterRadiusPx: '0px',
  showDatasheetButton: false,
  showCharacteristicsTable: true,
  footerVideo: '',
  reveal: true,
  preloader: { mode: 'once' as 'once' | 'always' | 'hide', bg: '#252525', logo: '', video: '', tone: 'light' as 'light' | 'original', style: 'fade' as 'fade' | 'bar' | 'pulse', seconds: 1.2 },
  /** The banner every inner page starts with (theme settings `custom.pageBanner*`). */
  pageBanner: { image: '', overlay: 20, height: 'adapt', heightMobile: 'one_third' },
  /** Where the name and price sit on cards in collection lists: under the photo (like the demo) or over it on a frosted panel. */
  cardInfo: 'below' as 'below' | 'over',
  checkoutSummary: 'right' as 'right' | 'left',
  cartUpsell: true,
  /** Products per page on collection/category/search; seller settings `custom.productsPerPage` / `custom.productShowAll`. */
  pagination: { productsPerPage: 12, mode: 'pages' as 'pages' | 'more' | 'infinite' },
};

/** Blend two #rrggbb colours: weight = share of the first. */
function mixHex(a: string, b: string, weight: number): string {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a);
  const [r2, g2, b2] = p(b);
  const m = (x: number, y: number) => Math.round(x * weight + y * (1 - weight)).toString(16).padStart(2, '0');
  return `#${m(r1, r2)}${m(g1, g2)}${m(b1, b2)}`;
}

export const gravityTheme = { ...STATIC_DEFAULTS };
/** Colours before any store customisation: reset on every apply so one store's colours never leak into the next store opened in the same tab. */
const DEFAULT_COLORS = { ...STATIC_DEFAULTS.colors };

export type GravityColors = typeof gravityTheme.colors;

export function applyMerchantThemeOverrides(colors: BaseMerchantColors | null | undefined): void {
  applyBase(colors);
  gravityTheme.buttonRadiusPx = baseTheme.buttonRadiusPx;
  gravityTheme.cardRadiusPx = baseTheme.productCardRadiusPx;
  gravityTheme.imageRadiusPx = baseTheme.imageRadiusPx;
  // One page line for the whole theme: the sections that read `baseTheme.layout` and the ones that read `gravityTheme.layout` must never differ.
  gravityTheme.layout.maxWidth = baseTheme.layout.maxWidth;
  gravityTheme.layout.containerPadX = baseTheme.layout.containerPadX;
  gravityTheme.layout.sectionPadY = baseTheme.layout.sectionPadY;
  Object.assign(gravityTheme.colors, DEFAULT_COLORS);
  const ts = (colors as { themeSettings?: Record<string, unknown> } | null | undefined)?.themeSettings;
  const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
  gravityTheme.colors.banner = hex(ts?.bannerColor) ?? DEFAULT_COLORS.banner;
  gravityTheme.colors.footer = hex(ts?.footerColor) ?? DEFAULT_COLORS.footer;
  const pick = <T extends string>(v: unknown, all: readonly T[], d: T): T => (typeof v === 'string' && (all as readonly string[]).includes(v) ? (v as T) : d);
  gravityTheme.reveal = ts?.reveal !== 'off';
  gravityTheme.cardInfo = pick(ts?.cardInfo, ['below', 'over'] as const, 'below');
  const bannerOverlay = Number(ts?.pageBannerOverlay);
  gravityTheme.pageBanner = {
    image: typeof ts?.pageBannerImage === 'string' && /^https:\/\//.test(ts.pageBannerImage.trim()) ? ts.pageBannerImage.trim() : '',
    overlay: Number.isFinite(bannerOverlay) && ts?.pageBannerOverlay !== '' && ts?.pageBannerOverlay != null ? Math.min(100, Math.max(0, bannerOverlay)) : 20,
    height: pick(ts?.pageBannerHeight, ['adapt', 'one_third', 'half', 'two_third', 'full'] as const, 'adapt'),
    heightMobile: pick(ts?.pageBannerHeightMobile, ['one_third', 'adapt', 'half', 'two_third', 'full'] as const, 'one_third'),
  };
  const secs = Number(ts?.preloaderSeconds);
  gravityTheme.footerVideo = typeof ts?.footerVideo === 'string' && /^https:\/\//.test(ts.footerVideo.trim()) ? ts.footerVideo.trim() : '';
  gravityTheme.preloader = {
    mode: pick(ts?.preloader, ['once', 'always', 'hide'] as const, 'once'),
    bg: hex(ts?.preloaderBg) ?? '#252525',
    video: typeof ts?.preloaderVideo === 'string' && /^https:\/\//.test(ts.preloaderVideo.trim()) ? ts.preloaderVideo.trim() : '',
    logo: typeof ts?.preloaderLogo === 'string' && /^https:\/\//.test(ts.preloaderLogo.trim()) ? ts.preloaderLogo.trim() : '',
    tone: pick(ts?.preloaderTone, ['light', 'original'] as const, 'light'),
    style: pick(ts?.preloaderStyle, ['fade', 'bar', 'pulse'] as const, 'fade'),
    seconds: Number.isFinite(secs) && secs >= 0.5 && secs <= 6 ? secs : 1.5,
  };
  const themeSettings = (colors as { themeSettings?: Record<string, unknown> } | null | undefined)?.themeSettings;
  gravityTheme.pagination.productsPerPage = readProductsPerPage(themeSettings).pageSize;
  gravityTheme.pagination.mode = baseTheme.pagination.mode;
  setVendorPrefix(themeSettings?.vendorPrefix);
  applyGravitySettings(themeSettings);
  gravityTheme.fonts.body = baseTheme.fonts.body;
  gravityTheme.fonts.display = baseTheme.fonts.display;

  if (colors?.primaryColor) {
    gravityTheme.colors.accent = colors.primaryColor;
    const lum = relativeLuminance(colors.primaryColor);
    gravityTheme.colors.accentInk = lum > 0.55 ? '#0A0A0A' : '#FFFFFF';
  }
  if (colors?.bgColor) {
    gravityTheme.colors.bg = colors.bgColor;
    gravityTheme.colors.bgAlt = mixHex(colors.bgColor, '#000000', 0.96);
  }
  if (colors?.textColor) {
    gravityTheme.colors.ink = colors.textColor;
    gravityTheme.colors.inkMuted = readableOn(mixHex(colors.textColor, gravityTheme.colors.bg, 0.6), [gravityTheme.colors.bg, gravityTheme.colors.bgAlt]);
  }
  if (colors?.mutedColor) gravityTheme.colors.inkMuted = colors.mutedColor;
  if (colors?.saleColor) gravityTheme.colors.danger = colors.saleColor;
  if (colors?.borderColor) {
    gravityTheme.colors.border = colors.borderColor;
    gravityTheme.colors.borderStrong = mixHex(colors.borderColor, '#000000', 0.85);
  }
}
