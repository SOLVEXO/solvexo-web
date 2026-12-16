import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { useProductById } from '@/hooks/marketplace/useProductById';
import type { ProductVariant } from '@/api/services/marketplace';
import { handleOf } from '@/utils/activeStoreText';
import { useLoad } from '../../core/pageHooks';
import { displayMoney, saleInfo } from '../../core/money';
import { variantGallery } from '../../core/product/variantGallery';
import { clampQty, resolveQtyRules } from '../../sellingRules';
import { variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { useCartDrawer } from '../../cartDrawerContext';
import { GravityMediaStack, GravityOptions, GravityQtyBuy, GravityShortText } from '../components/GravityBuyBox';
import '../gravity-product.css';
import '../gravity-home.css';

type Settings = Record<string, unknown>;
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && v !== '' && v != null ? Math.min(max, Math.max(min, n)) : d; };

/**
 * Featured product on the home page, as on the real Gravity: the product's photos in a two-column grid on the left, and on the right the
 * title, price, description, options, quantity and the two buttons (Add to cart / Buy it now) with a "View full details" link.
 * The product is the first one picked in the section ("Product"); everything else comes from the product itself.
 */
export function GravityFeaturedProduct({ settings }: { settings: Settings }) {
  const { store } = useStorefront();
  const ids = Array.isArray(settings.productIds) ? (settings.productIds as unknown[]).filter((x): x is string => typeof x === 'string') : [];
  const id = ids[0];
  const { data: head } = useLoad<PublicStoreProduct | null>(
    () => (id ? apiGetPublicStoreProducts(store.storeId, { ids: [id], limit: 1 }).then(r => r.data?.products?.[0] ?? null).catch(() => null) : Promise.resolve(null)),
    [store.storeId, id],
    id ? `featured:${store.storeId}:${id}` : undefined,
  );
  if (!id || !head) return null;
  return <FeaturedBody slug={handleOf(head)} settings={settings} />;
}

function FeaturedBody({ slug, settings }: { slug: string; settings: Settings }) {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { addToCart, adding } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { currency, convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  const { detail } = useProductById(slug);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);

  const variants = useMemo(() => detail?.variants ?? [], [detail?.variants]);
  const isDigital = detail?.product.type === 'digital' || detail?.product.productType === 'digital';
  const names = useMemo(() => Array.from(new Set(variants.flatMap(v => (v.options ?? []).map(o => o.name)))), [variants]);
  const variant: ProductVariant | null = useMemo(() => {
    if (!variants.length) return null;
    const exact = variants.find(v => names.every(n => !picked[n] || v.options?.find(o => o.name === n)?.value === picked[n]));
    return exact ?? detail?.defaultVariant ?? variants[0];
  }, [variants, names, picked, detail?.defaultVariant]);
  const images = useMemo(() => (variant ? variantGallery(variant, variants, detail?.product.images) : []).slice(0, 4), [variant, variants, detail?.product.images]);

  const top = num(settings.spacingTop, 80, 0, 300);
  const bottom = num(settings.spacingBottom, 80, 0, 300);
  if (!detail || !variant) {
    return <section className="gxh-sec gxfp" style={{ paddingTop: top, paddingBottom: bottom }}><div className="gxh-wrap gxfp-skel" aria-hidden /></section>;
  }
  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const conv = { currency, convert, canConvert };
  const show = (n: number, compare = false) => displayMoney(conv, n, base, { ...ref, compare });
  const sale = saleInfo({ ...conv, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const canBuy = variantCanBuy(variant, isDigital);
  const stockMax = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(stockMax) ? stockMax : 999);
  const safeQty = clampQty(qty, rules);
  const busy = adding === variant._id;
  const add = async (checkout: boolean) => {
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', safeQty);
    if (!ok) return;
    if (checkout) navigate('/checkout'); else if (drawerMounted) openDrawer(); else navigate('/cart');
  };
  const weight = settings.titleWeight === 'bold' ? 700 : settings.titleWeight === 'regular' ? 400 : 300;
  return (
    <section className="gxh-sec gxfp" style={{ paddingTop: top, paddingBottom: bottom }}>
      <div className="gxh-wrap gxfp-grid">
        <div className="gxfp-media"><GravityMediaStack images={images} alt={detail.product.name} /></div>
        <div className="gxfp-info">
          {detail.product.vendor && <p className="gxp-vendor">{detail.product.vendor}</p>}
          <h2 className="gxp-title" style={{ fontWeight: weight }}>{detail.product.name}</h2>
          <p className="gxp-price"><b>{show(variant.price)}</b>{sale.onSale && <s>{show(sale.compareAmount, true)}</s>}</p>
          <GravityShortText plain={undefined} html={detail.product.description ?? ''} />
          {names.length > 0 && <GravityOptions variants={variants} variant={variant} names={names} isDigital={isDigital} swatches={detail.product.optionSwatches} onPick={(n, v) => setPicked(pk => ({ ...pk, [n]: v }))} />}
          <GravityQtyBuy qty={safeQty} min={rules.min} max={rules.max} step={rules.step} onQty={n => setQty(clampQty(n, rules))} canBuy={canBuy} busy={busy} preorder={false}
            onAdd={() => void add(false)} onBuyNow={() => void add(true)} showBuyNow soldOut={!canBuy} />
          <Link to={`/product/${slug}`} className="gxfp-more">{ts('gv.viewFullDetails', 'View full details')}</Link>
        </div>
      </div>
    </section>
  );
}
