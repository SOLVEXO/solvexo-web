import { newId, type BlockType, type CampaignBlock, type CampaignDesign, type CampaignKind, type CampaignRules, type FloatSpec, type IllustrationName, type IconName, type Props } from '@/features/storefront/campaigns/campaignTypes';

/**
 * Auto design: from "what do you want to say" to four finished, different designs, with no AI and no template lock-in.
 * The result is an ordinary campaign (blocks + design + rules), so the seller can change every single thing afterwards.
 * Colours are theme tokens (@primary, @accent, @bg ...), so the same design follows whichever theme / Brand Kit the store uses.
 */

export type PurposeKey = 'sale' | 'discount_code' | 'newsletter' | 'announcement' | 'delivery' | 'holiday' | 'free_shipping' | 'launch' | 'whatsapp' | 'age' | 'blank';

export interface DesignInput { purpose: PurposeKey; kind: CampaignKind; headline: string; body: string; buttonLabel: string; buttonHref: string; code?: string; imageUrl?: string }
export interface DesignVariant { key: string; label: string; design: CampaignDesign; rules: CampaignRules }

interface Art { ill: IllustrationName; icon: IconName; eyebrow: string; cards: { icon: IconName; title: string; subtitle: string }[] }
const ART: Record<PurposeKey, Art> = {
  sale: { ill: 'tag', icon: 'percent', eyebrow: 'Sale', cards: [{ icon: 'percent', title: 'Up to 50% off', subtitle: 'This week only' }, { icon: 'truck', title: 'Free delivery', subtitle: 'On selected items' }] },
  discount_code: { ill: 'gift', icon: 'gift', eyebrow: 'Special offer', cards: [{ icon: 'gift', title: 'A gift for you', subtitle: 'Use the code below' }, { icon: 'clock', title: 'Limited time', subtitle: 'While it lasts' }] },
  newsletter: { ill: 'mail', icon: 'mail', eyebrow: 'Stay in touch', cards: [{ icon: 'sparkles', title: 'New arrivals first', subtitle: 'Straight to your inbox' }, { icon: 'percent', title: 'Subscriber offers', subtitle: 'Only for our list' }] },
  announcement: { ill: 'megaphone', icon: 'megaphone', eyebrow: 'Important notice', cards: [{ icon: 'info', title: 'Please note', subtitle: 'Read the details' }, { icon: 'bell', title: 'We will keep you posted', subtitle: 'Updates here' }] },
  delivery: { ill: 'parcel', icon: 'truck', eyebrow: 'Delivery update', cards: [{ icon: 'truck', title: 'Free delivery', subtitle: 'On orders over 3,000' }, { icon: 'pin', title: 'All over the country', subtitle: 'Shipped from our warehouse' }] },
  holiday: { ill: 'calendar', icon: 'calendar', eyebrow: 'Holiday notice', cards: [{ icon: 'calendar', title: 'We are on a short break', subtitle: 'Orders ship after we return' }, { icon: 'heart', title: 'Thank you', subtitle: 'For being with us' }] },
  free_shipping: { ill: 'truck', icon: 'truck', eyebrow: 'Free shipping', cards: [{ icon: 'truck', title: 'Free delivery', subtitle: 'On every order' }, { icon: 'refresh', title: 'Easy returns', subtitle: 'Within 7 days' }] },
  launch: { ill: 'sparkle-burst', icon: 'sparkles', eyebrow: 'New', cards: [{ icon: 'sparkles', title: 'Just landed', subtitle: 'The new collection' }, { icon: 'clock', title: 'Early access', subtitle: 'Be the first' }] },
  whatsapp: { ill: 'megaphone', icon: 'whatsapp', eyebrow: 'Chat with us', cards: [{ icon: 'whatsapp', title: 'Order on WhatsApp', subtitle: 'We reply fast' }, { icon: 'clock', title: 'Open every day', subtitle: '9am to 9pm' }] },
  age: { ill: 'shield', icon: 'shield', eyebrow: 'Age check', cards: [] },
  blank: { ill: 'sparkle-burst', icon: 'sparkles', eyebrow: 'Hello', cards: [] },
};

