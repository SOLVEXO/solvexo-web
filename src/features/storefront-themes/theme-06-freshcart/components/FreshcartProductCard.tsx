import { useFilteredVariant } from '../../core/product/filteredVariant';
import { useCardOverrides } from '../../core/product/cardOverrides';
import type { MouseEvent } from 'react';
import { cased } from '../../textCase';
import { Link } from 'react-router-dom';
import { cardBadgeBox, cardBadgeOf, cardInfoText } from '../../productCardExtras';
import { badgeAccent } from '../../cardBadgeTheme';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
import { Heart, Plus, Star } from 'lucide-react';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import type { PublicStoreProduct } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../../core/money';
import { baseTheme as b } from '../theme.base';
import { freshcartTheme as t } from '../theme.config';
import { useCartDrawer } from '../../cartDrawerContext';

export interface FreshcartProductCardProps {
  product: PublicStoreProduct;
  currency?: string;
  className?: string;
}

export function FreshcartProductCard({ product, currency, className = '' }: FreshcartProductCardProps) {
  const { store } = useStorefront();
  const { convert, canConvert, fixedPriceFor, currency: prefCurrency } = useCurrencyPreference();
  const { addToCart } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const localize = useLocalize();
  const p = localize.product(product);

  const shown = currency ?? prefCurrency;
  const base = String(store.baseCurrency ?? shown);
  const ov = useCardOverrides();
  const filtered = useFilteredVariant(product.variants);
  const to = `/product/${handleOf(product)}${filtered.variantId ? `?variant=${filtered.variantId}` : ''}`;
  const image = filtered.image ?? product.images?.[0];
  const price = product.defaultVariantPrice;
  const hasPrice = typeof price === 'number' && price > 0;
  const inStock = product.inStock !== false;
  const ref = { productId: product._id, variantId: product.variantId };
  const sale = saleInfo({ currency: shown, convert, canConvert, fixedPriceFor }, price, product.compareAtPrice, base, ref);
  const pct = product.compareAtPrice && price && product.compareAtPrice > price ? Math.round((1 - price / product.compareAtPrice) * 100) : 0;
  const chip = { padding: '3px 10px', fontSize: 11, fontWeight: 600, color: '#fff', borderRadius: b.badgeStyle === 'square' ? 6 : 999 } as const;

  const infoText = cardInfoText(product, b.cardInfoLine);
  const ownBadge = cardBadgeOf(product, badgeAccent(b.cardBadgeColor, { bg: t.colors.accent, ink: '#FFFFFF' }));
  const badgeOnPhoto = b.cardBadgePosition.startsWith('bottom');

  const wished = product.variantId ? isWishlisted(product._id, product.variantId) : false;
  const heart = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.variantId) await toggleWishlist(product._id, product.variantId);
  };
  const center = b.cardTextAlign === 'center';
  const rating = Math.round(product.averageRating ?? 0);
  // FreshCart shows the category/vendor label in green above the title.
  const categoryLabel = infoText;

  const quickAdd = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.variantId || !inStock) return;
    const ok = await addToCart(product._id, product.variantId, product.type === 'digital' ? 'digital' : 'physical', 1);
    if (ok && drawerMounted) openDrawer();
  };

  return (
    <article className={`fc-product-card group relative flex flex-col p-4 sm:p-5 ${className}`}>
      <div className="absolute left-3 top-3 z-[1] flex flex-col items-start gap-1">
        {!inStock && b.soldOutBadge && <span style={{ ...chip, background: t.colors.inkMuted }}>{ts('product.soldOut', 'Sold out')}</span>}
        {inStock && b.saleBadge && sale.onSale && pct > 0 && <span style={{ ...chip, background: t.colors.danger }}>{b.saleBadgeText === 'label' ? ts('pg.sale', 'Sale') : `-${pct}%`}</span>}
      </div>
      {ownBadge && !badgeOnPhoto && (
        <span data-card-badge style={{ ...cardBadgeBox(b.cardBadgePosition, 12, b.cardBadgePosition === 'top-left' && ((!inStock && b.soldOutBadge) || (inStock && b.saleBadge && sale.onSale && pct > 0)) ? 28 : b.cardBadgePosition === 'top-right' && b.cardWishlist && product.variantId ? 38 : 0), ...chip, background: ownBadge.bg, color: ownBadge.ink }}>{cased('badge', ownBadge.text)}</span>
      )}
      {(ov.wishlist ?? b.cardWishlist) && product.variantId && (
        <button type="button" onClick={heart} aria-pressed={wished}
          aria-label={wished ? ts('pg.remove_from_wishlist', 'Remove from wishlist') : ts('pg.add_to_wishlist', 'Add to wishlist')}
          className="absolute right-3 top-3 z-[1] flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white transition hover:border-[var(--fc-accent)]">
          <Heart size={15} fill={wished ? t.colors.danger : 'none'} style={wished ? { color: t.colors.danger } : { color: t.colors.danger }} />
        </button>
      )}
      <Link to={to} className="relative mx-auto mb-3 block aspect-square w-full max-w-[160px] overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={p.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-[350ms] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-gray-300">
            <span className="text-xs">{ts('ld.noImage', 'No image')}</span>
          </div>
        )}
        {ownBadge && badgeOnPhoto && (
          <span data-card-badge style={{ ...cardBadgeBox(b.cardBadgePosition, 4), ...chip, background: ownBadge.bg, color: ownBadge.ink }}>{cased('badge', ownBadge.text)}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between">
        <div className={center ? 'text-center' : undefined}>
          {b.cardTag && categoryLabel && (
            <p className="m-0 mb-1 truncate text-[12px] font-medium" style={{ color: t.colors.accent }}>
              {b.cardInfoLine === 'vendor' ? <VendorLink name={product.vendor ?? ''} plain /> : categoryLabel}
            </p>
          )}
          <h3 className="m-0 line-clamp-2 break-words text-[15px] font-semibold leading-snug" style={{ color: t.colors.ink }} title={p.name}>
            <Link to={to} className="text-inherit no-underline">{cased('product', p.name)}</Link>
          </h3>
          {(ov.rating ?? b.cardRating) && rating > 0 && (
            <p className="m-0 mt-1.5 flex items-center gap-1 text-[12px]" style={{ color: t.colors.inkMuted, justifyContent: center ? 'center' : undefined }} aria-label={ts('reviews.outOf5', '{{value}} out of 5 stars', { value: rating })}>
              <Star size={13} fill={t.colors.star} stroke={t.colors.star} aria-hidden /> <bdi>{(product.averageRating ?? 0).toFixed(1)}</bdi>
            </p>
          )}
        </div>

        <div className={`mt-3 flex items-center ${(ov.button ?? b.cardButton) ? 'justify-between' : center ? 'justify-center' : 'justify-start'}`}>
          {hasPrice ? (
            <span className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold" style={{ color: t.colors.price }}>
              <span>{displayMoney({ currency: shown, convert, canConvert }, price, base, ref)}</span>
              {sale.onSale && <s className="text-xs font-normal" style={{ color: t.colors.inkMuted }}>{displayMoney({ currency: shown, convert, canConvert }, sale.compareAmount, base, { ...ref, compare: true })}</s>}
            </span>
          ) : (
            <span className="text-xs font-medium" style={{ color: t.colors.inkMuted }}>{ts('ld.datasheet', 'View')}</span>
          )}
          {(ov.button ?? b.cardButton) && <button
            type="button"
            onClick={quickAdd}
            disabled={!inStock || !product.variantId}
            aria-label={ts('ld.addToCart', 'Add to cart')}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm transition hover:brightness-110 disabled:opacity-40"
            style={{ background: t.colors.accent }}
          >
            <Plus size={16} />
          </button>}
        </div>
      </div>
    </article>
  );
}