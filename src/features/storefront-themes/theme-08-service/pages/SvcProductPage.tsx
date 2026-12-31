import { SeatPicker } from '../../core/product/SeatPicker';
import { SvcPreview } from '../components/product/previewSkin';
import { MembersOnlyNote, PayWhatYouWantField, usePayWhatYouWant, LicenceNote } from '../../core/product/payWhatYouWant';
import { GiftRecipientFields } from '../../core/product/giftRecipientFields';
import { QuantityOfferCards } from '../../core/product/quantityOffers';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../blockStyle';
import { useProductReviews } from '../../core/hooks/useProductReviews';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cased } from '../../textCase';
import { useNavigate, useParams } from 'react-router-dom';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
import { Minus, Play, Plus, ShoppingCart, ZoomIn } from 'lucide-react';
import { parseProductVideo, productVideoPlayProps } from '@/utils/productVideo';
import { TrimVideo } from '../../videoTrim';
import { ts } from '@/utils/tStatic';
import type { ProductVariant } from '@/api/services/marketplace';

import { TokenStorage, isGuestUser } from '@/api/services/auth';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useProductById } from '@/hooks/marketplace/useProductById';
import { useRecordProductView } from '@/hooks/marketplace/useRecordProductView';
import { usePixelViewContent } from '@/hooks/marketplace/usePixelViewContent';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../../core/money';
import { ProductPageContext } from '../../productContext';
import { recordRecentlyViewed } from '../../moreSections';
import { resolveProductMainLayout, splitProductTemplateSections } from '../../productPageLayout';
import { clampQty, qtyRuleHint, resolveQtyRules } from '../../sellingRules';
import { SubscribeBox } from '../../core/subscriptions/SubscribeBox';
import { BundleIncludes } from '../../core/merchandising/BundleIncludes';
import { useWholesaleGate, useWholesalePrice } from '../../core/b2b/useWholesale';
import { Link as WholesaleLink } from 'react-router-dom';
import { productPreorderNote } from '../../core/merchandising/purchaseNotes';
import { stockState, variantAvailable, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { VariantOptionPicker } from '../../core/product/VariantOptionPicker';
import { buildOptionValues } from '../../core/product/variantOptions';
import { variantGallery } from '../../core/product/variantGallery';
import { usePreloadVariantCovers } from '../../core/product/usePreloadVariantCovers';
import { ProductTrustBadges } from '../../core/product/trustBadges';
import type { Section } from '@/api/services/storefrontTypes';
import { ProductQuestions } from '../../core/product/ProductQuestions';
import { FrequentlyBought } from '../../core/product/FrequentlyBought';
import { PhotoStack } from '../../core/product/PhotoStack';
import { useCartDrawer } from '../../cartDrawerContext';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, pageUrlBuilder, productJsonLd } from '../../core/seo/jsonLd';
import { useLoad, useTemplateSections } from '../../core/pageHooks';
import { useReviewedProducts } from '../../useReviewedProducts';
import { imgProps } from '../components/imgProps';
import { SvcNotFoundPage } from './SvcNotFoundPage';
import { ReviewEditDialog } from './account/ReviewEditDialog';
import { SizeChartButton } from '../../core/product/SizeChart';
import { hasSizeChart } from '../../core/product/sizeChartUtil';
import { ReviewMediaTiles } from '../../core/reviews/ReviewMediaTiles';
// Small, token-driven product widgets reused as they are (they read the bridged Svc palette): share, wishlist, SKU, specs,
// delivery estimate, description tabs, text/pickup/size-chart blocks and the image zoom.
import { SpecsTabTable, ProductShareButton, ProductSku, ProductSpecsBlock, ProductWishlistButton } from '../components/product/ProductParts';
import { specRows } from '../../specsLook';
import { apiGetPublicMetafieldValues } from '@/api/services/metafields';
import { ProductBuyNowButton, ProductCollapsibleTab, ProductSizeChart, ProductTextBlock, ProductPickup } from '../components/product/ProductExtraBlocks';
import { ProductDescriptionTabs, type DescriptionTab } from '../components/product/ProductDescriptionTabs';
import { ProductDelivery } from '../components/product/ProductDelivery';
import { StickyBuyBar } from '../components/product/StickyBuyBar';
import { SvcImageLightbox } from '../components/product/SvcImageLightbox';
import { SvcSectionRenderer } from '../sections';
import { SvcBox, SvcBreadcrumbs, SvcButton, SvcError, SvcSkeleton, SvcStars } from '../ui/svcUi';
import { svcTheme as t } from '../theme.config';
import { baseTheme as b } from '../theme.base';
import { imageAlt } from '../../core/product/imageAlt';
import { PerKg } from '../../core/product/PerKg';

