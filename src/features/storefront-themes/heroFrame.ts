import type { CSSProperties } from 'react';

/**
 * Seller-controlled frame of a hero slideshow (same in every theme): how wide the banner is, the gap around it
 * and its corner radius. Every field is optional; missing = the theme's own look.
 *   bannerWidth: 'contained' (theme page width, gaps) | 'full' (edge to edge, keeps the top gap) | 'screen' (no gaps at all).
 */
export interface HeroFrameDefaults {
  /** The theme's default top gap in px. */
  top: number;
  /** The theme's default left/right gap, any CSS length. */
  side: string;
  /** The theme's default corner radius (number = px, or any CSS value). */
  radius: number | string;
  /** The theme's own max width (px) or null. */
  maxWidth: number | string | null;
}

const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;

export function heroFrame(settings: Record<string, unknown>, d: HeroFrameDefaults) {
  const mode = settings.bannerWidth === 'full' || settings.bannerWidth === 'screen' ? (settings.bannerWidth as 'full' | 'screen') : 'contained';
  const gapTop = num(settings.gapTop, 0, 200);
  const gapSide = num(settings.gapSide, 0, 200);
  const radius = num(settings.cornerRadius, 0, 80);

  const top = gapTop ?? (mode === 'screen' ? 0 : d.top);
  const side = gapSide != null ? `${gapSide}px` : mode === 'contained' ? d.side : '0px';
  const cornerRadius: number | string = radius ?? (mode === 'screen' ? 0 : d.radius);
  const userMax = num(settings.maxWidth, 320, 2400);
  const maxWidth: number | string | null = mode === "contained" ? (userMax ?? d.maxWidth) : userMax;

  const section: CSSProperties = { padding: `${top}px ${side} 0` };
  const box: CSSProperties = { borderRadius: cornerRadius, ...(maxWidth ? { maxWidth } : { maxWidth: 'none' }) };
  return { mode, section, box, top, side, radius: cornerRadius, maxWidth };
}
