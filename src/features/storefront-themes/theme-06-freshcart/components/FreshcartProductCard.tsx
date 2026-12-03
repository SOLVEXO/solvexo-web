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
    <article className={`fc-product-card group relative overflow-hidden ${className}`}>
      {(ov.wishlist ?? b.cardWishlist) && product.variantId && (
        <button type="button" onClick={heart} aria-pressed={wished}
          aria-label={wished ? ts('pg.remove_from_wishlist', 'Remove from wishlist') : ts('pg.add_to_wishlist', 'Add to wishlist')}
          className="absolute end-2 top-2 z-[2] flex h-9 w-9 items-center justify-center bg-white/85 transition hover:scale-110">
          <Heart size={20} fill={wished ? t.colors.danger : 'none'} style={{ color: t.colors.danger }} />
        </button>
      )}
      <Link to={to} className="block no-underline">
        <div className="relative mx-auto mb-1 block aspect-square w-full overflow-hidden bg-gray-50">
          {image ? (
            <img src={image} alt={p.name} loading="lazy" className="h-full w-full object-contain transition-transform duration-[350ms] ease-out group-hover:scale-[1.05]" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gray-300"><span className="text-xs">{ts('ld.noImage', 'No image')}</span></div>
          )}
          {ownBadge && badgeOnPhoto && (
            <span data-card-badge style={{ ...cardBadgeBox(b.cardBadgePosition, 4), ...chip, background: ownBadge.bg, color: ownBadge.ink }}>{cased('badge', ownBadge.text)}</span>
          )}
        </div>
        <div className={center ? 'text-center' : undefined}>
          {b.cardTag && categoryLabel && (
            <h2 className="m-0 mt-3 truncate text-[15px] font-medium" style={{ color: t.colors.accent }}>
              {b.cardInfoLine === 'vendor' ? <VendorLink name={product.vendor ?? ''} plain /> : categoryLabel}
            </h2>
          )}
          <p className="m-0 mt-1 line-clamp-2 font-semibold leading-snug" style={{ color: t.colors.ink }} title={p.name}>
            {cased('product', p.name.split(' ').slice(0, 2).join(' '))}
          </p>
          <div className="mt-3 mb-1 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {hasPrice ? (
                <>
                  {sale.onSale && <span className="text-sm line-through" style={{ color: t.colors.danger }}>{displayMoney({ currency: shown, convert, canConvert }, sale.compareAmount, base, { ...ref, compare: true })}</span>}
                  <span className="text-[15px] font-semibold" style={{ color: sale.onSale ? t.colors.accent : t.colors.ink }}>{displayMoney({ currency: shown, convert, canConvert }, price, base, ref)}</span>
                </>
              ) : (
                <span className="text-xs font-medium" style={{ color: t.colors.inkMuted }}>{ts('ld.datasheet', 'View')}</span>
              )}
            </div>
            {(ov.rating ?? b.cardRating) && rating > 0 && (
              <span className="flex shrink-0 items-center gap-1 text-[13px]" style={{ color: t.colors.inkMuted }} aria-label={ts('reviews.outOf5', '{{value}} out of 5 stars', { value: rating })}>
                <Star size={14} fill={t.colors.star} stroke={t.colors.star} aria-hidden /> <bdi>{(product.averageRating ?? 0).toFixed(1)}</bdi>
              </span>
            )}
          </div>
        </div>
      </Link>
      {ownBadge && !badgeOnPhoto && (
        <span data-card-badge style={{ ...chip, background: ownBadge.bg, color: ownBadge.ink, position: 'absolute', left: 8, top: 8 }}>{cased('badge', ownBadge.text)}</span>
      )}
      {(ov.button ?? b.cardButton) && (
        <button type="button" onClick={quickAdd} disabled={!inStock || !product.variantId}
          aria-label={ts('ld.addToCart', 'Add to cart')}
          className="absolute end-2 top-2 z-[3] flex h-10 w-10 translate-x-[160%] items-center justify-center rounded-2xl bg-green-600 text-white transition duration-300 hover:bg-green-700 disabled:opacity-40 group-hover:translate-x-0">
          <Plus size={18} />
        </button>
      )}
    </article>
  );
}