export const PURPOSES: { key: PurposeKey; label: string; kind: CampaignKind; headline: string; body: string; button: string; href: string }[] = [
  { key: 'sale', label: 'Sale / offer', kind: 'popup', headline: 'Big sale is on', body: 'Up to 50% off on our best sellers. Grab yours before it ends.', button: 'Shop the sale', href: '/collections' },
  { key: 'discount_code', label: 'Discount code', kind: 'popup', headline: 'Here is 10% off your first order', body: 'Use this code at checkout.', button: 'Start shopping', href: '/collections' },
  { key: 'newsletter', label: 'Email signup', kind: 'popup', headline: 'Join our list, get 10% off', body: 'Be the first to hear about new products and private offers.', button: 'Subscribe', href: '' },
  { key: 'announcement', label: 'Important notice', kind: 'notice_banner', headline: 'Important notice', body: 'Write what your customers need to know here.', button: '', href: '' },
  { key: 'delivery', label: 'Delivery update', kind: 'notice_banner', headline: 'About online orders', body: 'Orders placed from 17 to 21 December will be dispatched on 22 December. Thank you for your patience.', button: '', href: '' },
  { key: 'holiday', label: 'Holiday notice', kind: 'notice_banner', headline: 'We are closed for the holidays', body: 'We will be back on Monday. You can still place orders and we will ship them when we return.', button: '', href: '' },
  { key: 'free_shipping', label: 'Free shipping bar', kind: 'top_bar', headline: 'Free delivery on orders over 3,000', body: '', button: 'Shop now', href: '/collections' },
  { key: 'launch', label: 'Launch / big event', kind: 'fullscreen', headline: 'Something new is coming', body: 'Our new collection drops soon. Be the first to see it.', button: 'Take me there', href: '/collections' },
  { key: 'whatsapp', label: 'WhatsApp button', kind: 'floating_button', headline: 'Chat on WhatsApp', body: '', button: 'Chat with us', href: 'https://wa.me/' },
  { key: 'age', label: 'Age check (18+)', kind: 'age_gate', headline: 'Are you 18 or older?', body: 'This store sells products for adults only. Please confirm your age to continue.', button: 'Yes, I am 18 or older', href: '' },
  { key: 'blank', label: 'Start from blank', kind: 'popup', headline: 'Your headline', body: 'Your message', button: 'Learn more', href: '' },
];

// ── block builders ──────────────────────────────────────────────────────────────
const b = (type: BlockType, props: Props, extra: Partial<CampaignBlock> = {}): CampaignBlock => ({ id: newId(), type, props, ...extra });
const fl = (x: number, y: number, o: Partial<FloatSpec> = {}): FloatSpec => ({ x, y, w: null, rotate: 0, z: 6, anim: 'none', mobile: 'show', ...o });

/** A brand-new element with sensible starter values (used by "Add element" in the editor). */
export function newBlock(type: BlockType, column = 1): CampaignBlock {
  const defaults: Record<BlockType, Props> = {
    heading: { text: 'Your headline', size: 30, weight: 700 },
    text: { text: 'Write a short message here.', size: 15 },
    button: { label: 'Shop now', action: 'link', href: '/collections', variant: 'solid', size: 'md' },
    image: { src: '', alt: '', fit: 'cover', ratio: '4:3' },
    video: { src: '', autoplay: false, controls: true },
    icon: { name: 'sparkles', size: 36 },
    illustration: { name: 'parcel', size: 180 },
    badge: { text: 'NEW', size: 12 },
    countdown: { mode: 'evergreen', minutes: 60, look: 'boxes', size: 28 },
    coupon: { code: 'WELCOME10', label: 'Your code', dashed: true },
    email_form: { placeholder: 'Your email address', buttonLabel: 'Subscribe', successText: 'Thank you! You are subscribed.', layout: 'inline' },
    float_card: { icon: 'truck', title: 'Free delivery', subtitle: 'On orders over 3,000', shadow: true },
    shape: { shape: 'circle', size: 120, opacity: 100 },
    divider: { look: 'line', thickness: 1, width: 100 },
    spacer: { height: 16 },
  };
  const blk: CampaignBlock = { id: newId(), type, props: { ...defaults[type] }, column };
  if (type === 'float_card') blk.float = fl(30, 20, { z: 6, anim: 'float' });
  if (type === 'shape') { blk.float = fl(15, 20, { z: 1 }); blk.props = { ...blk.props, color: '@accent', opacity: 35 }; }
  return blk;
}

