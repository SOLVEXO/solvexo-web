/**
 * Gravity's theme-level settings (the "Theme settings" panel of the real Gravity theme): typography scale, layout, radii,
 * scroll-to-top, quick add drawer, swatches, social links, search drawer, cart drawer, gift wrapping, age verification, custom CSS.
 * All stored as `custom.<name>` in `StorefrontColors.themeSettings`; read once per theme load by `readGravitySettings`.
 */
import type { ThemeSettingsFieldDef } from '../themeManifest';

type Ts = Record<string, unknown> | null | undefined;

export interface GravitySettings {
  headingScale: number; // percent
  bodyScale: number; // percent
  containerPx: number;
  colGapPx: number;
  rowGapPx: number;
  radius: { button: number; image: number; input: number; badge: number; swatch: number };
  badgesShow: boolean;
  scrollTop: { show: boolean; dark: boolean; radius: number };
  quickAdd: { vendor: boolean; inStock: string; outOfStock: string; threshold: string; thresholdAt: number; optionsType: 'button' | 'dropdown'; dynamicCheckout: boolean; giftForm: boolean };
  swatch: { shape: 'square' | 'round'; useVariantImage: boolean; custom: Record<string, string> };
  social: { key: string; label: string; url: string }[];
  search: { radius: number; keywordsShow: boolean; keywordsHeading: string; keywords: string[]; productsShow: boolean; productsHeading: string };
  cart: { tax: boolean; note: boolean; discount: boolean; emptyHeading: string };
  giftWrap: { enabled: boolean; productHandle: string };
  promo: { show: boolean; image: string; heading: string; text: string; button: string; link: string; delay: number; days: number };
  age: { enabled: boolean; dark: boolean; heading: string; text: string; accept: string; decline: string; warning: string; days: number };
  header: { width: 'custom' | 'full'; maxPx: number; topMargin: boolean; separator: boolean; menuWeight: number; overlay: boolean };
  ann: { width: 'custom' | 'full'; maxPx: number; size: number; mode: 'marquee' | 'static' | 'slider'; autoplay: boolean; delay: number; effect: 'slide' | 'fade'; arrows: boolean; speed: number; reverse: boolean; topMargin: boolean; padTop: number; padBottom: number };
  footer: { bgImage: string; overlay: number; logoPos: 'left' | 'center' | 'right'; logoWidth: number; marquee: string; border: boolean; headingWeight: number; payment: boolean; social: boolean; bottomLogo: string; padTop: number; padBottom: number };
  pdp: { sticky: boolean; payment: boolean; paymentHeading: string; countdown: boolean; countdownHeading: string; countdownEnd: number | null; related: boolean; relatedHeading: string; relatedCount: number; recent: boolean };
  css: string;
}

const hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
const str = (v: unknown, d: string, max = 300) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : d);
const on = (v: unknown, d: boolean) => (v === 'show' || v === 'yes' || v === true ? true : v === 'hide' || v === 'no' || v === false ? false : d);
const num = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const https = (v: unknown) => (typeof v === 'string' && /^https:\/\/\S+$/i.test(v.trim()) ? v.trim() : '');

export const SOCIAL_NETWORKS = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'twitter', label: 'X (Twitter)' },
  { key: 'snapchat', label: 'Snapchat' },
  { key: 'pinterest', label: 'Pinterest' },
  { key: 'tumblr', label: 'Tumblr' },
  { key: 'vimeo', label: 'Vimeo' },
] as const;

/** "red:#ff0000, green:#008000" -> { red: '#ff0000', green: '#008000' } (lower-cased names, invalid parts dropped). */
export function parseSwatchList(text: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof text !== 'string') return out;
  for (const part of text.split(',')) {
    const [name, color] = part.split(':').map(s => s?.trim());
    if (name && color && /^#[0-9a-fA-F]{3,8}$/.test(color)) out[name.toLowerCase()] = color;
  }
  return out;
}

