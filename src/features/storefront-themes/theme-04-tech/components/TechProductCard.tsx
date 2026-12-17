import { OfferSaveChip } from '../../core/product/quantityOffers';
import { sendToPriceChoice } from '../../core/product/payWhatYouWant';
import { useMemo, useState, type MouseEvent } from 'react';
import { cased } from '../../textCase';
import { useWholesaleGate } from '../../core/b2b/useWholesale';
import { cardSwatches } from '../../core/product/cardSwatches';
import { useCardOverrides } from '../../core/product/cardOverrides';
import { useFilteredVariant } from '../../core/product/filteredVariant';
import { cardBadgeBox, cardBadgeOf, cardInfoText } from '../../productCardExtras';
import { badgeAccent } from '../../cardBadgeTheme';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
import { Link } from 'react-router-dom';
import { BarChart3, Eye, Heart, ShoppingCart } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import type { PublicStoreProduct } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../../core/money';
import { useCartDrawer } from '../../cartDrawerContext';
import { CARD_IMAGE_SIZES, CARD_IMAGE_WIDTHS, imgProps } from './imgProps';
import { PRODUCT_CARD_RATIO } from '../../imageFit';
import { techTheme as t } from '../theme.config';
import { baseTheme as b } from '../theme.base';
import { TechButton, TechLinkButton, TechStars, TechStock } from '../ui/techUi';
import { useCompare } from './compare';
import { TechQuickView } from './product/TechQuickView';


