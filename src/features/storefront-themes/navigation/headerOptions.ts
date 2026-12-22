import type { CSSProperties } from 'react';
import { textCaseOf } from '../textCase';
import type { StorefrontHeader, StorefrontFooter } from '@/api/services/storeTheme';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import type { ChromeItem } from '@/features/storefront/chrome/chromeTypes';
import type { TopStripData } from '@/features/storefront/chrome/ChromeTopStrip';

/**
 * The retailer-controlled header settings, with every missing value read as "today's look" — a store saved
 * before these settings existed (or a public payload that omits them) renders exactly as it always did.
 */
export type LogoTone = 'original' | 'dark' | 'light';
const tone = (v: unknown): LogoTone => (v === 'dark' || v === 'light' ? v : 'original');

export interface HeaderOptions {
  logoWidth: number | null;
  mobileLogoWidth: number | null;
  sticky: boolean;
  showSearch: boolean;
  showAccount: boolean;
  showWishlist: boolean;
  showShopMenu: boolean;
  shopLabel: string;
  includePagesInNav: boolean;
  showDefaultBlogLink: boolean;
  blogLabel: string;
  headerStyle: 'standard' | 'centered' | 'split' | 'inline';
  navAlignment: 'left' | 'center' | 'right';
  /** Where the logo sits and whether the menu shares its row or gets its own row below. */
  logoPosition: 'left' | 'center' | 'right';
  menuPosition: 'beside' | 'below';
  bgColor: string | null;
  textColor: string | null;
  /** Optional separate logo while the header is see-through over the banner, and how each state recolours the logo. */
  transparentLogoUrl: string | null;
  logoTone: LogoTone;
  transparentLogoTone: LogoTone;
  /** px added to the theme's own header padding (compact < 0). */
  paddingDelta: number;
  showDivider: boolean;
  stickyMode: 'off' | 'always' | 'scroll-up';
  transparentOnHome: boolean;
  /** Transparent over the banner on every page (not only the home page). */
  transparentOnAllPages: boolean;
  transparentTextColor: string;
  navFontSize: 'sm' | 'md' | 'lg';
  navUppercase: boolean;
  navHoverStyle: 'none' | 'underline' | 'pill';
  searchStyle: 'icon' | 'bar';
  /** Menu with more items than fit: one scrolling line with arrows (default) or wrapping rows. */
  menuOverflow: 'scroll' | 'wrap' | 'more';
  /** Theme-defined slug (default 'icons'); each theme interprets the ones it offers. */
  searchPosition: string;
  /** Seller's own choice for the icons group / the header button; null = the theme's own default. */
  iconsPosition: 'left' | 'center' | 'right' | null;
  ctaPosition: 'menu' | 'right' | null;
  /** Cart icon: on unless the seller turns it off. */
  showCart: boolean;
  /** Id of one of the active theme's icon sets; null = the theme's default set. */
  iconSet: string | null;
  iconSize: 'sm' | 'md' | 'lg';
  iconStroke: 'thin' | 'regular' | 'bold';
  /** Hover/focus tooltip on every icon (on unless switched off). */
  iconTooltips: boolean;
  iconLabels: 'none' | 'below';
  /** Tooltip bubble: the theme's own look, or dark / light / the brand colour; above or below the icon; own words per icon (blank = default). */
  iconTipStyle: 'theme' | 'dark' | 'light' | 'brand';
  iconTipPosition: 'below' | 'above';
  iconTips: { search?: string; account?: string; wishlist?: string; cart?: string };
  /** Simple dropdown panels of the top menu (blank/'theme' = the theme's own look). */
  dropdownBg: 'theme' | 'light' | 'dark' | 'brand';
  dropdownRadius: 'theme' | 'square' | 'soft' | 'round';
  dropdownShadow: 'theme' | 'none' | 'soft' | 'strong';
  dropdownHover: 'theme' | 'tint' | 'underline' | 'none';
  cta: { label: string; link: string } | null;
  topBar: TopStripData | null;
}

const tipText = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 30) : '');
const SAFE_LINK = /^(https?:\/\/\S+|\/(?!\/)\S*)$/i;
const NAV_FONT_PX = { sm: 13, md: 14, lg: 16 } as const;

