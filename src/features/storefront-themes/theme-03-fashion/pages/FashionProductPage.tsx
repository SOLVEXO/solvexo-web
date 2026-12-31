import { SeatPicker } from '../../core/product/SeatPicker';
import { LicenceNote } from '../../core/product/payWhatYouWant';
import { GiftRecipientFields } from '../../core/product/giftRecipientFields';
import { FashionPreview } from '../components/product/previewSkin';
import { QuantityOfferCards } from '../../core/product/quantityOffers';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../blockStyle';
import { useProductReviews } from '../../core/hooks/useProductReviews';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cased } from '../../textCase';
import { imgProps } from '../components/imgProps';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Minus, Play, Plus, Star, ZoomIn } from 'lucide-react';
import { parseProductVideo, productVideoPlayProps } from '@/utils/productVideo';
import { TrimVideo } from '../../videoTrim';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import type { ProductVariant } from '@/api/services/marketplace';

import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { TokenStorage, isGuestUser } from '@/api/services/auth';
import { useReviewedProducts } from '../../useReviewedProducts';
import { ReviewEditDialog } from './account/ReviewEditDialog';
import { SizeChartButton } from '../../core/product/SizeChart';
import { hasSizeChart } from '../../core/product/sizeChartUtil';
import { ReviewMediaTiles } from '../../core/reviews/ReviewMediaTiles';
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
import { SpecsTabTable, ProductShareButton, ProductSku, ProductSpecsBlock, ProductWishlistButton, ProductWishlistHeart } from '../components/product/ProductParts';
import { specRows } from '../../specsLook';
import { apiGetPublicMetafieldValues } from '@/api/services/metafields';
import { ProductBuyNowButton, ProductCollapsibleTab, ProductSizeChart, ProductTextBlock, ProductPickup } from '../components/product/ProductExtraBlocks';
import { ProductDescriptionTabs, type DescriptionTab } from '../components/product/ProductDescriptionTabs';
import { FashionImageLightbox } from '../components/product/FashionImageLightbox';
import { StickyBuyBar } from '../components/product/StickyBuyBar';
import { ProductDelivery } from '../components/product/ProductDelivery';
import { useCartDrawer } from '../../cartDrawerContext';
import { FashionSectionRenderer } from '../sections';
import { FashionButton } from '../components/FashionButton';
import { TextInput } from '../ui/primitives';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, pageUrlBuilder, productJsonLd } from '../../core/seo/jsonLd';
import { fashionTheme as t } from '../theme.config';
import { FashionNotFoundPage } from './FashionNotFoundPage';
import { ErrorBlock, PageSkeleton } from './pageParts';
import { useLoad, useTemplateSections } from '../../core/pageHooks';
import { imageAlt } from '../../core/product/imageAlt';
import { PerKg } from '../../core/product/PerKg';

const stars = (n: number, size = 15) => (
  <span className="inline-flex" aria-hidden>{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={size} fill={i < Math.round(n) ? t.colors.star : 'none'} stroke="#FB923C" />)}</span>
);

/** `/product/:slug` — gallery on the left, buy box on the right, then the seller's own template sections and reviews. */
export function FashionProductPage() {
  const { slug = '' } = useParams();
  // keyed by slug so picked options, quantity and gallery position reset when the shopper opens another product
  return <ProductPageInner key={slug} slug={slug} />;
}

/** The Customize editor's preview of the Main Product card: the REAL product page body for the picked product, drawn from the seller's draft
 *  `product_main` section. Nothing is recorded, nothing is added to a cart and the tab title / meta tags are left alone. */
export function FashionProductMainPreview({ slug, section }: { slug: string; section?: Section }) {
  return <ProductPageInner key={slug} slug={slug} embedded draftMain={section} />;
}

