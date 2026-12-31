import { OfferSaveChip } from '../../core/product/quantityOffers';
import { useWholesaleGate } from '../../core/b2b/useWholesale';
import { sendToPriceChoice } from '../../core/product/payWhatYouWant';
import { useFilteredVariant } from '../../core/product/filteredVariant';
import { useState, type MouseEvent } from 'react';
import { cased } from '../../textCase';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { ts } from '@/utils/tStatic';
import { CARD_IMAGE_SIZES, CARD_IMAGE_WIDTHS, imgProps } from './imgProps';
import { handleOf } from '@/utils/activeStoreText';
import type { PublicStoreProduct } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../../core/money';
import { useCartDrawer } from '../../cartDrawerContext';
import { GravityQuickAdd } from './GravityQuickAdd';
import '../gravity-card.css';

export interface GravityProductCardProps {
  product: PublicStoreProduct;
  currency?: string;
  className?: string;
  /** `glass`: text on a frosted panel over the photo (home sections). `below`: plain text under the photo (collection pages). */
  panel?: 'glass' | 'below';
}

/** Colour dots for the product's colour option (the seller's own swatch colours), at most 4 and then "+N". */
function Dots({ product }: { product: PublicStoreProduct }) {
  const dots = (product.optionSwatches ?? []).filter(s => s.color).slice(0, 12);
  const unique = dots.filter((d, i) => dots.findIndex(x => x.color === d.color && x.value === d.value) === i);
  if (unique.length === 0) return null;
  const shown = unique.slice(0, 4);
  return (
    <span className="gxc-dots" aria-hidden>
      {shown.map(d => <i key={`${d.option}-${d.value}`} style={{ background: d.color }} title={d.value} />)}
      {unique.length > shown.length && <b>+{unique.length - shown.length}</b>}
    </span>
  );
}

/**
 * Gravity product card: a tall photo (7:10) that zooms on hover and swaps to the second photo, a badge top-left
 * (percent off or sold out), a square cart / eye button top-right, and the name + price on a frosted panel at the bottom.
 */
export function GravityProductCard({ product, currency, className = '', panel = 'glass' }: GravityProductCardProps) {
  const { store } = useStorefront();
  const { convert, canConvert, fixedPriceFor, currency: prefCurrency } = useCurrencyPreference();
  const { addToCart } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const localize = useLocalize();
  const p = localize.product(product);

  const shown = currency ?? prefCurrency;
  const base = String(store.baseCurrency ?? shown);
  const filtered = useFilteredVariant(product.variants);
  const to = `/product/${handleOf(product)}${filtered.variantId ? `?variant=${filtered.variantId}` : ''}`;
  const image = filtered.image ?? product.images?.[0];
  const hover = product.images && product.images.length > 1 ? product.images[1] : null;
  // Wholesale-only store: prices are for approved company buyers only.
  const priceLocked = useWholesaleGate().locked;
  const price = product.defaultVariantPrice;
  const hasPrice = typeof price === 'number' && price > 0;
  const inStock = product.inStock !== false;
  const ref = { productId: product._id, variantId: product.variantId };
  const sale = saleInfo({ currency: shown, convert, canConvert, fixedPriceFor }, price, product.compareAtPrice, base, ref);
  const hasOptions = (product.variants?.length ?? 0) > 1 || (product.optionSwatches?.length ?? 0) > 0;

  const [quick, setQuick] = useState(false);
  const wished = product.variantId ? isWishlisted(product._id, product.variantId) : false;
  const heart = async (e: MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (product.variantId) await toggleWishlist(product._id, product.variantId);
  };
  const quickAdd = async (e: MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!product.variantId || !inStock) return;
    if (sendToPriceChoice(e, product)) return;
    const ok = await addToCart(product._id, product.variantId, product.type === 'digital' ? 'digital' : 'physical', 1);
    if (ok && drawerMounted) openDrawer();
  };

  const money = (n: number | null | undefined, compare?: boolean) => displayMoney({ currency: shown, convert, canConvert }, n, base, compare ? { ...ref, compare: true } : ref);
  const priceNode = priceLocked ? null : hasPrice ? (
    <span className="gxc-price">
      {sale.onSale && <s>{money(sale.compareAmount, true)}</s>}
      <span>{money(price)}</span>
      <OfferSaveChip product={product} />
    </span>
  ) : <span className="gxc-price">{ts('pg.view', 'View')}</span>;
  const name = cased('product', p.name);

  return (
    <div className={`sx-pcard gxc-card gxc-${panel} ${className}`}>
      <Link to={to} className="gxc-media" aria-label={p.name}>
        {image ? <img className="gxc-img" {...imgProps(image, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt={product.name} loading="lazy" /> : <span className="gxc-noimg">{ts('ld.noImage', 'No image')}</span>}
        {hover && <img className="gxc-img gxc-img2" {...imgProps(hover, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt="" aria-hidden loading="lazy" />}
      </Link>

      <div className="gxc-badges" data-sx-surface>
        {!inStock ? <span className="gxc-badge is-dark">{ts('pg.sold_out', 'Sold out')}</span>
          : !priceLocked && sale.onSale && sale.percentOff > 0 ? <span className="gxc-badge is-light">{sale.percentOff}% {ts('gv.off', 'OFF')}</span> : null}
        {product.cardBadgeText && <span className="gxc-badge is-dark" style={product.cardBadgeColor ? { background: product.cardBadgeColor } : undefined}>{product.cardBadgeText}</span>}
      </div>

      <div className="gxc-actions" data-sx-surface>
        {priceLocked ? null : hasOptions
          ? <button type="button" className="gxc-act" aria-label={ts('gv.quickAdd', 'Quick Add')} onClick={e => { e.preventDefault(); e.stopPropagation(); setQuick(true); }}><Eye size={18} aria-hidden /></button>
          : <button type="button" className="gxc-act" onClick={quickAdd} disabled={!inStock || !product.variantId} aria-label={ts('ld.addToCart', 'Add to cart')}><ShoppingBag size={18} aria-hidden /></button>}
        {product.variantId && (
          <button type="button" className={`gxc-act gxc-heart ${wished ? 'is-on' : ''}`} onClick={heart} aria-pressed={wished}
            aria-label={wished ? ts('pg.remove_from_wishlist', 'Remove from wishlist') : ts('pg.add_to_wishlist', 'Add to wishlist')}>
            <Heart size={18} aria-hidden fill={wished ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {quick && <GravityQuickAdd slug={handleOf(product)} onClose={() => setQuick(false)} />}
      <Link to={to} className="gxc-info" tabIndex={-1}>
        <span className="gxc-name">{name}</span>
        <span className="gxc-row">{priceNode}<Dots product={product} /></span>
      </Link>
    </div>
  );
}
