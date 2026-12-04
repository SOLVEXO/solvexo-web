import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ImageOff, Truck, X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { apiGetShippingZones } from '@/api/services/shipping';
import { displayMoney, displayMoneySum, moneyText, type MoneyLine } from '../../core/money';
import { cartLineNotes } from '../../core/merchandising/purchaseNotes';
import { CartDrawerContext } from '../../cartDrawerContext';
import { useDialogFocus } from '../../core/hooks/useDialogFocus';
import { imgProps } from './imgProps';
import { freshcartTheme as t } from '../theme.config';
import { FreshcartButton } from '../ui/freshcartUiPort';

/** Provides the shared cart-drawer context (product cards and sections call `useCartDrawer`) and draws the "My Cart" pop-over under the header. */
export function FreshcartCartProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  // Open state is tied to the path it was opened on, so navigating anywhere dismisses it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === location.pathname;
  const navigate = useNavigate();
  const { theme: storeTheme } = useStorefront();
  const cartPage = (storeTheme?.theme as { cartType?: string } | undefined)?.cartType === 'page';
  const openDrawer = useCallback(() => { if (cartPage) navigate('/cart'); else setOpenPath(location.pathname); }, [cartPage, navigate, location.pathname]);
  const closeDrawer = useCallback(() => setOpenPath(null), []);
  const value = useMemo(() => ({ open, openDrawer, closeDrawer, mounted: true }), [open, openDrawer, closeDrawer]);
  return (
    <CartDrawerContext.Provider value={value}>
      {children}
      {open && <MiniCart onClose={closeDrawer} />}
    </CartDrawerContext.Provider>
  );
}

