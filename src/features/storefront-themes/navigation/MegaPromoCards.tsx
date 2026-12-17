import type { CSSProperties, ReactNode } from 'react';
import type { ResolvedMegaPromo } from '@/features/storefront/StorefrontContext';
import { NavAnchor } from './NavAnchor';

/** The promo cards of a mega panel: picture, title, short text and a button. Drawn from the theme's own colours and
 *  corner radius (passed in), so each theme keeps its look; a card the seller coloured (background, text, button, tag) uses
 *  those colours instead. The whole card is the link. A card set to "fill" stretches to the panel's height and pins its button
 *  to the bottom.
 *
 *  Where they sit is the seller's choice (`side`): beside the links (left / right, a column) or in a row above or below them.
 *  A theme calls this once per place it has room for (`slot` = 'side' | 'top' | 'bottom'); a call only draws when it is the
 *  slot the seller picked, so the others render nothing. */
export interface PromoTokens { ink: string; inkMuted: string; border: string; bg: string; bgAlt: string; accent: string; accentInk: string; radius: number; fontDisplay?: string }

export type PromoSlot = 'side' | 'top' | 'bottom';
export type PromoSide = 'auto' | 'left' | 'right' | 'top' | 'bottom';

/** Which slot the seller's side choice means: top / bottom are rows, everything else is the side column. */
export const promoSlotOf = (side?: PromoSide | null): PromoSlot => (side === 'top' ? 'top' : side === 'bottom' ? 'bottom' : 'side');
/** True when the cards sit above or below the links (so a theme must not reserve a side column for them). */
export const isPromoStrip = (side?: PromoSide | null): boolean => side === 'top' || side === 'bottom';

export function MegaPromoCards({ promos, tokens: t, width = 260, side, slot = 'side', style: wrapStyle }: {
  promos: ResolvedMegaPromo[] | undefined; tokens: PromoTokens; width?: number; side?: PromoSide; slot?: PromoSlot; style?: CSSProperties;
}) {
  if (!promos?.length || promoSlotOf(side) !== slot) return null;
  const strip = slot !== 'side';
  const wrap: CSSProperties = strip
    ? { width: '100%', flexWrap: 'wrap', gap: 16, ...(slot === 'top' ? { marginBottom: 20 } : { marginTop: 20 }) }
    : { width, ...(side === 'left' ? { order: -1 } : side === 'right' ? { order: 99 } : {}) };
  return (
    <div data-mega-promos className={`hidden shrink-0 gap-4 lg:flex ${strip ? 'flex-row' : 'flex-col'}`} style={{ ...wrap, ...wrapStyle }}>
      {promos.map((p, i) => {
        const hasLink = !!(p.link.to || p.link.href);
        const center = p.align === 'center';
        const ink = p.textColor || t.ink;
        const muted = p.textColor || t.inkMuted;
        const body: ReactNode = (
          <>
            {p.badge && <span style={{ display: 'inline-block', margin: '12px 0 0 14px', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, letterSpacing: '.04em', background: p.badgeBg || t.accent, color: p.badgeText || t.accentInk, alignSelf: center ? 'center' : 'flex-start' }}>{p.badge}</span>}
            {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" style={{ display: 'block', width: '100%', aspectRatio: strip ? '16 / 7' : '4 / 3', objectFit: 'cover', background: t.bgAlt }} />}
            <span style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 14, flex: p.fill ? 1 : undefined, textAlign: center ? 'center' : undefined, alignItems: center ? 'center' : undefined }}>
              {p.title && <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: ink, fontFamily: t.fontDisplay }}>{p.title}</span>}
              {p.text && <span style={{ fontSize: 13, lineHeight: 1.45, color: muted }}>{p.text}</span>}
              {p.buttonLabel && (
                <span style={{ alignSelf: center ? 'center' : 'flex-start', marginTop: p.fill ? 'auto' : 4, padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: p.buttonBg || t.accent, color: p.buttonText || t.accentInk }}>{p.buttonLabel}</span>
              )}
            </span>
          </>
        );
        const style = { display: 'flex', flexDirection: 'column', flex: strip ? '1 1 220px' : p.fill ? 1 : undefined, minWidth: 0, overflow: 'hidden', border: `1px solid ${p.bgColor || t.border}`, borderRadius: t.radius, background: p.bgColor || t.bg, textDecoration: 'none' } as const;
        return hasLink
          ? <NavAnchor key={i} link={p.link} className="no-underline" style={style}>{body}</NavAnchor>
          : <div key={i} style={style}>{body}</div>;
      })}
    </div>
  );
}
