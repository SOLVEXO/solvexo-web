/** Popups & Banners ("campaigns"): the shape of a campaign. Keep in step with the API allow-lists in
 *  `solvexo-api/src/popups-banners/campaign-validate.util.ts` (block types, prop names, ranges). */

export const CAMPAIGN_KINDS = ['notice_banner', 'top_bar', 'popup', 'slide_in', 'side_drawer', 'fullscreen', 'sticky_bar', 'floating_button', 'age_gate'] as const;
export type CampaignKind = (typeof CAMPAIGN_KINDS)[number];

export const KIND_INFO: Record<CampaignKind, { label: string; hint: string; slot: 'top' | 'overlay' | 'corner' }> = {
  notice_banner: { label: 'Notice banner', hint: 'A wide notice at the top of the page (holiday, delivery update, important news)', slot: 'top' },
  top_bar: { label: 'Top bar', hint: 'A thin strip above the header (sale, free delivery)', slot: 'top' },
  popup: { label: 'Popup', hint: 'A box in the middle of the screen (offer, discount code, newsletter)', slot: 'overlay' },
  slide_in: { label: 'Slide-in card', hint: 'A small card in a corner (soft offer, invite)', slot: 'corner' },
  side_drawer: { label: 'Side drawer', hint: 'A panel that slides in from the side', slot: 'overlay' },
  fullscreen: { label: 'Full screen', hint: 'Covers the whole screen (launch, big sale)', slot: 'overlay' },
  sticky_bar: { label: 'Sticky bottom bar', hint: 'A bar fixed to the bottom (WhatsApp order, countdown)', slot: 'corner' },
  floating_button: { label: 'Floating button', hint: 'A round or pill button in a corner (WhatsApp, call)', slot: 'corner' },
  age_gate: { label: 'Age / country gate', hint: 'Asks before the site opens (18+ products)', slot: 'overlay' },
};

export const BLOCK_TYPES = ['heading', 'text', 'button', 'image', 'video', 'icon', 'illustration', 'badge', 'countdown', 'coupon', 'email_form', 'float_card', 'shape', 'divider', 'spacer'] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const BLOCK_INFO: Record<BlockType, { label: string; hint: string }> = {
  heading: { label: 'Heading', hint: 'Big title' },
  text: { label: 'Text', hint: 'Paragraph' },
  button: { label: 'Button', hint: 'Link, close, or copy a code' },
  image: { label: 'Image', hint: 'Photo or artwork' },
  video: { label: 'Video', hint: 'mp4 / webm / YouTube / Vimeo' },
  icon: { label: 'Icon', hint: 'Small symbol' },
  illustration: { label: 'Illustration', hint: 'Ready artwork (parcel, truck, gift...)' },
  badge: { label: 'Badge', hint: 'Small label like NEW or -20%' },
  countdown: { label: 'Countdown', hint: 'Timer to a date or a fresh timer per visitor' },
  coupon: { label: 'Coupon code', hint: 'Code with a copy button' },
  email_form: { label: 'Email signup', hint: 'Collects email for your list' },
  float_card: { label: 'Floating card', hint: 'Small card with icon and two lines' },
  shape: { label: 'Decoration', hint: 'Circle, blob, arch, dots, wave...' },
  divider: { label: 'Divider', hint: 'Line or ornament' },
  spacer: { label: 'Space', hint: 'Empty gap' },
};

export const ICON_NAMES = ['truck', 'box', 'gift', 'tag', 'star', 'clock', 'pin', 'bag', 'heart', 'shield', 'percent', 'phone', 'whatsapp', 'mail', 'fire', 'sparkles', 'check', 'bell', 'calendar', 'megaphone', 'moon', 'cake', 'credit-card', 'refresh', 'globe', 'leaf', 'zap', 'crown', 'info', 'alert', 'user', 'map', 'camera', 'music', 'coffee', 'sun', 'snowflake', 'flag', 'thumbs-up', 'wallet'] as const;
export type IconName = (typeof ICON_NAMES)[number];
export const ILLUSTRATION_NAMES = ['parcel', 'truck', 'gift', 'bag', 'pin', 'megaphone', 'tag', 'calendar', 'moon', 'sparkle-burst', 'mail', 'shield'] as const;
export type IllustrationName = (typeof ILLUSTRATION_NAMES)[number];
export const SHAPE_NAMES = ['circle', 'blob', 'arch', 'ring', 'dots', 'stripes', 'wave', 'square', 'triangle', 'star', 'diamond', 'cross'] as const;
export const PATTERN_NAMES = ['dots', 'grid', 'diagonal', 'arches', 'waves', 'crosses', 'confetti', 'stars'] as const;