/** Scoped CSS for the retailer's menu typography + hover effect (inline theme styles need !important). */
export function headerNavCss(scope: string, o: Pick<HeaderOptions, 'navFontSize' | 'navUppercase' | 'navHoverStyle'>): string {
  const rules: string[] = [];
  const s = `[data-sx-header="${scope}"]`;
  // Generic: links only. A theme whose markup differs (e.g. "No link" items as <span>) adds its own rules.
  const item = `${s} nav a`;
  const itemHover = `${s} nav a:hover,${s} nav a:focus-visible`;
  if (o.navFontSize !== 'md') rules.push(`${item}{font-size:${NAV_FONT_PX[o.navFontSize]}px!important}`);
  // text-transform inherits, so one rule on <nav> covers every label inside it.
  // the seller's Text case → Top menu choice wins; the old switch applies only while none is chosen
  const menuCase = textCaseOf('menu');
  if (menuCase) { if (menuCase === 'uppercase') rules.push(`${s} nav{letter-spacing:.06em}`); }
  else if (o.navUppercase) rules.push(`${s} nav{text-transform:uppercase;letter-spacing:.06em}`);
  if (o.navHoverStyle === 'underline') {
    rules.push(`${item}{background-image:linear-gradient(currentColor,currentColor);background-size:0 1.5px;background-repeat:no-repeat;background-position:0 100%;transition:background-size .25s ease;padding-bottom:2px}`);
    rules.push(`${itemHover}{background-size:100% 1.5px}`);
  }
  if (o.navHoverStyle === 'pill') {
    rules.push(`${item}{padding:6px 12px;border-radius:999px;transition:background-color .2s ease}`);
    rules.push(`${itemHover}{background-color:color-mix(in srgb,currentColor 10%,transparent)}`);
  }
  return rules.join('');
}

/** Strip items the seller built; anything malformed is dropped so a bad row never breaks the storefront. */
function readTopBarItems(v: unknown): ChromeItem[] {
  if (!Array.isArray(v)) return [];
  return v.filter((i): i is ChromeItem => !!i && typeof i === 'object' && typeof (i as ChromeItem).id === 'string'
    && ['text', 'link', 'popup'].includes((i as ChromeItem).kind));
}

const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
const HEADER_PADDING = { compact: -6, normal: 0, spacious: 10 } as const;

/** Muted shade of a retailer text colour, for secondary text on the same background. */
export function mutedOf(color: string, percent = 68): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}
const width = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null;

