/* eslint-disable react-refresh/only-export-components -- the context provider lives with the component that reads it */
import { createContext, useContext, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { BLOCK_STYLE_CSS } from './blockStyle';
import { badgeLook } from './badgeStyle';

/** The small label above a section heading. Every theme draws it through this component, so a section's "Label look" (`settings.eyebrowBadge`)
 *  turns it into a pill / tag / sticker in ANY theme. No look set = exactly the theme's own text. */
const EyebrowBadgeContext = createContext<unknown>(null);

export function EyebrowBadgeProvider({ value, children }: { value: unknown; children: ReactNode }) {
  return <EyebrowBadgeContext.Provider value={value ?? null}>{children}</EyebrowBadgeContext.Provider>;
}

export function Eyebrow({ as = 'p', className, style, children, ...rest }: HTMLAttributes<HTMLElement> & { as?: 'p' | 'span' | 'small' }) {
  const raw = useContext(EyebrowBadgeContext);
  const look = badgeLook(raw);
  const Tag = as;
  if (!look) return <Tag className={className} style={style} {...rest}>{children}</Tag>;
  // the theme's own colour / size must not fight the seller's badge: only spacing stays on the outer element
  const outer: CSSProperties = { ...style, ...(look.align ? { textAlign: look.align, display: as === 'p' ? undefined : 'block' } : {}) };
  return (
    <Tag className={className} style={outer} {...rest}>
      <style href="sx-block-style" precedence="low">{BLOCK_STYLE_CSS}</style>
      <span className={look.className} style={look.style}>
        {look.icon && look.iconPosition === 'before' && <span aria-hidden>{look.icon}</span>}
        <span>{children}</span>
        {look.icon && look.iconPosition === 'after' && <span aria-hidden>{look.icon}</span>}
      </span>
    </Tag>
  );
}

/** A free-standing badge (Free Layout "Badge" item). */
export function BadgeChip({ text, badge, ink, bg }: { text: string; badge: unknown; ink?: string; bg?: string }) {
  const look = badgeLook(badge);
  const base: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 999, fontWeight: 700, fontSize: 13, lineHeight: 1.2, backgroundColor: ink, color: bg, unicodeBidi: 'plaintext' };
  const wrap: CSSProperties = look?.align ? { textAlign: look.align } : {};
  return (
    <div style={wrap}>
      <style href="sx-block-style" precedence="low">{BLOCK_STYLE_CSS}</style>
      <span className={look?.className} style={look ? { ...base, ...look.style } : base}>
        {look?.icon && look.iconPosition === 'before' && <span aria-hidden>{look.icon}</span>}
        <span>{text}</span>
        {look?.icon && look.iconPosition === 'after' && <span aria-hidden>{look.icon}</span>}
      </span>
    </div>
  );
}