export interface FloatSpec { x: number; y: number; w: number | null; rotate: number; z: number; anim: 'none' | 'float' | 'pulse' | 'spin' | 'bounce' | 'sway'; mobile: 'show' | 'hide' }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Props = Record<string, any>;
export interface CampaignBlock { id: string; type: BlockType; column?: number; hidden?: boolean; props: Props; float?: FloatSpec | null; style?: Props }

export interface CampaignDesign {
  columns?: number; columnWidths?: number[]; gap?: number; valign?: 'start' | 'center' | 'end' | 'stretch'; stackOnPhone?: boolean;
  shape?: 'rounded' | 'square' | 'arch' | 'pill' | 'blob' | 'ticket'; radius?: number;
  width?: 'auto' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full'; maxWidth?: number; minHeight?: number; paddingX?: number; paddingY?: number;
  position?: 'center' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'; offsetX?: number; offsetY?: number;
  shadow?: 'none' | 'soft' | 'medium' | 'strong' | 'glow'; textColor?: string; fontScale?: number; font?: 'theme' | 'serif' | 'mono' | 'rounded';
  animationIn?: string; animationOut?: string; speed?: 'fast' | 'normal' | 'slow'; autoCloseSec?: number; lockScroll?: boolean; sticky?: boolean; fullBleed?: boolean; minimizable?: boolean; teaserText?: string;
  background?: Props; border?: Props; overlay?: Props; closeButton?: Props;
  blocks: CampaignBlock[];
}

export interface CampaignRules {
  trigger?: 'load' | 'delay' | 'scroll' | 'exit' | 'cart_add' | 'click'; delaySec?: number; scrollPct?: number; clickId?: string;
  pages?: 'all' | 'home' | 'product' | 'collection' | 'cart' | 'blog' | 'custom'; pageList?: string[]; excludePaths?: string[];
  priority?: number; minPageViews?: number; maxPerSession?: number;
  audience?: { visitor?: 'all' | 'new' | 'returning'; auth?: 'all' | 'guest' | 'logged_in'; cart?: 'any' | 'empty' | 'has_items'; devices?: 'all' | 'desktop' | 'mobile'; countries?: string[]; languages?: string[]; cartMinValue?: number; segmentId?: string };
  schedule?: { startAt?: string; endAt?: string; days?: number[]; fromTime?: string; toTime?: string };
  frequency?: { mode?: 'always' | 'once' | 'session' | 'days'; days?: number; afterConvert?: 'never' | 'normal' };
}

/** What a shopper's browser receives. */
export interface PublicCampaign { id: string; kind: CampaignKind; design: CampaignDesign; rules: CampaignRules; v: number }

export interface CampaignStats { views: number; clicks: number; closes: number; conversions: number }
export interface SellerCampaign { _id: string; name: string; kind: CampaignKind; status: 'draft' | 'live' | 'paused'; design: CampaignDesign; rules: CampaignRules; stats: CampaignStats; updatedAt: string; publishedAt: string | null }
export interface SellerCampaignSummary { _id: string; name: string; kind: CampaignKind; status: 'draft' | 'live' | 'paused'; stats: CampaignStats; schedule: NonNullable<CampaignRules['schedule']>; trigger: string; pages: string; updatedAt: string; publishedAt: string | null; blockCount: number; bgColor: string | null; bgImage: string | null }

/** The theme's own colours / font / button shape; campaigns only ever use these (plus the seller's explicit colours). */
export interface ThemeTokens { primary: string; bg: string; text: string; accent: string; font: string; buttonRadius: string; imageRadius: string }

export type CampaignAction = { type: 'link'; href: string; newTab: boolean } | { type: 'close' } | { type: 'dismiss' } | { type: 'copy'; text: string } | { type: 'subscribed' };

export function newId(): string { return Math.random().toString(36).slice(2, 10); }
