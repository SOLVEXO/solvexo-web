import type { CSSProperties } from 'react';
import { gravityTheme as t } from '../theme.config';

/** Style recipes of the Gravity booking page + section (prefix gxb-): dark glass panel, sharp edges, micro-labels. */
export const gxbGlass: CSSProperties = {
  background: `color-mix(in srgb, ${t.colors.ink} 6%, transparent)`,
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: `1px solid ${t.colors.border}`,
  borderRadius: 0,
};

export const gxbField: CSSProperties = {
  width: '100%',
  minHeight: 44,
  padding: '8px 12px',
  borderRadius: 0,
  background: 'transparent',
  color: 'inherit',
  border: `1px solid ${t.colors.borderStrong}`,
  fontFamily: 'inherit',
  fontSize: 14,
};

export const gxbMicro: CSSProperties = { fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 600 };
export const gxbMuted: CSSProperties = { color: t.colors.inkMuted };

export function gxbBtn(solid = true): CSSProperties {
  return {
    minHeight: 44, padding: '0 22px', borderRadius: 0, cursor: 'pointer', fontFamily: 'inherit',
    ...gxbMicro,
    background: solid ? t.colors.accent : 'transparent',
    color: solid ? t.colors.accentInk : 'inherit',
    border: `1px solid ${solid ? t.colors.accent : t.colors.borderStrong}`,
  };
}
