import { OfferSaveChip } from '../../core/product/quantityOffers';
import { useCardOverrides } from '../../core/product/cardOverrides';
import { useRef, type MouseEventHandler } from 'react';
import { cased } from '../../textCase';
import { imgProps, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES } from './imgProps';
import { ts } from '@/utils/tStatic';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, Star } from 'lucide-react';
import { PRODUCT_CARD_RATIO } from '../../imageFit';
import { fashionTheme as t } from '../theme.config';
import { buttonLook } from './buttonLook';
import { cardBadgeBox } from '../../productCardExtras';

export interface ProductCardViewProps {
  to: string;
  name: string;
  image?: string;
  secondImage?: string;
  tag?: string;
  /** Where the tag leads (e.g. the vendor's products); the tag is plain text when omitted. */
  tagHref?: string;
  /** Biggest quantity-offer saving of the product, in whole %. */
  offerPct?: number | null;
  /** The seller's own per-product badge (text + resolved colours). */
  badge?: { text: string; bg: string; ink: string } | null;
  rating?: number;
  price?: string;
  comparePrice?: string;
  percentOff?: number;
  soldOut?: boolean;
  /** `null` hides the heart; otherwise filled when true. */
  wished?: boolean | null;
  onWish?: MouseEventHandler<HTMLButtonElement>;
  /** Shows "Add to cart" when set; otherwise a link to the product. */
  onAdd?: MouseEventHandler<HTMLButtonElement>;
  adding?: boolean;
  /** Shows a "Quick view" pill over the image on hover when set. */
  onQuickView?: MouseEventHandler<HTMLButtonElement>;
  /** Colour options of the product; hovering one calls `onSwatch` with that colour's photo (undefined on leave). */
  swatches?: { value: string; color: string | null; image?: string }[];
  onSwatch?: (image?: string) => void;
  /** An uploaded product video (file URL): muted, looping preview played over the photo while the card is hovered. */
  hoverVideo?: string;
}

const BORDER: Record<string, string> = { theme: '1px solid var(--fx-b)', flat: 'none', outlined: '1px solid var(--fx-b)', elevated: 'none' };

