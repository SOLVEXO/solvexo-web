import type { CSSProperties } from 'react';
import { freshcartTheme as t } from '../theme.config';

export type FreshcartButtonVariant = 'primary' | 'outline' | 'dark';

export function freshcartButtonStyle(variant: FreshcartButtonVariant = 'primary'): CSSProperties {
  if (variant === 'outline') {
    return {
      background: 'transparent',
      color: t.colors.ink,
      borderColor: t.colors.borderStrong,
    };
  }
  if (variant === 'dark') {
    return {
      background: t.colors.dark,
      color: t.colors.darkInk,
      borderColor: t.colors.dark,
    };
  }
  return {
    background: t.colors.accent,
    color: t.colors.accentInk,
    borderColor: t.colors.accent,
  };
}

export function freshcartCssVars(): CSSProperties {
  return {
    '--fc-bg': t.colors.bg,
    '--fc-border': t.colors.border,
    '--fc-muted': t.colors.inkMuted,
    '--fc-accent': t.colors.accent,
    '--fc-accent-hover': `color-mix(in srgb, ${t.colors.accent} 82%, #000)`,
    '--fc-banner': t.colors.banner,
    '--fc-footer': t.colors.footer,
    '--fc-ink': t.colors.ink,
    '--fc-btn-h': t.buttonHeightPx,
    '--fc-field-r': t.fieldRadiusPx,
    '--fc-card-r': t.cardRadiusPx,
  } as CSSProperties;
}

export function freshcartControlStyle(invalid?: boolean): CSSProperties {
  return {
    width: '100%',
    minHeight: 46,
    padding: '10px 18px',
    borderRadius: t.fieldRadiusPx,
    background: t.colors.bg,
    color: t.colors.ink,
    fontFamily: t.fonts.body,
    fontSize: 14,
    outline: 'none',
    border: `1px solid ${invalid ? t.colors.danger : t.colors.borderStrong}`,
  };
}
