import type { CSSProperties } from 'react';
import { svcTheme as t } from '../theme.config';

export type SvcButtonVariant = 'primary' | 'outline' | 'dark';

/** Inline style of a Svc button; primary = filled accent, outline = accent border, dark = black pill. */
export function svcButtonStyle(variant: SvcButtonVariant): CSSProperties {
  if (variant === 'outline') return { background: 'transparent', color: t.colors.accent, borderColor: t.colors.accent };
  if (variant === 'dark') return { background: t.colors.dark, color: t.colors.darkInk, borderColor: t.colors.dark };
  return { background: t.colors.accent, color: t.colors.accentInk, borderColor: t.colors.accent };
}

/** CSS variables the sv- classes read; set on the root wrapper so merchant colours flow into the stylesheet. */
export function svcCssVars(): CSSProperties {
  return { '--sv-bg': t.colors.bg, '--sv-border': t.colors.border, '--sv-muted': t.colors.inkMuted, '--sv-accent': t.colors.accent, '--sv-btn-h': t.buttonHeightPx, '--sv-surface': `color-mix(in srgb, ${t.colors.bg} 35%, #fff)`, '--sv-alt': t.colors.bgAlt, '--sv-r-lg': t.radiusLg, '--sv-r-md': t.radiusMd, '--sv-r-sm': t.radiusSm, '--sv-field-r': t.fieldRadiusPx, '--sv-card-r': t.cardRadiusPx, '--sv-btn-r': t.buttonRadiusPx, '--sv-ink': t.colors.ink, '--sv-lime': t.colors.highlight, '--sv-lime-ink': t.colors.highlightInk } as CSSProperties as CSSProperties;
}

/** Shared look of text inputs, selects and textareas (also used by the phone field). */
export function svcControlStyle(invalid?: boolean): CSSProperties {
  return { width: '100%', minHeight: 44, padding: '10px 14px', borderRadius: t.fieldRadiusPx, background: t.colors.bg, color: t.colors.ink, fontFamily: t.fonts.body, fontSize: 14, outline: 'none', border: `1px solid ${invalid ? t.colors.danger : t.colors.borderStrong}` };
}
