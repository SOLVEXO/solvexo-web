import { OfferSaveChip } from '../../core/product/quantityOffers';
import { useWholesaleGate } from '../../core/b2b/useWholesale';
import { sendToPriceChoice } from '../../core/product/payWhatYouWant';
import { useFilteredVariant } from '../../core/product/filteredVariant';
import { useState, type MouseEvent } from 'react';
import { CARD_IMAGE_SIZES, CARD_IMAGE_WIDTHS, imgProps } from './imgProps';
import { FreshcartQuickView } from './FreshcartQuickView';
import { baseTheme } from '../theme.base';
import { cased } from '../../textCase';
import { Link } from 'react-router-dom';
import { Eye, Heart, Plus, Star } from 'lucide-react';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import type { PublicStoreProduct } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../../core/money';
import { freshcartTheme as t } from '../theme.config';
import { useCartDrawer } from '../../cartDrawerContext';

export interface FreshcartProductCardProps {
  product: PublicStoreProduct;
  currency?: string;
  className?: string;
}

/**
 * FreshCart (theme-1) ProductItem, exactly: natural-height image (`w-full`), green category
 * heading, two-word title, price + star row, heart in normal flow under the content, and the
 * green add button that slides in from the inline-end on hover.
 */
export function FreshcartProductCard({ product, currency, className = '' }: FreshcartProductCardProps) {
  const { store } = useStorefront();
  const { convert, canConvert, fixedPriceFor, currency: prefCurrency } = useCurrencyPreference();
  const { addToCart } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const localize = useLocalize();
  const p = localize.product(product);
  const [quick, setQuick] = useState(false);

  const shown = currency ?? prefCurrency;
  const base = String(store.baseCurrency ?? shown);
  const filtered = useFilteredVariant(product.variants);
  const to = `/product/${handleOf(product)}${filtered.variantId ? `?variant=${filtered.variantId}` : ''}`;
  const image = filtered.image ?? product.images?.[0];
  // Wholesale-only store: prices are for approved company buyers only.
  const priceLocked = useWholesaleGate().locked;
  const price = product.defaultVariantPrice;
  const hasPrice = typeof price === 'number' && price > 0;
  const inStock = product.inStock !== false;
  const ref = { productId: product._id, variantId: product.variantId };
  const sale = saleInfo({ currency: shown, convert, canConvert, fixedPriceFor }, price, product.compareAtPrice, base, ref);

  const wished = product.variantId ? isWishlisted(product._id, product.variantId) : false;
  const heart = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.variantId) await toggleWishlist(product._id, product.variantId);
  };

  const quickAdd = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.variantId || !inStock) return;
    if (sendToPriceChoice(e, product)) return;
    const ok = await addToCart(product._id, product.variantId, product.type === 'digital' ? 'digital' : 'physical', 1);
    if (ok && drawerMounted) openDrawer();
  };

  const categoryLabel = product.vendor ?? '';

  return (
    <div className={`sx-pcard group relative overflow-hidden ${className}`}>
      <Link to={to} className="no-underline">
        {image ? (
          <img {...imgProps(image, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center bg-gray-50 text-gray-300"><span className="text-xs">{ts('ld.noImage', 'No image')}</span></div>
        )}
        {categoryLabel && (
          <h2 className="mt-3 truncate text-base font-medium" style={{ color: t.colors.accent }}>{cased('product', categoryLabel)}</h2>
        )}
        <p data-sx-pname className="line-clamp-2 min-h-[2.6em] font-semibold leading-snug" style={{ color: t.colors.ink }}>{cased('product', p.name)}</p>
        <div className="mb-1 mt-2 flex min-h-10 items-center justify-between pe-12">
          <h5>
            {priceLocked ? null : hasPrice ? (
              <>
                {sale.onSale && <span className="me-2 text-red-700 line-through">{displayMoney({ currency: shown, convert, canConvert }, sale.compareAmount, base, { ...ref, compare: true })}</span>}
                <span style={{ color: t.colors.ink }}>{displayMoney({ currency: shown, convert, canConvert }, price, base, ref)}</span>
                <OfferSaveChip product={product} />
              </>
            ) : (
              <span className="text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.view', 'View')}</span>
            )}
          </h5>
          {(product.averageRating ?? 0) > 0 && (
            <div className="flex items-center justify-center">
              <Star size={16} fill={t.colors.star} stroke={t.colors.star} aria-hidden />
              <h5 className="ms-2 text-gray-600">{(product.averageRating ?? 0).toFixed(1)}</h5>
            </div>
          )}
        </div>
      </Link>
      {baseTheme.quickView && product.type !== 'digital' && !priceLocked && (
        <button type="button" onClick={() => setQuick(true)} aria-haspopup="dialog" aria-label={ts('pg.quick_view', 'Quick view')}
          className="absolute end-3 top-3 flex size-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 opacity-0 shadow-sm transition focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <Eye size={16} aria-hidden />
        </button>
      )}
      {quick && <FreshcartQuickView slug={handleOf(product)} onClose={() => setQuick(false)} />}
      {product.variantId && (
        <span>
          <Heart
            onClick={heart}
            size={20}
            className="cursor-pointer"
            style={{ color: t.colors.danger, fill: wished ? t.colors.danger : 'none' }}
            aria-label={wished ? ts('pg.remove_from_wishlist', 'Remove from wishlist') : ts('pg.add_to_wishlist', 'Add to wishlist')}
          />
        </span>
      )}
      {!priceLocked && <button
        type="button"
        onClick={quickAdd}
        disabled={!inStock || !product.variantId}
        aria-label={ts('ld.addToCart', 'Add to cart')}
        className="absolute bottom-3 end-3 flex size-10 items-center justify-center rounded-full text-white shadow-md transition duration-200 hover:scale-110 disabled:opacity-40"
        style={{ background: t.colors.accent, color: t.colors.accentInk }}
      >
        <Plus size={20} />
      </button>}
    </div>
  );
}