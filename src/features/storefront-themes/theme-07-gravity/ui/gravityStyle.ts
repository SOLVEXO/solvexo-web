import type { CSSProperties } from 'react';
import { gravityTheme as t } from '../theme.config';

export type GravityButtonVariant = 'primary' | 'outline' | 'dark';

export function gravityButtonStyle(variant: GravityButtonVariant = 'primary'): CSSProperties {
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

export function gravityCssVars(): CSSProperties {
  return {
    '--gv-bg': t.colors.bg,
    '--gv-border': t.colors.border,
    '--gv-muted': t.colors.inkMuted,
    '--gv-accent': t.colors.accent,
    '--gv-accent-hover': `color-mix(in srgb, ${t.colors.accent} 82%, #000)`,
    '--gv-banner': t.colors.banner,
    '--gv-footer': t.colors.footer,
    '--gv-ink': t.colors.ink,
    '--gv-btn-h': t.buttonHeightPx,
    '--gv-field-r': t.fieldRadiusPx,
    '--gv-card-r': t.cardRadiusPx,
  } as CSSProperties;
}

export function gravityControlStyle(invalid?: boolean): CSSProperties {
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
