import { useId, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { cloudinaryUrl } from '@/utils/cloudinaryImage';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { tt } from '@/utils/tStatic';
import { useLoad } from './core/pageHooks';
import { PreviewBlock } from './previewInspector';
import { Eyebrow } from './Eyebrow';
import { usePrice } from './moreSections';

/** "Spotlight product": one product shown as a poster. Big heading, a photo card that can rest tilted and straighten on hover with a flat
 *  offset shadow, a round sticker over its corner, coloured fact tiles (blocks), the price and two buttons. Shared by every theme;
 *  every colour / size / angle is a seller setting and unset = a sensible default. */
type Colors = { ink: string; bg: string; inkMuted?: string; bgAlt?: string; accent?: string };

const hex = (v: unknown, fallback: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);
const num = (v: unknown, fallback: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback);
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : '');

export const SPOTLIGHT_CSS = '.sp-card{transition:transform .3s cubic-bezier(.22,.61,.36,1)}.sp-card.sp-straight:hover{transform:rotate(0deg)!important}@keyframes sp-spin{to{transform:rotate(360deg)}}.sp-ring-spin{animation:sp-spin 18s linear infinite;transform-origin:50% 50%}@media (prefers-reduced-motion:reduce){.sp-ring-spin{animation:none}.sp-card{transition:none}}@media (max-width:820px){.sp-grid{grid-template-columns:minmax(0,1fr)!important}.sp-sticker{--sp-off:-6px!important}}';

function Sticker({ s }: { s: Record<string, unknown> }) {
  const uid = useId().replace(/:/g, '');
  const text = str(s.stickerText);
  const ring = str(s.stickerRingText);
  if (!text && !ring) return null;
  const size = num(s.stickerSize, 120, 40, 300);
  const pos = typeof s.stickerPosition === 'string' ? s.stickerPosition : 'top-right';
  const off = -Math.round(size * 0.22);
  const place: CSSProperties = {
    ['--sp-off' as string]: `${off}px`,
    ...(pos.startsWith('top') ? { top: 'var(--sp-off)' } : { bottom: 'var(--sp-off)' }),
    ...(pos.endsWith('right') ? { right: 'var(--sp-off)' } : { left: 'var(--sp-off)' }),
  };
  const bg = hex(s.stickerBg, '#F97316'), fg = hex(s.stickerColor, '#000000');
  return (
    <div aria-hidden className="sp-sticker" style={{ position: 'absolute', width: size, height: size, borderRadius: '50%', background: bg, color: fg, border: `3px solid ${fg}`, display: 'grid', placeItems: 'center', transform: `rotate(${num(s.stickerRotate, 0, -180, 180)}deg)`, boxShadow: '0 3px 0 rgba(0,0,0,.25)', ...place }}>
      {ring && (
        <svg viewBox="0 0 100 100" width={size} height={size} className={s.stickerSpin ? 'sp-ring-spin' : undefined} style={{ position: 'absolute', inset: 0 }}>
          <defs><path id={`sp-${uid}`} d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
          <text fontSize="9.5" fontWeight="800" letterSpacing="1.6" fill={fg} style={{ textTransform: 'uppercase' }}>
            <textPath href={`#sp-${uid}`} startOffset="0">{ring}</textPath>
          </text>
        </svg>
      )}
      {text && <span style={{ position: 'relative', fontWeight: 900, fontSize: Math.round(size * (ring ? 0.3 : 0.34)), lineHeight: 1, letterSpacing: '-.02em', unicodeBidi: 'plaintext' }}>{text}</span>}
    </div>
  );
}

