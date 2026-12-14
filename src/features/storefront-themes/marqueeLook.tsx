import type { CSSProperties, ReactNode } from 'react';
import { ChromeIcon } from '@/features/storefront/chrome/ChromeIcon';

/** Headless marquee look: item icons / images and the separator between messages, shared by every theme's Marquee section. */

const num = (v: unknown, min: number, max: number): number | null => {
  const n = Number(v);
  return v !== '' && v != null && Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const hex = (v: unknown): string | undefined => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : undefined);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export interface MarqueeLook {
  /** Space between a message and its separator, and after the separator (px). */
  gap: number;
  /** The message's own icon / image placed before the text (or null). */
  before: (b: Record<string, any>) => ReactNode;
  /** The message's own icon / image placed after the text (or null). */
  after: (b: Record<string, any>) => ReactNode;
  /** The separator after the message. `dotClass` / `dotColor` draw the theme's default "*" when no custom separator is chosen. */
  separator: (dotClass: string, dotColor: string) => ReactNode;
}

export function marqueeLook(s: Record<string, any>, fontPx: number | null): MarqueeLook {
  const gap = num(s.itemGap, 0, 400) ?? 40;
  const iconSize = num(s.itemIconSize, 8, 300) ?? Math.round(Math.min(Math.max((fontPx ?? 28) * 1.1, 18), 120));
  const iconColor = hex(s.itemIconColor);
  const position = s.itemIconPosition === 'after' ? 'after' : 'before';

  const own = (b: Record<string, any>): ReactNode => {
    const url = str(b.iconUrl), path = str(b.iconPath), icon = str(b.icon);
    if (!url && !path && !icon) return null;
    return (
      <span aria-hidden className="inline-flex shrink-0 items-center" style={iconColor ? { color: iconColor } : undefined}>
        <ChromeIcon icon={icon || 'link'} iconUrl={url || undefined} iconPath={path || undefined} size={iconSize} />
      </span>
    );
  };

  const mode = s.separator === 'icon' || s.separator === 'none' ? s.separator : 'dot';
  const sepSize = num(s.separatorSize, 6, 300);
  const sepColor = hex(s.separatorColor);

  return {
    gap,
    before: b => (position === 'before' ? own(b) : null),
    after: b => (position === 'after' ? own(b) : null),
    separator: (dotClass, dotColor) => {
      if (mode === 'none') return null;
      if (mode === 'icon') {
        const url = str(s.sepIconUrl), path = str(s.sepIconPath), icon = str(s.sepIcon);
        if (!url && !path && !icon) return null;
        const style: CSSProperties = { color: sepColor ?? dotColor };
        return (
          <span aria-hidden className="inline-flex shrink-0 items-center" style={style}>
            <ChromeIcon icon={icon || 'link'} iconUrl={url || undefined} iconPath={path || undefined} size={sepSize ?? 24} />
          </span>
        );
      }
      return <span aria-hidden className={`${dotClass} text-2xl`} style={{ color: sepColor ?? dotColor, ...(sepSize ? { fontSize: sepSize, lineHeight: 1 } : {}) }}>*</span>;
    },
  };
}
