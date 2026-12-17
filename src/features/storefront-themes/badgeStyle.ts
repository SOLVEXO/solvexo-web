import type { CSSProperties } from 'react';
import { textStyle } from './textStyle';

/** No-code BADGE look (a small label drawn as a pill / tag / sticker). Stored as an object: `settings.eyebrowBadge` on any section
 *  (restyles its small label) and `settings.badge` on a Free Layout "Badge" item. Every key is optional; unset = no badge look.
 *  Text options (size, weight, font, spacing, shadow, gradient...) reuse the shared text style keys.
 *  Keep the key list and ranges equal to the API (`validateBadgeStyle`) and the editor (`BadgeStylePanel`). */
export const BADGE_NUMS: Record<string, [number, number]> = {
  radius: [0, 999], tilt: [-180, 180], padX: [0, 200], padY: [0, 100], borderWidth: [0, 20], bgAngle: [0, 360],
  shadowX: [-100, 100], shadowY: [-100, 100], shadowBlur: [0, 200], gap: [0, 60], badgeOpacity: [0, 100],
};
export const BADGE_ENUMS: Record<string, string[]> = {
  borderStyle: ['solid', 'dashed', 'dotted', 'double'],
  align: ['left', 'center', 'right'],
  iconPosition: ['before', 'after'],
  position: ['above', 'below', 'left', 'right'],
};
export const BADGE_COLORS = ['bg', 'bgTo', 'color', 'borderColor', 'shadowColor'];
/** The look keys that make something a badge; text keys alone do not (they just restyle the text). */
export const BADGE_LOOK_KEYS = [...Object.keys(BADGE_NUMS), 'borderStyle', ...BADGE_COLORS, 'icon'];

/** Where the small label sits relative to the heading (any section). Unset = above, the theme's own place. */
export function eyebrowPosition(raw: unknown): 'above' | 'below' | 'left' | 'right' {
  const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).position : undefined;
  return p === 'below' || p === 'left' || p === 'right' ? p : 'above';
}

export interface BadgeLook { className: string; style: CSSProperties; icon?: string; iconPosition: 'before' | 'after'; align?: 'left' | 'center' | 'right' }

/** Turns a badge object into className + inline style for the badge element. Returns null when the seller set nothing. */
export function badgeLook(raw: unknown): BadgeLook | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const s = raw as Record<string, unknown>;
  const hex = (k: string) => (typeof s[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(s[k] as string) ? (s[k] as string) : undefined);
  const n = (k: string) => {
    const v = s[k]; const r = BADGE_NUMS[k];
    return typeof v === 'number' && Number.isFinite(v) && r ? Math.max(r[0], Math.min(r[1], v)) : undefined;
  };
  const en = (k: string) => (typeof s[k] === 'string' && BADGE_ENUMS[k].includes(s[k] as string) ? (s[k] as string) : undefined);
  const icon = typeof s.icon === 'string' && s.icon.trim() ? s.icon.trim().slice(0, 12) : undefined;

  const hasLook = BADGE_LOOK_KEYS.some(k => (k in BADGE_NUMS ? n(k) !== undefined : k === 'borderStyle' ? en(k) !== undefined : k === 'icon' ? !!icon : hex(k) !== undefined));
  const ts = textStyle(s, 'b');
  if (!hasLook && !ts.classes.length) return null;

  const style: Record<string, string | number> = { ...ts.vars };
  if (hasLook) {
    style.display = 'inline-flex'; style.alignItems = 'center'; style.maxWidth = '100%';
    style.gap = `${n('gap') ?? 6}px`;
    const py = n('padY'), px = n('padX');
    style.padding = `${py ?? 5}px ${px ?? 12}px`;
    const bg = hex('bg'), to = hex('bgTo');
    if (bg && to) style.backgroundImage = `linear-gradient(${n('bgAngle') ?? 135}deg, ${bg}, ${to})`;
    else if (bg) style.backgroundColor = bg;
    else if (to) style.backgroundColor = to;
    const c = hex('color'); if (c) style.color = c;
    const bw = n('borderWidth');
    if (bw) { style.borderWidth = bw; style.borderStyle = en('borderStyle') ?? 'solid'; style.borderColor = hex('borderColor') ?? 'currentColor'; }
    const r = n('radius'); style.borderRadius = r ?? 999;
    const sb = n('shadowBlur'), sx = n('shadowX'), sy = n('shadowY'), sc = hex('shadowColor');
    if (sb !== undefined || sx !== undefined || sy !== undefined || sc) style.boxShadow = `${sx ?? 0}px ${sy ?? 4}px ${sb ?? 12}px ${sc ?? 'rgba(0,0,0,.25)'}`;
    const t = n('tilt'); if (t) style.transform = `rotate(${t}deg)`;
    const op = n('badgeOpacity'); if (op !== undefined && op < 100) style.opacity = op / 100;
    style.lineHeight = style.lineHeight ?? 1.2;
    style.unicodeBidi = 'plaintext';
  }
  const pos = en('iconPosition');
  return { className: ts.classes.join(' '), style: style as CSSProperties, icon, iconPosition: pos === 'after' ? 'after' : 'before', align: en('align') as BadgeLook['align'] };
}