export function SpotlightProductSection({ section, blocks, colors, displayFont, imageRadiusPx }: { section: Section; blocks: Block[]; colors: Colors; displayFont?: string; imageRadiusPx?: string }) {
  const s = section.settings as Record<string, unknown>;
  const { store, resolveLink } = useStorefront();
  const cart = useCartContext();
  const price = usePrice();
  const [adding, setAdding] = useState(false);
  const id = Array.isArray(s.productIds) ? (s.productIds[0] as string | undefined) : undefined;
  const { data: product } = useLoad<PublicStoreProduct | null>(
    () => (id ? apiGetPublicStoreProducts(store.storeId, { ids: [id], limit: 1 }).then(r => r.data?.products?.[0] ?? null).catch(() => null) : Promise.resolve(null)),
    [store.storeId, id],
    id ? `featured:${store.storeId}:${id}` : undefined,
  );

  const heading = str(s.heading);
  const image = str(s.imageUrl) || product?.images?.[0] || '';
  const tilt = num(s.cardTilt, -1.5, -30, 30);
  const straighten = s.straightenOnHover !== false;
  const shadowColor = hex(s.cardShadowColor, '#000000');
  const sx = num(s.cardShadowX, 10, -60, 60), sy = num(s.cardShadowY, 10, -60, 60);
  const themeRadius = Number.parseFloat(String(imageRadiusPx ?? ''));
  const radius = num(s.cardRadius, Number.isFinite(themeRadius) ? Math.max(themeRadius, 12) : 28, 0, 80);
  const cardBg = hex(s.cardBg, '#FFFFFF');
  const bw = num(s.cardBorderWidth, 0, 0, 12);
  const cols = Math.round(num(s.tileColumns, 2, 1, 4));
  const photoRight = s.photoSide === 'right';
  const muted = colors.inkMuted ?? colors.ink;
  const description = s.showDescription === false ? '' : str(s.description);
  const secondLink = s.secondButtonLink ? resolveLink(s.secondButtonLink as never) : null;
  const productPath = product ? `/product/${product.slug}` : '';
  const buyable = !!product && !!product.variantId && (product.variants?.length ?? 0) <= 1 && product.inStock !== false;
  const caption = s.showCaption !== false && product;

  const primary: CSSProperties = { display: 'inline-block', padding: '13px 26px', borderRadius: 999, fontWeight: 700, fontSize: 14, border: '2px solid transparent', background: colors.ink, color: colors.bg, cursor: 'pointer', textDecoration: 'none', fontFamily: 'inherit' };
  const secondary: CSSProperties = { ...primary, background: 'transparent', color: colors.ink, borderColor: colors.ink };

  async function add() {
    if (!product?.variantId || adding) return;
    setAdding(true);
    try { await cart.addToCart(product._id, product.variantId, product.type === 'digital' ? 'digital' : 'physical', 1); } finally { setAdding(false); }
  }

  if (!product && !image && !heading && blocks.length === 0) return null;

  return (
    <div style={{ padding: 'clamp(32px,6vw,72px) 16px', boxSizing: 'border-box', overflowX: 'clip' }}>
      <style>{SPOTLIGHT_CSS}</style>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {str(s.eyebrow) && <Eyebrow className="m-0 mb-3 text-sm font-semibold" style={{ color: colors.inkMuted }}>{str(s.eyebrow)}</Eyebrow>}
        {heading && (
          <h2 className="sx-h2" style={{ margin: '0 0 28px', fontFamily: displayFont, fontSize: 'clamp(40px, 8vw, 112px)', lineHeight: 1, color: colors.ink, unicodeBidi: 'plaintext' }}>{heading}</h2>
        )}
        <div className="sp-grid" style={{ display: 'grid', gridTemplateColumns: photoRight ? '1fr minmax(0,1.05fr)' : 'minmax(0,1.05fr) 1fr', gap: 'clamp(24px,5vw,64px)', alignItems: 'center' }}>
          <div style={{ order: photoRight ? 2 : 1, position: 'relative', paddingRight: Math.max(0, sx), paddingBottom: Math.max(0, sy) }}>
            <div className={`sp-card${straighten ? ' sp-straight' : ''}`} style={{ position: 'relative', transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
              <div style={{ background: cardBg, color: '#111', border: bw ? `${bw}px solid ${hex(s.cardBorderColor, '#000000')}` : undefined, borderRadius: radius, boxShadow: `${sx}px ${sy}px 0 ${shadowColor}`, overflow: 'hidden' }}>
                <div style={{ background: colors.bgAlt ?? '#E5E7EB', aspectRatio: '1 / 1' }}>
                  {image && <img src={image.includes('res.cloudinary.com') ? cloudinaryUrl(image, 900) : image} alt={product?.name ?? ''} loading="eager" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />}
                </div>
                {caption && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '12px 18px', fontSize: 13, fontWeight: 700 }}>
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.name}</span>
                    <Link to={productPath} style={{ color: 'inherit', textDecoration: 'underline', whiteSpace: 'nowrap' }}>{tt('sections.viewProduct', 'View product')} →</Link>
                  </div>
                )}
              </div>
              <Sticker s={s} />
            </div>
          </div>
          <div style={{ order: photoRight ? 1 : 2, display: 'flex', flexDirection: 'column', gap: 18, color: colors.ink, minWidth: 0 }}>
            {description && <p style={{ margin: 0, lineHeight: 1.6, fontSize: 15, whiteSpace: 'pre-line', unicodeBidi: 'plaintext' }}>{description}</p>}
            {blocks.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap: 10 }}>
                {blocks.map((b, i) => {
                  const bs = b.settings as Record<string, unknown>;
                  const tileBg = hex(bs.bg, colors.bgAlt ?? '#F3F4F6');
                  const tileFg = hex(bs.color, '#111111');
                  return (
                    <PreviewBlock key={String(b._id ?? i)} blockId={String(b._id ?? i)}>
                      <div style={{ background: tileBg, color: tileFg, border: `2px solid ${tileFg}`, borderRadius: 14, padding: '12px 14px', minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 22, lineHeight: 1.1, unicodeBidi: 'plaintext' }}>{str(bs.value)}</div>
                        {str(bs.label) && <div style={{ fontSize: 11.5, marginTop: 4, opacity: 0.85, unicodeBidi: 'plaintext' }}>{str(bs.label)}</div>}
                      </div>
                    </PreviewBlock>
                  );
                })}
              </div>
            )}
            {(product || str(s.buttonLabel)) && (
              <div style={{ borderTop: `2px dashed ${muted}`, paddingTop: 18, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
                {s.showPrice !== false && product && (
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 'clamp(30px,4vw,48px)', lineHeight: 1 }}>{price(product.defaultVariantPrice)}</div>
                    {str(s.priceNote) && <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4 }}>{str(s.priceNote)}</div>}
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {product && (buyable
                    ? <button type="button" onClick={add} disabled={adding} style={primary}>{str(s.buttonLabel) || tt('sections.addToCart', 'Add to cart')}</button>
                    : <Link to={productPath} style={primary}>{str(s.buttonLabel) || tt('sections.viewProduct', 'View product')}</Link>)}
                  {str(s.secondButtonLabel) && secondLink && (secondLink.to
                    ? <Link to={secondLink.to} {...newTabProps(secondLink)} style={secondary}>{str(s.secondButtonLabel)}</Link>
                    : <a href={secondLink.href ?? '#'} style={secondary} {...(secondLink.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{str(s.secondButtonLabel)}</a>)}
                </div>
              </div>
            )}
            {str(s.footnote) && <p style={{ margin: 0, fontSize: 11.5, color: muted, unicodeBidi: 'plaintext' }}>{str(s.footnote)}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