export function readGravitySettings(ts: Ts): GravitySettings {
  const t = ts ?? {};
  return {
    headingScale: num(t.headingScalePct, 100, 70, 140),
    bodyScale: num(t.bodyScalePct, 100, 80, 130),
    containerPx: num(t.containerPx, 1720, 960, 2400),
    colGapPx: num(t.colGapPx, 17, 0, 60),
    rowGapPx: num(t.rowGapPx, 17, 0, 80),
    radius: {
      button: num(t.radiusButton, 0, 0, 50),
      image: num(t.radiusImage, 0, 0, 50),
      input: num(t.radiusInput, 0, 0, 50),
      badge: num(t.radiusBadge, 0, 0, 50),
      swatch: num(t.radiusSwatch, 0, 0, 50),
    },
    badgesShow: on(t.badgesShow, true),
    scrollTop: { show: on(t.scrollTopShow, true), dark: t.scrollTopScheme !== 'light', radius: num(t.scrollTopRadius, 50, 0, 50) },
    quickAdd: {
      vendor: on(t.qaVendor, true),
      inStock: hex(t.qaInStockColor, '#40B140'),
      outOfStock: hex(t.qaOutColor, '#FC0E0E'),
      threshold: hex(t.qaThresholdColor, '#DFB01F'),
      thresholdAt: num(t.qaThreshold, 10, 0, 100),
      optionsType: t.qaOptionsType === 'dropdown' ? 'dropdown' : 'button',
      dynamicCheckout: on(t.qaDynamicCheckout, true),
      giftForm: on(t.qaGiftForm, true),
    },
    swatch: { shape: t.swatchShape === 'round' ? 'round' : 'square', useVariantImage: on(t.swatchUseImage, false), custom: parseSwatchList(t.swatchCustom) },
    social: SOCIAL_NETWORKS.map(n => ({ key: n.key, label: n.label, url: https(t[`social_${n.key}`]) })).filter(s => s.url),
    search: {
      radius: num(t.searchRadius, 30, 0, 50),
      keywordsShow: on(t.searchKeywordsShow, true),
      keywordsHeading: str(t.searchKeywordsHeading, 'Most Searched Keywords', 60),
      keywords: typeof t.searchKeywords === 'string' ? t.searchKeywords.split(',').map(k => k.trim()).filter(Boolean).slice(0, 12) : [],
      productsShow: on(t.searchProductsShow, true),
      productsHeading: str(t.searchProductsHeading, 'Most Searched Products', 60),
    },
    cart: { tax: on(t.cartTax, true), note: on(t.cartNote, true), discount: on(t.cartDiscount, true), emptyHeading: str(t.cartEmptyHeading, 'Our Favorites', 60) },
    giftWrap: { enabled: on(t.giftWrapEnabled, false), productHandle: str(t.giftWrapProduct, '', 120) },
    promo: { show: on(t.promoShow, false), image: https(t.promoImage), heading: str(t.promoHeading, 'Get 10% off', 80), text: str(t.promoText, '', 220), button: str(t.promoButton, 'Shop now', 30), link: str(t.promoLink, '/collections', 200), delay: num(t.promoDelay, 5, 0, 120), days: num(t.promoDays, 7, 1, 90) },
    age: {
      enabled: on(t.ageEnabled, false),
      dark: t.ageScheme !== 'light',
      heading: str(t.ageHeading, 'VERIFY YOUR AGE', 60),
      text: str(t.ageText, 'You must be 18 years of age or older to access website content. Please confirm your age.', 300),
      accept: str(t.ageAccept, 'YES', 30),
      decline: str(t.ageDecline, 'NO', 30),
      warning: str(t.ageWarning, 'You must be 18 years or older to access this website.', 200),
      days: num(t.ageDays, 10, 1, 365),
    },
    header: {
      width: t.hdrWidth === 'full' ? 'full' : 'custom',
      maxPx: num(t.hdrMaxWidth, 1020, 600, 1920),
      topMargin: on(t.hdrTopMargin, true),
      separator: on(t.hdrSeparator, false),
      menuWeight: ({ regular: 400, medium: 500, semibold: 600, bold: 700 } as Record<string, number>)[String(t.hdrMenuWeight)] ?? 700,
      overlay: on(t.hdrOverlay, true),
    },
    ann: {
      width: t.annWidth === 'full' ? 'full' : 'custom',
      maxPx: num(t.annMaxWidth, 940, 600, 1920),
      size: ({ small: 12, medium: 14, large: 16 } as Record<string, number>)[String(t.annSize)] ?? 12,
      mode: t.annMode === 'slider' ? 'slider' : t.annMode === 'static' ? 'static' : 'marquee',
      autoplay: on(t.annAutoplay, true),
      delay: num(t.annDelay, 3, 1, 600),
      effect: t.annEffect === 'fade' ? 'fade' : 'slide',
      arrows: on(t.annArrows, false),
      speed: num(t.annSpeed, 60, 1, 3600),
      reverse: t.annDirection === 'right',
      topMargin: on(t.annTopMargin, true),
      padTop: num(t.annPadTop, 7, 0, 60),
      padBottom: num(t.annPadBottom, 7, 0, 60),
    },
    footer: {
      bgImage: https(t.ftBgImage),
      overlay: num(t.ftOverlay, 80, 0, 100),
      logoPos: t.ftLogoPos === 'left' ? 'left' : t.ftLogoPos === 'right' ? 'right' : 'center',
      logoWidth: num(t.ftLogoWidth, 370, 60, 900),
      marquee: str(t.ftMarquee, '', 200),
      border: on(t.ftBorder, true),
      headingWeight: ({ regular: 400, medium: 500, semibold: 600, bold: 700 } as Record<string, number>)[String(t.ftHeadWeight)] ?? 600,
      payment: on(t.ftPayment, true),
      social: on(t.ftSocial, true),
      bottomLogo: https(t.ftBottomLogo),
      padTop: num(t.ftPadTop, 40, 0, 160),
      padBottom: num(t.ftPadBottom, 0, 0, 160),
    },
    pdp: {
      sticky: on(t.pdpSticky, true),
      payment: on(t.pdpPayment, true),
      paymentHeading: str(t.pdpPaymentHeading, 'Secure checkout with', 60),
      countdown: on(t.pdpCountdown, false),
      countdownHeading: str(t.pdpCountdownHeading, 'Hurry! Offer ends in', 60),
      related: on(t.pdpRelated, true),
      relatedHeading: str(t.pdpRelatedHeading, 'You May Also Like', 60),
      relatedCount: num(t.pdpRelatedCount, 4, 2, 4),
      recent: on(t.pdpRecent, true),
      countdownEnd: (() => { const v = typeof t.pdpCountdownEnd === 'string' ? Date.parse(t.pdpCountdownEnd.trim().replace(' ', 'T')) : NaN; return Number.isFinite(v) ? v : null; })(),
    },
    css: typeof t.themeCss === 'string' ? sanitizeThemeCss(t.themeCss) : '',
  };
}