type StyleKey = 'clean' | 'bold' | 'pattern' | 'minimal';
const STYLE_LABEL: Record<StyleKey, string> = { clean: 'Clean', bold: 'Bold', pattern: 'Patterned', minimal: 'Minimal' };

const isBar = (k: CampaignKind) => k === 'top_bar' || k === 'sticky_bar';

function rulesFor(kind: CampaignKind, purpose: PurposeKey): CampaignRules {
  switch (kind) {
    case 'top_bar': case 'notice_banner': return { trigger: 'load', pages: 'all', frequency: { mode: 'always' } };
    case 'sticky_bar': return { trigger: 'load', pages: 'all', frequency: { mode: 'always' } };
    case 'floating_button': return { trigger: 'load', pages: 'all', frequency: { mode: 'always' } };
    case 'age_gate': return { trigger: 'load', pages: 'all', frequency: { mode: 'days', days: 30 }, priority: 100 };
    case 'fullscreen': return { trigger: 'load', pages: 'home', frequency: { mode: 'once' }, priority: 50 };
    case 'slide_in': return { trigger: 'scroll', scrollPct: 40, pages: 'all', frequency: { mode: 'days', days: 3 } };
    case 'side_drawer': return { trigger: 'delay', delaySec: 6, pages: 'all', frequency: { mode: 'days', days: 3 } };
    default: return { trigger: purpose === 'newsletter' ? 'delay' : 'delay', delaySec: purpose === 'newsletter' ? 6 : 4, pages: 'all', frequency: { mode: 'days', days: purpose === 'newsletter' ? 7 : 2 }, audience: { devices: 'all' } };
  }
}

/** Text side of a design. */
function textBlocks(style: StyleKey, i: DesignInput, art: Art, inkColor: string | null, align: 'left' | 'center'): CampaignBlock[] {
  const col = inkColor ? { color: inkColor } : {};
  const out: CampaignBlock[] = [];
  const small = isBar(i.kind);
  if (!small && i.purpose !== 'blank') out.push(b('badge', { text: art.eyebrow, align, ...(style === 'bold' ? { bg: '@white', color: '@primary' } : { bg: '@accent', color: '@primary' }) }));
  out.push(b('heading', { text: i.headline, size: small ? 17 : i.kind === 'notice_banner' ? 40 : i.kind === 'fullscreen' ? 52 : 30, weight: 700, align, ...col }));
  if (i.body.trim() && !small) out.push(b('text', { text: i.body, size: i.kind === 'notice_banner' ? 18 : 15, align, ...(inkColor ? { color: inkColor, opacity: 85 } : { opacity: 80 }) }));
  if (i.purpose === 'discount_code') out.push(b('coupon', { code: i.code || 'WELCOME10', label: 'Your code', align, ...(style === 'bold' ? { color: '@white', borderColor: '@white' } : {}) }));
  if (i.purpose === 'launch' || (i.purpose === 'sale' && i.kind === 'fullscreen')) out.push(b('countdown', { mode: 'evergreen', minutes: 4320, look: style === 'bold' ? 'pill' : 'boxes', align, size: 30, ...(style === 'bold' ? { bg: '@white', color: '@primary' } : {}) }));
  if (i.purpose === 'newsletter') out.push(b('email_form', { buttonLabel: i.buttonLabel || 'Subscribe', placeholder: 'Your email address', layout: 'inline', successText: 'Thank you! Check your inbox.', consentText: 'You can unsubscribe at any time.', ...(style === 'bold' ? { bg: '@white', color: '@primary' } : {}) }));
  else if (i.buttonLabel.trim() && i.purpose !== 'age') {
    out.push(b('button', { label: i.buttonLabel, action: i.buttonHref ? 'link' : 'close', href: i.buttonHref || undefined, variant: 'solid', size: small ? 'sm' : 'md', align, ...(style === 'bold' ? { bg: '@white', color: '@primary' } : {}) }));
  }
  return out;
}