/** @param defaultBlogLabel the theme's own label for the empty-nav fallback link ("Journal" / "Stories"). */
export function readHeaderOptions(header: Partial<StorefrontHeader> | null | undefined, defaultBlogLabel: string): HeaderOptions {
  const h = header ?? {};
  const legacy = h.headerStyle === 'centered' || h.headerStyle === 'split' || h.headerStyle === 'inline' ? h.headerStyle : 'standard';
  const explicit = h.logoPosition != null || h.menuPosition != null;
  const rawAlign = h.navAlignment === 'center' || h.navAlignment === 'right' ? h.navAlignment : 'left';
  return {
    logoWidth: width(h.logoWidth, 40, 400),
    mobileLogoWidth: width(h.mobileLogoWidth, 24, 240),
    sticky: h.sticky === true,
    showSearch: h.showSearch !== false,
    showAccount: h.showAccount !== false,
    showWishlist: h.showWishlist !== false,
    showShopMenu: h.showShopMenu !== false,
    shopLabel: text(h.shopMenuLabel, ts('nav.shop', 'Shop')),
    includePagesInNav: h.includePagesInNav !== false,
    showDefaultBlogLink: h.showDefaultBlogLink !== false,
    blogLabel: text(h.blogLinkLabel, defaultBlogLabel),
    headerStyle: h.headerStyle === 'centered' || h.headerStyle === 'split' || h.headerStyle === 'inline' ? h.headerStyle : 'standard',
    navAlignment: explicit || legacy === 'centered' ? rawAlign : legacy === 'inline' ? 'center' : 'left',
    logoPosition: h.logoPosition === 'left' || h.logoPosition === 'center' || h.logoPosition === 'right' ? h.logoPosition : legacy === 'centered' || legacy === 'split' ? 'center' : 'left',
    menuPosition: h.menuPosition === 'beside' || h.menuPosition === 'below' ? h.menuPosition : legacy === 'centered' ? 'below' : 'beside',
    bgColor: hex(h.bgColor),
    textColor: hex(h.textColor),
    transparentLogoUrl: typeof h.transparentLogoUrl === 'string' && h.transparentLogoUrl.trim() ? h.transparentLogoUrl.trim() : null,
    logoTone: tone(h.logoTone),
    transparentLogoTone: tone(h.transparentLogoTone),
    paddingDelta: HEADER_PADDING[h.paddingY === 'compact' || h.paddingY === 'spacious' ? h.paddingY : 'normal'],
    showDivider: h.showDivider !== false,
    stickyMode: h.stickyMode === 'off' || h.stickyMode === 'always' || h.stickyMode === 'scroll-up' ? h.stickyMode : h.sticky === true ? 'always' : 'off',
    transparentOnHome: h.transparentOnHome === true,
    transparentOnAllPages: h.transparentOnAllPages === true,
    transparentTextColor: hex(h.transparentTextColor) ?? '#ffffff',
    navFontSize: h.navFontSize === 'sm' || h.navFontSize === 'lg' ? h.navFontSize : 'md',
    navUppercase: h.navUppercase === true,
    navHoverStyle: h.navHoverStyle === 'underline' || h.navHoverStyle === 'pill' ? h.navHoverStyle : 'none',
    searchStyle: h.searchStyle === 'bar' ? 'bar' : 'icon',
    menuOverflow: h.menuOverflow === 'wrap' ? 'wrap' : h.menuOverflow === 'scroll' ? 'scroll' : 'more',
    iconsPosition: h.iconsPosition === 'left' || h.iconsPosition === 'center' || h.iconsPosition === 'right' ? h.iconsPosition : null,
    ctaPosition: h.ctaPosition === 'menu' || h.ctaPosition === 'right' ? h.ctaPosition : null,
    searchPosition: typeof h.searchPosition === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(h.searchPosition) ? h.searchPosition : 'icons',
    showCart: h.showCart !== false,
    iconSet: typeof h.iconSet === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(h.iconSet) ? h.iconSet : null,
    iconSize: h.iconSize === 'sm' || h.iconSize === 'lg' ? h.iconSize : 'md',
    iconStroke: h.iconStroke === 'thin' || h.iconStroke === 'bold' ? h.iconStroke : 'regular',
    iconTooltips: h.iconTooltips !== false,
    iconLabels: h.iconLabels === 'below' ? 'below' : 'none',
    iconTipStyle: h.iconTipStyle === 'dark' || h.iconTipStyle === 'light' || h.iconTipStyle === 'brand' ? h.iconTipStyle : 'theme',
    iconTipPosition: h.iconTipPosition === 'above' ? 'above' : 'below',
    iconTips: {
      ...(tipText(h.iconTipSearch) ? { search: tipText(h.iconTipSearch) } : {}),
      ...(tipText(h.iconTipAccount) ? { account: tipText(h.iconTipAccount) } : {}),
      ...(tipText(h.iconTipWishlist) ? { wishlist: tipText(h.iconTipWishlist) } : {}),
      ...(tipText(h.iconTipCart) ? { cart: tipText(h.iconTipCart) } : {}),
    },
    dropdownBg: h.dropdownBg === 'light' || h.dropdownBg === 'dark' || h.dropdownBg === 'brand' ? h.dropdownBg : 'theme',
    dropdownRadius: h.dropdownRadius === 'square' || h.dropdownRadius === 'soft' || h.dropdownRadius === 'round' ? h.dropdownRadius : 'theme',
    dropdownShadow: h.dropdownShadow === 'none' || h.dropdownShadow === 'soft' || h.dropdownShadow === 'strong' ? h.dropdownShadow : 'theme',
    dropdownHover: h.dropdownHover === 'tint' || h.dropdownHover === 'underline' || h.dropdownHover === 'none' ? h.dropdownHover : 'theme',
    cta: typeof h.ctaLabel === 'string' && h.ctaLabel.trim() && typeof h.ctaLink === 'string' && SAFE_LINK.test(h.ctaLink)
      ? { label: h.ctaLabel.trim(), link: h.ctaLink } : null,
    topBar: h.topBarEnabled && (h.topBarText || h.topBarPhone || h.topBarEmail || readTopBarItems(h.topBarItems).length)
      ? {
        text: h.topBarText?.trim() || null, phone: h.topBarPhone?.trim() || null, email: h.topBarEmail?.trim() || null,
        bg: hex(h.topBarBg), color: hex(h.topBarTextColor),
        items: readTopBarItems(h.topBarItems), size: h.topBarSize === 'sm' || h.topBarSize === 'lg' ? h.topBarSize : 'md',
        fontSize: typeof h.topBarFontSize === 'number' ? h.topBarFontSize : null, padY: typeof h.topBarPadY === 'number' ? h.topBarPadY : null,
        mobile: {
          layout: h.topBarMobileLayout === 'left' || h.topBarMobileLayout === 'split' ? h.topBarMobileLayout : 'center',
          text: h.topBarMobileText === 'wrap' || h.topBarMobileText === 'truncate' ? h.topBarMobileText : 'shrink',
          fontSize: typeof h.topBarMobileFontSize === 'number' ? h.topBarMobileFontSize : null,
          padY: typeof h.topBarMobilePadY === 'number' ? h.topBarMobilePadY : null,
          showPhone: h.topBarMobileShowPhone !== false, showEmail: h.topBarMobileShowEmail !== false, hide: h.topBarMobileHide === true,
        },
      }
      : null,
  };
}