/** The seller's own CSS: stripped of anything that could close the style tag or load outside files. */
export function sanitizeThemeCss(css: string): string {
  return css
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(/<!--|-->/g, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '(')
    .replace(/javascript:/gi, '')
    .slice(0, 6000);
}

/** `.gv-root` variables + the seller's CSS, only for values that differ from the theme default. */
export function gravitySettingsCss(c: GravitySettings): string {
  const v: string[] = [];
  if (c.containerPx !== 1720) v.push(`--gx-container:${c.containerPx}px`);
  v.push(`--column-spacing:${c.colGapPx}px`, `--row-spacing:${c.rowGapPx}px`);
  v.push(`--gv-radius-btn:${c.radius.button}px`, `--gv-radius-img:${c.radius.image}px`, `--gv-radius-input:${c.radius.input}px`, `--gv-radius-badge:${c.radius.badge}px`, `--gv-radius-swatch:${c.swatch.shape === 'round' ? 9999 : c.radius.swatch}px`);
  v.push(`--gv-search-radius:${c.search.radius}px`, `--gv-btt-radius:${c.scrollTop.radius}px`);
  v.push(`--gv-instock:${c.quickAdd.inStock}`, `--gv-outstock:${c.quickAdd.outOfStock}`, `--gv-lowstock:${c.quickAdd.threshold}`);
  const rules = [`.gv-root{${v.join(';')}}`];
  if (c.headingScale !== 100) rules.push(`.gv-root :is(h1,h2){zoom:${c.headingScale / 100}}`);
  if (c.bodyScale !== 100) rules.push(`.gv-root main p, .gv-root main li{font-size:${c.bodyScale}%}`);
  rules.push(`.gv-root :is(.gv-btn-solid,.gv-btn-outline){border-radius:var(--gv-radius-btn)}`);
  rules.push(`.gv-root :is(.gv-product-card img, .gxc-img img){border-radius:var(--gv-radius-img)}`);
  rules.push(`.gv-root :is(input,textarea,select):not([type=checkbox]):not([type=radio]){border-radius:var(--gv-radius-input)}`);
  rules.push(`.gv-root .gxp-swatch{border-radius:var(--gv-radius-swatch)}`);
  if (!c.badgesShow) rules.push(`.gv-root :is(.gv-badge,.gxc-badge){display:none!important}`);
  const h = c.header;
  rules.push(`.gv-root{--gv-header-max:${h.width === 'full' ? '100%' : h.maxPx + 'px'}}`);
  if (!h.topMargin) rules.push('.gv-root .gx-header{top:0}.gv-root .gx-ann{padding-top:0}');
  // On phones the header floats over the page banner too, as on the real theme (only while the header may overlay the page).
  if (h.overlay) rules.push('@media (max-width:640px){.gv-root:has(.gx-pb) .gx-hwrap{height:0}}');
  if (h.separator) rules.push('.gv-root .gx-header{border-bottom:1px solid rgba(255,255,255,.22)}');
  if (h.menuWeight !== 700) rules.push(`.gv-root .gx-nav-link{font-weight:${h.menuWeight}}`);
  if (!h.overlay) rules.push('.gv-root .gx-hwrap{height:auto}.gv-root .gx-header{position:relative;left:auto;top:0;transform:none;max-width:100%}.gv-root:has(.gx-ann) .gxh-hero,.gv-root:has(.gx-ann) .gx-pb{margin-top:0!important}');
  const a = c.ann;
  rules.push(`.gv-root .gx-ann{--gv-ann-speed:${a.speed}s;padding-top:${a.topMargin ? a.padTop : 0}px;padding-bottom:${a.padBottom}px}.gv-root .gx-ann-pill{max-width:${a.width === 'full' ? '100%' : a.maxPx + 'px'};font-size:${a.size}px}`);
  // The hero and the page banner start at the very top, behind the bar, so they are pulled up by the bar's full height (39px pill).
  rules.push(`@media (min-width:641px){.gv-root:has(.gx-ann) .gxh-hero,.gv-root:has(.gx-ann) .gx-pb{margin-top:-${(a.topMargin ? a.padTop : 0) + 39 + a.padBottom}px}}`);
  rules.push('@media (max-width:640px){.gv-root .gx-ann{padding-block:0}}');
  if (a.reverse) rules.push('.gv-root .gx-ann-track{animation-direction:reverse}');
  const f = c.footer;
  rules.push(`.gv-root .gx-ft{padding-top:${f.padTop}px;padding-bottom:${f.padBottom}px}`);
  if (c.css) rules.push(c.css);
  return rules.join('\n');
}

