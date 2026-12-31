import { SeatPicker } from '../../core/product/SeatPicker';
import { LedupNotFoundPage } from './LedupContentPages';
import { LedupPreview } from '../components/product/previewSkin';
import { QuantityOfferCards } from '../../core/product/quantityOffers';
import { MembersOnlyNote, PayWhatYouWantField, usePayWhatYouWant, LicenceNote } from '../../core/product/payWhatYouWant';
import { GiftRecipientFields } from '../../core/product/giftRecipientFields';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { VariantOptionPicker } from '../../core/product/VariantOptionPicker';
import { cased } from '../../textCase';
import { buildOptionValues, resolveOptionStyle } from '../../core/product/variantOptions';
import { useProductPickerSettings } from '../../core/product/pickerSettings';
import { variantGallery } from '../../core/product/variantGallery';
import { usePreloadVariantCovers } from '../../core/product/usePreloadVariantCovers';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { ProductTrustBadges } from '../../core/product/trustBadges';
import { ProductQuestions } from '../../core/product/ProductQuestions';
import { FrequentlyBought } from '../../core/product/FrequentlyBought';
import { LedupBuyNow, LedupCollapsibleTab, LedupPickup, LedupShare, LedupSizeChart, LedupSku, LedupSpecs, LedupTextBlock, LedupWishlist } from '../components/product/LedupProductExtras';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../blockStyle';
import { useNavigate, useParams } from 'react-router-dom';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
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
import { apiGetPublicMetafieldValues } from '@/api/services/metafields';
import { useLoad, useTemplateSections } from '../../core/pageHooks';
import { resolveProductMainLayout } from '../../productPageLayout';
import { SpecsTable } from '../../ProductPageParts';
import { specRows } from '../../specsLook';
import { baseTheme } from '../theme.base';
import { SizeChartButton } from '../../core/product/SizeChart';
import { hasSizeChart } from '../../core/product/sizeChartUtil';
import { useRecordProductView } from '@/hooks/marketplace/useRecordProductView';
import { usePixelViewContent } from '@/hooks/marketplace/usePixelViewContent';
import { useLocalize } from '@/hooks/useLocalize';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import { LedupProductTabs } from '../components/LedupProductTabs';
import { displayMoney, saleInfo } from '../../core/money';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, pageUrlBuilder, productJsonLd } from '../../core/seo/jsonLd';
import { clampQty, resolveQtyRules } from '../../sellingRules';
import { stockState, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { useCartDrawer } from '../../cartDrawerContext';
import { LedupBox, LedupBreadcrumbs, LedupButton, LedupError, LedupSkeleton } from '../ui/ledupUi';
import { LedupProductCard } from '../components/LedupProductCard';
import { ledupTheme as t } from '../theme.config';
import { Link as WholesaleLink } from 'react-router-dom';
import { SubscribeBox } from '../../core/subscriptions/SubscribeBox';
import { BundleIncludes } from '../../core/merchandising/BundleIncludes';
import { productPreorderNote } from '../../core/merchandising/purchaseNotes';
import { useWholesaleGate, useWholesalePrice } from '../../core/b2b/useWholesale';
import { imageAlt } from '../../core/product/imageAlt';
import { ProductReviews, PRODUCT_REVIEWS_ID } from '../../core/reviews/ProductReviews';
import { useProductReviews } from '../../core/hooks/useProductReviews';
import { ReviewEditDialog } from './account/ReviewEditDialog';
import { ledupReviewSkin } from '../sections/reviewSkin';
import { LedupSectionRenderer } from '../sections';
import { splitProductTemplateSections } from '../../productPageLayout';
import { PerKg } from '../../core/product/PerKg';

/** `/product/:slug`. Gallery card on the left; title, price, a technical-characteristics table (reference, every option as pills) and the buy row on the right; related products below. */
export function LedupProductPage() {
  const { slug = '' } = useParams();
  // keyed by slug so the picked options, quantity and gallery position reset when another product opens
  return <Inner key={slug} slug={slug} />;
}

/** The Customize editor's preview of the Main Product card: the real product page body for the picked product. Nothing is recorded, nothing is added to a cart, the tab title is left alone. */
export function LedupProductMainPreview({ slug, section }: { slug: string; section?: unknown }) {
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
  // The seller's own specs (Brand, Capacity ...) join the technical characteristics list.
  const specProductId = detail?.product._id;
  const { data: specEntries } = useLoad(() => (specProductId ? apiGetPublicMetafieldValues(store.storeId, 'product', specProductId).then(r => r.data ?? []) : Promise.resolve([])), [specProductId, store.storeId]);
  // Tabs the seller set once for the whole store (Customize → Product page → Collapsible tab); LedUp shows them under the buy box.
  const templateSections = useTemplateSections(store.storeId, 'product', detail?.product.templateKey || 'default');
  const storeTabs = useMemo(() => resolveProductMainLayout(templateSections.find(s => s.type === 'product_main')).infoItems
    .filter(i => i.type === 'product_collapsible_tab' && typeof i.settings.title === 'string' && i.settings.title.trim() && typeof i.settings.content === 'string' && i.settings.content.trim())
    .map(i => ({ key: i.key, title: String(i.settings.title), content: String(i.settings.content), open: i.settings.openByDefault === true })), [templateSections]);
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
      <LedupBox>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <LedupSkeleton h={480} />
          <div className="flex flex-col gap-4"><LedupSkeleton h={40} /><LedupSkeleton h={24} /><LedupSkeleton h={180} /><LedupSkeleton h={50} /></div>
        </div>
      </LedupBox>
    );
  }
  if ((error && !detail) || !detail || !product || !variant) {
    if (error && !detail && /not found|404/i.test(error)) return <LedupNotFoundPage />;
    return <LedupBox><LedupError message={ts('product.loadError', "We couldn't load this product.")} onRetry={refetch} /></LedupBox>;
  }

  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const conv = { currency, convert, canConvert };
  const show = (n: number, compare = false) => displayMoney(conv, n, base, { ...ref, compare });
  const sale = saleInfo({ ...conv, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const state = stockState(variant, isDigital, store.lowStockThreshold);
  const canBuy = variantCanBuy(variant, isDigital);
  // Shared parity pieces (same behaviour as Maison / Tech): pre-order note, wholesale gate + price.
  const pre = productPreorderNote(detail.product, variant);
  const maxQty = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(maxQty) ? maxQty : 999);
  const safeQty = clampQty(qty, rules);
  const busy = adding === variant._id;
  const mainImage = images[imageIndex] ?? '';
  const description = product.description ? sanitizeHtml(product.description) : '';
  const short = product.shortDescription?.trim();

  const add = async (goCheckout = false) => {
    if (embedded) return; // the editor preview never touches a real cart
    if (pw.invalid) return;
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', pw.enabled ? 1 : safeQty, pw.enabled ? pw.value : undefined);
    if (!ok) return;
    if (goCheckout) navigate('/checkout'); else if (drawerMounted) openDrawer(); else navigate('/cart');
  };

  const rowCls = 'grid grid-cols-[minmax(0,1fr)_2.2fr] items-center gap-4 border-b border-[#e2dedb] py-6 last:border-b-0';
  const labelCls = 'text-[16px] font-normal text-[#4b423b]';

  const info: Record<string, (s: Record<string, unknown>) => ReactNode> = {
    product_title: () => (
<>
            {baseTheme.showVendor && detail.product.vendor && <p className="m-0 mb-1 text-xs font-medium uppercase tracking-wider text-stone-400"><VendorLink name={detail.product.vendor} /></p>}
            <h1 className="m-0 text-[clamp(28px,3.4vw,40px)] font-medium leading-tight tracking-normal" style={{ fontFamily: t.fonts.display, color: '#4b423b' }}>{cased('product', product.name, 'uppercase')}</h1>
            {short && <p className="mt-2 text-base font-normal leading-relaxed text-[#4b423b]">{short}</p>}
            {hasSizeChart(product.sizeChart) && <div className="mt-3"><SizeChartButton chart={product.sizeChart} tone={t.colors} radius={20} /></div>}
</>
),
    product_description: () => (
<>
            {description && <div className="prose prose-sm mt-6 max-w-none text-[16px] leading-relaxed text-[#6b625b]" dangerouslySetInnerHTML={{ __html: description }} />}
</>
),
    product_rating: () => !baseTheme.showReviews ? null : <a href={`#${PRODUCT_REVIEWS_ID}`} className="mt-1 inline-block text-sm no-underline" style={{ color: t.colors.accent }}>{reviews && reviews.stats.totalReviews > 0 ? <>★ {reviews.stats.averageRating.toFixed(1)} · {ts('reviews.count', '{{count}} reviews', { count: reviews.stats.totalReviews })}</> : ts('reviews.beFirst', 'Be the first to review this product')}</a>,
    product_price: () => (
<>
            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              {!wholesale.locked && <span className="text-2xl font-bold" style={{ color: sale.onSale ? t.colors.danger : t.colors.price }}>{show(variant.price)}</span>}
              {!wholesale.locked && <PerKg variant={variant} />}
              {!wholesale.locked && sale.onSale && <s className="text-base text-stone-400">{show(sale.compareAmount, true)}</s>}
            </div>
</>
),
    product_variant_picker: () => (
<>
            <div className="mt-8 border-t border-stone-200/80 pt-6">
              <h2 className="mb-4 text-[24px] font-semibold normal-case tracking-normal text-[#4b423b]">{ts('ld.technicalSpecs', 'Technical characteristics')}</h2>
              <div className="flex flex-col text-xs sm:text-sm">
                {variant.sku && (
                  <div className={rowCls}><span className={labelCls}>{ts('ld.reference', 'Reference')}</span><span className="ld-spec-pill ld-spec-pill-active w-fit justify-self-start"><bdi>{variant.sku}</bdi></span></div>
                )}
                {optionNames.map(name => {
                  const values = Array.from(new Set(variants.map(v => v.options?.find(o => o.name === name)?.value).filter((v): v is string => !!v)));
                  const current = variant.options?.find(o => o.name === name)?.value;
                  const optionValues = buildOptionValues(variants, variant, name, isDigital, detail?.product.optionSwatches);
                  // colour options draw as swatches unless the seller picked another look; everything else keeps the pills
                  const lookWanted = picker.pickerStyle ?? 'swatches';
                  if (resolveOptionStyle(lookWanted, name, optionValues) !== 'pills') {
                    return (
                      <div key={name} className={rowCls}>
                        <VariantOptionPicker name={name} current={current} values={optionValues} style={lookWanted} shape={picker.shape} size={picker.size}
                          tokens={{ ink: '#4b423b', inkMuted: '#6b625b', border: '#d9d1ca', selected: '#4b423b', selectedInk: '#ffffff', bg: '#ffffff', radius: 9999, buttonLook: 'filled' }}
                          soldOutLabel={ts('product.soldOut', 'Sold out')} onPick={v => setPicked(p => ({ ...p, [name]: v }))} />
                      </div>
                    );
                  }
                  return (
                    <div key={name} className={rowCls} role="group" aria-label={name}>
                      <span className={labelCls}>{name}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {values.map(val => (
                          <button key={val} type="button" aria-pressed={current === val}
                            onClick={() => setPicked(p => ({ ...p, [name]: val }))}
                            className={`ld-spec-pill ${current === val ? 'ld-spec-pill-active' : 'ld-spec-pill-idle'}`}>{val}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {specRows(specEntries ?? []).length > 0 && (
                  <div className="mt-2"><SpecsTable rows={specRows(specEntries ?? [])} look={baseTheme.specs} tokens={{ fonts: { body: baseTheme.fonts.body, display: baseTheme.fonts.display }, colors: { ink: '#4b423b', inkMuted: '#6b625b', border: '#e2dedb', accent: baseTheme.colors.accent, bgAlt: '#f7f6f5' }, buttonRadius: '9999px' }} /></div>
                )}
                {(detail.product.tags ?? []).length > 0 && (
                  <div className={rowCls}>
                    <span className={labelCls}>{ts('ld.tags', 'Tags')}</span>
                    <div className="flex flex-wrap items-center gap-2">{detail.product.tags!.slice(0, 8).map(tag => <span key={tag} className="ld-spec-pill ld-spec-pill-idle">{tag}</span>)}</div>
                  </div>
                )}
              </div>
            </div>
</>
),
    product_quantity: () => null,
    product_preview: s => (detail?.product.digital?.previewAvailable ? <LedupPreview product={detail?.product} settings={s} /> : null),
    product_buy_buttons: () => (
<>
            {baseTheme.showStockStatus && (!isDigital || state === 'sold_out') && <p className="mt-4 text-xs font-medium" style={{ color: state === 'sold_out' ? t.colors.danger : t.colors.success }} aria-live="polite">
              {state === 'sold_out' ? ts('product.soldOut', 'Sold out') : state === 'low' ? ts('product.lowStock', 'Low stock') : state === 'preorder' ? ts('product.preorder', 'Pre-order') : ts('product.inStock', 'In stock')}
            </p>}

            {wholesale.locked && (
              <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-stone-200 p-4">
                <p className="m-0 text-sm font-medium">{ts('b2b.locked_title', 'Wholesale customers only')}</p>
                <p className="m-0 text-xs text-stone-500">{wholesale.signedIn ? ts('b2b.locked_apply', 'Prices and ordering are for approved wholesale accounts. Apply for one to start buying.') : ts('b2b.locked_signin', 'Sign in with your wholesale account to see prices and order.')}</p>
                <WholesaleLink to={wholesale.signedIn ? '/wholesale' : '/login'} className="text-sm font-medium underline">{wholesale.signedIn ? ts('b2b.apply_link', 'Apply for wholesale') : ts('b2b.signin_link', 'Sign in')}</WholesaleLink>
              </div>
            )}
            {!wholesale.locked && pre && <p className="mt-3 text-sm font-medium text-stone-600" role="status">{pre}</p>}
            {!wholesale.locked && wholesalePrice?.available && wholesalePrice.unitPrice != null && (
              <div role="status" className="mt-3 text-sm text-stone-900">
                <p className="m-0 font-medium">{ts('b2b.your_price', 'Your wholesale price: {{price}} each', { price: show(wholesalePrice.unitPrice) })}</p>
                {(wholesalePrice.priceBreaks ?? []).length > 0 && <p className="m-0 mt-1 text-xs text-stone-500">{(wholesalePrice.priceBreaks ?? []).map((b) => `${b.minQty}+ → ${show(b.price)}`).join(' · ')}</p>}
              </div>
            )}
            {!wholesale.locked && wholesalePrice && !wholesalePrice.available && wholesalePrice.error && <p role="alert" className="mt-2 text-xs font-medium" style={{ color: t.colors.danger }}>{wholesalePrice.error}</p>}
            {!wholesale.locked && <div className="mt-3"><BundleIncludes bundle={detail.bundle} ink={t.colors.ink} inkMuted={t.colors.inkMuted} /></div>}
            {!wholesale.locked && <SubscribeBox productId={detail.product._id} variantId={variant?._id} quantity={qty} format={(n) => show(n)} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent }} />}

            {!pw.enabled && !wholesale.approved && !wholesale.locked && <QuantityOfferCards tiers={detail.product.quantityOffers} price={variant?.price ?? 0} qty={qty} onQty={(n) => setQty(clampQty(n, rules))} show={show} colors={{ radius: 20 }} />}
            <LicenceNote product={detail?.product} />
            <GiftRecipientFields product={detail?.product} />
            {!layout.hasPreviewBlock && <LedupPreview product={detail?.product} />}
            <MembersOnlyNote product={detail?.product} />
          <SeatPicker product={detail?.product} variantId={variant?._id} storeId={String(store.storeId)} />
{!wholesale.locked && <PayWhatYouWantField pw={pw} currency={String(variant.currency ?? store.baseCurrency ?? '')} />}
            {!wholesale.locked && <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center rounded-full border border-stone-300 bg-white px-3 py-1.5">
                <button type="button" aria-label={ts('product.decreaseQty', 'Decrease quantity')} disabled={safeQty <= rules.min} onClick={() => setQty(clampQty(safeQty - rules.step, rules))} className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"><Minus size={14} aria-hidden /></button>
                <span className="w-10 text-center text-sm font-semibold text-stone-900" aria-live="polite">{safeQty}</span>
                <button type="button" aria-label={ts('product.increaseQty', 'Increase quantity')} disabled={safeQty >= rules.max} onClick={() => setQty(clampQty(safeQty + rules.step, rules))} className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"><Plus size={14} aria-hidden /></button>
              </div>
              <LedupButton variant="primary" onClick={() => void add()} loading={busy} disabled={!canBuy || pw.invalid} className="!h-12 !px-8 flex-1">
                <ShoppingBag size={16} aria-hidden /> {!canBuy ? ts('product.soldOut', 'Sold out') : pre ? ts('product.preorder', 'Pre-order') : ts('product.addToCart', 'Add to cart')}
              </LedupButton>
            </div>}
</>
),
    product_buy_now: s => wholesale.locked ? null : <LedupBuyNow settings={s} disabled={!canBuy} loading={busy} onBuy={() => void add(true)} />,
    product_wishlist: () => <LedupWishlist productId={detail.product._id} variantId={variant._id} />,
    product_share: s => <LedupShare settings={s} title={product.name} image={product.images?.[0]} variantId={variants.length > 1 ? variant._id : undefined} />,
    product_sku: () => <LedupSku sku={variant.sku} />,
    product_specs: () => <LedupSpecs storeId={store.storeId} productId={detail.product._id} />,
    product_collapsible_tab: s => <LedupCollapsibleTab settings={s} />,
    product_size_chart: s => <LedupSizeChart settings={s} />,
    product_pickup: s => <LedupPickup storeId={store.storeId} storeName={store.name} settings={s} available={canBuy && !isDigital} />,
    product_text: s => typeof s.text === 'string' && s.text.trim() ? <LedupTextBlock settings={s} /> : null,
    product_questions: s => <ProductQuestions preview={embedded} storeId={store.storeId} productId={detail.product._id} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} />,
    product_frequently_bought: s => <FrequentlyBought preview={embedded} storeId={store.storeId} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} main={{ productId: detail.product._id, variantId: variant._id, type: isDigital ? 'digital' : 'physical', name: product.name, image: images[0] ?? null, price: variant.price, currency: base, canBuy }} />,
    product_trust_badges: s => <ProductTrustBadges settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, fontBody: t.fonts.body }} />,
  };

  return (
    <div>
    <div className="ld-split-bg pb-14 pt-8">
      {before.length > 0 && <LedupSectionRenderer sections={before} />}
      <LedupBox padY={false}>
        {baseTheme.showBreadcrumbs && <LedupBreadcrumbs items={[{ label: ts('pg.home', 'Home'), to: '/' }, { label: product.name }]} />}

        <div className="mt-6 grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="relative flex aspect-[5/5.9] w-full items-center justify-center rounded-3xl bg-white p-8 sm:p-12 lg:max-w-[508px]">
              {videoOn && video ? <LedupVideoBox video={video} poster={images[0]} /> : mainImage
                ? <img src={mainImage} alt={imageAlt(product, mainImage)} className="max-h-full max-w-full object-contain transition duration-300" />
                : <div className="text-sm text-stone-300">{ts('ld.noImage', 'No image')}</div>}
            </div>
            {(images.length > 1 || videos.length > 0) && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 lg:max-w-[508px] lg:justify-center">
                {images.map((img, i) => (
                  <button key={img + i} type="button" aria-label={ts('product.showImage', 'Show image {{n}}', { n: i + 1 })} aria-current={imageIndex === i}
                    onClick={() => { setGallery({ vid: variant._id, i }); setVideoIdx(null); }}
                    className={`relative h-[100px] w-[80px] shrink-0 rounded-xl border-0 bg-white p-2 shadow-md transition ${imageIndex === i ? 'ring-2 ring-[#9b8b80]' : 'opacity-80 hover:opacity-100'}`}>
                    <img src={img} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
                {videos.map((vd, vi) => (
                  <button key={vd.src} type="button" aria-label={videos.length > 1 ? ts('product.showVideoN', 'Show video {{n}}', { n: vi + 1 }) : ts('product.showVideo', 'Show video')} aria-current={videoIdx === vi} onClick={() => setVideoIdx(vi)}
                    className={`relative grid h-[100px] w-[80px] shrink-0 place-items-center overflow-hidden rounded-xl border-0 bg-black p-0 shadow-md transition ${videoIdx === vi ? 'ring-2 ring-[#9b8b80]' : 'opacity-80 hover:opacity-100'}`}>
                    {vd.poster && <img src={vd.poster} alt="" className="absolute inset-0 size-full object-cover opacity-70" />}
                    <Play size={22} fill="#fff" color="#fff" className="relative" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col lg:col-span-6">
            <style>{BLOCK_STYLE_CSS}</style>
            {layout.infoItems.map(item => {
              const node = info[item.type]?.(item.settings);
              return node ? <div key={item.key} {...blockStyleProps(item.settings.style)}>{node}</div> : null;
            })}
            <LedupProductTabs tabs={detail.product.tabs} shared={storeTabs} />
          </div>
        </div>
      </LedupBox>
    </div>

      {after.length > 0 && <LedupSectionRenderer sections={after} />}
      {baseTheme.showReviews && !embedded && (
        <LedupBox>
          <ProductReviews skin={ledupReviewSkin} colors={t.colors} productId={detail.product._id} storeName={store.name} data={reviews} onSaved={refetchReviews}
            style={{ fontFamily: t.fonts.body }} headingStyle={{ fontFamily: t.fonts.display }}
            button={(label, onClick) => <button type="button" onClick={onClick} className="cursor-pointer rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-medium">{label}</button>}
            dialog={(mine, close, saved) => <ReviewEditDialog review={mine} target={{ productId: detail.product._id, productName: product.name, variantId: variant._id }} onClose={close} onSaved={saved} />} />
        </LedupBox>
      )}

        {related.length > 0 && (
      <LedupBox padY={false}>
          <div className="py-16">
            <div className="mb-8 inline-block">
              <span className="inline-flex rounded-full bg-[var(--ld-accent)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white">{ts('ld.relatedProducts', 'Related products')}</span>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
              {related.map(p => <LedupProductCard key={p._id} product={p} currency={currency} />)}
            </div>
          </div>
      </LedupBox>
        )}
    </div>
  );
}

/** The product / variant video: a file plays in the page, YouTube and Vimeo are embedded, any other https link opens in a new tab. */
function LedupVideoBox({ video, poster, aspect }: { video: NonNullable<ReturnType<typeof parseProductVideo>>; poster?: string; aspect?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-3xl" style={{ aspectRatio: aspect, background: '#000' }}>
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