/** Class + style for a logo `<img>`: the legacy 40px-high cap until the retailer sets a width, then their width
 *  (separate on mobile), never wider than its container and never distorted. */
/** Width (px) the header logo picture is delivered at: the widest the logo is ever shown, times 3 for sharp phone screens. */
export function logoDeliveryWidth(opts: Pick<HeaderOptions, 'logoWidth' | 'mobileLogoWidth'>): number {
  const shown = Math.max(opts.logoWidth ?? 180, opts.mobileLogoWidth ?? 0);
  return Math.min(1200, Math.max(240, Math.round(shown * 3)));
}

export function logoImageProps(opts: Pick<HeaderOptions, 'logoWidth' | 'mobileLogoWidth'>): { className: string; style?: CSSProperties } {
  if (opts.logoWidth === null && opts.mobileLogoWidth === null) {
    return { className: 'h-10 w-auto max-w-[180px] object-contain' };
  }
  const desktop = opts.logoWidth ?? 180;
  const mobile = opts.mobileLogoWidth ?? Math.min(desktop, 180);
  return {
    className: 'h-auto max-w-full object-contain w-[var(--logo-w-m)] lg:w-[var(--logo-w)]',
    style: { '--logo-w': `${desktop}px`, '--logo-w-m': `${mobile}px` } as CSSProperties,
  };
}

/** Black or white text for a background colour (so a header the seller colours is always readable). */
export function readableInk(bg: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(bg);
  if (!m) return '#161412';
  const n = parseInt(m[1], 16);
  const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.45 ? '#161412' : '#ffffff';
}

/**
 * The header's own paint, the same in every theme: the seller's colours win, then the theme's.
 * While see-through over the banner there is no background and the text colour is the seller's "over the banner" colour.
 * A seller background with no text colour gets a readable one automatically.
 */
export function headerPaint(o: Pick<HeaderOptions, 'bgColor' | 'textColor' | 'transparentTextColor'>, theme: { bg: string; ink: string }, clear: boolean): { bg: string; fg: string } {
  if (clear) return { bg: 'transparent', fg: o.transparentTextColor };
  const bg = o.bgColor ?? theme.bg;
  return { bg, fg: o.textColor ?? (o.bgColor ? readableInk(o.bgColor) : theme.ink) };
}

const TONE_FILTER: Record<LogoTone, string | undefined> = { original: undefined, dark: 'brightness(0)', light: 'brightness(0) invert(1)' };

