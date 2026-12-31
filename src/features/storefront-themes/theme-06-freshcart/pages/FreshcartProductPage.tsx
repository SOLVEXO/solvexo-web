import { SeatPicker } from '../../core/product/SeatPicker';
import { FreshcartNotFoundPage } from './FreshcartContentPages';
import { FreshcartPreview } from '../components/product/previewSkin';
import { QuantityOfferCards } from '../../core/product/quantityOffers';
import { MembersOnlyNote, PayWhatYouWantField, usePayWhatYouWant, LicenceNote } from '../../core/product/payWhatYouWant';
import { GiftRecipientFields } from '../../core/product/giftRecipientFields';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { VariantOptionPicker } from '../../core/product/VariantOptionPicker';
import { buildOptionValues, resolveOptionStyle } from '../../core/product/variantOptions';
import { useProductPickerSettings } from '../../core/product/pickerSettings';
import { variantGallery } from '../../core/product/variantGallery';
import { usePreloadVariantCovers } from '../../core/product/usePreloadVariantCovers';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../blockStyle';
import { useNavigate, useParams } from 'react-router-dom';
import { ShoppingBag, Minus, Play, Plus } from 'lucide-react';
import { parseProductVideo, productVideoPlayProps } from '@/utils/productVideo';
import { TrimVideo } from '../../videoTrim';
import { ts } from '@/utils/tStatic';
import type { ProductVariant } from '@/api/services/marketplace';
import type { PublicStoreProduct } from '@/api/services/store';
import { fetchRecommended } from '../../useRecommendedProducts';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useProductById } from '@/hooks/marketplace/useProductById';
import { useTemplateSections } from '../../core/pageHooks';
import { resolveProductMainLayout } from '../../productPageLayout';
import { baseTheme } from '../theme.base';
import { useRecordProductView } from '@/hooks/marketplace/useRecordProductView';
import { usePixelViewContent } from '@/hooks/marketplace/usePixelViewContent';
import { useLocalize } from '@/hooks/useLocalize';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { displayMoney, saleInfo } from '../../core/money';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, pageUrlBuilder, productJsonLd } from '../../core/seo/jsonLd';
import { clampQty, resolveQtyRules } from '../../sellingRules';
import { stockState, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { useCartDrawer } from '../../cartDrawerContext';
import { FreshcartBox, FreshcartBreadcrumbs, FreshcartError, FreshcartSkeleton } from '../ui/freshcartUi';
import { FreshcartProductCard } from '../components/FreshcartProductCard';
import { freshcartTheme as t } from '../theme.config';
import { SubscribeBox } from '../../core/subscriptions/SubscribeBox';
import { productPreorderNote } from '../../core/merchandising/purchaseNotes';
import { useWholesaleGate, useWholesalePrice } from '../../core/b2b/useWholesale';
import { imageAlt } from '../../core/product/imageAlt';
import { ProductReviews, PRODUCT_REVIEWS_ID } from '../../core/reviews/ProductReviews';
import { useProductReviews } from '../../core/hooks/useProductReviews';
import { ReviewEditDialog } from './account/ReviewEditDialog';
import { freshcartReviewSkin } from '../sections/reviewSkin';
import { FreshcartSectionRenderer } from '../sections';
import { splitProductTemplateSections } from '../../productPageLayout';
import { ProductTrustBadges } from '../../core/product/trustBadges';
import { ProductQuestions } from '../../core/product/ProductQuestions';
import { FrequentlyBought } from '../../core/product/FrequentlyBought';
import { SizeChartButton } from '../../core/product/SizeChart';
import { hasSizeChart } from '../../core/product/sizeChartUtil';
import { FreshcartBuyNow, FreshcartCollapsibleTab, FreshcartPickup, FreshcartShare, FreshcartSizeChart, FreshcartSku, FreshcartSpecs, FreshcartTextBlock, FreshcartWishlist } from '../components/product/FreshcartProductExtras';
import { FreshcartProductTabs } from '../components/FreshcartProductTabs';
import { PerKg } from '../../core/product/PerKg';

/** `/product/:slug`. Theme-1 FreshCart ProductDetails: image (col-4) + title, description, green category, price + rating and a green Add to cart button (col-8); related products below. */
export function FreshcartProductPage() {
  const { slug = '' } = useParams();
  // keyed by slug so the picked options, quantity and gallery position reset when another product opens
  return <Inner key={slug} slug={slug} />;
}

/** The Customize editor's preview of the Main Product card: the real product page body for the picked product. Nothing is recorded, nothing is added to a cart, the tab title is left alone. */
export function FreshcartProductMainPreview({ slug, section }: { slug: string; section?: unknown }) {
  return <Inner key={slug} slug={slug} embedded draftMain={section as Section | undefined} />;
}

function Inner({ slug, embedded = false, draftMain }: { slug: string; embedded?: boolean; draftMain?: Section }) {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { addToCart, adding } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { currency, convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  const localize = useLocalize();
  const { detail, loading, error, refetch } = useProductById(slug);
  const templateSections = useTemplateSections(store.storeId, 'product', detail?.product.templateKey || 'default');
  const sectionsForLayout = useMemo(() => (embedded ? (draftMain ? [draftMain] : []) : templateSections), [embedded, draftMain, templateSections]);
  const layout = useMemo(() => resolveProductMainLayout(sectionsForLayout.find(s => s.type === 'product_main')), [sectionsForLayout]);
  const product = detail ? localize.product(detail.product) : null;
  // Reviews and the seller's own template sections (above and below the product).
  const { reviews, refetch: refetchReviews } = useProductReviews(detail?.product._id, 5);
  const { before, after } = splitProductTemplateSections(sectionsForLayout);
  const variants = useMemo(() => detail?.variants ?? [], [detail?.variants]);
  const isDigital = detail?.product.type === 'digital' || detail?.product.productType === 'digital';
  useRecordProductView(embedded ? undefined : detail?.product._id);
  usePixelViewContent(embedded ? undefined : detail?.product, detail?.defaultVariant ?? detail?.variants?.[0]);

  const [picked, setPicked] = useState<Record<string, string>>({});
  const picker = useProductPickerSettings(store.storeId, detail?.product.templateKey);
  const [qty, setQty] = useState(1);
  const [gallery, setGallery] = useState<{ vid: string; i: number }>({ vid: '', i: 0 });
  const [related, setRelated] = useState<PublicStoreProduct[]>([]);

  const optionNames = useMemo(() => Array.from(new Set(variants.flatMap(v => (v.options ?? []).map(o => o.name)))), [variants]);
  const variant: ProductVariant | null = useMemo(() => {
    if (!variants.length) return null;
    const exact = variants.find(v => optionNames.every(n => !picked[n] || v.options?.find(o => o.name === n)?.value === picked[n]));
    return exact ?? detail?.defaultVariant ?? variants[0];
  }, [variants, optionNames, picked, detail?.defaultVariant]);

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

  const categoryId = detail?.product.categoryId;
  const productId = detail?.product._id;
  const picks = (detail?.product.relatedProductIds ?? []).join(',');
  const onlyPicks = detail?.product.relatedMode === 'manual';
  useEffect(() => {
    if (!categoryId) return;
    let off = false;
    // The seller's own picks first (Search & discovery → Recommendations), then products of the same category.
    fetchRecommended(store.storeId, { source: 'related', productId, categoryId, limit: 4, ids: picks ? picks.split(',') : [], onlyPicks })
      .then(rows => { if (!off) setRelated(rows); })
      .catch(() => {});
    return () => { off = true; };
  }, [store.storeId, categoryId, productId, picks, onlyPicks]);

  const images = useMemo(() => variantGallery(variant, variants, detail?.product.images), [variant, variants, detail?.product.images]);
  const videos = useMemo(() => [variant?.videoUrl || detail?.product.videoUrl, ...(detail?.product.moreVideos ?? [])].map(v => parseProductVideo(v)).filter((v): v is NonNullable<ReturnType<typeof parseProductVideo>> => !!v), [variant?.videoUrl, detail?.product.videoUrl, detail?.product.moreVideos]);
  const [videoIdx, setVideoIdx] = useState<number | null>(null);
  const video = videoIdx !== null ? (videos[videoIdx] ?? null) : null;
  const videoOn = !!video;
  usePreloadVariantCovers(variants, detail?.product.images, src => ({ src }));
  const imageIndex = gallery.vid === (variant?._id ?? '') ? Math.min(gallery.i, Math.max(0, images.length - 1)) : 0;

  // Wholesale gate + price: hooks stay above the early return below.
  const wholesale = useWholesaleGate();
  const wholesalePrice = useWholesalePrice(variant?._id, qty, wholesale.approved);
  // A hook: must run on every render, so it sits above the loading / not-found early returns below.
  const pw = usePayWhatYouWant(detail?.product, variant, isDigital);

  const origin = siteOrigin(); const pathname = sitePathname();
  const pageUrl = `${origin}${pathname}`;
  useStorefrontSeo({ disabled: embedded, exact: !!(product as any)?.seo?.metaTitle, title: (product as any)?.seo?.metaTitle || product?.name, description: (product as any)?.seo?.metaDescription || product?.description?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160), image: images[0] });
  useJsonLd('product', !embedded && product && variant ? productJsonLd({
    name: product.name, description: product.description, images, sku: variant.sku, vendor: detail?.product.vendor,
    price: variant.price, currency: String(variant.currency ?? store.baseCurrency ?? ''), inStock: variantCanBuy(variant, isDigital),
    url: pageUrl, origin,
  }) : null);
  useJsonLd('breadcrumb', !embedded && product ? breadcrumbJsonLd([{ name: store.name, url: pageUrlBuilder(origin, pathname)('/') }, { name: product.name, url: pageUrl }]) : null);

  if (loading) {
    return (
      <FreshcartBox>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <FreshcartSkeleton h={480} />
          <div className="flex flex-col gap-4 md:col-span-8"><FreshcartSkeleton h={40} /><FreshcartSkeleton h={24} /><FreshcartSkeleton h={180} /><FreshcartSkeleton h={50} /></div>
        </div>
      </FreshcartBox>
    );
  }
  if ((error && !detail) || !detail || !product || !variant) {
    if (error && !detail && /not found|404/i.test(error)) return <FreshcartNotFoundPage />;
    return <FreshcartBox><FreshcartError message={ts('product.loadError', "We couldn't load this product.")} onRetry={refetch} /></FreshcartBox>;
  }

  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const conv = { currency, convert, canConvert };
  const show = (n: number, compare = false) => displayMoney(conv, n, base, { ...ref, compare });
  const sale = saleInfo({ ...conv, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const state = stockState(variant, isDigital, store.lowStockThreshold);
  const canBuy = variantCanBuy(variant, isDigital);
  const pre = productPreorderNote(detail.product, variant);
  const maxQty = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(maxQty) ? maxQty : 999);
  const safeQty = clampQty(qty, rules);
  const busy = adding === variant._id;
  const mainImage = images[imageIndex] ?? '';
  const description = product.description ? sanitizeHtml(product.description) : '';

  const add = async (goCheckout = false) => {
    if (embedded) return; // the editor preview never touches a real cart
    if (pw.invalid) return;
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', pw.enabled ? 1 : safeQty, pw.enabled ? pw.value : undefined);
    if (!ok) return;
    if (goCheckout) navigate('/checkout'); else if (drawerMounted) openDrawer(); else navigate('/cart');
  };

  return (
    <div>
      {before.length > 0 && <FreshcartSectionRenderer sections={before} />}
      <FreshcartBox padY={false}>
        {baseTheme.showBreadcrumbs && <FreshcartBreadcrumbs items={[{ label: ts('pg.home', 'Home'), to: '/' }, { label: product.name }]} />}

        <div className="mt-6 grid grid-cols-12 items-center gap-8">
          {/* image */}
          <div className="col-span-12 md:col-span-4">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-white">
              {videoOn && video ? <FreshcartVideoBox video={video} poster={images[0]} /> : mainImage
                ? <img src={mainImage} alt={imageAlt(product, mainImage)} className="max-h-full max-w-full object-contain" />
                : <div className="text-sm text-stone-300">{ts('ld.noImage', 'No image')}</div>}
            </div>
            {(images.length > 1 || videos.length > 0) && (
              <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button key={img + i} type="button" aria-label={ts('product.showImage', 'Show image {{n}}', { n: i + 1 })} aria-current={imageIndex === i}
                    onClick={() => { setGallery({ vid: variant._id, i }); setVideoIdx(null); }}
                    className={`relative h-[70px] w-[60px] shrink-0 rounded-lg border bg-white p-1.5 transition ${imageIndex === i ? 'border-green-600' : 'border-gray-200 opacity-80 hover:opacity-100'}`}>
                    <img src={img} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
                {videos.map((vd, vi) => (
                  <button key={vd.src} type="button" aria-label={videos.length > 1 ? ts('product.showVideoN', 'Show video {{n}}', { n: vi + 1 }) : ts('product.showVideo', 'Show video')} aria-current={videoIdx === vi} onClick={() => setVideoIdx(vi)}
                    className={`relative grid h-[70px] w-[60px] shrink-0 place-items-center overflow-hidden rounded-lg border bg-black p-0 transition ${videoIdx === vi ? 'border-green-600' : 'border-gray-200 opacity-80 hover:opacity-100'}`}>
                    {vd.poster && <img src={vd.poster} alt="" className="absolute inset-0 size-full object-cover opacity-70" />}
                    <Play size={20} fill="#fff" color="#fff" className="relative" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* details */}
          <div className="col-span-12 md:col-span-8">
            <style>{BLOCK_STYLE_CSS}</style>
            {layout.infoItems.map(item => {
              const node = info(item.type, item.settings);
              return node ? <div key={item.key} {...blockStyleProps(item.settings.style)}>{node}</div> : null;
            })}
            {hasSizeChart(product.sizeChart) && <div className="mt-3"><SizeChartButton chart={product.sizeChart} tone={t.colors} radius={8} /></div>}
            <FreshcartProductTabs tabs={detail.product.tabs} />
          </div>
        </div>
      </FreshcartBox>

      {after.length > 0 && <FreshcartSectionRenderer sections={after} />}
      {baseTheme.showReviews && !embedded && (
        <FreshcartBox>
          <ProductReviews skin={freshcartReviewSkin} colors={t.colors} productId={detail.product._id} storeName={store.name} data={reviews} onSaved={refetchReviews}
            style={{ fontFamily: t.fonts.body }} headingStyle={{ fontFamily: t.fonts.display }}
            button={(label, onClick) => <button type="button" onClick={onClick} className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:border-green-600">{label}</button>}
            dialog={(mine, close, saved) => <ReviewEditDialog review={mine} target={{ productId: detail.product._id, productName: product.name, variantId: variant._id }} onClose={close} onSaved={saved} />} />
        </FreshcartBox>
      )}

      {related.length > 0 && (
        <FreshcartBox padY={false}>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
            {related.map(p => <FreshcartProductCard key={p._id} product={p} currency={currency} />)}
          </div>
        </FreshcartBox>
      )}
    </div>
  );

  function info(type: string, s: Record<string, unknown>) {
    switch (type) {
      case 'product_title':
        return (
          <>
            {baseTheme.showVendor && detail!.product.vendor && <p className="m-0 mb-1 text-xs font-medium uppercase tracking-wider text-stone-400">{detail!.product.vendor}</p>}
            {/* The product name is the page's one h1 (an h2 only in the editor preview, where the page around it has its own). */}
            {embedded ? <h2 className="text-2xl font-semibold text-gray-900">{product!.name}</h2> : <h1 className="text-2xl font-semibold text-gray-900">{product!.name}</h1>}
          </>
        );
      case 'product_description':
        return description ? <p className="my-3 px-4 font-light text-gray-600" dangerouslySetInnerHTML={{ __html: description }} /> : null;
      case 'product_rating':
        return !baseTheme.showReviews ? null : <a href={`#${PRODUCT_REVIEWS_ID}`} className="mt-1 inline-block text-sm no-underline" style={{ color: t.colors.accent }}>{reviews && reviews.stats.totalReviews > 0 ? <>★ {reviews.stats.averageRating.toFixed(1)} · {ts('reviews.count', '{{count}} reviews', { count: reviews.stats.totalReviews })}</> : ts('reviews.beFirst', 'Be the first to review this product')}</a>;
      case 'product_price':
        return (
          <div className="mt-3 flex items-center justify-between">
            <h5 className="m-0">
              {!wholesale.locked && <span className={`me-2 ${sale.onSale ? 'text-red-600' : 'text-gray-900'}`}>{show(variant!.price)}</span>}
              {!wholesale.locked && <span className="me-2"><PerKg variant={variant} /></span>}
              {!wholesale.locked && sale.onSale && <s className="text-gray-500">{show(sale.compareAmount, true)}</s>}
            </h5>
            {detail!.product.averageRating != null && detail!.product.averageRating > 0 && (
              <div className="flex items-center justify-center">
                <span className="text-yellow-400">&#9733;</span>
                <h5 className="ms-2 mb-0 text-gray-600">{detail!.product.averageRating}</h5>
              </div>
            )}
          </div>
        );
      case 'product_variant_picker': {
        if (!optionNames.length) return null;
        const lookWanted = picker.pickerStyle ?? 'swatches';
        return (
          <div className="mt-4 flex flex-col gap-3">
            {optionNames.map(name => {
              const values = Array.from(new Set(variants.map(v => v.options?.find(o => o.name === name)?.value).filter((v): v is string => !!v)));
              const current = variant!.options?.find(o => o.name === name)?.value;
              const optionValues = buildOptionValues(variants, variant!, name, isDigital, detail!.product.optionSwatches);
              if (resolveOptionStyle(lookWanted, name, optionValues) !== 'pills') {
                return (
                  <VariantOptionPicker key={name} name={name} current={current} values={optionValues} style={lookWanted} shape={picker.shape} size={picker.size}
                    tokens={{ ink: '#1F2937', inkMuted: '#6B7280', border: '#E5E7EB', selected: '#16A34A', selectedInk: '#ffffff', bg: '#ffffff', radius: 9999, buttonLook: 'filled' }}
                    soldOutLabel={ts('product.soldOut', 'Sold out')} onPick={v => setPicked(p => ({ ...p, [name]: v }))} />
                );
              }
              return (
                <div key={name} role="group" aria-label={name}>
                  <span className="mb-1 block text-sm font-medium text-gray-900">{name}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {values.map(val => (
                      <button key={val} type="button" aria-pressed={current === val}
                        onClick={() => setPicked(p => ({ ...p, [name]: val }))}
                        className={`rounded-full border px-3 py-1 text-sm ${current === val ? 'border-green-600 bg-green-600 text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-green-600'}`}>{val}</button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }
      case 'product_quantity':
        return null;
      case 'product_preview':
        return detail?.product.digital?.previewAvailable
          ? <FreshcartPreview product={detail.product} settings={layout.infoItems.find(i => i.type === 'product_preview')?.settings} />
          : null;
      case 'product_buy_buttons':
        return (
          <>
            {baseTheme.showStockStatus && (!isDigital || state === 'sold_out') && <p className="mt-3 text-sm font-medium" style={{ color: state === 'sold_out' ? t.colors.danger : t.colors.success }} aria-live="polite">
              {state === 'sold_out' ? ts('product.soldOut', 'Sold out') : state === 'low' ? ts('product.lowStock', 'Low stock') : state === 'preorder' ? ts('product.preorder', 'Pre-order') : ts('product.inStock', 'In stock')}
            </p>}
            {wholesale.locked && (
              <div className="mt-3 flex flex-col gap-2 rounded-lg border border-gray-200 p-4">
                <p className="m-0 text-sm font-medium">{ts('b2b.locked_title', 'Wholesale customers only')}</p>
                <p className="m-0 text-xs text-gray-500">{wholesale.signedIn ? ts('b2b.locked_apply', 'Prices are for approved wholesale accounts. Apply to start buying.') : ts('b2b.locked_signin', 'Sign in with your wholesale account to see prices and order.')}</p>
                <a href={wholesale.signedIn ? '/wholesale' : '/login'} className="text-sm font-medium text-green-600 underline">{wholesale.signedIn ? ts('b2b.apply_link', 'Apply for wholesale') : ts('b2b.signin_link', 'Sign in')}</a>
              </div>
            )}
            {!wholesale.locked && pre && <p className="mt-3 text-sm font-medium text-gray-600" role="status">{pre}</p>}
            {!wholesale.locked && wholesalePrice?.available && wholesalePrice.unitPrice != null && (
              <div role="status" className="mt-3 text-sm text-gray-900">
                <p className="m-0 font-medium">{ts('b2b.your_price', 'Your wholesale price: {{price}} each', { price: show(wholesalePrice.unitPrice) })}</p>
                {(wholesalePrice.priceBreaks ?? []).length > 0 && <p className="m-0 mt-1 text-xs text-gray-500">{(wholesalePrice.priceBreaks ?? []).map((b) => `${b.minQty}+ ${show(b.price)}`).join('  ·  ')}</p>}
              </div>
            )}
            {!wholesale.locked && wholesalePrice && !wholesalePrice.available && wholesalePrice.error && <p role="alert" className="mt-2 text-xs font-medium" style={{ color: t.colors.danger }}>{wholesalePrice.error}</p>}
            {!pw.enabled && !wholesale.approved && !wholesale.locked && <QuantityOfferCards tiers={detail?.product.quantityOffers} price={variant?.price ?? 0} qty={qty} onQty={(n) => setQty(clampQty(n, rules))} show={show} colors={{ radius: 8 }} />}
            <LicenceNote product={detail?.product} />
            <GiftRecipientFields product={detail?.product} />
            {!layout.hasPreviewBlock && <FreshcartPreview product={detail?.product} />}
            <MembersOnlyNote product={detail?.product} />
          <SeatPicker product={detail?.product} variantId={variant?._id} storeId={String(store.storeId)} />
{!wholesale.locked && <PayWhatYouWantField pw={pw} currency={String(variant?.currency ?? store.baseCurrency ?? '')} />}
            {!wholesale.locked && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-lg border border-gray-300 bg-white px-3 py-1.5">
                  <button type="button" aria-label={ts('product.decreaseQty', 'Decrease quantity')} disabled={safeQty <= rules.min} onClick={() => setQty(clampQty(safeQty - rules.step, rules))} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30"><Minus size={14} aria-hidden /></button>
                  <span className="w-10 text-center text-sm font-semibold text-gray-900" aria-live="polite">{safeQty}</span>
                  <button type="button" aria-label={ts('product.increaseQty', 'Increase quantity')} disabled={safeQty >= rules.max} onClick={() => setQty(clampQty(safeQty + rules.step, rules))} className="p-1 text-gray-500 hover:text-gray-900 disabled:opacity-30"><Plus size={14} aria-hidden /></button>
                </div>
                <button type="button" onClick={() => void add()} disabled={busy || !canBuy || pw.invalid}
                  className="mt-3 w-full rounded-lg bg-green-600 py-1 text-center text-white transition hover:bg-green-700 disabled:opacity-50">
                  <ShoppingBag size={16} className="me-2 inline" aria-hidden />{busy ? '...' : !canBuy ? ts('product.soldOut', 'Sold out') : pre ? ts('product.preorder', 'Pre-order') : ts('product.addToCart', 'Add to cart')}
                </button>
              </div>
            )}
            {!wholesale.locked && <div className="mt-3 flex flex-wrap items-center gap-3">
              <SubscribeBox productId={detail!.product._id} variantId={variant!._id} quantity={qty} format={(n) => show(n)} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent }} />
            </div>}
          </>
        );
      case 'product_buy_now':
        return wholesale.locked ? null : <FreshcartBuyNow settings={s} disabled={!canBuy || pw.invalid} loading={busy} onBuy={() => void add(true)} />;
      case 'product_wishlist':
        return <FreshcartWishlist productId={detail!.product._id} variantId={variant!._id} />;
      case 'product_share':
        return <FreshcartShare settings={s} title={product!.name} image={product!.images?.[0]} variantId={variants.length > 1 ? variant!._id : undefined} />;
      case 'product_sku':
        return <FreshcartSku sku={variant!.sku} />;
      case 'product_specs':
        return <FreshcartSpecs storeId={store.storeId} productId={detail!.product._id} />;
      case 'product_collapsible_tab':
        return <FreshcartCollapsibleTab settings={s} />;
      case 'product_size_chart':
        return <FreshcartSizeChart settings={s} />;
      case 'product_pickup':
        return <FreshcartPickup storeId={store.storeId} storeName={store.name} settings={s} available={canBuy && !isDigital} />;
      case 'product_text':
        return typeof s.text === 'string' && s.text.trim() ? <FreshcartTextBlock settings={s} /> : null;
      case 'product_questions':
        return <ProductQuestions preview={embedded} storeId={store.storeId} productId={detail!.product._id} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} />;
      case 'product_frequently_bought':
        return <FrequentlyBought preview={embedded} storeId={store.storeId} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} main={{ productId: detail!.product._id, variantId: variant!._id, type: isDigital ? 'digital' : 'physical', name: product!.name, image: images[0] ?? null, price: variant!.price, currency: base, canBuy }} />;
      case 'product_trust_badges':
        return <ProductTrustBadges settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, fontBody: t.fonts.body }} />;
      default:
        return null;
    }
  }
}

/** The product / variant video: a file plays in the page, YouTube and Vimeo are embedded, any other https link opens in a new tab. */
function FreshcartVideoBox({ video, poster, aspect }: { video: NonNullable<ReturnType<typeof parseProductVideo>>; poster?: string; aspect?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-lg" style={{ aspectRatio: aspect, background: '#000' }}>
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