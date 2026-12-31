import { SeatPicker } from '../../core/product/SeatPicker';
import { GravityNotFoundPage } from './GravityContentPages';
import { GravityPreview } from '../components/product/previewSkin';
import { QuantityOfferCards } from '../../core/product/quantityOffers';
import { MembersOnlyNote, PayWhatYouWantField, usePayWhatYouWant, LicenceNote } from '../../core/product/payWhatYouWant';
import { GiftRecipientFields } from '../../core/product/giftRecipientFields';
import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { cased } from '../../textCase';
import { variantGallery } from '../../core/product/variantGallery';
import { usePreloadVariantCovers } from '../../core/product/usePreloadVariantCovers';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Section } from '@/api/services/storefrontTypes';
import { ProductTrustBadges } from '../../core/product/trustBadges';
import { ProductQuestions } from '../../core/product/ProductQuestions';
import { FrequentlyBought } from '../../core/product/FrequentlyBought';
import { GravityCollapsibleTab, GravityPickup, GravityShare, GravitySizeChart, GravitySku, GravitySpecs, GravityTextBlock, GravityWishlist } from '../components/product/GravityProductExtras';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../blockStyle';
import { useNavigate, useParams } from 'react-router-dom';
import { VendorLink } from '@/features/storefront-themes/core/VendorLink';
import { Play } from 'lucide-react';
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
import { SizeChartButton } from '../../core/product/SizeChart';
import { hasSizeChart } from '../../core/product/sizeChartUtil';
import { useRecordProductView } from '@/hooks/marketplace/useRecordProductView';
import { usePixelViewContent } from '@/hooks/marketplace/usePixelViewContent';
import { useLocalize } from '@/hooks/useLocalize';
import { GravityProductTabs } from '../components/GravityProductTabs';
import { GravityMediaStack, GravityOptions, GravityQtyBuy, GravityShortText } from '../components/GravityBuyBox';
import '../gravity-home.css';
import '../gravity-shelves.css';
import '../gravity-product.css';
import { GravityPaymentRow, GravityPdpCountdown, GravityGiftWrapBox, addGiftWrapProduct, GravityStickyAtc, GravityRecentlyViewed } from '../components/product/GravityPdpExtras';
import { gravityCfg } from '../gravitySettings';
import { variantAvailable } from '../../variantAvailability';
import { recordRecentlyViewed } from '../../moreSections';
import { displayMoney, saleInfo } from '../../core/money';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, pageUrlBuilder, productJsonLd } from '../../core/seo/jsonLd';
import { clampQty, resolveQtyRules } from '../../sellingRules';
import { stockState, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { useCartDrawer } from '../../cartDrawerContext';
import { GravityBox, GravityError, GravitySkeleton } from '../ui/gravityUi';
import { ProductReviews, PRODUCT_REVIEWS_ID } from '../../core/reviews/ProductReviews';
import { useProductReviews } from '../../core/hooks/useProductReviews';
import { ReviewEditDialog } from './account/ReviewEditDialog';
import { gravityReviewSkin } from '../sections/reviewSkin';
import { GravitySectionRenderer } from '../sections';
import { splitProductTemplateSections } from '../../productPageLayout';
import { GravityProductCard } from '../components/GravityProductCard';
import { gravityTheme as t } from '../theme.config';
import { Link as WholesaleLink } from 'react-router-dom';
import { SubscribeBox } from '../../core/subscriptions/SubscribeBox';
import { BundleIncludes } from '../../core/merchandising/BundleIncludes';
import { productPreorderNote } from '../../core/merchandising/purchaseNotes';
import { useWholesaleGate, useWholesalePrice } from '../../core/b2b/useWholesale';
import { PerKg } from '../../core/product/PerKg';

/** `/product/:slug`. Gallery card on the left; title, price, a technical-characteristics table (reference, every option as pills) and the buy row on the right; related products below. */
export function GravityProductPage() {
  const { slug = '' } = useParams();
  // keyed by slug so the picked options, quantity and gallery position reset when another product opens
  return <Inner key={slug} slug={slug} />;
}

/** The Customize editor's preview of the Main Product card: the real product page body for the picked product. Nothing is recorded, nothing is added to a cart, the tab title is left alone. */
export function GravityProductMainPreview({ slug, section }: { slug: string; section?: unknown }) {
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
  const [qty, setQty] = useState(1);
  const [, setGallery] = useState<{ vid: string; i: number }>({ vid: '', i: 0 });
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
  const video = videos[0] ?? null;
  const videoOn = !!video;
  usePreloadVariantCovers(variants, detail?.product.images, src => ({ src }));

  // Wholesale gate + price: hooks stay above the early return below.
  const wholesale = useWholesaleGate();
  const wholesalePrice = useWholesalePrice(variant?._id, qty, wholesale.approved);
  // A hook: must run on every render, so it sits above the loading / not-found early returns below.
  const pw = usePayWhatYouWant(detail?.product, variant, isDigital);
  const [giftWrap, setGiftWrap] = useState(false);
  const viewedId = detail?.product?._id;
  useEffect(() => { if (viewedId && !embedded) recordRecentlyViewed(store.storeId, viewedId); }, [viewedId, embedded, store.storeId]);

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
      <GravityBox>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <GravitySkeleton h={480} />
          <div className="flex flex-col gap-4"><GravitySkeleton h={40} /><GravitySkeleton h={24} /><GravitySkeleton h={180} /><GravitySkeleton h={50} /></div>
        </div>
      </GravityBox>
    );
  }
  if ((error && !detail) || !detail || !product || !variant) {
    if (error && !detail && /not found|404/i.test(error)) return <GravityNotFoundPage />;
    return <GravityBox><GravityError message={ts('product.loadError', "We couldn't load this product.")} onRetry={refetch} /></GravityBox>;
  }

  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const conv = { currency, convert, canConvert };
  const show = (n: number, compare = false) => displayMoney(conv, n, base, { ...ref, compare });
  const sale = saleInfo({ ...conv, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const avail = variantAvailable(variant, isDigital);
  const lowAt = gravityCfg.quickAdd.thresholdAt > 0 ? gravityCfg.quickAdd.thresholdAt : store.lowStockThreshold;
  const state = stockState(variant, isDigital, lowAt);
  const lowText = Number.isFinite(avail) && avail > 0 ? ts('gv.onlyLeft', 'Only {{count}} left', { count: avail }) : ts('product.lowStock', 'Low stock');
  const canBuy = variantCanBuy(variant, isDigital);
  // Shared parity pieces (same behaviour as Maison / Tech): pre-order note, wholesale gate + price.
  const pre = productPreorderNote(detail.product, variant);
  const maxQty = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(maxQty) ? maxQty : 999);
  const safeQty = clampQty(qty, rules);
  const busy = adding === variant._id;
  const short = product.shortDescription?.trim();

  const add = async (goCheckout = false) => {
    if (embedded) return; // the editor preview never touches a real cart
    if (pw.invalid) return;
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', pw.enabled ? 1 : safeQty, pw.enabled ? pw.value : undefined);
    if (!ok) return;
    if (giftWrap) await addGiftWrapProduct(addToCart, store.storeId);
    if (goCheckout) navigate('/checkout'); else if (drawerMounted) openDrawer(); else navigate('/cart');
  };


  const hasBuyNow = layout.infoItems.some(i => i.type === 'product_buy_now');
  const info: Record<string, (s: Record<string, unknown>) => ReactNode> = {
    product_title: () => (
<>
            {baseTheme.showVendor && detail.product.vendor && <p className="gxp-vendor"><VendorLink name={detail.product.vendor} /></p>}
            <h1 className="gxp-title">{cased('product', product.name)}</h1>
</>
),
    product_description: () => (
      <>
        <GravityShortText plain={short} html={product.description ?? ''} />
        {hasSizeChart(product.sizeChart) && <div className="mt-3"><SizeChartButton chart={product.sizeChart} tone={t.colors} radius={0} /></div>}
      </>
    ),
    product_rating: () => !baseTheme.showReviews ? null : <a href={`#${PRODUCT_REVIEWS_ID}`} className="mt-1 inline-block text-sm no-underline" style={{ color: 'inherit' }}>{reviews && reviews.stats.totalReviews > 0 ? <>★ {reviews.stats.averageRating.toFixed(1)} · {ts('reviews.count', '{{count}} reviews', { count: reviews.stats.totalReviews })}</> : ts('reviews.beFirst', 'Be the first to review this product')}</a>,
    product_price: () => (
<>
            {!wholesale.locked && (
              <div className="gxp-price">
                <b>{show(variant.price)}</b>
                <PerKg variant={variant} />
                {sale.onSale && <s>{show(sale.compareAmount, true)}</s>}
                {sale.onSale && sale.percentOff > 0 && <span className="gxp-off">{sale.percentOff}% {ts('gv.off', 'OFF')}</span>}
              </div>
            )}
            {!wholesale.locked && <p className="gxp-ship">{ts('gv.shipCalc', 'Shipping calculated at checkout.')}</p>}
            {!wholesale.locked && <GravityPdpCountdown />}
</>
),
    product_variant_picker: () => (
<>
            {optionNames.length > 0 && <GravityOptions variants={variants} variant={variant} names={optionNames} isDigital={isDigital} swatches={detail?.product.optionSwatches} onPick={(n, v) => setPicked(pk => ({ ...pk, [n]: v }))} />}
</>
),
    product_quantity: () => null,
    product_preview: s => (detail?.product.digital?.previewAvailable ? <GravityPreview product={detail?.product} settings={s} /> : null),
    product_buy_buttons: () => (
<>
            {baseTheme.showStockStatus && (!isDigital || state === 'sold_out') && <p className={`gxp-stock ${state === 'sold_out' ? 'is-out' : state === 'low' ? 'is-low' : ''}`} aria-live="polite">
              {state === 'sold_out' ? ts('product.soldOut', 'Sold out') : state === 'low' ? lowText : state === 'preorder' ? ts('product.preorder', 'Pre-order') : ts('product.inStock', 'In stock')}
            </p>}

            {wholesale.locked && (
              <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-stone-200 p-4">
                <p className="m-0 text-sm font-medium">{ts('b2b.locked_title', 'Wholesale customers only')}</p>
                <p className="m-0 text-xs text-gray-500">{wholesale.signedIn ? ts('b2b.locked_apply', 'Prices and ordering are for approved wholesale accounts. Apply for one to start buying.') : ts('b2b.locked_signin', 'Sign in with your wholesale account to see prices and order.')}</p>
                <WholesaleLink to={wholesale.signedIn ? '/wholesale' : '/login'} className="text-sm font-medium underline">{wholesale.signedIn ? ts('b2b.apply_link', 'Apply for wholesale') : ts('b2b.signin_link', 'Sign in')}</WholesaleLink>
              </div>
            )}
            {!wholesale.locked && pre && <p className="mt-3 text-sm font-medium text-gray-600" role="status">{pre}</p>}
            {!wholesale.locked && wholesalePrice?.available && wholesalePrice.unitPrice != null && (
              <div role="status" className="mt-3 text-sm text-gray-900">
                <p className="m-0 font-medium">{ts('b2b.your_price', 'Your wholesale price: {{price}} each', { price: show(wholesalePrice.unitPrice) })}</p>
                {(wholesalePrice.priceBreaks ?? []).length > 0 && <p className="m-0 mt-1 text-xs text-gray-500">{(wholesalePrice.priceBreaks ?? []).map((b) => `${b.minQty}+ → ${show(b.price)}`).join(' · ')}</p>}
              </div>
            )}
            {!wholesale.locked && wholesalePrice && !wholesalePrice.available && wholesalePrice.error && <p role="alert" className="mt-2 text-xs font-medium" style={{ color: t.colors.danger }}>{wholesalePrice.error}</p>}
            {!wholesale.locked && <div className="mt-3"><BundleIncludes bundle={detail.bundle} ink={t.colors.ink} inkMuted={t.colors.inkMuted} /></div>}
            {!wholesale.locked && <SubscribeBox productId={detail.product._id} variantId={variant?._id} quantity={qty} format={(n) => show(n)} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent }} />}

            {!wholesale.locked && <GravityGiftWrapBox checked={giftWrap} onChange={setGiftWrap} />}
            {!pw.enabled && !wholesale.approved && !wholesale.locked && <QuantityOfferCards tiers={detail.product.quantityOffers} price={variant?.price ?? 0} qty={qty} onQty={(n) => setQty(clampQty(n, rules))} show={show} colors={{ radius: 0 }} />}
            <LicenceNote product={detail?.product} />
            <GiftRecipientFields product={detail?.product} />
            {!layout.hasPreviewBlock && <GravityPreview product={detail?.product} />}
            <MembersOnlyNote product={detail?.product} />
          <SeatPicker product={detail?.product} variantId={variant?._id} storeId={String(store.storeId)} />
{!wholesale.locked && <PayWhatYouWantField pw={pw} currency={String(variant.currency ?? store.baseCurrency ?? '')} />}
            {!wholesale.locked && (
              <GravityQtyBuy qty={safeQty} min={rules.min} max={rules.max} step={rules.step} onQty={n => setQty(clampQty(n, rules))} canBuy={canBuy && !pw.invalid} busy={busy}
                preorder={!!pre} soldOut={!canBuy} onAdd={() => void add()} onBuyNow={() => void add(true)} showBuyNow={hasBuyNow} />
            )}
            {!wholesale.locked && <GravityPaymentRow />}
</>
),
    product_buy_now: () => null,
    product_wishlist: () => <GravityWishlist productId={detail.product._id} variantId={variant._id} />,
    product_share: s => <GravityShare settings={s} title={product.name} image={product.images?.[0]} variantId={variants.length > 1 ? variant._id : undefined} />,
    product_sku: () => <GravitySku sku={variant.sku} />,
    product_specs: () => <GravitySpecs storeId={store.storeId} productId={detail.product._id} />,
    product_collapsible_tab: s => <GravityCollapsibleTab settings={s} />,
    product_size_chart: s => <GravitySizeChart settings={s} />,
    product_pickup: s => <GravityPickup storeId={store.storeId} storeName={store.name} settings={s} available={canBuy && !isDigital} />,
    product_text: s => typeof s.text === 'string' && s.text.trim() ? <GravityTextBlock settings={s} /> : null,
    product_questions: s => <ProductQuestions preview={embedded} storeId={store.storeId} productId={detail.product._id} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} />,
    product_frequently_bought: s => <FrequentlyBought preview={embedded} storeId={store.storeId} settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, accent: t.colors.accent, accentInk: t.colors.accentInk, fontBody: t.fonts.body }} main={{ productId: detail.product._id, variantId: variant._id, type: isDigital ? 'digital' : 'physical', name: product.name, image: images[0] ?? null, price: variant.price, currency: base, canBuy }} />,
    product_trust_badges: s => <ProductTrustBadges settings={s} tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, radius: t.fieldRadiusPx, fontBody: t.fonts.body }} />,
  };

  return (
    <div className="gxp-page">
      {before.length > 0 && <GravitySectionRenderer sections={before} />}
      <div className="gxp">
        <GravityMediaStack images={images} alt={product.name} altFor={src => product.imageAlts?.find(a => a.url === src)?.alt || (src === images[0] ? product.name : '')} onPick={i => setGallery({ vid: variant._id, i })}>
          {videoOn && video && <div className="gxp-photo"><GravityVideoBox video={video} poster={images[0]} /></div>}
        </GravityMediaStack>
        <div className="gxp-info">
          <style>{BLOCK_STYLE_CSS}</style>
          {layout.infoItems.map(item => {
            const node = info[item.type]?.(item.settings);
            return node ? <div key={item.key} {...blockStyleProps(item.settings.style)}>{node}</div> : null;
          })}
          <GravityProductTabs tabs={detail.product.tabs} shared={storeTabs} />
        </div>
      </div>
      {after.length > 0 && <GravitySectionRenderer sections={after} />}
      {baseTheme.showReviews && !embedded && (
        <GravityBox>
          <ProductReviews skin={gravityReviewSkin} colors={t.colors} productId={detail.product._id} storeName={store.name} data={reviews} onSaved={refetchReviews}
            style={{ fontFamily: t.fonts.body }} headingStyle={{ fontFamily: t.fonts.display }}
            button={(label, onClick) => <button type="button" onClick={onClick} className="gxl-btn">{label}</button>}
            dialog={(mine, close, saved) => <ReviewEditDialog review={mine} target={{ productId: detail.product._id, productName: product.name, variantId: variant._id }} onClose={close} onSaved={saved} />} />
        </GravityBox>
      )}
      {!embedded && canBuy && !wholesale.locked && (
        <GravityStickyAtc targetId="gxp-buy-anchor" image={images[0]} title={product.name} price={show(variant.price)} variantLabel={variants.length > 1 ? (variant.options ?? []).map(o => o.value).join(' / ') : undefined}
          disabled={!canBuy} busy={busy} label={pre ? ts('product.preorder', 'Pre-order') : ts('product.addToCart', 'Add to cart')} onAdd={() => void add()} />
      )}
      {gravityCfg.pdp.related && related.length > 0 && (
        <section className="gxh-sec" style={{ paddingTop: 80, paddingBottom: 40 }}>
          <div className="gxh-head"><h3 style={{ textTransform: "none" }}>{gravityCfg.pdp.relatedHeading}</h3></div>
          <div className="gxfc-grid" style={{ ['--gxfc-cols' as string]: 4, ['--gxfc-mob' as string]: 2 }}>
            {related.slice(0, gravityCfg.pdp.relatedCount).map(p => <GravityProductCard key={p._id} product={p} currency={currency} panel="glass" />)}
          </div>
        </section>
      )}
      {!embedded && viewedId && gravityCfg.pdp.recent && <GravityRecentlyViewed currentId={viewedId} />}
    </div>
  );
}

/** The product / variant video: a file plays in the page, YouTube and Vimeo are embedded, any other https link opens in a new tab. */
function GravityVideoBox({ video, poster, aspect }: { video: NonNullable<ReturnType<typeof parseProductVideo>>; poster?: string; aspect?: string }) {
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