/** Card for every real product grid. `layout="list"` is the wide row used by the collection list view. */
export function TechProductCard({ product, currency, layout = 'grid' }: { product: PublicStoreProduct; currency: string; layout?: 'grid' | 'list' }) {
  const { store } = useStorefront();
  const { convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  // Wholesale-only store: prices are for approved company buyers only.
  const priceLocked = useWholesaleGate().locked;
  const { addToCart, adding } = useCartContext();
  const { isWishlisted, toggleWishlist } = useWishlistContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const localize = useLocalize();
  const p = localize.product(product);
  const base = String(store.baseCurrency ?? currency);
  const price = product.defaultVariantPrice;
  const ref = { productId: product._id, variantId: product.variantId };
  const show = (n: number, compare = false) => displayMoney({ currency, convert, canConvert }, n, base, { ...ref, compare });
  const sale = saleInfo({ currency, convert, canConvert, fixedPriceFor }, price, product.compareAtPrice, base, ref);
  const inStock = product.inStock !== false;
  // Shopify shows no stock text for a product that doesn't track quantity (digital): only a real "Sold out" is shown.
  const showStock = !inStock || product.type !== 'digital';
  const hasVariant = !!product.variantId;
  const filtered = useFilteredVariant(product.variants);
  const to = `/product/${handleOf(product)}${filtered.variantId ? `?variant=${filtered.variantId}` : ''}`;
  const ratio = PRODUCT_CARD_RATIO[b.productImageRatio] ?? PRODUCT_CARD_RATIO.square;
  const [hoverImage, setHoverImage] = useState<string | undefined>();
  const showSwatches = b.colorSwatches; // module singleton: read per render so the editor preview reacts to the setting
  const swatches = useMemo(() => {
    if (!showSwatches) return [];
    return cardSwatches(product);
  }, [product, showSwatches]);
  const image = hoverImage ?? filtered.image ?? product.images?.[0];
  const secondImage = b.productImageHover === 'second-image' ? product.images?.[1] : undefined;
  const wished = hasVariant ? isWishlisted(product._id, product.variantId as string) : false;
  const [quick, setQuick] = useState(false);
  const compare = useCompare(store.storeId);
  const compared = compare.has(product._id);
  const compareBtn = t.compare && (
    <button type="button" className="tx-icon-btn" aria-pressed={compared} disabled={!compared && compare.full} aria-label={compared ? ts('tx.compare.removeShort', 'Remove from compare') : compare.full ? ts('tx.compare.full', 'Compare list is full (4 products)') : ts('tx.compare.add', 'Add to compare')} onClick={e => { e.preventDefault(); compare.toggle(product); }}>
      <BarChart3 size={16} aria-hidden />
    </button>
  );

  const add = async (e: MouseEvent) => {
    e.preventDefault();
    if (!product.variantId) return;
    if (sendToPriceChoice(e, product)) return;
    const ok = await addToCart(product._id, product.variantId, product.type === 'digital' ? 'digital' : 'physical', 1);
    if (ok && drawerMounted) openDrawer();
  };
  const heart = async (e: MouseEvent) => {
    e.preventDefault();
    if (product.variantId) await toggleWishlist(product._id, product.variantId);
  };

  const pct = product.compareAtPrice && price && product.compareAtPrice > price ? Math.round((1 - price / product.compareAtPrice) * 100) : 0;
  const badgeBase = { position: 'absolute', top: 8, left: 8, padding: '3px 8px', fontSize: 11, fontWeight: 700, lineHeight: 1.3, borderRadius: b.badgeStyle === 'square' ? t.badgeRadiusPx : '9999px' } as const;
  const infoText = cardInfoText(product, b.cardInfoLine);
  const ownBadge = cardBadgeOf(product, badgeAccent(b.cardBadgeColor, { bg: t.colors.accent, ink: t.colors.accentInk ?? '#fff' }));
  const hasChip = (!inStock && b.soldOutBadge) || (inStock && b.saleBadge && sale.onSale && pct > 0);
  const badges = (
    <>
      {!inStock && b.soldOutBadge && <span style={{ ...badgeBase, background: t.colors.ink, color: t.colors.bg }}>{ts('product.soldOut', 'Sold out')}</span>}
      {inStock && b.saleBadge && sale.onSale && pct > 0 && <span style={{ ...badgeBase, background: t.colors.danger, color: '#fff' }}>{b.saleBadgeText === 'label' ? ts('pg.sale', 'Sale') : `-${pct}%`}</span>}
      {ownBadge && (
        <span data-card-badge style={{ ...cardBadgeBox(b.cardBadgePosition, 8, b.cardBadgePosition === 'top-left' && hasChip ? 28 : 0), padding: '3px 8px', fontSize: 11, fontWeight: 700, lineHeight: 1.3, borderRadius: b.badgeStyle === 'square' ? t.badgeRadiusPx : '9999px', background: ownBadge.bg, color: ownBadge.ink }}>{cased('badge', ownBadge.text)}</span>
      )}
    </>
  );
  // "Adapt to image": the photo sets the box height itself (it must stay in the normal flow, otherwise the box is 0 px tall and nothing shows).
  const adapt = ratio === 'auto';
  const ov = useCardOverrides();
  const whole = ov.whole ?? b.productImageFit === 'whole';
  const photoCls = adapt ? 'block h-auto w-full' : `absolute inset-0 h-full w-full ${whole ? 'object-contain p-3' : 'object-cover'}`;
  const imageBox = (
    <Link to={to} aria-label={p.name} className="group relative block overflow-hidden" style={{ aspectRatio: adapt ? undefined : ratio, background: t.colors.bgAlt, borderRadius: t.cardRadiusPx }}>
      {image ? <img {...imgProps(image, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt={p.name} loading="lazy" className={photoCls} /> : adapt ? <div className="aspect-square w-full" /> : null}
      {secondImage && !hoverImage && <img {...imgProps(secondImage, CARD_IMAGE_WIDTHS, CARD_IMAGE_SIZES)} alt="" aria-hidden loading="lazy" className={`absolute inset-0 h-full w-full ${adapt || whole ? 'object-contain' : 'object-cover'}${!adapt && whole ? ' p-3' : ''} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} style={{ background: t.colors.bgAlt }} />}
      {badges}
    </Link>
  );
  const quickBtn = t.quickView && product.type !== 'digital' && (
    <button type="button" className="tx-icon-btn" aria-haspopup="dialog" aria-label={ts('pg.quick_view', 'Quick view')} onClick={e => { e.preventDefault(); setQuick(true); }}>
      <Eye size={16} aria-hidden />
    </button>
  );
  const heartBtn = hasVariant && (ov.wishlist ?? b.cardWishlist) && (
    <button type="button" className="tx-icon-btn" aria-pressed={wished} aria-label={wished ? ts('pg.remove_from_wishlist', 'Remove from wishlist') : ts('pg.add_to_wishlist', 'Add to wishlist')} onClick={heart}>
      <Heart size={16} aria-hidden fill={wished ? 'currentColor' : 'none'} />
    </button>
  );
  const swatchRow = swatches.length > 0 && (
    <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label={ts('pg.available_colours', 'Available colours')}>
      {swatches.slice(0, 5).map(sw => (
        <li key={sw.value} title={sw.value} onMouseEnter={() => setHoverImage(sw.image)} onMouseLeave={() => setHoverImage(undefined)}>
          {sw.color
            ? <span role="img" aria-label={sw.value} className="block size-4 rounded-full" style={{ background: sw.color, border: `1px solid ${t.colors.border}` }} />
            : <span className="rounded-full px-2 py-0.5 text-[11px]" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.inkMuted }}>{sw.value}</span>}
        </li>
      ))}
      {swatches.length > 5 && <li className="text-xs" style={{ color: t.colors.inkMuted }}>+{swatches.length - 5}</li>}
    </ul>
  );
  const priceBlock = price != null && !priceLocked && (
    <p className="m-0 flex flex-col leading-tight">
      {sale.onSale && <s className="text-[13px]" style={{ color: t.colors.inkMuted }}>{show(sale.compareAmount, true)}</s>}
      <span className="text-[17px] font-semibold" style={{ color: t.colors.price }}>{show(price)}</span>
      <OfferSaveChip product={product} />
    </p>
  );
  const addBtnBase = hasVariant && inStock
    ? <TechButton variant="outline" small onClick={add} loading={adding === product.variantId}><ShoppingCart size={15} aria-hidden />{ts('product.addToCart', 'Add to cart')}</TechButton>
    : <TechLinkButton to={to} variant="outline" small>{ts('pg.view_product', 'View product')}</TechLinkButton>;

  const addBtn = (ov.button ?? b.cardButton) ? addBtnBase : null;

  if (layout === 'list') {
    return (
      <article className="tx-card sx-pcard gap-4 p-4 grid-cols-[96px_1fr] sm:grid-cols-[180px_1fr_auto]" data-style={t.productCardStyle} style={{ display: 'grid', background: t.colors.bg, color: t.colors.ink, fontFamily: t.fonts.body, borderRadius: t.cardRadiusPx }}>
        {imageBox}
        <div className="flex min-w-0 flex-col gap-2">
          {showStock && <TechStock inStock={inStock} />}
          {b.cardTag && infoText && <p className="m-0 text-xs uppercase" style={{ color: t.colors.inkMuted, letterSpacing: '.06em' }}>{b.cardInfoLine === 'vendor' ? <VendorLink name={product.vendor ?? ''} plain /> : infoText}</p>}
          <Link data-sx-pname to={to} className="text-sm font-medium no-underline hover:underline" style={{ color: t.colors.ink }}>{cased('product', p.name)}</Link>
          {t.showCardRating && <TechStars value={product.averageRating ?? 0} />}
          {swatchRow}
          {priceBlock}
        </div>
        <div className="flex flex-row items-center gap-3 max-sm:col-span-2 sm:flex-col sm:items-end sm:justify-between">
          <span className="flex gap-2">{quickBtn}{heartBtn}{compareBtn}</span>
          {addBtn}
        </div>
        {quick && <TechQuickView slug={handleOf(product)} onClose={() => setQuick(false)} />}
      </article>
    );
  }

  return (
    <article className="tx-card sx-pcard gap-2 p-3" data-style={t.productCardStyle} data-fx-align={b.cardTextAlign} data-fx-hover={b.cardHover} style={{ background: t.colors.bg, color: t.colors.ink, fontFamily: t.fonts.body, borderRadius: t.cardRadiusPx }}>
      {showStock && <TechStock inStock={inStock} />}
      <div className="relative">
        {imageBox}
        {(quickBtn || heartBtn || compareBtn) && <div className="tx-card-actions">{quickBtn}{heartBtn}{compareBtn}</div>}
      </div>
      {t.showCardRating && <TechStars value={product.averageRating ?? 0} />}
      {b.cardTag && infoText && <p className="m-0 text-[11px] uppercase" style={{ color: t.colors.inkMuted, letterSpacing: '.06em' }}>{b.cardInfoLine === 'vendor' ? <VendorLink name={product.vendor ?? ''} plain /> : infoText}</p>}
      <Link data-sx-pname to={to} className="line-clamp-3 text-[13px] font-medium leading-snug no-underline hover:underline" style={{ color: t.colors.ink }}>{cased('product', p.name)}</Link>
      <div className="mt-auto flex flex-col gap-3 pt-1">
        {swatchRow}
        {priceBlock}
        {addBtn}
      </div>
      {quick && <TechQuickView slug={handleOf(product)} onClose={() => setQuick(false)} />}
    </article>
  );
}