/** Picture side of a design: artwork with floating cards and soft decorations. */
function artBlocks(style: StyleKey, i: DesignInput, art: Art, cols: boolean): CampaignBlock[] {
  const out: CampaignBlock[] = [];
  if (i.imageUrl) out.push(b('image', { src: i.imageUrl, alt: '', ratio: '4:3', fit: 'cover', radius: style === 'pattern' ? 28 : 18 }, { column: 1 }));
  else out.push(b('illustration', { name: art.ill, size: cols ? 230 : 140, color: style === 'bold' ? '@white' : '@primary', color2: style === 'bold' ? '@accent' : '@accent', align: 'center' }, { column: 1 }));
  if (style === 'pattern' || style === 'bold') out.push(b('shape', { shape: style === 'pattern' ? 'arch' : 'circle', size: cols ? 250 : 150, color: style === 'pattern' ? '@primary' : '@white', opacity: style === 'pattern' ? 10 : 14 }, { float: fl(cols ? 21 : 50, cols ? 56 : 40, { z: 1 }) }));
  if (cols) {
    art.cards.forEach((c, n) => out.push(b('float_card', { ...c, ...(style === 'bold' ? {} : {}) }, { float: n === 0 ? fl(30, 17, { z: 6, anim: 'float' }) : fl(15, 87, { z: 6, anim: n === 1 ? 'sway' : 'float', mobile: 'hide' }) })));
    out.push(b('shape', { shape: 'dots', size: 90, color: style === 'bold' ? '@white' : '@primary', opacity: 30 }, { float: fl(4, 18, { z: 1, mobile: 'hide' }) }));
  }
  return out;
}

