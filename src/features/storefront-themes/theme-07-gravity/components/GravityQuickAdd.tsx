import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { ProductVariant } from '@/api/services/marketplace';
import { displayMoney, saleInfo } from '../../core/money';
import { useWholesaleGate } from '../../core/b2b/useWholesale';
import { useProductById } from '@/hooks/marketplace/useProductById';
import { variantAvailable, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { variantGallery } from '../../core/product/variantGallery';
import { useCartDrawer } from '../../cartDrawerContext';
import { GravityDrawer } from '../ui/GravityDrawer';
import { GravityOptions } from './GravityBuyBox';
import { gravityCfg } from '../gravitySettings';
import '../gravity-product.css';

/** Gravity "Quick add" drawer: photo slider, vendor, title, price, stock, options, quantity, Add to cart and Buy it now. */
export function GravityQuickAdd({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { addToCart, adding } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { currency, convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  const { detail, loading, error } = useProductById(slug);
  const cfg = gravityCfg.quickAdd;
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [slide, setSlide] = useState(0);
  // Wholesale-only store: no price and no buying for anyone but an approved company buyer.
  const locked = useWholesaleGate().locked;

  const variants = useMemo(() => detail?.variants ?? [], [detail?.variants]);
  const isDigital = detail?.product.type === 'digital' || detail?.product.productType === 'digital';
  const optionNames = useMemo(() => Array.from(new Set(variants.flatMap(v => (v.options ?? []).map(o => o.name)))), [variants]);
  const variant: ProductVariant | null = useMemo(() => {
    if (!variants.length) return null;
    const exact = variants.find(v => optionNames.every(n => !picked[n] || v.options?.find(o => o.name === n)?.value === picked[n]));
    return exact ?? detail?.defaultVariant ?? variants[0];
  }, [variants, optionNames, picked, detail?.defaultVariant]);
  const images = useMemo(() => (variant ? variantGallery(variant, variants, detail?.product.images) : []), [variant, variants, detail?.product.images]);

  const body = (() => {
    if (loading) return <p style={{ fontSize: 14 }}>{ts('pg.loading', 'Loading')}…</p>;
    if (error || !detail || !variant) return <p role="alert" style={{ fontSize: 14, color: '#E10600' }}>{ts('product.loadError', "We couldn't load this product.")}</p>;
    const base = String(variant.currency ?? store.baseCurrency ?? currency);
    const ref = { productId: detail.product._id, variantId: variant._id };
    const conv = { currency, convert, canConvert };
    const show = (n: number, compare = false) => displayMoney(conv, n, base, { ...ref, compare });
    const sale = saleInfo({ ...conv, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
    const avail = variantAvailable(variant, isDigital);
    const canBuy = variantCanBuy(variant, isDigital);
    const max = variantMaxQty(variant, isDigital);
    const safeQty = Math.max(1, Math.min(qty, Number.isFinite(max) ? max : 999));
    const low = Number.isFinite(avail) && avail > 0 && cfg.thresholdAt > 0 && avail <= cfg.thresholdAt;
    const stockColor = !canBuy ? cfg.outOfStock : low ? cfg.threshold : cfg.inStock;
    const stockText = !canBuy ? ts('product.soldOut', 'Sold out') : low ? ts('gv.onlyLeft', 'Only {{count}} left', { count: avail }) : ts('product.inStock', 'In stock');
    const busy = adding === variant._id;
    const add = async (checkout: boolean) => {
      const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', safeQty);
      if (!ok) return;
      onClose();
      if (checkout) navigate('/checkout'); else if (drawerMounted) openDrawer(); else navigate('/cart');
    };
    return (
      <div className="gxq">
        <div className="gxq-slider">
          {images[slide] ? <img src={images[slide]} alt={detail.product.name} /> : <span>{ts('ld.noImage', 'No image')}</span>}
          {images.length > 1 && (
            <>
              <button type="button" className="gxq-arrow is-l" aria-label={ts('common.previous', 'Previous')} onClick={() => setSlide(s => (s - 1 + images.length) % images.length)}><ChevronLeft size={18} aria-hidden /></button>
              <button type="button" className="gxq-arrow is-r" aria-label={ts('common.next', 'Next')} onClick={() => setSlide(s => (s + 1) % images.length)}><ChevronRight size={18} aria-hidden /></button>
            </>
          )}
        </div>
        {cfg.vendor && detail.product.vendor && <p className="gxq-vendor">{detail.product.vendor}</p>}
        <h3 className="gxq-title">{detail.product.name}</h3>
        {locked
          ? <p className="gxq-stock">{ts('b2b.locked_title', 'Wholesale customers only')} · <a href={`/product/${slug}`}>{ts('pg.view', 'View')}</a></p>
          : <p className="gxq-price"><b>{show(variant.price)}</b>{sale.onSale && <s>{show(sale.compareAmount, true)}</s>}</p>}
        <p className="gxq-stock" style={{ color: stockColor }}>{stockText}</p>
        {optionNames.length > 0 && (cfg.optionsType === 'dropdown'
          ? (
            <div className="gxq-selects">
              {optionNames.map(n => {
                const values = Array.from(new Set(variants.map(v => v.options?.find(o => o.name === n)?.value).filter((x): x is string => !!x)));
                const current = variant.options?.find(o => o.name === n)?.value ?? '';
                return (
                  <label key={n}><span>{n}</span>
                    <select value={current} onChange={e => setPicked(pk => ({ ...pk, [n]: e.target.value }))}>{values.map(v => <option key={v} value={v}>{v}</option>)}</select>
                  </label>
                );
              })}
            </div>
          )
          : <GravityOptions variants={variants} variant={variant} names={optionNames} isDigital={isDigital} swatches={detail.product.optionSwatches} onPick={(n, v) => setPicked(pk => ({ ...pk, [n]: v }))} />)}
        {!locked && <div className="gxq-qty" aria-label={ts('product.quantity', 'Quantity')}>
          <button type="button" aria-label={ts('cart.decrease', 'Decrease quantity')} disabled={safeQty <= 1} onClick={() => setQty(safeQty - 1)}><Minus size={14} aria-hidden /></button>
          <span aria-live="polite">{safeQty}</span>
          <button type="button" aria-label={ts('cart.increase', 'Increase quantity')} disabled={safeQty >= (Number.isFinite(max) ? max : 999)} onClick={() => setQty(safeQty + 1)}><Plus size={14} aria-hidden /></button>
        </div>}
        {!locked && <button type="button" className="gxl-btn gxq-add" disabled={!canBuy || busy} onClick={() => void add(false)}>{ts('product.addToCart', 'Add to cart')}</button>}
        {!locked && cfg.dynamicCheckout && <button type="button" className="gxl-btn gxq-buy" disabled={!canBuy || busy} onClick={() => void add(true)}>{ts('gv.buyNow', 'Buy it now')}</button>}
      </div>
    );
  })();

  return <GravityDrawer open onClose={onClose} title={ts('gv.quickAdd', 'Quick Add')}><div className="gv-root">{body}</div></GravityDrawer>;
}
