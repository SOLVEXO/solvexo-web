import type { CSSProperties } from 'react';

/**
 * The look of the "Contact info" card and of a form's own styling. Every key is optional: a missing key means
 * "use the theme's own look". The same keys are checked by the API
 * (solvexo-api/src/common/store-content/contact-card.validator.ts): keep the two in step by hand.
 * Values are clamped again here and a colour is only used when it is a real #RRGGBB, so a bad value can never reach CSS.
 */
export type Settings = Record<string, unknown>;

export interface ContactCardColors { ink: string; inkMuted: string; bg: string; bgAlt: string; border: string }

export const INFO_ITEM_KINDS = ['address', 'phone', 'email', 'hours', 'website', 'custom'] as const;
export type InfoItemKind = (typeof INFO_ITEM_KINDS)[number];

const HEX = /^#[0-9a-fA-F]{6}$/;

/** A #RRGGBB colour or undefined. */
export const hexOf = (v: unknown): string | undefined => (typeof v === 'string' && HEX.test(v) ? v : undefined);

/** A finite number clamped to [lo, hi], or undefined when not set. */
export function numOf(v: unknown, lo: number, hi: number): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  return Math.min(hi, Math.max(lo, v));
}

const SHADOWS: Record<string, string> = {
  soft: '0 6px 24px rgba(0,0,0,.08)',
  strong: '0 16px 48px rgba(0,0,0,.18)',
};

/** The card's box: background, text colour, border, corners, padding, shadow. */
export function cardBoxStyle(s: Settings, c: ContactCardColors): CSSProperties {
  const borderColor = hexOf(s.cardBorderColor);
  const borderWidth = numOf(s.cardBorderWidth, 0, 8) ?? (borderColor ? 1 : 0);
  return {
    background: hexOf(s.cardBg) ?? c.bgAlt,
    color: hexOf(s.cardTextColor) ?? c.ink,
    borderRadius: numOf(s.cardRadius, 0, 60) ?? 16,
    padding: numOf(s.cardPadding, 0, 80) ?? 28,
    border: borderWidth > 0 ? `${borderWidth}px solid ${borderColor ?? c.border}` : 'none',
    boxShadow: typeof s.cardShadow === 'string' ? SHADOWS[s.cardShadow] : undefined,
  };
}

export type SocialShape = 'circle' | 'rounded' | 'plain';

export interface SocialLook {
  shape: SocialShape;
  /** null = the card's own text colour; 'brand' = each platform's real colour; 'custom' = `customColor`. */
  color: 'brand' | 'custom' | null;
  customColor: string | null;
  filled: boolean;
  /** Width and height of one button in px. */
  size: number;
}

/** What the footer already uses for its social icons (`readFooterOptions`), so the card matches it until the seller changes it. */
export interface FooterSocialDefaults {
  socialStyle?: 'plain' | 'circle' | 'square' | null;
  socialColor?: 'brand' | 'custom' | null;
  socialCustomColor?: string | null;
  socialFilled?: boolean;
  socialSize?: number | null;
}

/** The card's own social settings win; whatever it leaves empty comes from the footer's social look. */
export function resolveSocialLook(s: Settings, footer: FooterSocialDefaults = {}): SocialLook {
  const shape: SocialShape = s.socialShape === 'circle' || s.socialShape === 'rounded' || s.socialShape === 'plain'
    ? s.socialShape
    : footer.socialStyle === 'plain' ? 'plain' : footer.socialStyle === 'square' ? 'rounded' : 'circle';
  const color = s.socialColor === 'brand' || s.socialColor === 'custom' ? s.socialColor : (footer.socialColor ?? null);
  const customColor = hexOf(s.socialCustomColor) ?? hexOf(footer.socialCustomColor) ?? null;
  return {
    shape,
    color: color === 'custom' && !customColor ? null : color,
    customColor,
    filled: typeof s.socialFilled === 'boolean' ? s.socialFilled : !!footer.socialFilled,
    size: numOf(s.socialSize, 24, 72) ?? numOf(footer.socialSize, 24, 72) ?? 40,
  };
}

/** Each platform's own colour. X and TikTok are black, so they return `fallback` (the card's text colour). */
export function brandColor(platform: string, fallback: string): string {
  switch (platform) {
    case 'facebook': return '#1877F2';
    case 'instagram': return '#E4405F';
    case 'youtube': return '#FF0000';
    case 'linkedin': return '#0A66C2';
    case 'whatsapp': return '#25D366';
    default: return fallback;
  }
}

export const INSTAGRAM_GRADIENT = 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)';

/** White or near-black, whichever reads on this #rrggbb background. */
export function readableOn(bg: string | null | undefined): string {
  const m = /^#([0-9a-f]{6})$/i.exec(bg ?? '');
  if (!m) return '#fff';
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#111' : '#fff';
}