/** Which logo picture to draw and how to recolour it: the see-through header can have its own picture, and each state can force black or white. */
export function headerLogoChoice(header: Partial<StorefrontHeader> | null | undefined, storeLogo: string | null | undefined, o: Pick<HeaderOptions, 'transparentLogoUrl' | 'logoTone' | 'transparentLogoTone'>, clear: boolean): { raw: string | null | undefined; filter: string | undefined } {
  const main = header?.logoSource === 'custom' && header.customLogoUrl ? header.customLogoUrl : storeLogo;
  return clear
    ? { raw: o.transparentLogoUrl ?? main, filter: TONE_FILTER[o.transparentLogoTone] }
    : { raw: main, filter: TONE_FILTER[o.logoTone] };
}

export function withLogoFilter(props: { className: string; style?: CSSProperties }, filter: string | undefined): { className: string; style?: CSSProperties } {
  return filter ? { ...props, style: { ...props.style, filter } } : props;
}

export interface FooterOptions {
  logoSource: 'none' | 'store' | 'custom';
  logoUrl: string | null;
  logoWidth: number;
  showNewsletter: boolean;
  newsletterHeading: string | null;
  newsletterText: string | null;
  showDefaultColumns: boolean;
  shopColumnHeading: string;
  accountColumnHeading: string;
  blogLabel: string;
  bgColor: string | null;
  textColor: string | null;
  /** Top/bottom padding of the column area in px (columns layout / compact layout). */
  padding: { columns: number; compact: number };
  bgImageUrl: string | null;
  bgOverlay: number;
  align: 'left' | 'center';
  headingUppercase: boolean;
  colGap: number;
  rowGap: number;
  justify: string | null;
  valign: string | null;
  headingSize: number | null;
  headingSizeMobile: number | null;
  headingWeight: number | null;
  linkSize: number | null;
  linkGap: number | null;
  linkHover: 'fade' | 'underline' | 'none';
  socialStyle: 'plain' | 'circle' | 'square' | null;
  /** null = the theme's own colour. */
  socialColor: 'brand' | 'custom' | null;
  socialCustomColor: string | null;
  socialFilled: boolean;
  /** Width and height of one social icon button in px; null = the theme's own size. */
  socialSize: number | null;
  newsletterTop: boolean;
  mobileAccordion: boolean;
  showPolicyLinks: boolean;
  showCurrency: boolean;
  showBackToTop: boolean;
  /** 'Powered by Solvexo' link in the bottom bar; on unless the seller turns it off. */
  showPoweredBy: boolean;
  poweredByText: string | null;
  poweredByUrl: string | null;
  /** null = the theme's own shape. */
  footerShape: 'panel' | 'full' | null;
  wordmarkSource: 'none' | 'store' | 'custom';
  wordmarkUrl: string | null;
  /** 20–100 (% of the footer width). */
  wordmarkWidth: number;
  bottomLayout: 'classic' | 'stacked';
}

const FOOTER_PADDING = { compact: { columns: 32, compact: 22 }, normal: { columns: 56, compact: 32 }, spacious: { columns: 80, compact: 48 } } as const;

/** Flex sizing for a footer column block's `width` setting (auto = share the row). */
const FOOTER_FRACTIONS: Record<string, number> = { sixth: 1 / 6, fifth: 1 / 5, quarter: 1 / 4, third: 1 / 3, half: 1 / 2, twothirds: 2 / 3, threequarters: 3 / 4 };
/** Flex value of one footer column; `gap` is the real space between columns so the widths always add up. */
export function footerColumnFlex(width: unknown, gap = 40): string {
  if (width === 'full') return '0 0 100%';
  const f = typeof width === 'string' ? FOOTER_FRACTIONS[width] : undefined;
  if (!f) return '1 1 180px';
  return `0 0 calc(${(f * 100).toFixed(3)}% - ${(gap * (1 - f)).toFixed(2)}px)`;
}

/** Footer column heading size: one fixed size, or a size that glides from the phone value (375px wide) to the desktop value (1024px+). */
export function footerHeadingFontSize(desktop: number | null, mobile: number | null): string | null {
  if (!desktop && !mobile) return null;
  const d = desktop ?? 14;
  if (!mobile) return `clamp(${Math.max(11, Math.round(d * 0.8))}px, calc(${(d * 0.8).toFixed(1)}px + 0.35vw), ${d}px)`;
  return `clamp(${Math.min(d, mobile)}px, calc(${mobile}px + ${d - mobile} * (100vw - 375px) / 649), ${Math.max(d, mobile)}px)`;
}

