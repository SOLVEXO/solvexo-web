/* eslint-disable react-refresh/only-export-components -- the context provider lives with the component that reads it */
import { createContext, useContext, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { BLOCK_STYLE_CSS } from './blockStyle';
import { badgeLook, eyebrowPosition } from './badgeStyle';

/** The small label above a section heading. Every theme draws it through this component, so a section's "Label look" (`settings.eyebrowBadge`)
 *  turns it into a pill / tag / sticker in ANY theme. No look set = exactly the theme's own text. */
const EyebrowBadgeContext = createContext<unknown>(null);

export function EyebrowBadgeProvider({ value, children }: { value: unknown; children: ReactNode }) {
  return <EyebrowBadgeContext.Provider value={value ?? null}>{children}</EyebrowBadgeContext.Provider>;
}

/** The label and the heading are siblings in every theme's section header, so placement is plain CSS on their shared parent. */
const EYEBROW_POS_CSS = ':has(> .sx-eb-below){display:flex;flex-direction:column}.sx-eb-below{order:2;margin:8px 0 0!important}'
  + ':has(> .sx-eb-left),:has(> .sx-eb-right){display:flex;flex-flow:row wrap;align-items:baseline;gap:12px}.sx-eb-left,.sx-eb-right{margin:0!important}.sx-eb-right{order:2}';

export function Eyebrow({ as = 'p', className, style, children, ...rest }: HTMLAttributes<HTMLElement> & { as?: 'p' | 'span' | 'small' }) {
  const raw = useContext(EyebrowBadgeContext);
  const look = badgeLook(raw);
  const pos = eyebrowPosition(raw);
  const Tag = as;
  const cls = pos === 'above' ? className : `${className ?? ''} sx-eb-${pos}`.trim();
  const posCss = pos === 'above' ? null : <style href="sx-eyebrow-pos" precedence="low">{EYEBROW_POS_CSS}</style>;
  if (!look) return <Tag className={cls} style={style} {...rest}>{posCss}{children}</Tag>;
  // the theme's own colour / size must not fight the seller's badge: only spacing stays on the outer element
  const outer: CSSProperties = { ...style, ...(look.align ? { textAlign: look.align, display: as === 'p' ? undefined : 'block' } : {}) };
  return (
    <Tag className={cls} style={outer} {...rest}>
      {posCss}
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
