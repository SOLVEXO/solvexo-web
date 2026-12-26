import { CartOfferNote } from '../../core/product/quantityOffers';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import type { CartItem } from '@/api/services/cart';
import { displayMoney, displayMoneySum, type MoneyLine } from '../../core/money';
import { cartAutoDiscount } from '../../core/cartDiscount';
import type { Cart } from '@/api/services/cart';
import { cartLineNotes } from '../../core/merchandising/purchaseNotes';
import { cartLineRules, cartQtyHint, stepQty } from '../../sellingRules';
import { usePublicCollections } from '../../core/hooks/usePublicLists';
import { imgProps } from './imgProps';
import { gravityCfg } from '../gravitySettings';
import '../gravity-cart.css';

/** Money helpers shared by the cart drawer and the cart page. */
export function useGravityMoney() {
  const { store } = useStorefront();
  const { currency, convert, canConvert } = useCurrencyPreference();
  const base = String(store.baseCurrency ?? currency);
  const conv = { currency, convert, canConvert };
  const unit = (i: CartItem) => i.unitPrice ?? i.price ?? 0;
  const fmt = (i: CartItem, amount: number) => displayMoney(conv, amount, i.currency ?? base, { productId: i.productId, variantId: i.productVariantId });
  const total = (items: CartItem[]) => displayMoneySum(conv, items.map((i): MoneyLine => ({ amount: unit(i) * i.quantity, from: i.currency ?? base, unit: unit(i), qty: i.quantity, ref: { productId: i.productId, variantId: i.productVariantId } })));
  /** The automatic discount (null when none) and the estimated total after it. */
  const discount = (cart: Cart | null | undefined, items: CartItem[]) => {
    const d = cartAutoDiscount(cart, conv, base);
    if (!d) return null;
    const lines = items.map((i): MoneyLine => ({ amount: unit(i) * i.quantity, from: i.currency ?? base, unit: unit(i), qty: i.quantity, ref: { productId: i.productId, variantId: i.productVariantId } }));
    return { text: d.text, total: displayMoneySum(conv, [...lines, d.line]) };
  };
  return { conv, base, unit, fmt, total, discount };
}

/** Boxed "- 1 +" stepper (grey minus, white plus) that follows the product's min / max / step rules. */
export function GravityQty({ item }: { item: CartItem }) {
  const { setQty, adding } = useCartContext();
  const rules = cartLineRules(item);
  const prev = stepQty(item.quantity, -1, rules);
  const next = stepQty(item.quantity, 1, rules);
  const busy = adding === item.productVariantId;
  return (
    <div className="gxk-qty">
      <button type="button" disabled={busy || prev == null} aria-label={ts('cart.decrease', 'Decrease quantity')} onClick={() => prev != null && setQty(item.productId, item.productVariantId, prev)}><Minus size={14} aria-hidden /></button>
      <span aria-live="polite">{item.quantity}</span>
      <button type="button" disabled={busy || next == null} aria-label={ts('cart.increase', 'Increase quantity')} onClick={() => next != null && setQty(item.productId, item.productVariantId, next)}><Plus size={14} aria-hidden /></button>
    </div>
  );
}

/** One cart line: photo, name, price, options, notes, stepper and a round remove button. */
export function GravityCartLine({ item, onNavigate, page }: { item: CartItem; onNavigate?: () => void; page?: boolean }) {
  const { removeItem, adding } = useCartContext();
  const { fmt, unit } = useGravityMoney();
  const img = item.image?.[0] ?? item.images?.[0];
  const hint = cartQtyHint(item);
  const notes = cartLineNotes(item);
  const busy = adding === item.productVariantId;
  const link = `/product/${item.productId}`;
  return (
    <li className={`gxk-line ${page ? 'is-page' : ''}`}>
      <Link to={link} onClick={onNavigate} className="gxk-thumb">
        {img ? <img {...imgProps(img, [160, 240], '100px')} alt={item.name} /> : <ImageOff size={20} aria-hidden />}
      </Link>
      <div className="gxk-info">
        <div className="gxk-top">
          <Link to={link} onClick={onNavigate} className="gxk-name">{item.name}</Link>
          {!page && <span className="gxk-total">{fmt(item, unit(item) * item.quantity)}</span>}
        </div>
        <p className="gxk-price">{fmt(item, unit(item))}</p>
        <CartOfferNote item={item} />
        {item.options?.map(o => <p key={o.name} className="gxk-opt">{o.name}: {o.value}</p>)}
        {item.isBundle && <p className="gxk-opt">{ts('product.bundleBadge', 'Bundle')}</p>}
        {hint && <p className="gxk-opt">{hint}</p>}
        {notes.preorder && <p role="status" className="gxk-opt">{notes.preorder}</p>}
        {(item.unavailable || item.b2bError) && <p role="alert" className="gxk-err">{item.b2bError ?? ts('cart.itemUnavailableShort', 'No longer available')}</p>}
        <div className="gxk-actions">
          <GravityQty item={item} />
          <button type="button" className="gxk-trash" disabled={busy} aria-label={ts('cart.removeItem', 'Remove {{name}}', { name: item.name })} onClick={() => removeItem(item.productId, item.productVariantId)}><Trash2 size={14} aria-hidden /></button>
        </div>
      </div>
    </li>
  );
}