export function readFooterOptions(footer: Partial<StorefrontFooter> | null | undefined, defaultBlogLabel: string): FooterOptions {
  const f = footer ?? {};
  const optional = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return {
    logoSource: f.logoSource === 'store' || f.logoSource === 'custom' ? f.logoSource : 'none',
    logoUrl: optional(f.logoUrl),
    logoWidth: width(f.logoWidth, 40, 400) ?? 140,
    showNewsletter: f.showNewsletter !== false,
    newsletterHeading: optional(f.newsletterHeading),
    newsletterText: optional(f.newsletterText),
    showDefaultColumns: f.showDefaultColumns !== false,
    shopColumnHeading: text(f.shopColumnHeading, ts('footer.shopHeading', 'Shop')),
    accountColumnHeading: text(f.accountColumnHeading, ts('footer.accountHeading', 'Account')),
    blogLabel: text(f.blogLinkLabel, defaultBlogLabel),
    bgColor: hex(f.bgColor),
    textColor: hex(f.textColor),
    padding: FOOTER_PADDING[f.paddingY === 'compact' || f.paddingY === 'spacious' ? f.paddingY : 'normal'],
    bgImageUrl: typeof f.bgImageUrl === 'string' && /^https:\/\//i.test(f.bgImageUrl) ? f.bgImageUrl : null,
    bgOverlay: typeof f.bgOverlay === 'number' && Number.isFinite(f.bgOverlay) ? Math.min(85, Math.max(0, f.bgOverlay)) : 50,
    align: f.align === 'center' ? 'center' : 'left',
    headingUppercase: f.headingUppercase !== false,
    headingSize: width(f.headingSize, 10, 32),
    headingSizeMobile: width(f.headingSizeMobile, 10, 32),
    headingWeight: typeof f.headingWeight === 'number' && [400, 500, 600, 700, 800].includes(f.headingWeight) ? f.headingWeight : null,
    linkSize: width(f.linkSize, 11, 24),
    linkGap: width(f.linkGap, 0, 40),
    linkHover: f.linkHover === 'underline' || f.linkHover === 'none' ? f.linkHover : 'fade',
    colGap: width(f.columnGap, 0, 160) ?? 40,
    rowGap: width(f.rowGap, 0, 160) ?? 40,
    justify: f.columnsJustify === 'start' || f.columnsJustify === 'center' || f.columnsJustify === 'end' || f.columnsJustify === 'between' ? f.columnsJustify : null,
    valign: f.columnsAlign === 'start' || f.columnsAlign === 'center' || f.columnsAlign === 'end' || f.columnsAlign === 'stretch' ? f.columnsAlign : null,
    socialStyle: f.socialStyle === 'plain' || f.socialStyle === 'circle' || f.socialStyle === 'square' ? f.socialStyle : null,
    socialColor: f.socialColor === 'brand' || f.socialColor === 'custom' ? f.socialColor : null,
    socialCustomColor: hex(f.socialCustomColor),
    socialFilled: f.socialFilled === true,
    socialSize: width(f.socialSize, 24, 72),
    newsletterTop: f.newsletterTop === true,
    mobileAccordion: f.mobileAccordion !== false,
    showPolicyLinks: f.showPolicyLinks !== false,
    showCurrency: f.showCurrency === true,
    showBackToTop: f.showBackToTop === true,
    showPoweredBy: f.showPoweredBy !== false,
    poweredByText: optional(f.poweredByText),
    poweredByUrl: typeof f.poweredByUrl === 'string' && /^https:\/\//i.test(f.poweredByUrl.trim()) ? f.poweredByUrl.trim() : null,
    footerShape: f.footerShape === 'panel' || f.footerShape === 'full' ? f.footerShape : null,
    wordmarkSource: f.wordmarkSource === 'store' || f.wordmarkSource === 'custom' ? f.wordmarkSource : 'none',
    wordmarkUrl: typeof f.wordmarkUrl === 'string' && /^https:\/\//i.test(f.wordmarkUrl) ? f.wordmarkUrl : null,
    wordmarkWidth: width(f.wordmarkWidth, 20, 100) ?? 60,
    bottomLayout: f.bottomLayout === 'stacked' ? 'stacked' : 'classic',
  };
}