/** Where a line of the card points: a phone dials, an email writes, a website opens; everything else is plain text. */
export function infoItemHref(kind: string, value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (kind === 'phone') { const d = v.replace(/[^\d+]/g, ''); return d.length >= 5 ? `tel:${d}` : null; }
  if (kind === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : null;
  if (kind === 'website') return /^https:\/\//i.test(v) ? v : null;
  return null;
}

/** True when the form has a look the seller set (so a scoped stylesheet is needed). */
const LOOK_KEYS = [
  'formBg', 'formBorderColor', 'formBorderWidth', 'formRadius', 'formPadding', 'fieldBg', 'fieldBorderColor', 'fieldRadius',
  'labelColor', 'labelSize', 'buttonBg', 'buttonColor', 'buttonRadius', 'buttonFull',
] as const;
export const hasFormLook = (s: Settings): boolean => LOOK_KEYS.some(k => s[k] !== undefined && s[k] !== null && s[k] !== '' && s[k] !== false);

/** The scope class repeated: some themes style their form controls with their own `!important` rules, so ours must out-rank them. */
const prefix = (scope: string) => `.${scope}.${scope}.${scope}.${scope}`;

/** One `:is()` so a dropdown and a text box rank as high as an input (a theme may style them together the same way). */
const FIELD = (scope: string) => `${prefix(scope)} :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),select,textarea)`;

/**
 * A stylesheet that restyles the form drawn by the theme. Only the settings the seller changed produce a rule, so a form
 * with no look keeps its theme design. `!important` is needed because the themes style their controls inline.
 * `scope` must be a plain class name (letters and digits).
 */
export function formLookCss(scope: string, s: Settings): string {
  const rules: string[] = [];
  const box: string[] = [];
  const formBg = hexOf(s.formBg);
  const formBorder = hexOf(s.formBorderColor);
  const formBorderWidth = numOf(s.formBorderWidth, 0, 8);
  const formRadius = numOf(s.formRadius, 0, 60);
  const formPadding = numOf(s.formPadding, 0, 80);
  if (formBg) box.push(`background:${formBg} !important`);
  if (formBorder || formBorderWidth !== undefined) {
    const w = formBorderWidth ?? 1;
    box.push(w > 0 ? `border:${w}px solid ${formBorder ?? 'currentColor'} !important` : 'border:none !important');
  } else if (formBg || formRadius !== undefined) {
    // A theme's own edge line (e.g. a top rule) looks broken once the seller rounds or fills the form: drop it unless a border was chosen.
    box.push('border:none !important');
  }
  if (formRadius !== undefined) box.push(`border-radius:${formRadius}px !important`);
  if (formPadding !== undefined) box.push(`padding:${formPadding}px !important`);
  if (box.length) rules.push(`${prefix(scope)} form{${box.join(';')}}`);

  const field: string[] = [];
  const fieldBg = hexOf(s.fieldBg);
  const fieldBorder = hexOf(s.fieldBorderColor);
  const fieldRadius = numOf(s.fieldRadius, 0, 40);
  if (fieldBg) field.push(`background:${fieldBg} !important`);
  if (fieldBorder) field.push(`border:1px solid ${fieldBorder} !important`);
  if (fieldRadius !== undefined) field.push(`border-radius:${fieldRadius}px !important`);
  if (field.length) rules.push(`${FIELD(scope)}{${field.join(';')}}`);

  const label: string[] = [];
  const labelColor = hexOf(s.labelColor);
  const labelSize = numOf(s.labelSize, 11, 20);
  if (labelColor) label.push(`color:${labelColor} !important`);
  if (labelSize !== undefined) label.push(`font-size:${labelSize}px !important`);
  if (label.length) rules.push(`${prefix(scope)} label,${prefix(scope)} legend{${label.join(';')}}`);

  const btn: string[] = [];
  const buttonBg = hexOf(s.buttonBg);
  const buttonColor = hexOf(s.buttonColor);
  const buttonRadius = numOf(s.buttonRadius, 0, 40);
  if (buttonBg) btn.push(`background:${buttonBg} !important`);
  if (buttonColor) btn.push(`color:${buttonColor} !important`);
  if (buttonRadius !== undefined) btn.push(`border-radius:${buttonRadius}px !important`);
  if (s.buttonFull === true) btn.push('width:100% !important');
  if (btn.length) rules.push(`${prefix(scope)} button[type=submit],${prefix(scope)} button[type=submit]:hover{${btn.join(';')}}`);
  return rules.join('');
}

/** Layout of the form + info card row: which side the card is on and how wide it is. */
export function splitLayout(s: Settings): { infoLeft: boolean; infoPercent: number; gap: number } {
  return {
    infoLeft: s.infoPosition !== 'right',
    infoPercent: numOf(s.infoWidth, 25, 60) ?? 40,
    gap: numOf(s.layoutGap, 0, 80) ?? 24,
  };
}