function ProductPageInner({ slug, embedded = false, draftMain }: { slug: string; embedded?: boolean; draftMain?: Section }) {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { t: tr } = useTranslation('storefront');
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

  const [picked, setPicked] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  // "Name your price" amount typed by the buyer ('' = the suggested price).
  const [pwyAmount, setPwyAmount] = useState('');
  // The gallery position belongs to the chosen variant: picking another variant starts at that variant's own photo.
  const [gallery, setGallery] = useState<{ vid: string; i: number }>({ vid: '', i: 0 });
  const [zoom, setZoom] = useState(false);
  const { reviews, refetch: refetchReviews } = useProductReviews(detail?.product._id, t.pagination.reviewsPerPage);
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

  // A shared link carries ?variant=<id>: start on that option (once per product).
  const linkedFor = useRef('');
  useEffect(() => {
    const pid = detail?.product._id;
    if (!pid || linkedFor.current === pid) return;
    linkedFor.current = pid;
    const wanted = new URLSearchParams(window.location.search).get('variant');
    const v = wanted ? variants.find(x => x._id === wanted) : null;
    if (v?.options?.length) setPicked(Object.fromEntries(v.options.map(o => [o.name, o.value])));
  }, [detail?.product._id, variants]);

  const images = useMemo(() => variantGallery(variant, variants, detail?.product.images), [variant, variants, detail?.product.images]);
  // Product videos (the first one, plus up to 5 more) sit in the gallery with the photos: the first video leads when the seller made it the cover, the rest follow the photos.
  const videos = useMemo(() => [variant?.videoUrl || detail?.product.videoUrl, ...(detail?.product.moreVideos ?? [])].map(v => parseProductVideo(v)).filter((v): v is NonNullable<ReturnType<typeof parseProductVideo>> => !!v), [variant?.videoUrl, detail?.product.videoUrl, detail?.product.moreVideos]);
  const media = useMemo(() => {
    const m: Array<{ kind: 'photo'; photo: number } | { kind: 'video'; v: number }> = [];
    const lead = videos.length > 0 && !!detail?.product.videoFirst;
    if (lead) m.push({ kind: 'video', v: 0 });
    images.forEach((_, photo) => m.push({ kind: 'photo', photo }));
    videos.forEach((_, v) => { if (!(lead && v === 0)) m.push({ kind: 'video', v }); });
    return m;
  }, [videos, images, detail?.product.videoFirst]);
  const mediaCount = media.length;
  const imageIndex = gallery.vid === (variant?._id ?? '') ? Math.min(gallery.i, Math.max(0, mediaCount - 1)) : 0;
  const current = media[imageIndex];
  const video = current?.kind === 'video' ? (videos[current.v] ?? null) : null; // the video on screen right now
  const videoActive = !!video;
  const photoIndex = current?.kind === 'photo' ? current.photo : 0; // position among the photos only
  const mediaOfPhoto = (i: number) => Math.max(0, media.findIndex(m => m.kind === 'photo' && m.photo === i));
  const setImageIndex = (i: number) => setGallery({ vid: variant?._id ?? '', i });

  // Fetch every gallery photo up front so switching thumbnails or variants shows the next one at once.
  useEffect(() => {
    images.forEach(src => {
      const p = imgProps(src, [480, 768, 1024, 1440], '(min-width: 1024px) 58vw, 100vw');
      const img = new Image();
      if ('sizes' in p && p.sizes) img.sizes = p.sizes;
      if ('srcSet' in p && p.srcSet) img.srcset = p.srcSet;
      img.src = p.src;
    });
  }, [images]);
  usePreloadVariantCovers(variants, detail?.product.images, src => imgProps(src, [480, 768, 1024, 1440], '(min-width: 1024px) 58vw, 100vw'));

  useStorefrontSeo({ disabled: embedded, exact: !!(product as any)?.seo?.metaTitle, title: (product as any)?.seo?.metaTitle || product?.name, description: (product as any)?.seo?.metaDescription || product?.description?.replace(/\s+/g, ' ').slice(0, 160), image: images[0] });
  const origin = siteOrigin();
  const pathname = sitePathname();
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
  const specsTitle = typeof specsItem?.settings.title === 'string' && specsItem.settings.title.trim() ? specsItem.settings.title.trim() : tr('product.additionalInfo', 'Additional information');

  // Description first, then this product's own tabs, then the store-wide "Show as a tab" blocks.
  const descriptionTabs = useMemo<DescriptionTab[]>(() => {
    if (!product) return [];
    const own = (detail?.product.tabs ?? []).map((x, i) => ({ key: `own-${i}`, title: x.title, content: x.content, html: true }));
    const shared = layout.infoItems.filter(i => i.type === 'product_collapsible_tab' && i.settings.showAsTab === true && typeof i.settings.title === 'string' && typeof i.settings.content === 'string' && i.settings.content.trim())
      .map(i => ({ key: `store-${i.key}`, title: String(i.settings.title), content: String(i.settings.content), html: false }));
    const main: DescriptionTab[] = product.description ? [{ key: 'description', title: tr('product.description', 'Description'), content: product.description, html: true }] : [];
    const specs: DescriptionTab[] = specsAsTab && specEntries && specRows(specEntries).length > 0
      ? [{ key: 'specs', title: specsTitle, content: '', html: false, node: <SpecsTabTable entries={specEntries} /> }] : [];
    return [...main, ...specs, ...own, ...shared];
  }, [product, detail?.product.tabs, layout.infoItems, tr, specsAsTab, specEntries, specsTitle]);

  if (loading) return <PageSkeleton />;
  if (error && !detail) return /not found|404/i.test(error) ? <FashionNotFoundPage /> : <ErrorBlock message={tr('product.loadError', "We couldn't load this product.")} onRetry={refetch} />;
  if (!detail || !product || !variant) return <FashionNotFoundPage />;

  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const show = (n: number, compare = false) => displayMoney({ currency, convert, canConvert }, n, base, { productId: detail.product._id, variantId: variant._id, compare });
  const state = stockState(variant, isDigital, store.lowStockThreshold);
  const canBuy = variantCanBuy(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(variantMaxQty(variant, isDigital)) ? variantMaxQty(variant, isDigital) : 999);
  const safeQty = clampQty(qty, rules);
  // "Name your price": the listed price is only the suggestion; never below the seller's minimum (the server checks again).
  const pwyw = isDigital && detail.product.payWhatYouWant?.enabled ? detail.product.payWhatYouWant : null;
  const pwywMin = pwyw?.minPrice ?? 0;
  const pwywValue = pwyAmount.trim() !== '' ? Number(pwyAmount) : Math.max(variant.price, pwywMin);
  const pwywInvalid = !!pwyw && (!Number.isFinite(pwywValue) || pwywValue < pwywMin);
  const sale = saleInfo({ currency, convert, canConvert, fixedPriceFor }, variant.price, variant.compareAtPrice, base, { productId: detail.product._id, variantId: variant._id });
  const onSale = sale.onSale;
  const percentOff = sale.percentOff;
  const pre = productPreorderNote(detail.product, variant);
  const busy = adding === variant._id;
  const rating = reviews?.stats.averageRating ?? detail.product.averageRating ?? 0;
  const reviewCount = reviews?.stats.totalReviews ?? detail.product.totalRatings ?? 0;

  const add = async (goCheckout = false) => {
    if (embedded) return; // the editor preview never touches a real cart
    if (pwywInvalid) return;
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', pwyw ? 1 : safeQty, pwyw ? pwywValue : undefined);
    if (!ok) return;
    if (goCheckout) navigate('/checkout'); else if (drawerMounted) openDrawer();
  };

  const info: Record<string, (settings: Record<string, unknown>) => ReactNode> = {
    product_title: () => (
      <div>
        {detail.product.vendor && t.showVendor && <p className="m-0 mb-2 text-sm font-medium" style={{ color: t.colors.inkMuted }}><VendorLink name={detail.product.vendor} /></p>}
        <h1 className="m-0 text-[clamp(28px,3.4vw,42px)] font-semibold leading-[1.1] tracking-tight">{cased('product', product.name)}</h1>
      </div>
    ),
    product_rating: () => reviewCount > 0 || rating > 0 ? (
      <a href="#fx-reviews" className="inline-flex items-center gap-3 no-underline" style={{ color: t.colors.ink }}>
        {stars(rating)}<span className="text-sm font-medium">{rating.toFixed(1)}</span><span className="text-sm" style={{ color: t.colors.inkMuted }}>{tr('reviews.count', '{{count}} reviews', { count: reviewCount })}</span>
      </a>
    ) : null,
    product_price: () => wholesale.locked ? null : (
      <>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[28px] font-semibold" style={{ color: onSale ? t.colors.danger : t.colors.price }}>{show(variant.price)}</span><PerKg variant={variant} />
        {onSale && <><span className="text-xl line-through opacity-50">{show(sale.compareAmount, true)}</span><span className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: `color-mix(in srgb, ${t.colors.danger} 12%, transparent)`, color: t.colors.danger }}>{tr('product.savePercent', 'Save {{percent}}%', { percent: percentOff })}</span></>}
      </div>
      {product.shortDescription?.trim() && <p className="m-0 mt-3 text-[15px] leading-[1.7]" style={{ color: t.colors.inkMuted }}>{product.shortDescription}</p>}
      {hasSizeChart(product.sizeChart) && <div className="mt-3"><SizeChartButton chart={product.sizeChart} tone={t.colors} radius={12} /></div>}
      </>
    ),
    product_description: s => descriptionTabs.length > 0 ? <ProductDescriptionTabs tabs={descriptionTabs} heading={typeof s.heading === 'string' ? s.heading : undefined} /> : null,
    product_variant_picker: s => optionNames.length === 0 ? null : (
      <div className="flex flex-col gap-5">
        {optionNames.map(name => (
          <VariantOptionPicker key={name} name={name} current={variant.options?.find(o => o.name === name)?.value}
            values={buildOptionValues(variants, variant, name, isDigital, detail?.product.optionSwatches)} style={s.pickerStyle}
            shape={s.swatchShape === 'square' ? 'square' : 'circle'} size={s.swatchSize === 'sm' || s.swatchSize === 'lg' ? s.swatchSize : 'md'} px={typeof s.swatchPx === 'number' && s.swatchPx >= 8 && s.swatchPx <= 300 ? s.swatchPx : undefined}
            tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, selected: t.colors.selected, selectedInk: t.colors.selectedInk, bg: t.colors.bg, radius: 9999, buttonLook: 'filled' }}
            soldOutLabel={tr('product.soldOut', 'Sold out')} onPick={v => setPicked(p => ({ ...p, [name]: v }))} />
        ))}
      </div>
    ),
    product_quantity: () => wholesale.locked ? null : (
      <div>
        {!wholesale.approved && !wholesale.locked && <QuantityOfferCards tiers={detail.product.quantityOffers} price={variant?.price ?? 0} qty={qty} onQty={(n) => setQty(clampQty(n, rules))} show={show} colors={{ accent: t.colors.ink, border: t.colors.border, radius: 14 }} />}
        <p className="m-0 mb-3 text-sm font-medium">{tr('product.quantity', 'Quantity')}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center" style={{ border: `1px solid ${t.colors.border}`, borderRadius: 9999 }}>
            <button type="button" aria-label={tr('product.decreaseQty', 'Decrease quantity')} disabled={safeQty <= rules.min} onClick={() => setQty(clampQty(safeQty - rules.step, rules))} className="grid size-11 cursor-pointer place-items-center border-0 bg-transparent disabled:opacity-40"><Minus size={15} /></button>
            <span className="min-w-10 text-center text-sm font-medium" aria-live="polite">{safeQty}</span>
            <button type="button" aria-label={tr('product.increaseQty', 'Increase quantity')} disabled={safeQty >= rules.max} onClick={() => setQty(clampQty(safeQty + rules.step, rules))} className="grid size-11 cursor-pointer place-items-center border-0 bg-transparent disabled:opacity-40"><Plus size={15} /></button>
          </div>
          {t.showStockStatus && (!isDigital || state === 'sold_out') && <span className="text-sm" style={{ color: state === 'low' ? t.colors.danger : state === 'sold_out' ? t.colors.danger : t.colors.success }}>
            {state === 'preorder' ? tr('product.preorder', 'Pre-order') : state === 'sold_out' ? tr('product.soldOut', 'Sold out') : state === 'low' ? tr('product.onlyLeft', 'Only {{count}} left', { count: variantAvailable(variant, isDigital) }) : state === 'backorder' ? tr('product.backorder', 'Available on backorder') : tr('product.inStock', 'In stock')}
          </span>}
        </div>
        {qtyRuleHint(rules) && <p className="m-0 mt-2 text-xs" style={{ color: t.colors.inkMuted }}>{qtyRuleHint(rules)}</p>}
      </div>
    ),
    product_preview: s => (detail?.product.digital?.previewAvailable ? <FashionPreview product={detail?.product} settings={s} /> : null),
    product_buy_buttons: s => {
      if (wholesale.locked) return (
            <div id="fx-buy" className="flex flex-col gap-2 p-4" style={{ border: `1px solid ${t.colors.border}`, borderRadius: 16 }}>
              <p className="m-0 text-sm font-medium">{tr('b2b.locked_title', 'Wholesale customers only')}</p>
              <p className="m-0 text-xs" style={{ color: t.colors.inkMuted }}>{wholesale.signedIn ? tr('b2b.locked_apply', 'Prices and ordering are for approved wholesale accounts. Apply for one to start buying.') : tr('b2b.locked_signin', 'Sign in with your wholesale account to see prices and order.')}</p>
              <WholesaleLink to={wholesale.signedIn ? '/wholesale' : '/login'} className="text-sm font-medium underline">{wholesale.signedIn ? tr('b2b.apply_link', 'Apply for wholesale') : tr('b2b.signin_link', 'Sign in')}</WholesaleLink>
            </div>
      );
      // The seller's own button wording wins; blank keeps the theme's (translated) text.
      const own = (k: string) => (typeof s[k] === 'string' && (s[k] as string).trim() ? (s[k] as string).trim() : null);
      return (
        <div id="fx-buy" className="flex flex-col gap-3">
          {pre && <p className="m-0 text-sm font-medium" role="status" style={{ color: t.colors.inkMuted }}>{pre}</p>}
          {wholesalePrice?.available && wholesalePrice.unitPrice != null && (
            <div role="status" className="text-sm" style={{ color: t.colors.ink }}>
              <p className="m-0 font-medium">{tr('b2b.your_price', 'Your wholesale price: {{price}} each', { price: show(wholesalePrice.unitPrice) })}</p>
              {(wholesalePrice.priceBreaks ?? []).length > 0 && <p className="m-0 mt-1 text-xs" style={{ color: t.colors.inkMuted }}>{(wholesalePrice.priceBreaks ?? []).map(b => `${b.minQty}+ → ${show(b.price)}`).join(' · ')}</p>}
            </div>
          )}
          {wholesalePrice && !wholesalePrice.available && wholesalePrice.error && <p role="alert" className="m-0 text-xs font-medium" style={{ color: t.colors.danger }}>{wholesalePrice.error}</p>}
          <BundleIncludes bundle={detail.bundle} ink={t.colors.ink} inkMuted={t.colors.inkMuted} />
          <SubscribeBox productId={detail.product._id} variantId={variant?._id} quantity={qty} format={(n) => show(n)} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent }} />
          <LicenceNote product={detail?.product} />
          <GiftRecipientFields product={detail?.product} />
          {!layout.hasPreviewBlock && <FashionPreview product={detail?.product} />}
          {detail.product.membersOnly?.name && (
            <div role="note" className="my-3 rounded-lg p-3 text-sm" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.ink }}>
              <p className="m-0">{tr('product.membersOnly', 'Members only: available to members of {{plan}}.', { plan: detail.product.membersOnly.name })}</p>
              <a href="/memberships" className="mt-1 inline-block font-medium underline">{tr('product.membersOnlyJoin', 'See membership plans')}</a>
            </div>
          )}
          <SeatPicker product={detail.product} variantId={variant?._id} storeId={String(store.storeId)} />
          {pwyw && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fx-pwyw" className="text-sm font-medium">{tr('product.nameYourPrice', 'Name your price')} ({String(variant.currency ?? store.baseCurrency ?? '')})</label>
              <TextInput id="fx-pwyw" type="number" inputMode="decimal" min={pwywMin} step="0.01" value={pwyAmount} placeholder={String(Math.max(variant.price, pwywMin))} onChange={(e) => setPwyAmount(e.target.value)} invalid={pwywInvalid && pwyAmount.trim() !== ''} aria-describedby="fx-pwyw-help" />
              <p id="fx-pwyw-help" role={pwywInvalid ? 'alert' : undefined} className="m-0 text-xs" style={{ color: pwywInvalid ? t.colors.danger : t.colors.inkMuted }}>
                {pwywInvalid ? tr('product.minPriceError', 'Enter at least {{min}}', { min: pwywMin }) : tr('product.minPriceHelp', 'Pay what you like, minimum {{min}}', { min: pwywMin })}
              </p>
            </div>
          )}
          <FashionButton arrow fullWidth disabled={!canBuy || pwywInvalid} loading={busy} onClick={() => add(false)}>{!canBuy ? (own('soldOutLabel') ?? tr('product.soldOut', 'Sold out')) : pre ? (own('preorderLabel') ?? tr('product.preorder', 'Pre-order')) : busy ? tr('product.adding', 'Adding…') : (own('addToCartLabel') ?? tr('product.addToCart', 'Add to cart'))}</FashionButton>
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
    product_questions: s => <ProductQuestions preview={embedded} storeId={store.storeId} productId={detail.product._id} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: 16, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} />,
    product_frequently_bought: s => <FrequentlyBought preview={embedded} storeId={store.storeId} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: 16, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} main={{ productId: detail.product._id, variantId: variant._id, type: isDigital ? 'digital' : 'physical', name: product.name, image: images[0] ?? null, price: variant.price, currency: base, canBuy }} />,
    product_trust_badges: s => <ProductTrustBadges settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: 16, fontBody: t.fonts.body }} />,
    product_pickup: s => <ProductPickup storeId={store.storeId} storeName={store.name} settings={s} available={canBuy && !isDigital} />,
    // An empty note renders nothing at all (a blank wrapper would still add a gap in the buy box).
    product_text: s => typeof s.text === 'string' && s.text.trim() ? <ProductTextBlock settings={s} /> : null,
  };

  return (
    <ProductPageContext.Provider value={{ productId: detail.product._id, categoryId: detail.product.categoryId ?? null, subCategoryId: detail.product.subCategoryId ?? null, complementaryProductIds: detail.product.complementaryProductIds ?? [], relatedProductIds: detail.product.relatedProductIds ?? [], relatedMode: detail.product.relatedMode }}>
      {before.length > 0 && <FashionSectionRenderer sections={before} />}
      <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth, padding: `clamp(20px, 3vw, 40px) ${t.layout.containerPadX} clamp(40px, 6vw, 88px)` }}>
        {t.showBreadcrumbs && <nav aria-label={tr('product.breadcrumb', 'Breadcrumb')} className="mb-6 text-sm" style={{ color: t.colors.inkMuted }}>
          <Link to="/" className="no-underline" style={{ color: 'inherit' }}>{tr('product.crumbHome', 'Home')}</Link> <span aria-hidden>/</span> <Link to="/search" className="no-underline" style={{ color: 'inherit' }}>{tr('product.crumbShop', 'Shop')}</Link> <span aria-hidden>/</span> <span style={{ color: t.colors.ink }}>{product.name}</span>
        </nav>}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {layout.mediaOn && (
            <div className="lg:sticky lg:top-24 lg:col-span-7">
              {(layout.media.layout === 'grid' || layout.media.layout === 'stacked') && videos.length === 0 && images.length > 0 ? (
                <PhotoStack images={images} columns={layout.media.layout === 'grid' ? 2 : 1} aspect={layout.media.aspect ?? '4 / 5'} radius={24} background={t.colors.bgAlt} alt={product.name} altFor={src => product.imageAlts?.find(a => a.url === src)?.alt || (src === images[0] ? product.name : '')}
                  imgAttrs={(src, i) => imgProps(src, [480, 768, 1024], i === 0 ? '(min-width: 1024px) 58vw, 100vw' : '(min-width: 1024px) 29vw, 50vw')} onZoom={layout.media.zoom ? i => { setImageIndex(mediaOfPhoto(i)); setZoom(true); } : undefined} />
              ) : mediaCount === 0 ? <div style={{ aspectRatio: layout.media.aspect ?? '4 / 5', background: t.colors.bgAlt, borderRadius: 24 }} /> : (
                <div className={layout.media.layout === 'thumbs_bottom' ? 'flex flex-col gap-4' : 'flex flex-col gap-4 md:flex-row-reverse'}>
                  {videoActive && video ? (
                    <div className="relative flex-1 overflow-hidden" style={{ aspectRatio: '4 / 5', background: '#000', borderRadius: 24 }}>
                      {video.kind === 'file'
                        ? <TrimVideo key={video.src} src={video.src} trim={video.trim} poster={video.poster ?? images[0]} {...productVideoPlayProps(video.trim).props} playsInline preload="metadata" className={`size-full ${productVideoPlayProps(video.trim).fitClass}`} aria-label={tr('product.video', 'Product video')} />
                        : video.kind === 'link'
                          ? (
                            <a href={video.src} target="_blank" rel="noopener noreferrer" aria-label={tr('product.video', 'Product video')} className="relative block size-full">
                              {images[0] && <img {...imgProps(images[0], [480, 768, 1024], '(min-width: 1024px) 58vw, 100vw')} alt="" className="size-full object-cover opacity-80" />}
                              <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full" style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}><Play size={26} fill="currentColor" /></span></span>
                            </a>
                          )
                          : <iframe key={video.src} src={video.src} title={tr('product.video', 'Product video')} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="size-full border-0" />}
                    </div>
                  ) : (
                    <div className="relative flex-1">
                    <button type="button" onClick={layout.media.zoom ? () => setZoom(true) : undefined} aria-label={layout.media.zoom ? tr('product.zoomImage', 'Zoom image') : product.name} className={`group relative w-full overflow-hidden border-0 p-0 ${layout.media.zoom ? 'cursor-zoom-in' : 'cursor-default'}`} style={{ aspectRatio: layout.media.aspect === 'auto' ? undefined : (layout.media.aspect ?? '4 / 5'), background: t.colors.bgAlt, borderRadius: 24 }}>
                      <img key={images[photoIndex] ?? images[0]} {...imgProps(images[photoIndex] ?? images[0], [480, 768, 1024, 1440], '(min-width: 1024px) 58vw, 100vw')} alt={imageAlt(product, images[photoIndex] ?? images[0])} className="fx-fade size-full object-cover" fetchPriority="high" />
                      <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100" style={{ background: t.colors.bg }}><ZoomIn size={18} /></span>
                    </button>
                    <ProductWishlistHeart productId={detail.product._id} variantId={variant?._id} />
                    </div>
                  )}
                  {mediaCount > 1 && (
                    <div className={layout.media.layout === 'thumbs_bottom' ? '' : 'md:relative md:w-[84px] md:shrink-0'}>
                    <div className={`fx-hide-scroll flex gap-3 overflow-x-auto ${layout.media.layout === 'thumbs_bottom' ? '' : 'md:absolute md:inset-0 md:flex-col md:overflow-y-auto md:overflow-x-hidden'}`}>
                      {Array.from({ length: mediaCount }, (_, i) => {
                        const m = media[i];
                        const isVideo = m.kind === 'video';
                        const photo = m.kind === 'photo' ? m.photo : 0;
                        const src = m.kind === 'video' ? (videos[m.v]?.poster ?? images[0]) : images[photo];
                        return (
                          <button key={(isVideo ? 'video' : src) + i} type="button" onClick={() => setImageIndex(i)} aria-label={isVideo ? (videos.length > 1 ? tr('product.showVideoN', 'Show video {{n}}', { n: (m.kind === 'video' ? m.v : 0) + 1 }) : tr('product.showVideo', 'Show video')) : tr('product.showImageN', 'Show image {{n}}', { n: photo + 1 })} aria-current={i === imageIndex}
                            className="relative size-20 shrink-0 cursor-pointer overflow-hidden p-0 md:size-[84px]" style={{ borderRadius: 14, background: isVideo ? '#000' : t.colors.bgAlt, border: `2px solid ${i === imageIndex ? t.colors.selected : 'transparent'}` }}>
                            {src && <img {...imgProps(src, [160, 240], '84px')} alt="" loading="lazy" className="size-full object-cover" />}
                            {isVideo && <span className="absolute inset-0 grid place-items-center"><span className="grid size-8 place-items-center rounded-full" style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}><Play size={14} fill="currentColor" /></span></span>}
                          </button>
                        );
                      })}
                    </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <div className={`flex flex-col gap-6 ${layout.mediaOn ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
            <style>{BLOCK_STYLE_CSS}</style>
            {layout.infoItems.map(item => {
              const node = info[item.type]?.(item.settings);
              return node ? <div key={item.key} {...blockStyleProps(item.settings.style)}>{node}</div> : null;
            })}
            {t.showDelivery && !isDigital && <ProductDelivery storeId={store.storeId} />}
          </div>
        </div>
      </div>

      {t.showReviews && !embedded && <section id="fx-reviews" style={{ background: t.colors.bgAlt, padding: `${t.layout.sectionPadY} ${t.layout.containerPadX}` }}>
        <div className="mx-auto" style={{ maxWidth: t.layout.maxWidth }}>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <h2 className="m-0 text-[clamp(24px,3vw,36px)] font-semibold tracking-tight">{tr('reviews.title', 'Customer reviews')}</h2>
            <button type="button" className="fx-pill cursor-pointer" style={{ border: `1px solid ${t.colors.border}`, color: t.colors.ink, background: 'transparent', borderRadius: t.buttonRadiusPx }}
              onClick={() => { if (!TokenStorage.isLoggedIn() || isGuestUser()) { navigate('/login'); return; } setWritingReview(true); }}>
              {myReviews.has(product._id) ? tr('reviews.editYours', 'Edit your review') : tr('reviews.write', 'Write a review')}
            </button>
          </div>
          {!reviews || reviews.reviews.length === 0 ? (
            <p className="m-0 text-base" style={{ color: t.colors.inkMuted }}>{reviews ? tr('reviews.noneYet', 'No reviews yet. Be the first to share what you think.') : tr('reviews.loadingReviews', 'Loading reviews…')}</p>
          ) : (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="m-0 text-5xl font-semibold">{reviews.stats.averageRating.toFixed(1)}</p>
                <div className="mt-2">{stars(reviews.stats.averageRating, 18)}</div>
                <p className="m-0 mt-2 text-sm" style={{ color: t.colors.inkMuted }}>{tr('reviews.count', '{{count}} reviews', { count: reviews.stats.totalReviews })}</p>
                <div className="mt-5 flex flex-col gap-2">
                  {(['5', '4', '3', '2', '1'] as const).map(k => {
                    const n = reviews.stats.ratingBreakdown[k] ?? 0;
                    const pct = reviews.stats.totalReviews ? (n / reviews.stats.totalReviews) * 100 : 0;
                    return <div key={k} className="flex items-center gap-3 text-xs"><span className="w-3">{k}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: t.colors.border }}><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: t.colors.star }} /></span><span className="w-6 text-right" style={{ color: t.colors.inkMuted }}>{n}</span></div>;
                  })}
                </div>
              </div>
              <ul className="m-0 flex list-none flex-col gap-4 p-0 lg:col-span-8">
                {reviews.reviews.map(r => (
                  <li key={r.reviewId} className="p-5 md:p-6" style={{ background: t.colors.bg, borderRadius: 20 }}>
                    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">{r.rating != null && stars(r.rating)}<span className="text-sm font-semibold">{r.customerName}</span>{r.isVerifiedPurchase && <span className="text-xs" style={{ color: t.colors.success }}>{tr('reviews.verified', 'Verified purchase')}</span>}<span className="text-xs" style={{ color: t.colors.inkMuted }}>{new Date(r.createdAt).toLocaleDateString()}</span></div>
                    {r.comments.map((c, i) => <p key={i} className="m-0 text-[15px] leading-relaxed" style={{ color: t.colors.inkMuted }}>{c.text}</p>)}
                    <ReviewMediaTiles media={r.media} tokens={{ ink: t.colors.ink, muted: t.colors.inkMuted, bg: t.colors.bg, radius: 16 }} />
                    {r.sellerReply && <p className="m-0 mt-3 rounded-xl px-4 py-3 text-sm" style={{ background: t.colors.bgAlt }}><strong>{tr('reviews.replyFrom', 'Reply from {{store}}:', { store: store.name })}</strong> {r.sellerReply.text}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>}

      {after.length > 0 && <FashionSectionRenderer sections={after} />}
      {t.stickyBuyBar && !embedded && !wholesale.locked && <StickyBuyBar targetId="fx-buy" name={product.name} price={show(variant.price)} disabled={!canBuy} loading={busy} onAdd={() => add(false)} label={!canBuy ? tr('product.soldOut', 'Sold out') : pre ? tr('product.preorder', 'Pre-order') : tr('product.addToCart', 'Add to cart')} />}
      {writingReview && (
        <ReviewEditDialog review={myReviews.get(product._id)} target={{ productId: product._id, productName: product.name, variantId: variant._id }}
          onClose={() => setWritingReview(false)} onSaved={() => { setWritingReview(false); reloadMyReviews(); refetchReviews(); }} />
      )}
      {zoom && <FashionImageLightbox images={images} index={photoIndex} alt={imageAlt(product, images[photoIndex])} onIndexChange={i => setImageIndex(mediaOfPhoto(i))} onClose={() => setZoom(false)} />}
    </ProductPageContext.Provider>
  );
}