/** Up to two best sellers that are not in the cart yet (real store data; nothing is shown when there are none). */
function MiniCartUpsell({ inCart, onAdded }: { inCart: string[]; onAdded: () => void }) {
  const { store } = useStorefront();
  const { addToCart, adding } = useCartContext();
  const { currency, convert, canConvert } = useCurrencyPreference();
  const [list, setList] = useState<PublicStoreProduct[]>([]);
  useEffect(() => {
    const ctl = new AbortController();
    apiGetPublicStoreProducts(store.storeId, { limit: 8, sort: 'best_selling' }, ctl.signal)
      .then(r => setList(((r as { data?: { products?: PublicStoreProduct[] } }).data?.products ?? []) as PublicStoreProduct[]))
      .catch(() => { /* suggestions are optional */ });
    return () => ctl.abort();
  }, [store.storeId]);
  const picks = list.filter(p => !!p.variantId && p.inStock !== false && p.type !== 'digital' && !inCart.includes(p._id)).slice(0, 2);
  if (picks.length === 0) return null;
  const base = String(store.baseCurrency ?? currency);
  return (
    <div className="p-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
      <p className="m-0 mb-3 text-xs font-semibold uppercase" style={{ color: t.colors.inkMuted, letterSpacing: '.04em' }}>{ts('cart.youMayLike', 'You may also like')}</p>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {picks.map(p => (
          <li key={p._id} className="flex items-center gap-3">
            <Link to={`/product/${p._id}`} className="grid size-12 shrink-0 place-items-center overflow-hidden" style={{ background: t.colors.bgAlt }}>
              {p.images?.[0] ? <img {...imgProps(p.images[0], [96, 160], '48px')} alt="" className="size-full object-contain" /> : <ImageOff size={16} aria-hidden style={{ color: t.colors.inkMuted }} />}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="m-0 line-clamp-1 text-xs font-medium">{p.name}</p>
              {p.defaultVariantPrice != null && <p className="m-0 text-xs font-semibold">{displayMoney({ currency, convert, canConvert }, p.defaultVariantPrice, base, { productId: p._id, variantId: p.variantId })}</p>}
            </div>
            <FreshcartButton variant="outline" small loading={adding === p.variantId} onClick={async () => { if (p.variantId && await addToCart(p._id, p.variantId, 'physical', 1)) onAdded(); }}>{ts('pg.add', 'Add')}</FreshcartButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Free-delivery progress from the store's own shipping zones (the smallest active free-shipping threshold);
 *  shows nothing when the store has no threshold or a line's currency can't be converted, so it never invents a number. */
function MiniCartFreeShipping({ lines }: { lines: MoneyLine[] }) {
  const { store } = useStorefront();
  const { currency, convert, canConvert } = useCurrencyPreference();
  const [threshold, setThreshold] = useState<number | null>(null);
  useEffect(() => {
    let off = false;
    apiGetShippingZones(store.storeId, currency)
      .then(r => {
        if (off) return;
        const zones = (r.data ?? []).filter(z => z.zoneType === 'shipping' && z.status === 'active' && !z.isDelete);
        const ths = zones.map(z => z.freeShippingThreshold).filter((v): v is number => v != null && v > 0);
        setThreshold(ths.length ? Math.min(...ths) : null);
      })
      .catch(() => { if (!off) setThreshold(null); });
    return () => { off = true; };
  }, [store.storeId, currency]);
  if (!threshold || lines.length === 0) return null;
  if (!lines.every(l => canConvert(l.from, currency))) return null;
  const base = String(store.baseCurrency ?? currency);
  const target = convert(threshold, base);
  const value = (l: MoneyLine) => (l.unit != null && l.qty != null ? convert(l.unit, l.from) * l.qty : convert(l.amount, l.from));
  const subtotal = lines.reduce((s, l) => s + value(l), 0);
  const remaining = target - subtotal;
  const pct = target > 0 ? Math.min(Math.max((subtotal / target) * 100, 0), 100) : 100;
  const unlocked = remaining <= 0;
  return (
    <div className="px-6 pb-3" role="status" aria-live="polite">
      <p className="m-0 mb-2 flex items-center gap-2 text-xs font-medium" style={{ color: unlocked ? t.colors.accent : '#1F2937' }}>
        <Truck size={16} aria-hidden className="shrink-0" />
        <span>{unlocked
          ? ts('cart.freeShippingUnlocked', "You've unlocked free shipping!")
          : ts('cart.freeShippingAway', 'You are {{amount}} away from free shipping', { amount: moneyText(remaining, currency) })}</span>
      </p>
      <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: t.colors.bgAlt }} aria-hidden>
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: t.colors.accent }} />
      </div>
    </div>
  );
}

function MiniCart({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  const navigate = useNavigate();
  const { store } = useStorefront();
  const { cart, loading, removeItem, error } = useCartContext();
  const { currency, convert, canConvert } = useCurrencyPreference();
  const [busy, setBusy] = useState<string | null>(null);
  const items = cart?.items ?? [];
  const base = String(store.baseCurrency ?? currency);
  const conv = { currency, convert, canConvert };
  const unit = (i: (typeof items)[number]) => i.unitPrice ?? i.price ?? 0;
  const lines: MoneyLine[] = items.map(i => ({ amount: unit(i) * i.quantity, from: i.currency ?? base, unit: unit(i), qty: i.quantity, ref: { productId: i.productId, variantId: i.productVariantId } }));
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const go = (to: string) => { onClose(); navigate(to); };
  const remove = async (productId: string, variantId: string) => {
    setBusy(variantId);
    try { await removeItem(productId, variantId); } finally { setBusy(null); }
  };

  return (
    <div className="fixed inset-0 z-[200]">
      <button type="button" aria-label={ts('cart.close', 'Close cart')} onClick={onClose} className="absolute inset-0 border-0" style={{ background: 'rgba(0,0,0,.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={ts('cart.myCart', 'My cart')} className="fc-drawer absolute inset-y-0 end-0 z-[2] flex w-[min(100vw,420px)] flex-col rounded-s-[20px]"
        style={{ background: '#fff', color: '#1F2937', fontFamily: t.fonts.body, boxShadow: '-12px 0 40px -16px rgba(0,0,0,.3)' }}>
        <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-6">
          <div>
            <h2 className="m-0 text-[18px] font-semibold">{ts('cart.myCart', 'My cart')}</h2>
            {count > 0 && <p className="m-0 mt-0.5 text-xs" style={{ color: '#6B7280' }}>{count === 1 ? ts('cart.itemInCart', '1 item in cart') : ts('cart.itemsInCart', '{{count}} items in cart', { count })}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={ts('cart.close', 'Close cart')} className="grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent transition hover:bg-[#f1efed]" style={{ color: '#1F2937' }}><X size={20} strokeWidth={1.4} /></button>
        </div>
        {items.length > 0 && <div className="px-6 pb-3"><FreshcartButton variant="outline" block onClick={() => go('/cart')}>{ts('cart.viewEdit', 'View or edit your cart')}</FreshcartButton></div>}
        {items.length > 0 && <MiniCartFreeShipping lines={lines} />}
        {error && <p role="alert" className="m-0 px-4 pb-2 text-xs" style={{ color: t.colors.danger }}>{error}</p>}
        <ul className="m-0 flex-1 list-none overflow-y-auto p-0" style={{ borderTop: items.length ? `1px solid ${t.colors.border}` : 'none' }}>
          {loading && !cart && <li className="p-4 text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.loading', 'Loading')}</li>}
          {!loading && items.length === 0 && (
            <li className="flex flex-col items-start gap-5 px-6 py-4">
              <span className="text-[15px]" style={{ color: '#1F2937' }}>{ts('cart.cartEmpty', 'Your cart is empty')}</span>
              <button type="button" onClick={() => go('/search')} className="fcs-pill cursor-pointer">{ts('ld.exploreProducts', 'Explore products')}</button>
            </li>
          )}
          {items.map(i => {
            const img = i.image?.[0] ?? i.images?.[0];
            return (
              <li key={`${i.productId}:${i.productVariantId}`} className="flex items-center gap-3 p-4" style={{ borderBottom: `1px solid ${t.colors.border}` }}>
                <span className="text-sm">{i.quantity}×</span>
                <Link to={`/product/${i.productId}`} onClick={onClose} className="grid size-14 shrink-0 place-items-center overflow-hidden" style={{ background: t.colors.bgAlt }}>
                  {img ? <img {...imgProps(img, [96, 160], '56px')} alt={i.name} className="size-full object-contain" /> : <ImageOff size={18} aria-hidden style={{ color: t.colors.inkMuted }} />}
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="m-0 line-clamp-2 text-xs font-medium leading-snug">{i.name}</p>
                  <p className="m-0 mt-1 text-xs font-semibold">{displayMoney(conv, unit(i) * i.quantity, i.currency ?? base, { productId: i.productId, variantId: i.productVariantId })}</p>
                  {i.isBundle && <p className="m-0 text-[11px]" style={{ color: t.colors.inkMuted }}>{ts('product.bundleBadge', 'Bundle')}</p>}
                  {cartLineNotes(i).preorder &&<p role="status" className="m-0 text-[11px]" style={{ color: t.colors.inkMuted }}>{cartLineNotes(i).preorder}</p>}
                  {(i.unavailable || i.b2bError) && <p role="alert" className="m-0 text-[11px]" style={{ color: t.colors.danger }}>{i.b2bError ?? ts('cart.itemUnavailableShort', 'No longer available')}</p>}
                </div>
                <button type="button" onClick={() => remove(i.productId, i.productVariantId)} disabled={busy === i.productVariantId} aria-label={ts('cart.removeItem', 'Remove {{name}}', { name: i.name })} className="lb-icon-btn disabled:opacity-40"><X size={14} aria-hidden /></button>
              </li>
            );
          })}
        </ul>
        {t.cartUpsell && items.length > 0 && <MiniCartUpsell inCart={items.map(i => i.productId)} onAdded={() => undefined} />}
        {items.length > 0 && <div className="flex flex-col gap-3 p-6" style={{ borderTop: `1px solid ${t.colors.border}` }}>
          <p className="m-0 text-center text-sm"><span style={{ color: t.colors.inkMuted }}>{ts('cart.subtotal', 'Subtotal')}: </span><b className="text-lg">{displayMoneySum(conv, lines)}</b></p>
          <FreshcartButton block disabled={items.length === 0 || items.some(i => i.unavailable)} onClick={() => go('/checkout')}>{ts('cart.goToCheckout', 'Go to checkout')}</FreshcartButton>
        </div>}
      </div>
    </div>
  );
}