/** Footer block types that each render as their own column, in the retailer's order. */
export const FOOTER_COLUMN_TYPES = ['footer_brand', 'footer_column', 'footer_text', 'footer_contact', 'footer_newsletter', 'footer_image', 'footer_app'];

/**
 * The footer's blocks in display order. A footer saved before brand/newsletter became blocks is converted on
 * the fly to the exact look it always had (brand column with the about text, columns, contact, newsletter), so
 * the editor and both themes read one list and the first edit saves it in the new shape.
 */
export function footerLayoutBlocks(footer: Partial<StorefrontFooter> | null | undefined): Block[] {
  const blocks = footer?.blocks ?? [];
  if (footer?.blockLayout) return blocks;
  const about = blocks.find(b => b.type === 'footer_text' && b.enabled !== false);
  const rest = blocks.filter(b => b.type !== 'footer_text');
  const columns = rest.filter(b => b.type === 'footer_column');
  const others = rest.filter(b => b.type !== 'footer_column');
  return [
    { type: 'footer_brand', settings: { text: about?.settings.text ?? '', showTagline: true, showSocial: true } },
    ...columns,
    ...others,
    ...(footer?.showNewsletter === false ? [] : [{ type: 'footer_newsletter', settings: { heading: footer?.newsletterHeading ?? '', text: footer?.newsletterText ?? '' } }]),
  ];
}

/** Footer blocks that are visible on the storefront, in the retailer's order. */
export function visibleFooterBlocks(footer: Partial<StorefrontFooter> | null | undefined): Block[] {
  return footerLayoutBlocks(footer).filter(b => b.enabled !== false);
}

/** `{year}` in the copyright text becomes the current year. */
export function expandCopyright(textValue: string, now = new Date()): string {
  return textValue.replace(/\{year\}/gi, String(now.getFullYear()));
}

const POP_RADIUS = { square: 0, soft: 8, round: 22 } as const;
const POP_SHADOW = { none: 'none', soft: '0 8px 24px -8px rgba(0,0,0,.18)', strong: '0 22px 48px -12px rgba(0,0,0,.38)' } as const;

/** CSS for the seller's look of every menu panel, simple dropdown AND big (mega) menu (inline theme styles need !important).
 *  Each theme marks the visible card of a panel with `data-nav-card`. */
export function headerPopupCss(
  o: Pick<HeaderOptions, 'dropdownBg' | 'dropdownRadius' | 'dropdownShadow' | 'dropdownHover'>,
  brand: { bg: string; ink: string },
): string {
  const box = '[data-nav-card]';
  const link = box + ' a';
  const rules: string[] = [];
  const paint = o.dropdownBg === 'light' ? { bg: '#ffffff', ink: '#141414' } : o.dropdownBg === 'dark' ? { bg: '#141414', ink: '#f5f5f5' } : o.dropdownBg === 'brand' ? brand : null;
  if (paint) {
    rules.push(`${box}{background:${paint.bg}!important;border-color:color-mix(in srgb,${paint.ink} 18%,transparent)!important}`);
    rules.push(`${link}{color:${paint.ink}!important}`);
    rules.push(`${box} :is(h2,h3,h4,h5,p){color:${paint.ink}!important}`);
  }
  if (o.dropdownRadius !== 'theme') rules.push(`${box}{border-radius:${POP_RADIUS[o.dropdownRadius]}px!important}`);
  if (o.dropdownShadow !== 'theme') rules.push(`${box}{box-shadow:${POP_SHADOW[o.dropdownShadow]}!important}`);
  if (o.dropdownHover === 'tint') rules.push(`${link}:hover,${link}:focus-visible{background:color-mix(in srgb,currentColor 12%,transparent)!important;text-decoration:none!important}`);
  if (o.dropdownHover === 'underline') rules.push(`${link}:hover,${link}:focus-visible{background:none!important;text-decoration:underline!important}`);
  if (o.dropdownHover === 'none') rules.push(`${link}:hover,${link}:focus-visible{background:none!important;text-decoration:none!important}`);
  return rules.join('');
}