/** Live copy read by components (set by `applyMerchantThemeOverrides` on every theme load). */
export const gravityCfg: GravitySettings = readGravitySettings(null);

export function applyGravitySettings(ts: Ts): void {
  Object.assign(gravityCfg, readGravitySettings(ts));
}

// ---- Manifest fields (the "Theme settings" panel) ----------------------------------------------------------------

type G = ThemeSettingsFieldDef['group'];
const SHOW_HIDE = [{ value: 'show', label: 'Show' }, { value: 'hide', label: 'Hide' }];
const YES_NO = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];
const sel = (key: string, label: string, group: G, options: { value: string; label: string }[], helpText: string): ThemeSettingsFieldDef => ({ key: `custom.${key}`, label, group, control: { kind: 'select', options }, helpText });
const numF = (key: string, label: string, group: G, min: number, max: number, placeholder: string, helpText: string): ThemeSettingsFieldDef => ({ key: `custom.${key}`, label, group, control: { kind: 'number', min, max, placeholder }, helpText });
const txt = (key: string, label: string, group: G, maxLength: number, placeholder: string, helpText: string, multiline = false): ThemeSettingsFieldDef => ({ key: `custom.${key}`, label, group, control: { kind: 'text', maxLength, placeholder, multiline }, helpText });
const col = (key: string, label: string, group: G, fallback: string, helpText: string): ThemeSettingsFieldDef => ({ key: `custom.${key}`, label, group, control: { kind: 'color', optional: { fallback } }, helpText });
const SCHEME = [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }];

