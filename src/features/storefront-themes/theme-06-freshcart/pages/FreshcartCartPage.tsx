import { CartOfferNote } from '../../core/product/quantityOffers';
import { CartExtras } from '../../core/cart/CartExtras';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { displayMoney, displayMoneySum, type MoneyLine } from '../../core/money';
import { cartAutoDiscount } from '../../core/cartDiscount';
import { cartLineRules, cartQtyHint, stepQty } from '../../sellingRules';
import { FreshcartSkeleton } from '../ui/freshcartUi';

export function FreshcartCartPage() {
  const { store } = useStorefront();
  const navigate = useNavigate();
  const { cart, loading, error, adding, setQty, removeItem, clearCart } = useCartContext();
  const { currency, convert, canConvert } = useCurrencyPreference();

  const items = cart?.items ?? [];
  const hasUnavailable = items.some(i => i.unavailable);
  const base = String(store.baseCurrency ?? currency);
  const conv = { currency, convert, canConvert };
  const unit = (i: (typeof items)[number]) => i.unitPrice ?? i.price ?? 0;
  const lineOf = (i: (typeof items)[number]): MoneyLine => ({
    amount: unit(i) * i.quantity,
    from: i.currency ?? base,
    unit: unit(i),
    qty: i.quantity,
    ref: { productId: i.productId, variantId: i.productVariantId },
  });
  const subtotal = displayMoneySum(conv, items.map(lineOf));
  const disc = cartAutoDiscount(cart, conv, base);
  const totalText = disc ? displayMoneySum(conv, [...items.map(lineOf), disc.line]) : subtotal;

  return (
    <div className="py-4">
      <h2 className="py-5 text-2xl font-bold text-green-600">{ts('cart.shopNow', 'Shop Now')}</h2>

      {error && <div role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {loading && !cart ? (
        <FreshcartSkeleton h={200} rows={4} />
      ) : (
        <div className="flex min-h-screen flex-col justify-between">
          <div className="relative flex-grow overflow-x-auto shadow-md sm:rounded-lg" role="region" aria-label={ts('nav.cart', 'Cart')} tabIndex={0}>
            <div className="flex items-center justify-between">
              <h3 className="mb-3 text-center text-lg font-bold text-gray-600 md:text-2xl">
                {ts('cart.includes', 'Your cart includes')}{' '}
                <span className="text-green-600">{ts('cart.nItems', '{{n}} different items', { n: items.length })}</span>
              </h3>
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => clearCart()}
                className="mb-2 rounded-xl bg-green-600 px-4 py-2 text-white disabled:bg-green-300 disabled:text-gray-400"
              >
                {ts('cart.clear', 'clear')} <Trash2 className="inline-block" size={14} aria-hidden />
              </button>
            </div>

            <table className="min-h-[200px] w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 text-xs uppercase text-gray-700">
                <tr>
                  <th scope="col" className="px-16 py-3"><span className="sr-only">{ts('cart.image', 'Image')}</span></th>
                  <th scope="col" className="px-6 py-3">{ts('cart.product', 'Product')}</th>
                  <th scope="col" className="px-6 py-3">{ts('cart.qty', 'Qty')}</th>
                  <th scope="col" className="px-6 py-3">{ts('cart.price', 'Price')}</th>
                  <th scope="col" className="px-6 py-3">{ts('cart.action', 'Action')}</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-600">{ts('cart.currentlyEmpty', 'Your cart is currently empty.')}</td>
                  </tr>
                ) : (
                  items.map(item => {
                    const key = `${item.productId}:${item.productVariantId}`;
                    const img = item.image?.[0] ?? item.images?.[0];
                    const rules = cartLineRules(item);
                    const hint = cartQtyHint(item);
                    const prev = stepQty(item.quantity, -1, rules);
                    const next = stepQty(item.quantity, 1, rules);
                    const busy = adding === item.productVariantId;
                    return (
                      <tr key={key} className="border-b bg-white hover:bg-gray-50">
                        <td className="p-4">
                          <Link to={`/product/${item.productId}`} className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-stone-100 bg-gray-50 p-1 md:h-32 md:w-32">
                            {img ? <img src={img} alt={item.name} className="h-full w-full object-contain" /> : <ShoppingBag size={20} className="text-stone-300" aria-hidden />}
                          </Link>
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-900">
                          <Link to={`/product/${item.productId}`} className="no-underline hover:underline">{item.name}</Link>
                          <CartOfferNote item={item} />
                          {item.options && item.options.length > 0 && (
                            <p className="mt-0.5 text-xs font-normal text-gray-600">{item.options.map(o => `${o.name}: ${o.value}`).join(' · ')}</p>
                          )}
                          {hint && <p className="mt-1 text-[11px] font-normal text-stone-400">{hint}</p>}
                          {item.unavailable && <p role="alert" className="mt-1 text-xs font-medium text-red-600">{ts('cart.itemUnavailable', 'No longer available')}</p>}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <button type="button" disabled={busy || prev == null} aria-label={ts('cart.decrease', 'Decrease quantity')} onClick={() => prev != null && setQty(item.productId, item.productVariantId, prev)} className="me-3 inline-flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 bg-white p-1 text-sm font-medium text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                              <Minus size={12} aria-hidden />
                            </button>
                            <div aria-live="polite">{item.quantity}</div>
                            <button type="button" disabled={busy || next == null} aria-label={ts('cart.increase', 'Increase quantity')} onClick={() => next != null && setQty(item.productId, item.productVariantId, next)} className="ms-3 inline-flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 bg-white p-1 text-sm font-medium text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                              <Plus size={12} aria-hidden />
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-semibold text-gray-900">{displayMoney(conv, unit(item), item.currency ?? base, { productId: item.productId, variantId: item.productVariantId })}</td>
                        <td className="px-6 py-4">
                          <button type="button" disabled={busy} onClick={() => removeItem(item.productId, item.productVariantId)} className="font-medium text-red-600 hover:underline disabled:opacity-30">
                            {ts('cart.remove', 'Remove')}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="py-5 text-center text-2xl text-gray-600">
              {ts('cart.totalPrice', 'Total Price')}{' '}
              <span className="text-green-600">{totalText}</span>
              {disc && <span className="mt-1 block text-base text-gray-500">{ts('checkout.automaticDiscount', 'Automatic discount')}: -{disc.text}</span>}
            </h3>
            <CartExtras items={items} />
            {hasUnavailable ? (
              <p role="alert" className="max-w-[50%] text-xs font-medium text-red-600">{ts('cart.removeUnavailable', 'Remove the unavailable items to continue.')}</p>
            ) : (
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => navigate('/checkout')}
                className="rounded-xl bg-green-600 px-4 py-2 text-white disabled:bg-green-300 disabled:text-gray-400"
              >
                {ts('cart.checkout', 'CheckOut')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}