/** `/product/:slug`: buy panel on the left, gallery on the right, a sticky price/add-to-cart bar, then the seller's template sections and reviews. */
export function SvcProductPage() {
  const { slug = '' } = useParams();
  // keyed by slug so picked options, quantity and gallery position reset when the shopper opens another product
  return <Inner key={slug} slug={slug} />;
}

/** The Customize editor's preview of the Main Product card: the REAL product page body for the picked product, drawn from the seller's draft
 *  `product_main` section. Nothing is recorded, nothing is added to a cart and the tab title / meta tags are left alone. */
export function SvcProductMainPreview({ slug, section }: { slug: string; section?: Section }) {
  return <Inner key={slug} slug={slug} embedded draftMain={section} />;
}

function Inner({ slug, embedded = false, draftMain }: { slug: string; embedded?: boolean; draftMain?: Section }) {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { addToCart, adding } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { currency, convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  const localize = useLocalize();
  const { detail, loading, error, refetch } = useProductById(slug);
  const product = detail ? localize.product(detail.product) : null;
  const variants = useMemo(() => detail?.variants ?? [], [detail?.variants]);
  const isDigital = detail?.product.type === 'digital' || detail?.product.productType === 'digital';
  useRecordProductView(embedded ? undefined : detail?.product._id);
  usePixelViewContent(embedded ? undefined : detail?.product, detail?.defaultVariant ?? detail?.variants?.[0]);
  const viewedId = detail?.product._id;
  useEffect(() => { if (viewedId && !embedded) recordRecentlyViewed(store.storeId, viewedId); }, [store.storeId, viewedId, embedded]);

  const fetchedSections = useTemplateSections(embedded ? undefined : store.storeId, 'product', detail?.product.templateKey || 'default');
  const sections = useMemo(() => (embedded ? (draftMain ? [draftMain] : []) : fetchedSections), [embedded, draftMain, fetchedSections]);
  const { before, after } = splitProductTemplateSections(sections);
  const layout = useMemo(() => resolveProductMainLayout(sections.find(s => s.type === 'product_main')), [sections]);
  const galleryLeft = layout.media.layout ? layout.media.layout === 'thumbs_left' : t.gallery === 'left';

  const [picked, setPicked] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [gallery, setGallery] = useState<{ vid: string; i: number }>({ vid: '', i: 0 });
  const [zoom, setZoom] = useState(false);
  const { reviews, refetch: refetchReviews } = useProductReviews(detail?.product._id, 5);
  const [writingReview, setWritingReview] = useState(false);
  const { byProduct: myReviews, reload: reloadMyReviews } = useReviewedProducts();

  const optionNames = useMemo(() => Array.from(new Set(variants.flatMap(v => (v.options ?? []).map(o => o.name)))), [variants]);
  const variant: ProductVariant | null = useMemo(() => {
    if (!variants.length) return null;
    const exact = variants.find(v => optionNames.every(n => !picked[n] || v.options?.find(o => o.name === n)?.value === picked[n]));
    return exact ?? detail?.defaultVariant ?? variants[0];
  }, [variants, optionNames, picked, detail?.defaultVariant]);

  // Wholesale: who is looking (approved company buyer / locked out of a wholesale-only store) and their server-computed price.
  const wholesale = useWholesaleGate();
  const wholesalePrice = useWholesalePrice(variant?._id, qty, wholesale.approved);
  const pw = usePayWhatYouWant(detail?.product, variant, isDigital);

  // A shared link carries ?variant=<id>: start on that option (once per product).
  const linkedFor = useRef('');
  useEffect(() => {
    const pid = detail?.product._id;
    if (!pid || linkedFor.current === pid) return;
    linkedFor.current = pid;
    const wanted = new URLSearchParams(window.location.search).get('variant');
    const v = wanted ? variants.find(x => x._id === wanted) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync of the shared link's variant into local state
    if (v?.options?.length) setPicked(Object.fromEntries(v.options.map(o => [o.name, o.value])));
  }, [detail?.product._id, variants]);

  const images = useMemo(() => variantGallery(variant, variants, detail?.product.images), [variant, variants, detail?.product.images]);
  const videos = useMemo(() => [variant?.videoUrl || detail?.product.videoUrl, ...(detail?.product.moreVideos ?? [])].map(v => parseProductVideo(v)).filter((v): v is NonNullable<ReturnType<typeof parseProductVideo>> => !!v), [variant?.videoUrl, detail?.product.videoUrl, detail?.product.moreVideos]);
  const [videoIdx, setVideoIdx] = useState<number | null>(null);
  const video = videoIdx !== null ? (videos[videoIdx] ?? null) : null;
  const videoOn = !!video;
  usePreloadVariantCovers(variants, detail?.product.images, src => imgProps(src, [480, 768, 1024], '(min-width: 1024px) 50vw, 100vw'));
  const imageIndex = gallery.vid === (variant?._id ?? '') ? Math.min(gallery.i, Math.max(0, images.length - 1)) : 0;
  const setImageIndex = (i: number) => setGallery({ vid: variant?._id ?? '', i });

  useStorefrontSeo({ disabled: embedded, exact: !!(product as any)?.seo?.metaTitle, title: (product as any)?.seo?.metaTitle || product?.name, description: (product as any)?.seo?.metaDescription || product?.description?.replace(/\s+/g, ' ').slice(0, 160), image: images[0] });
  const origin = siteOrigin(); const pathname = sitePathname();
  const pageUrl = `${origin}${pathname}`;
  useJsonLd('product', !embedded && product && variant ? productJsonLd({
    name: product.name, description: product.description, images, sku: variant.sku, vendor: detail?.product.vendor,
    price: variant.price, currency: String(variant.currency ?? store.baseCurrency ?? ''), inStock: variantCanBuy(variant, isDigital),
    url: pageUrl, origin, rating: reviews ? { value: reviews.stats.averageRating, count: reviews.stats.totalReviews } : null,
  }) : null);
  useJsonLd('breadcrumb', !embedded && product ? breadcrumbJsonLd([{ name: store.name, url: pageUrlBuilder(origin, pathname)('/') }, { name: product.name, url: pageUrl }]) : null);

  // "Additional information": the product's specs as a table tab, when the seller turned "Show as a tab" on for the Specifications block.
  const specsItem = layout.infoItems.find(i => i.type === 'product_specs');
  const specsAsTab = specsItem?.settings.showAsTab === true;
  const specsProductId = detail?.product._id;
  const { data: specEntries } = useLoad(
    () => (specsAsTab && specsProductId ? apiGetPublicMetafieldValues(store.storeId, 'product', specsProductId).then(r => r.data ?? []) : Promise.resolve([])),
    [specsAsTab, specsProductId, store.storeId],
  );
  const specsTitle = typeof specsItem?.settings.title === 'string' && specsItem.settings.title.trim() ? specsItem.settings.title.trim() : ts('product.additionalInfo', 'Additional information');

  // Description first, then this product's own tabs, then the store-wide "Show as a tab" blocks (real data only).
  const descriptionTabs = useMemo<DescriptionTab[]>(() => {
    if (!product) return [];
    const own = (detail?.product.tabs ?? []).map((x, i) => ({ key: `own-${i}`, title: x.title, content: x.content, html: true }));
    const shared = layout.infoItems.filter(i => i.type === 'product_collapsible_tab' && i.settings.showAsTab === true && typeof i.settings.title === 'string' && typeof i.settings.content === 'string' && i.settings.content.trim())
      .map(i => ({ key: `store-${i.key}`, title: String(i.settings.title), content: String(i.settings.content), html: false }));
    const main: DescriptionTab[] = product.description ? [{ key: 'description', title: ts('product.description', 'Description'), content: product.description, html: true }] : [];
    const specs: DescriptionTab[] = specsAsTab && specEntries && specRows(specEntries).length > 0
      ? [{ key: 'specs', title: specsTitle, content: '', html: false, node: <SpecsTabTable entries={specEntries} /> }] : [];
    return [...main, ...specs, ...own, ...shared];
  }, [product, detail?.product.tabs, layout.infoItems, specsAsTab, specEntries, specsTitle]);

  if (loading) return <SvcBox><SvcSkeleton h={420} /></SvcBox>;
  if (error && !detail) return /not found|404/i.test(error) ? <SvcNotFoundPage /> : <SvcError message={ts('product.loadError', "We couldn't load this product.")} onRetry={refetch} />;
  if (!detail || !product || !variant) return <SvcNotFoundPage />;

  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const show = (n: number, compare = false) => displayMoney({ currency, convert, canConvert }, n, base, { ...ref, compare });
  const state = stockState(variant, isDigital, store.lowStockThreshold);
  const canBuy = variantCanBuy(variant, isDigital);
  const maxQty = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(maxQty) ? maxQty : 999);
  const safeQty = clampQty(qty, rules);
  const sale = saleInfo({ currency, convert, canConvert, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const pre = productPreorderNote(detail.product, variant);
  const busy = adding === variant._id;
  const rating = reviews?.stats.averageRating ?? detail.product.averageRating ?? 0;
  const reviewCount = reviews?.stats.totalReviews ?? detail.product.totalRatings ?? 0;
  const addLabel = !canBuy ? ts('product.soldOut', 'Sold out') : pre ? ts('product.preorder', 'Pre-order') : busy ? ts('product.adding', 'Adding…') : ts('product.addToCart', 'Add to cart');

  const add = async (goCheckout = false) => {
    if (embedded) return; // the editor preview never touches a real cart
    if (pw.invalid) return;
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', pw.enabled ? 1 : safeQty, pw.enabled ? pw.value : undefined);
    if (!ok) return;
    if (goCheckout) navigate('/checkout'); else if (drawerMounted) openDrawer();
  };

  const stepper = (
    <div className="inline-flex items-center" style={{ background: t.colors.bgAlt }}>
      <button type="button" aria-label={ts('product.decreaseQty', 'Decrease quantity')} disabled={safeQty <= rules.min} onClick={() => setQty(clampQty(safeQty - rules.step, rules))} className="grid size-10 cursor-pointer place-items-center border-0 bg-transparent disabled:opacity-40" style={{ color: t.colors.ink }}><Minus size={14} /></button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{safeQty}</span>
      <button type="button" aria-label={ts('product.increaseQty', 'Increase quantity')} disabled={safeQty >= rules.max} onClick={() => setQty(clampQty(safeQty + rules.step, rules))} className="grid size-10 cursor-pointer place-items-center border-0 bg-transparent disabled:opacity-40" style={{ color: t.colors.ink }}><Plus size={14} /></button>
    </div>
  );

  const info: Record<string, (settings: Record<string, unknown>) => ReactNode> = {
    product_title: () => (
      <div>
        {b.showVendor && detail.product.vendor && <p className="m-0 mb-1 text-xs font-medium" style={{ color: t.colors.inkMuted, letterSpacing: '.06em' }}><VendorLink name={detail.product.vendor} /></p>}
        <h1 className="m-0 text-[clamp(26px,3.4vw,40px)] font-extrabold leading-[1.1] tracking-tight" style={{ fontFamily: t.fonts.display }}>{cased('product', product.name)}</h1>
      </div>
    ),
    product_rating: () => !b.showReviews ? null : (
      <a href="#sv-reviews" className="inline-flex items-center gap-2 text-xs no-underline" style={{ color: t.colors.accent }}>
        {reviewCount > 0 ? <><SvcStars value={rating} /><span>{ts('reviews.count', '{{count}} reviews', { count: reviewCount })}</span></> : <span>{ts('reviews.beFirst', 'Be the first to review this product')}</span>}
      </a>
    ),
    product_price: () => wholesale.locked ? null : (
      <>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-[30px] font-extrabold" style={{ fontFamily: t.fonts.display, color: sale.onSale ? t.colors.danger : t.colors.price }}>{show(variant.price)}</span><PerKg variant={variant} />
          {sale.onSale && <><s className="text-lg" style={{ color: t.colors.inkMuted }}>{show(sale.compareAmount, true)}</s><span className="text-xs font-semibold" style={{ color: t.colors.danger }}>{ts('product.savePercent', 'Save {{percent}}%', { percent: sale.percentOff })}</span></>}
        </div>
        {product.shortDescription?.trim() && <p className="m-0 mt-3 text-sm leading-relaxed" style={{ color: t.colors.inkMuted }}>{product.shortDescription}</p>}
        {hasSizeChart(product.sizeChart) && <div className="mt-3"><SizeChartButton chart={product.sizeChart} tone={t.colors} radius={18} /></div>}
      </>
    ),
    product_description: s => descriptionTabs.length > 0 ? <ProductDescriptionTabs tabs={descriptionTabs} heading={typeof s.heading === 'string' ? s.heading : undefined} /> : null,
    product_variant_picker: s => optionNames.length === 0 ? null : (
      <div className="flex flex-col gap-4">
        {optionNames.map(name => (
          <VariantOptionPicker key={name} name={name} current={variant.options?.find(o => o.name === name)?.value}
            values={buildOptionValues(variants, variant, name, isDigital, detail?.product.optionSwatches)} style={s.pickerStyle}
            shape={s.swatchShape === 'square' ? 'square' : 'circle'} size={s.swatchSize === 'sm' || s.swatchSize === 'lg' ? s.swatchSize : 'md'} px={typeof s.swatchPx === 'number' && s.swatchPx >= 8 && s.swatchPx <= 300 ? s.swatchPx : undefined}
            tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, selected: t.colors.accent, selectedInk: t.colors.accentInk, bg: t.colors.bg, radius: t.fieldRadiusPx, buttonLook: 'outlined', borderWidth: 1.5, legendWeight: 600 }}
            soldOutLabel={ts('product.soldOut', 'Sold out')} onPick={v => setPicked(p => ({ ...p, [name]: v }))} />
        ))}
      </div>
    ),
    product_quantity: () => wholesale.locked ? null : (
      <div>
        <p className="m-0 mb-2 text-sm font-semibold">{ts('product.quantity', 'Quantity')}</p>
        <div className="flex flex-wrap items-center gap-4">
          {!pw.enabled && !wholesale.approved && !wholesale.locked && <QuantityOfferCards tiers={detail.product.quantityOffers} price={variant?.price ?? 0} qty={qty} onQty={(n) => setQty(clampQty(n, rules))} show={show} colors={{ accent: t.colors.ink, radius: 14 }} />}
          {stepper}
          <span className="text-sm font-medium" hidden={(!b.showStockStatus || isDigital) && state !== 'sold_out'} style={{ color: state === 'sold_out' ? t.colors.danger : state === 'low' ? t.colors.warning : t.colors.success }}>
            {state === 'preorder' ? ts('product.preorder', 'Pre-order') : state === 'sold_out' ? ts('product.soldOut', 'Sold out') : state === 'low' ? ts('product.onlyLeft', 'Only {{count}} left', { count: variantAvailable(variant, isDigital) }) : state === 'backorder' ? ts('product.backorder', 'Available on backorder') : ts('product.inStock', 'In stock')}
          </span>
        </div>
        {qtyRuleHint(rules) && <p className="m-0 mt-2 text-xs" style={{ color: t.colors.inkMuted }}>{qtyRuleHint(rules)}</p>}
      </div>
    ),
    product_preview: s => (detail?.product.digital?.previewAvailable ? <SvcPreview product={detail?.product} settings={s} /> : null),
    product_buy_buttons: s => {
      if (wholesale.locked) return (
            <div id="sv-buy" className="flex flex-col gap-2 p-4" style={{ border: `1px solid ${t.colors.border}`, borderRadius: 'var(--sv-r-md)' }}>
              <p className="m-0 text-sm font-semibold">{ts('b2b.locked_title', 'Wholesale customers only')}</p>
              <p className="m-0 text-xs" style={{ color: t.colors.inkMuted }}>{wholesale.signedIn ? ts('b2b.locked_apply', 'Prices and ordering are for approved wholesale accounts. Apply for one to start buying.') : ts('b2b.locked_signin', 'Sign in with your wholesale account to see prices and order.')}</p>
              <WholesaleLink to={wholesale.signedIn ? '/wholesale' : '/login'} className="text-sm font-semibold underline">{wholesale.signedIn ? ts('b2b.apply_link', 'Apply for wholesale') : ts('b2b.signin_link', 'Sign in')}</WholesaleLink>
            </div>
      );
      const own = (k: string) => (typeof s[k] === 'string' && (s[k] as string).trim() ? (s[k] as string).trim() : null);
      return (
        <div id="sv-buy" className="flex flex-col gap-3">
          {pre && <p role="status" className="m-0 text-sm font-medium" style={{ color: t.colors.inkMuted }}>{pre}</p>}
          {wholesalePrice?.available && wholesalePrice.unitPrice != null && (
            <div role="status" className="text-sm" style={{ color: t.colors.ink }}>
              <p className="m-0 font-medium">{ts('b2b.your_price', 'Your wholesale price: {{price}} each', { price: show(wholesalePrice.unitPrice) })}</p>
              {(wholesalePrice.priceBreaks ?? []).length > 0 && <p className="m-0 mt-1 text-xs" style={{ color: t.colors.inkMuted }}>{(wholesalePrice.priceBreaks ?? []).map(b => `${b.minQty}+ → ${show(b.price)}`).join(' · ')}</p>}
            </div>
          )}
          {wholesalePrice && !wholesalePrice.available && wholesalePrice.error && <p role="alert" className="m-0 text-xs font-medium" style={{ color: t.colors.danger }}>{wholesalePrice.error}</p>}
          <LicenceNote product={detail?.product} />
          <GiftRecipientFields product={detail?.product} />
          {!layout.hasPreviewBlock && <SvcPreview product={detail?.product} />}
          <MembersOnlyNote product={detail.product} />
          <SeatPicker product={detail.product} variantId={variant?._id} storeId={String(store.storeId)} />
          <BundleIncludes bundle={detail.bundle} ink={t.colors.ink} inkMuted={t.colors.inkMuted} />
          <SubscribeBox productId={detail.product._id} variantId={variant?._id} quantity={qty} format={(n) => show(n)} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent }} />
          <PayWhatYouWantField pw={pw} currency={String(variant.currency ?? store.baseCurrency ?? '')} />
          <SvcButton block disabled={!canBuy || pw.invalid} loading={busy} onClick={() => add(false)}><ShoppingCart size={16} aria-hidden />{!canBuy ? (own('soldOutLabel') ?? addLabel) : pre ? (own('preorderLabel') ?? addLabel) : (own('addToCartLabel') ?? addLabel)}</SvcButton>
        </div>
      );
    },
    product_buy_now: s => wholesale.locked ? null : <ProductBuyNowButton settings={s} disabled={!canBuy} loading={busy} onBuy={() => add(true)} />,
    product_wishlist: () => <ProductWishlistButton productId={detail.product._id} variantId={variant._id} />,
    product_share: s => <ProductShareButton settings={s} title={product.name} image={product.images?.[0]} variantId={variants.length > 1 ? variant._id : undefined} />,
    product_sku: () => <ProductSku sku={variant.sku} />,
    product_specs: () => specsAsTab ? null : <ProductSpecsBlock storeId={store.storeId} productId={detail.product._id} />,
    product_collapsible_tab: s => s.showAsTab === true ? null : <ProductCollapsibleTab settings={s} />,
    product_size_chart: s => <ProductSizeChart settings={s} />,
    product_questions: s => <ProductQuestions preview={embedded} storeId={store.storeId} productId={detail.product._id} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} />,
    product_frequently_bought: s => <FrequentlyBought preview={embedded} storeId={store.storeId} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} main={{ productId: detail.product._id, variantId: variant._id, type: isDigital ? 'digital' : 'physical', name: product.name, image: images[0] ?? null, price: variant.price, currency: base, canBuy }} />,
    product_trust_badges: s => <ProductTrustBadges settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, fontBody: t.fonts.body }} />,
    product_pickup: s => <ProductPickup storeId={store.storeId} storeName={store.name} settings={s} available={canBuy && !isDigital} />,
    product_text: s => typeof s.text === 'string' && s.text.trim() ? <ProductTextBlock settings={s} /> : null,
  };

  const thumb = 'size-16 shrink-0 cursor-pointer overflow-hidden rounded-[16px] p-0';
  return (
    <ProductPageContext.Provider value={{ productId: detail.product._id, categoryId: detail.product.categoryId ?? null, subCategoryId: detail.product.subCategoryId ?? null, complementaryProductIds: detail.product.complementaryProductIds ?? [], relatedProductIds: detail.product.relatedProductIds ?? [], relatedMode: detail.product.relatedMode }}>
      {before.length > 0 && <SvcSectionRenderer sections={before} />}

      <div hidden={wholesale.locked} className={`sticky top-0 z-30 ${wholesale.locked ? '' : 'hidden md:block'}`} style={{ background: t.colors.bg, borderBottom: `1px solid ${t.colors.border}`, fontFamily: t.fonts.body }}>
        <div className="mx-auto flex items-center gap-4" style={{ maxWidth: t.layout.maxWidth, padding: `10px ${t.layout.containerPadX}` }}>
          <p className="m-0 min-w-0 flex-1 truncate text-sm font-semibold">{product.name}</p>
          <span className="text-sm">{sale.onSale ? ts('product.onSaleFrom', 'On sale from') : ''} <b>{show(variant.price)}</b></span>
          {stepper}
          <SvcButton small disabled={!canBuy || pw.invalid} loading={busy} onClick={() => add(false)}>{addLabel}</SvcButton>
        </div>
      </div>

      <div>
        <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth, padding: `clamp(20px,3vw,40px) ${t.layout.containerPadX} clamp(32px,5vw,64px)`, fontFamily: t.fonts.body, color: t.colors.ink }}>
          {b.showBreadcrumbs && <SvcBreadcrumbs items={[{ label: ts('product.crumbHome', 'Home'), to: '/' }, { label: ts('product.crumbShop', 'Shop'), to: '/search' }, { label: product.name }]} />}
          <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
            <div className="flex flex-col gap-5">
              <style>{BLOCK_STYLE_CSS}</style>
              {layout.infoItems.map(item => {
                const node = info[item.type]?.(item.settings);
                return node ? <div key={item.key} {...blockStyleProps(item.settings.style)}>{node}</div> : null;
              })}
              {!isDigital && b.showDelivery && <ProductDelivery storeId={store.storeId} />}
            </div>
            {layout.mediaOn && (
              <div className="max-lg:-order-1 lg:sticky lg:top-24">
                {(layout.media.layout === 'grid' || layout.media.layout === 'stacked') && images.length > 0 ? (
                  <PhotoStack images={images} columns={layout.media.layout === 'grid' ? 2 : 1} aspect={layout.media.aspect ?? '1 / 1'} radius={Math.round(parseFloat(t.radiusMd)) || 0} background={t.colors.bg} alt={product.name} altFor={src => product.imageAlts?.find(a => a.url === src)?.alt || (src === images[0] ? product.name : '')}
                    imgAttrs={(src, i) => imgProps(src, [480, 768, 1024], i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw')} onZoom={layout.media.zoom ? i => { setImageIndex(i); setZoom(true); } : undefined} />
                ) : images.length === 0 ? <div style={{ aspectRatio: layout.media.aspect === 'auto' ? undefined : (layout.media.aspect ?? '1 / 1'), background: t.colors.bg }} /> : (
                  <div className={galleryLeft ? 'lg:flex lg:flex-row-reverse lg:items-stretch lg:gap-3' : ''}>
                    {videoOn && video && <SvcVideoBox video={video} poster={images[0]} aspect={layout.media.aspect === 'auto' ? undefined : (layout.media.aspect ?? '1 / 1')} />}
                    <button type="button" onClick={layout.media.zoom ? () => setZoom(true) : undefined} aria-label={layout.media.zoom ? ts('product.zoomImage', 'Zoom image') : product.name} className={`group relative ${videoOn && video ? 'hidden' : 'block'} w-full overflow-hidden border-0 p-4 ${layout.media.zoom ? 'cursor-zoom-in' : 'cursor-default'}`} style={{ aspectRatio: layout.media.aspect === 'auto' ? undefined : (layout.media.aspect ?? '1 / 1'), background: t.colors.bgAlt, borderRadius: 'var(--sv-r-lg)' }}>
                      <img key={images[imageIndex]} {...imgProps(images[imageIndex], [480, 768, 1024], '(min-width: 1024px) 50vw, 100vw')} alt={imageAlt(product, images[imageIndex])} className="size-full object-contain" fetchPriority="high" />
                      <span className="absolute bottom-3 end-3 grid size-9 place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100" style={{ background: t.colors.bgAlt }}><ZoomIn size={16} /></span>
                    </button>
                    {(images.length > 1 || videos.length > 0) && (
                      <div className={galleryLeft ? 'mt-3 lg:relative lg:mt-0 lg:w-16 lg:shrink-0' : 'mt-3'}>
                      <div className={`sv-hide-scroll flex gap-2 overflow-x-auto ${galleryLeft ? 'lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden' : ''}`}>
                        {images.map((src, i) => (
                          <button key={src + i} type="button" onClick={() => { setImageIndex(i); setVideoIdx(null); }} aria-label={ts('product.showImageN', 'Show image {{n}}', { n: i + 1 })} aria-current={i === imageIndex} className={thumb} style={{ background: t.colors.bgAlt, border: `2px solid ${i === imageIndex ? t.colors.ink : 'transparent'}` }}>
                            <img {...imgProps(src, [96, 160], '64px')} alt="" loading="lazy" className="size-full object-contain" />
                          </button>
                        ))}
                        {videos.map((vd, vi) => (
                          <button key={vd.src} type="button" onClick={() => setVideoIdx(vi)} aria-label={videos.length > 1 ? ts('product.showVideoN', 'Show video {{n}}', { n: vi + 1 }) : ts('product.showVideo', 'Show video')} aria-current={videoIdx === vi} className={thumb} style={{ background: '#000', border: `2px solid ${videoIdx === vi ? t.colors.accent : 'transparent'}` }}>
                            <span className="relative grid size-full place-items-center">{vd.poster && <img src={vd.poster} alt="" className="absolute inset-0 size-full object-cover opacity-70" />}<Play size={18} fill="#fff" color="#fff" className="relative" /></span>
                          </button>
                        ))}
                      </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {after.length > 0 && <SvcSectionRenderer sections={after} />}

      {b.showReviews && !embedded && <section id="sv-reviews" style={{ fontFamily: t.fonts.body, color: t.colors.ink }}>
        <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth, padding: `${t.layout.sectionPadY} ${t.layout.containerPadX}` }}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-xl font-semibold" style={{ fontFamily: t.fonts.display }}>{ts('reviews.title', 'Customer reviews')}</h2>
            <SvcButton variant="outline" small onClick={() => { if (!TokenStorage.isLoggedIn() || isGuestUser()) { navigate('/login'); return; } setWritingReview(true); }}>
              {myReviews.has(product._id) ? ts('reviews.editYours', 'Edit your review') : ts('reviews.write', 'Write a review')}
            </SvcButton>
          </div>
          {!reviews || reviews.reviews.length === 0 ? (
            <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{reviews ? ts('reviews.noneYet', 'No reviews yet. Be the first to share what you think.') : ts('reviews.loadingReviews', 'Loading reviews…')}</p>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
              <div>
                <p className="m-0 text-4xl font-semibold">{reviews.stats.averageRating.toFixed(1)}</p>
                <div className="mt-1"><SvcStars value={reviews.stats.averageRating} size={16} count={reviews.stats.totalReviews} /></div>
                <div className="mt-4 flex flex-col gap-2">
                  {(['5', '4', '3', '2', '1'] as const).map(k => {
                    const n = reviews.stats.ratingBreakdown[k] ?? 0;
                    const pct = reviews.stats.totalReviews ? (n / reviews.stats.totalReviews) * 100 : 0;
                    return <div key={k} className="flex items-center gap-2 text-xs"><span className="w-3">{k}</span><span className="h-1.5 flex-1" style={{ background: t.colors.border }}><span className="block h-full" style={{ width: `${pct}%`, background: t.colors.star }} /></span><span className="w-6 text-end" style={{ color: t.colors.inkMuted }}>{n}</span></div>;
                  })}
                </div>
              </div>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {reviews.reviews.map(r => (
                  <li key={r.reviewId} className="p-4" style={{ background: t.colors.bgAlt }}>
                    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">{r.rating != null && <SvcStars value={r.rating} />}<span className="text-sm font-semibold">{r.customerName}</span>{r.isVerifiedPurchase && <span className="text-xs" style={{ color: t.colors.success }}>{ts('reviews.verified', 'Verified purchase')}</span>}</div>
                    {r.comments.map((c, i) => <p key={i} className="m-0 text-sm leading-relaxed" style={{ color: t.colors.inkMuted }}>{c.text}</p>)}
                    <ReviewMediaTiles media={r.media} tokens={{ ink: t.colors.ink, muted: t.colors.inkMuted, bg: t.colors.bg, radius: 12 }} compact />
                    {r.sellerReply && <p className="m-0 mt-3 px-3 py-2 text-sm" style={{ background: t.colors.bg }}><strong>{ts('reviews.replyFrom', 'Reply from {{store}}:', { store: store.name })}</strong> {r.sellerReply.text}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>}

      {b.stickyBuyBar && !embedded && !wholesale.locked && <StickyBuyBar targetId="sv-buy" name={product.name} price={show(variant.price)} disabled={!canBuy || pw.invalid} loading={busy} onAdd={() => add(false)} label={addLabel} />}
      {writingReview && (
        <ReviewEditDialog review={myReviews.get(product._id)} target={{ productId: product._id, productName: product.name, variantId: variant._id }}
          onClose={() => setWritingReview(false)} onSaved={() => { setWritingReview(false); reloadMyReviews(); refetchReviews(); }} />
      )}
      {zoom && <SvcImageLightbox images={images} index={imageIndex} alt={imageAlt(product, images[imageIndex])} onIndexChange={setImageIndex} onClose={() => setZoom(false)} />}
    </ProductPageContext.Provider>
  );
}

/** The product / variant video: a file plays in the page, YouTube and Vimeo are embedded, any other https link opens in a new tab. */
function SvcVideoBox({ video, poster, aspect }: { video: NonNullable<ReturnType<typeof parseProductVideo>>; poster?: string; aspect?: string }) {
  return (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: aspect, background: '#000' }}>
      {video.kind === 'file'
        ? <TrimVideo key={video.src} src={video.src} trim={video.trim} poster={video.poster ?? poster} {...productVideoPlayProps(video.trim).props} playsInline preload="metadata" className={`size-full ${productVideoPlayProps(video.trim).fitClass}`} aria-label="Product video"><track kind="captions" /></TrimVideo>
        : video.kind === 'link'
          ? (
            <a href={video.src} target="_blank" rel="noopener noreferrer" aria-label="Product video" className="relative block size-full">
              {poster && <img src={poster} alt="" className="size-full object-cover opacity-80" />}
              <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full" style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}><Play size={26} fill="currentColor" /></span></span>
            </a>
          )
          : <iframe key={video.src} src={video.src} title="Product video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full border-0" />}
    </div>
  );
}