export const GRAVITY_SETTINGS_FIELDS: ThemeSettingsFieldDef[] = [
  numF('headingScalePct', 'Heading font size scale (%)', 'Typography', 70, 140, '100', 'Scales every headline. 100 is the Gravity default.'),
  numF('bodyScalePct', 'Body font size scale (%)', 'Typography', 80, 130, '100', 'Scales paragraph text. 100 is the Gravity default.'),
  numF('containerPx', 'Page container (px)', 'Layout & Spacing', 960, 2400, '1720', 'Widest the page content gets. Gravity uses 1720.'),
  numF('colGapPx', 'Grid column spacing (px)', 'Layout & Spacing', 0, 60, '17', 'Space between columns in grids.'),
  numF('rowGapPx', 'Grid row spacing (px)', 'Layout & Spacing', 0, 80, '17', 'Space between rows in grids.'),
  numF('radiusButton', 'Button radius (px)', 'Buttons', 0, 50, '0', 'Corner radius of buttons. Gravity is sharp (0).'),
  numF('radiusInput', 'Input radius (px)', 'Buttons', 0, 50, '0', 'Corner radius of form fields.'),
  numF('radiusImage', 'Image radius (px)', 'Images', 0, 50, '0', 'Corner radius of pictures on product cards.'),
  numF('radiusBadge', 'Badge radius (px)', 'Product cards', 0, 50, '0', 'Corner radius of Sale / Sold out / custom badges.'),
  sel('badgesShow', 'Show badges', 'Product cards', SHOW_HIDE, 'Turn all badges on product cards on or off.'),
  sel('scrollTopShow', 'Show scroll to top button', 'Scroll to top', SHOW_HIDE, 'The round button at the bottom right.'),
  sel('scrollTopScheme', 'Colour', 'Scroll to top', SCHEME, 'Dark or light button.'),
  numF('scrollTopRadius', 'Border radius (px)', 'Scroll to top', 0, 50, '50', '50 is a circle.'),
  sel('qaVendor', 'Show vendor', 'Quick add drawer', SHOW_HIDE, 'Vendor name in the quick add drawer.'),
  col('qaInStockColor', 'In stock colour', 'Quick add drawer', '#40B140', 'Colour of the in-stock line.'),
  col('qaOutColor', 'Out of stock colour', 'Quick add drawer', '#FC0E0E', 'Colour of the out-of-stock line.'),
  col('qaThresholdColor', 'Low stock colour', 'Quick add drawer', '#DFB01F', 'Colour of "Only N left".'),
  numF('qaThreshold', 'Inventory threshold', 'Quick add drawer', 0, 100, '10', 'Show "Only N left" when stock is at or below this.'),
  sel('qaOptionsType', 'Options type', 'Quick add drawer', [{ value: 'button', label: 'Buttons' }, { value: 'dropdown', label: 'Dropdown' }], 'How size/colour options are picked.'),
  sel('qaDynamicCheckout', 'Show dynamic checkout button', 'Quick add drawer', SHOW_HIDE, 'The "Buy it now" button.'),
  sel('qaGiftForm', 'Show gift recipient form', 'Quick add drawer', SHOW_HIDE, 'Only for gift card products.'),
  sel('swatchShape', 'Swatch shape', 'Swatches', [{ value: 'square', label: 'Square' }, { value: 'round', label: 'Round' }], 'Shape of colour swatches on product pages and quick add.'),
  numF('radiusSwatch', 'Swatch radius (px)', 'Swatches', 0, 50, '0', 'Used with the Square shape.'),
  sel('swatchUseImage', 'Use variant image instead of colour', 'Swatches', YES_NO, 'Swatches show the variant photo.'),
  txt('swatchCustom', 'Custom colour swatches', 'Swatches', 450, 'red:#ff0000, green:#008000', 'colour name : hex code, separated by commas. The name must match the variant value exactly.', true),
  ...(['facebook', 'instagram', 'youtube', 'tiktok', 'twitter', 'snapchat', 'pinterest', 'tumblr', 'vimeo'] as const).map(k =>
    txt(`social_${k}`, `${SOCIAL_NETWORKS.find(n => n.key === k)!.label} link`, 'Social media', 300, `https://www.${k}.com/yourpage`, 'Shown in the footer and mobile menu when the footer has no social links of its own. Empty hides it.')),
  numF('searchRadius', 'Input border radius (px)', 'Search drawer', 0, 50, '30', 'Corner radius of the search field.'),
  sel('searchKeywordsShow', 'Show keywords', 'Search drawer', SHOW_HIDE, 'A row of suggested search words.'),
  txt('searchKeywordsHeading', 'Keywords heading', 'Search drawer', 60, 'Most Searched Keywords', 'Title above the keywords.'),
  txt('searchKeywords', 'Keywords', 'Search drawer', 300, 'Clothing,Tops,Jeans,Pants', 'Comma separated. Empty uses your menu links.'),
  sel('searchProductsShow', 'Show searched products', 'Search drawer', SHOW_HIDE, 'Popular products before the shopper types.'),
  txt('searchProductsHeading', 'Products heading', 'Search drawer', 60, 'Most Searched Products', 'Title above the products.'),
  sel('cartTax', 'Show tax information', 'Cart', SHOW_HIDE, 'Taxes and shipping line in the cart.'),
  sel('cartNote', 'Show cart note', 'Cart', SHOW_HIDE, 'A note box for the shopper.'),
  sel('cartDiscount', 'Show discount input', 'Cart', SHOW_HIDE, 'Discount code box in the cart.'),
  txt('cartEmptyHeading', 'Empty cart heading', 'Cart', 60, 'Our Favorites', 'Title above the suggestions when the cart is empty.'),
  sel('giftWrapEnabled', 'Enable gift wrapping', 'Gift wrapping', YES_NO, 'Lets shoppers add a gift wrap product to the cart.'),
  txt('giftWrapProduct', 'Gift wrap product (handle)', 'Gift wrapping', 120, 'gift-wrap', 'The product link name of your gift wrap product.'),
  sel('ageEnabled', 'Enable popup', 'Age verification', YES_NO, 'Ask visitors to confirm their age.'),
  sel('ageScheme', 'Colour', 'Age verification', SCHEME, 'Dark or light popup.'),
  txt('ageHeading', 'Heading', 'Age verification', 60, 'VERIFY YOUR AGE', 'Popup title.'),
  txt('ageText', 'Description', 'Age verification', 300, 'You must be 18 years of age or older…', 'Text under the heading.', true),
  txt('ageAccept', 'Accept button', 'Age verification', 30, 'YES', 'Text of the accept button.'),
  txt('ageDecline', 'Decline button', 'Age verification', 30, 'NO', 'Text of the decline button.'),
  txt('ageWarning', 'Decline warning message', 'Age verification', 200, 'You must be 18 years or older…', 'Shown after a visitor declines.'),
  numF('ageDays', 'Show popup after (days)', 'Age verification', 1, 365, '10', 'A visitor who accepted sees it again after this many days.'),
  sel('hdrWidth', 'Header width', 'Header', [{ value: 'custom', label: 'Custom width' }, { value: 'full', label: 'Full width' }], 'A floating bar with a max width, or edge to edge.'),
  numF('hdrMaxWidth', 'Max. width (px)', 'Header', 600, 1920, '1020', 'Only for Custom width. Gravity uses 1020.'),
  sel('hdrTopMargin', 'Enable top margin', 'Header', YES_NO, 'A small gap above the header.'),
  sel('hdrSeparator', 'Enable separator', 'Header', YES_NO, 'A thin line under the header.'),
  sel('hdrMenuWeight', 'Menu items font weight', 'Header', [{ value: 'regular', label: 'Regular' }, { value: 'medium', label: 'Medium' }, { value: 'semibold', label: 'Semi bold' }, { value: 'bold', label: 'Bold' }], 'Thickness of the menu links.'),
  sel('hdrOverlay', 'Enable banner overlay', 'Header', YES_NO, 'The header floats over the hero / banner. Off puts it above them.'),
  sel('annWidth', 'Announcement bar width', 'Announcement bar', [{ value: 'custom', label: 'Custom width' }, { value: 'full', label: 'Full width' }], 'A floating bar with a max width, or edge to edge.'),
  numF('annMaxWidth', 'Max width (px)', 'Announcement bar', 600, 1920, '940', 'Only for Custom width.'),
  sel('annSize', 'Text size', 'Announcement bar', [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }], 'Size of the announcement text.'),
  sel('annMode', 'Mode', 'Announcement bar', [{ value: 'marquee', label: 'Marquee' }, { value: 'slider', label: 'Slider' }, { value: 'static', label: 'Static (first message)' }], 'How messages show: scrolling, one at a time, or one fixed.'),
  sel('annAutoplay', 'Enable autoplay', 'Announcement bar', YES_NO, 'Slider mode only.'),
  numF('annDelay', 'Rotate slides after every (seconds)', 'Announcement bar', 1, 600, '3', 'Slider mode only.'),
  sel('annEffect', 'Slider effect', 'Announcement bar', [{ value: 'slide', label: 'Slide' }, { value: 'fade', label: 'Fade' }], 'Slider mode only.'),
  sel('annArrows', 'Show arrows', 'Announcement bar', YES_NO, 'Slider mode only.'),
  numF('annSpeed', 'Marquee speed (seconds per loop)', 'Announcement bar', 1, 3600, '60', 'Lower is faster. Marquee mode only.'),
  sel('annDirection', 'Marquee direction', 'Announcement bar', [{ value: 'left', label: 'Right to left' }, { value: 'right', label: 'Left to right' }], 'Marquee mode only.'),
  sel('annTopMargin', 'Apply top spacing', 'Announcement bar', YES_NO, 'A small gap above the bar.'),
  numF('annPadTop', 'Spacing top (px)', 'Announcement bar', 0, 60, '10', 'Space above the bar.'),
  numF('annPadBottom', 'Spacing bottom (px)', 'Announcement bar', 0, 60, '10', 'Space below the bar.'),
  { key: 'custom.ftBgImage', label: 'Background image (optional)', group: 'Footer', control: { kind: 'image' }, helpText: 'A picture behind the footer.' },
  numF('ftOverlay', 'Background image overlay (%)', 'Footer', 0, 100, '80', 'How dark the layer over the picture is.'),
  sel('ftLogoPos', 'Logo position', 'Footer', [{ value: 'center', label: 'Center' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }], 'Works only when Marquee text is empty.'),
  numF('ftLogoWidth', 'Logo width (px)', 'Footer', 60, 900, '370', 'Width of the footer logo.'),
  txt('ftMarquee', 'Marquee text', 'Footer', 200, 'Free delivery on all orders', 'Scrolling text; when set it replaces the footer logo.'),
  sel('ftBorder', 'Apply bottom border', 'Footer', YES_NO, 'A line above the copyright row.'),
  sel('ftHeadWeight', 'Block heading font weight', 'Footer', [{ value: 'regular', label: 'Regular' }, { value: 'medium', label: 'Medium' }, { value: 'semibold', label: 'Semi bold' }, { value: 'bold', label: 'Bold' }], 'Thickness of footer column headings.'),
  sel('ftPayment', 'Show payment icons', 'Footer', SHOW_HIDE, 'Payment icons in the bottom row.'),
  sel('ftSocial', 'Show social media', 'Footer', SHOW_HIDE, 'Social icons in the footer top row.'),
  { key: 'custom.ftBottomLogo', label: 'Bottom logo', group: 'Footer', control: { kind: 'image' }, helpText: 'The giant wordmark under the footer. Empty uses your store name.' },
  numF('ftPadTop', 'Section spacing: top (px)', 'Footer', 0, 160, '40', 'Space above the footer.'),
  numF('ftPadBottom', 'Section spacing: bottom (px)', 'Footer', 0, 160, '0', 'Space below the footer.'),
  sel('pdpSticky', 'Sticky add to cart', 'Product page', SHOW_HIDE, 'A small card with the Add to cart button follows the shopper once the main button scrolls out of view.'),
  sel('pdpPayment', 'Payment icons under the buy button', 'Product page', SHOW_HIDE, 'Shows the payment icons from your footer under "Secure checkout with".'),
  txt('pdpPaymentHeading', 'Payment icons heading', 'Product page', 60, 'Secure checkout with', 'Text above the payment icons.'),
  sel('pdpCountdown', 'Product countdown timer', 'Product page', YES_NO, 'A count down under the price, e.g. for a sale that ends.'),
  txt('pdpCountdownHeading', 'Countdown heading', 'Product page', 60, 'Hurry! Offer ends in', 'Text above the timer.'),
  txt('pdpCountdownEnd', 'Countdown ends on', 'Product page', 20, '2026-12-31 23:59', 'Date and time (YYYY-MM-DD HH:MM). The timer hides itself when it ends.'),
  sel('productPagination', 'Product list loading', 'Pagination', [{ value: 'pages', label: 'Numbered pages' }, { value: 'more', label: 'Load more button' }, { value: 'infinite', label: 'Infinite scroll' }], 'How more products appear on collection, category and search pages.'),
  sel('promoShow', 'Show promo popup', 'Promo popup', YES_NO, 'A popup with an offer shown to visitors once in a while.'),
  { key: 'custom.promoImage', label: 'Popup image', group: 'Promo popup', control: { kind: 'image' }, helpText: 'Optional photo on the left of the popup.' },
  txt('promoHeading', 'Heading', 'Promo popup', 80, 'Get 10% off', 'Popup title.'),
  txt('promoText', 'Text', 'Promo popup', 220, 'Join our list for early access to new drops.', 'Short text under the heading.', true),
  txt('promoButton', 'Button label', 'Promo popup', 30, 'Shop now', 'Text of the button.'),
  txt('promoLink', 'Button link', 'Promo popup', 200, '/collections', 'Where the button goes (a page on your store such as /collections, or an https link).'),
  numF('promoDelay', 'Show after (seconds)', 'Promo popup', 0, 120, '5', 'How long a visitor is on the page before the popup opens.'),
  numF('promoDays', 'Show again after (days)', 'Promo popup', 1, 90, '7', 'A visitor who closes it sees it again after this many days.'),
  sel('pdpRelated', 'Product recommendations', 'Product page', SHOW_HIDE, 'The "You may also like" row under the product.'),
  txt('pdpRelatedHeading', 'Recommendations heading', 'Product page', 60, 'You May Also Like', 'Title of the recommendations row.'),
  numF('pdpRelatedCount', 'Recommendations to show', 'Product page', 2, 4, '4', 'How many products the row shows (2 to 4).'),
  sel('pdpRecent', 'Recently viewed row', 'Product page', SHOW_HIDE, 'Products this shopper looked at before, under the product.'),
  txt('themeCss', 'Custom CSS', 'Custom CSS', 6000, '.gv-root h1 { letter-spacing: 0; }', 'Your own CSS for the whole store. Imports and scripts are removed.', true),
];