/** "Recommended products": best sellers that are not in the cart yet, with a dark cart button on the photo. */
export function GravityRecommended({ inCart }: { inCart: string[] }) {
  const { store } = useStorefront();
  const { addToCart, adding } = useCartContext();
  const { fmt0 } = useRecMoney();
  const [list, setList] = useState<PublicStoreProduct[]>([]);
  useEffect(() => {
    const ctl = new AbortController();
    apiGetPublicStoreProducts(store.storeId, { limit: 8, sort: 'best_selling' }, ctl.signal)
      .then(r => setList(((r as { data?: { products?: PublicStoreProduct[] } }).data?.products ?? []) as PublicStoreProduct[]))
      .catch(() => { /* suggestions are optional */ });
    return () => ctl.abort();
  }, [store.storeId]);
  const picks = list.filter(p => !!p.variantId && p.inStock !== false && p.type !== 'digital' && !inCart.includes(p._id)).slice(0, 6);
  if (picks.length === 0) return null;
  return (
    <section className="gxk-rec" aria-label={ts('cart.recommended', 'Recommended products')}>
      <h3>{ts('cart.recommended', 'Recommended products')}</h3>
      <ul>
        {picks.map(p => (
          <li key={p._id}>
            <span className="gxk-rec-img">
              <Link to={`/product/${p._id}`}>{p.images?.[0] ? <img {...imgProps(p.images[0], [160, 240], '96px')} alt="" /> : <ImageOff size={18} aria-hidden />}</Link>
              <button type="button" aria-label={ts('pg.add', 'Add')} disabled={adding === p.variantId} onClick={() => { if (p.variantId) void addToCart(p._id, p.variantId, 'physical', 1); }}><ShoppingCart size={16} aria-hidden /></button>
            </span>
            <span className="gxk-rec-txt"><Link to={`/product/${p._id}`}>{p.name}</Link><small>{typeof p.defaultVariantPrice === 'number' ? fmt0(p, p.defaultVariantPrice) : ''}</small></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function useRecMoney() {
  const { store } = useStorefront();
  const { currency, convert, canConvert } = useCurrencyPreference();
  const base = String(store.baseCurrency ?? currency);
  return { fmt0: (p: PublicStoreProduct, amount: number) => displayMoney({ currency, convert, canConvert }, amount, base, { productId: p._id, variantId: p.variantId }) };
}

/** Empty cart: the message, a Continue shopping button and the "Our Favorites" collection tiles. */
export function GravityCartEmpty({ onContinue, inDrawer }: { onContinue: () => void; inDrawer?: boolean }) {
  const { store } = useStorefront();
  const cols = usePublicCollections(store.storeId).filter(c => c.image).slice(0, 4);
  return (
    <div className={`gxk-empty ${inDrawer ? 'in-drawer' : ''}`}>
      <h2>{ts('cart.cartEmptyDot', 'Your cart is empty.')}</h2>
      <button type="button" className="gxk-btn is-dark" onClick={onContinue}>{ts('cart.continueShopping', 'Continue shopping')}</button>
      {cols.length > 0 && (
        <>
          <h3 className="gxk-fav">{gravityCfg.cart.emptyHeading}</h3>
          <ul className="gxk-fav-grid">
            {cols.map(c => (
              <li key={c._id}><Link to={`/collections/${c.slug}`} onClick={onContinue}><img src={c.image ?? ''} alt="" loading="lazy" /><span>{c.name}</span></Link></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