/** Presentational product card shared by the live storefront and the Theme Library demo (no store/cart context needed). */
export function FashionProductCardView({ to, name, image, secondImage, tag, tagHref, offerPct, badge, rating = 0, price, comparePrice, percentOff = 0, soldOut, wished = null, onWish, onAdd, adding, onQuickView, swatches, onSwatch, hoverVideo }: ProductCardViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onSale = t.saleBadge && !!comparePrice && percentOff > 0;
  const stars = Math.round(rating);
  const ratio = PRODUCT_CARD_RATIO[t.productImageRatio] ?? '1 / 1';
  // "Adapt to image": the photo sets the box height itself (it must stay in the normal flow, otherwise the box is 0 px tall and nothing shows).
  const adapt = ratio === 'auto';
  const ov = useCardOverrides();
  const fit = adapt || (ov.whole ?? t.productImageFit === 'whole') ? 'object-contain' : 'object-cover';
  const photoCls = adapt ? 'block h-auto w-full' : `absolute inset-0 h-full w-full ${fit}`;

  return (
    <article data-fx-card data-fx-hover={t.cardHover} data-fx-align={t.cardTextAlign} className="sx-pcard group flex h-full flex-col overflow-hidden transition-[box-shadow,transform] duration-300"
      style={{ ['--fx-b' as string]: t.colors.border, border: BORDER[t.cardStyle ?? 'theme'], boxShadow: t.cardStyle === 'elevated' ? '0 4px 24px -8px rgba(0,0,0,.14)' : undefined, borderRadius: t.productCardRadiusPx, background: t.colors.cardBg, color: t.cardText ?? t.colors.ink, fontFamily: t.fonts.body }}>
      <Link to={to} className="relative block overflow-hidden" style={{ aspectRatio: ratio === 'auto' ? undefined : ratio, background: t.colors.bgAlt }} aria-label={name}
        onMouseEnter={hoverVideo ? () => { void videoRef.current?.play().catch(() => {}); } : undefined}
        onMouseLeave={hoverVideo ? () => { const v = videoRef.current; if (v) { v.pause(); v.currentTime = 0; } } : undefined}>
        {image ? <img {...imgProps(image, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt={name} loading="lazy" className={`${photoCls} transition-transform duration-500 ease-out group-hover:scale-105`} /> : <div className={adapt ? 'aspect-square w-full' : 'absolute inset-0'} />}
        {hoverVideo && <video ref={videoRef} src={hoverVideo} muted loop playsInline preload="none" aria-hidden tabIndex={-1} className={`pointer-events-none absolute inset-0 h-full w-full ${fit} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />}
        {secondImage && <img {...imgProps(secondImage, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt="" aria-hidden loading="lazy" className={`absolute inset-0 h-full w-full ${fit} opacity-0 transition-opacity duration-500 group-hover:opacity-100`} style={{ background: t.colors.bgAlt }} />}
        <div className="absolute left-4 top-4 flex flex-col items-start gap-1.5">
          {soldOut && t.soldOutBadge && <Chip tone="dark">{ts('product.soldOut', 'Sold out')}</Chip>}
          {!soldOut && onSale && <Chip tone="sale">{t.saleBadgeText === 'label' ? ts('product.sale', 'Sale') : `-${percentOff}%`}</Chip>}
        </div>
        {badge && (
          <div style={cardBadgeBox(t.cardBadgePosition, 16, t.cardBadgePosition === 'top-left' ? ((soldOut && t.soldOutBadge) || (!soldOut && onSale) ? 30 : 0) : (wished !== null && t.cardWishlist ? 44 : 0))}>
            <span data-card-badge className={`${t.badgeStyle === 'square' ? 'rounded-[4px]' : 'rounded-full'} px-2.5 py-0.5 text-xs font-medium`} style={{ background: badge.bg, color: badge.ink }}>{cased('badge', badge.text)}</span>
          </div>
        )}
        {onQuickView && !soldOut && (
          <button type="button" onClick={onQuickView} className="fx-pill absolute inset-x-4 bottom-4 translate-y-2 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100" style={{ ...buttonLook('outline'), background: t.colors.bg, height: 40 }}>{ts('pg.quick_view', 'Quick view')}</button>
        )}
        {wished !== null && (ov.wishlist ?? t.cardWishlist) && (
          <button type="button" onClick={onWish} aria-label={wished ? ts('wishlist.removeAria', 'Remove from wishlist') : ts('product.addToWishlist', 'Add to wishlist')} aria-pressed={wished}
            className="absolute right-4 top-4 flex size-9 cursor-pointer items-center justify-center rounded-full border-0 transition-transform hover:scale-110" style={{ background: t.colors.bg, color: t.colors.ink }}>
            <Heart size={16} fill={wished ? t.colors.danger : 'none'} stroke={wished ? t.colors.danger : 'currentColor'} />
          </button>
        )}
      </Link>

      <div className="fx-card-body flex flex-1 flex-col gap-3 p-4 md:p-5">
        <div className="flex flex-col gap-1.5">
          {tag && t.cardTag && (tagHref
            ? <Link to={tagHref} className="w-fit text-xs capitalize no-underline hover:underline" style={{ color: t.colors.inkMuted }}>{tag}</Link>
            : <span className="text-xs capitalize" style={{ color: t.colors.inkMuted }}>{tag}</span>)}
          <Link to={to} className="no-underline" style={{ color: t.cardText ?? t.colors.ink }}><h3 className="m-0 line-clamp-2 break-words text-base font-medium md:text-lg" title={name}>{cased('product', name)}</h3></Link>
          {stars > 0 && (ov.rating ?? t.cardRating) && (
            <div className="flex items-center gap-1.5" role="img" aria-label={ts('reviews.outOf5', '{{value}} out of 5 stars', { value: stars })}>
              <span className="flex">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} fill={i < stars ? t.colors.star : 'none'} stroke="#FB923C" />)}</span>
              <small className="text-xs">{rating.toFixed(1)}</small>
            </div>
          )}
          {swatches && swatches.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label={ts('pg.available_colours', 'Available colours')}>
              {swatches.slice(0, 5).map(sw => (
                <li key={sw.value} title={sw.value} onMouseEnter={() => onSwatch?.(sw.image)} onMouseLeave={() => onSwatch?.(undefined)}>
                  {sw.color
                    ? <span role="img" aria-label={sw.value} className="block size-4 rounded-full" style={{ background: sw.color, border: `1px solid ${t.colors.border}` }} />
                    : <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.inkMuted }}>{sw.value}</span>}
                </li>
              ))}
              {swatches.length > 5 && <li className="text-xs" style={{ color: t.colors.inkMuted }}>+{swatches.length - 5}</li>}
            </ul>
          )}
          {price && (
            <p className="m-0 flex items-baseline gap-2">
              <span data-color-role="price" className="text-base font-semibold md:text-lg" style={{ color: onSale ? t.colors.danger : t.colors.price }}>{price}</span>
              <OfferSaveChip product={{ quantityOfferPct: offerPct }} />
              {onSale && <span className="text-sm line-through" style={{ color: t.colors.inkMuted }}>{comparePrice}</span>}
            </p>
          )}
        </div>
        {(ov.button ?? t.cardButton) && <div className="mt-auto flex gap-2">
          {onAdd ? (
            <button type="button" onClick={onAdd} disabled={adding} className="fx-pill min-w-0 flex-1 whitespace-nowrap" style={{ ...buttonLook('primary'), height: 42, padding: '0 12px' }}>{adding ? ts('product.adding', 'Adding…') : ts('pg.add_to_cart', 'Add to cart')}</button>
          ) : (
            <Link to={to} className="fx-pill min-w-0 flex-1 whitespace-nowrap" style={{ ...buttonLook('outline'), height: 42, padding: '0 12px' }}>{soldOut ? ts('sections.viewProduct', 'View product') : ts('pg.choose_options', 'Choose options')}</Link>
          )}
          {(ov.viewLink ?? t.cardViewLink) && <span className="hidden sm:block"><Link to={to} aria-label={ts('pg.view_name', 'View {{name}}', { name })} className="fx-pill" style={{ ...buttonLook('outline'), width: 42, height: 42, padding: 0 }}><ArrowUpRight size={16} className="fx-flip-rtl" /></Link></span>}
        </div>}
      </div>
    </article>
  );
}

function Chip({ tone, children }: { tone: 'sale' | 'dark'; children: React.ReactNode }) {
  return <span data-color-role={tone === 'sale' ? 'sale' : undefined} className={`${t.badgeStyle === 'square' ? 'rounded-[4px]' : 'rounded-full'} px-2.5 py-0.5 text-xs font-medium`} style={tone === 'sale' ? { background: t.colors.danger, color: '#fff' } : { background: t.colors.selected, color: t.colors.selectedInk }}>{children}</span>;
}