function build(style: StyleKey, i: DesignInput): CampaignDesign {
  const art = ART[i.purpose];
  const kind = i.kind;
  const bold = style === 'bold';
  const ink = bold ? '@white' : style === 'pattern' ? '@primary' : null;
  const bg: Props = bold ? { type: 'gradient', color: '@primary', color2: '@text', angle: 135 } : style === 'pattern' ? { type: 'pattern', color: '@bg', pattern: 'arches', patternColor: '@primary', patternOpacity: 13, patternSize: 56 } : { type: 'color', color: '@bg' };
  const border: Props = style === 'minimal' ? { width: 1, color: '@text', style: 'solid' } : {};
  const base: CampaignDesign = { blocks: [], columns: 1, background: bg, border, shadow: style === 'minimal' ? 'none' : isBar(kind) ? 'none' : 'medium', animationIn: undefined, textColor: bold ? '@white' : undefined };

  if (kind === 'floating_button') {
    return { ...base, background: { type: 'none' }, border: {}, shadow: 'none', textColor: undefined, shape: 'pill', closeButton: { show: false }, position: 'bottom-right', offsetX: 20, offsetY: 24, blocks: [b('button', { label: i.buttonLabel || 'Chat with us', action: 'link', href: i.buttonHref || 'https://wa.me/', newTab: true, variant: 'solid', size: 'lg', bg: i.purpose === 'whatsapp' ? '#25D366' : '@primary', color: '#ffffff', icon: i.purpose === 'whatsapp' ? 'whatsapp' : art.icon })] };
  }
  if (kind === 'age_gate') {
    return { ...base, width: 'sm', overlay: { on: true, opacity: 78, blur: 8, closeOnClick: false }, closeButton: { show: false }, blocks: [
      b('illustration', { name: 'shield', size: 90, color: bold ? '@white' : '@primary', color2: '@accent', align: 'center' }),
      b('heading', { text: i.headline, size: 26, align: 'center', weight: 700, ...(ink ? { color: ink } : {}) }),
      b('text', { text: i.body, align: 'center', size: 14, opacity: 85 }),
      b('button', { label: i.buttonLabel || 'Yes, I am 18 or older', action: 'close', variant: 'solid', full: true, ...(bold ? { bg: '@white', color: '@primary' } : {}) }),
      b('button', { label: 'No, take me back', action: 'link', href: 'https://www.google.com', variant: 'ghost', full: true }),
    ] };
  }
  if (isBar(kind)) {
    const hasBtn = !!i.buttonLabel.trim();
    return { ...base, columns: hasBtn ? 2 : 1, columnWidths: hasBtn ? [8, 3] : undefined, stackOnPhone: false, gap: 12, paddingX: 18, paddingY: 10, valign: 'center', background: bold ? bg : style === 'minimal' ? { type: 'color', color: '@text' } : { type: 'color', color: '@primary' }, textColor: style === 'minimal' ? '@bg' : '@white', border: {},
      blocks: [
        b('heading', { text: i.headline, size: 15, weight: 600, align: 'center', color: style === 'minimal' ? '@bg' : '@white' }, { column: 1 }),
        ...(hasBtn ? [b('button', { label: i.buttonLabel, action: i.buttonHref ? 'link' : 'close', href: i.buttonHref || undefined, variant: 'solid', size: 'sm', bg: '@white', color: '@primary', align: 'right' }, { column: 2 })] : []),
      ] };
  }
  const wide = kind === 'notice_banner' || kind === 'fullscreen' || (kind === 'popup' && style !== 'minimal' && style !== 'clean');
  const withArt = style !== 'minimal';
  if (wide && withArt) {
    const left = artBlocks(style, i, art, true);
    const right = textBlocks(style, i, art, ink, 'left').map(x => ({ ...x, column: 2 }));
    return {
      ...base, columns: 2, columnWidths: kind === 'popup' ? [5, 6] : [5, 6], gap: 28, valign: 'center', width: kind === 'popup' ? 'xl' : 'full', maxWidth: kind === 'notice_banner' ? 1240 : undefined,
      minHeight: kind === 'fullscreen' ? 520 : kind === 'notice_banner' ? 360 : undefined, paddingX: kind === 'notice_banner' ? 48 : 40, paddingY: kind === 'notice_banner' ? 44 : 40,
      shape: 'rounded', radius: kind === 'notice_banner' ? 28 : 22,
      closeButton: { show: kind !== 'notice_banner' ? true : false }, blocks: [...left, ...right],
    };
  }
  // narrow layouts (slide-in, drawer, simple popups): one column, artwork on top
  const art1 = withArt ? [b('illustration', { name: art.ill, size: 120, color: bold ? '@white' : '@primary', color2: '@accent', align: 'center' })] : [];
  const text = textBlocks(style, i, art, ink, 'center');
  return { ...base, columns: 1, gap: 16, width: kind === 'slide_in' ? 'xs' : kind === 'side_drawer' ? 'sm' : 'md', blocks: [...art1, ...text], valign: 'center', shape: style === 'pattern' && kind === 'popup' ? 'arch' : undefined, closeButton: { show: kind !== 'notice_banner' } };
}

/** Four finished designs for the same message. */
export function generateDesigns(input: DesignInput): DesignVariant[] {
  const keys: StyleKey[] = input.kind === 'floating_button' ? ['clean'] : isBar(input.kind) || input.kind === 'age_gate' ? ['clean', 'bold', 'minimal'] : ['pattern', 'bold', 'clean', 'minimal'];
  return keys.map(k => ({ key: k, label: STYLE_LABEL[k], design: build(k, input), rules: rulesFor(input.kind, input.purpose) }));
}
