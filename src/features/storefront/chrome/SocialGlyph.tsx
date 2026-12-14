import type { ReactNode } from 'react';
import { isSafeIconPath } from './iconPath';

/**
 * The glyph inside a footer social button. A seller-chosen icon (uploaded image, or a brand picked from the icon library and
 * saved as SVG path data) wins; otherwise `children` (the theme's own built-in glyph for facebook, instagram…) is drawn.
 * Every theme's footer uses this, so a new platform needs no theme change.
 */
export function SocialGlyph({ settings, size, children }: { settings: Record<string, unknown> | undefined; size: number; children: ReactNode }) {
  // A stale custom icon left over after the seller switched back to a known platform must not override that platform's glyph.
  if (settings?.platform !== 'custom') return <>{children}</>;
  const iconUrl = typeof settings?.iconUrl === 'string' ? settings.iconUrl : '';
  if (iconUrl) return <img src={iconUrl} alt="" width={size} height={size} style={{ width: size, height: size, objectFit: 'contain' }} />;
  const d = settings?.iconPath;
  if (isSafeIconPath(d)) return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable={false} fill="currentColor"><path d={d} /></svg>;
  return <>{children}</>;
}
