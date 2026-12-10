import { useStorefront } from '@/features/storefront/StorefrontContext';
import { moneyText } from '../money';
import { useCheckoutForm } from '../checkout/useCheckoutForm';
import { ts } from '@/utils/tStatic';

interface Line { unitPrice?: number; price?: number; quantity: number; unavailable?: boolean }

/** Seller's cart extras: a free-shipping progress bar and a short message. Colours follow the surrounding text, so it fits every theme. */
export function CartExtras({ items }: { items: Line[] }) {
  const { cart } = useCheckoutForm();
  const { store } = useStorefront();
  if (!cart || items.length === 0) return null;
  const threshold = Number(cart.freeShippingAbove) || 0;
  const message = (cart.message ?? '').trim();
  if (!threshold && !message) return null;
  const currency = String(store.baseCurrency ?? 'USD');
  const subtotal = items.reduce((sum, i) => sum + (i.unitPrice ?? i.price ?? 0) * i.quantity, 0);
  const left = Math.max(0, threshold - subtotal);
  const pct = threshold ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 0;
  return (
    <div className="mb-4 flex flex-col gap-3 text-sm">
      {threshold > 0 && (
        <div role="status">
          <p className="m-0 mb-2 font-medium">
            {left > 0
              ? ts('cart.freeShippingLeft', 'Add {{amount}} more for free shipping', { amount: moneyText(left, currency) })
              : ts('cart.freeShippingDone', 'You have free shipping!')}
          </p>
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'color-mix(in srgb, currentColor 14%, transparent)' }}>
            <div className="h-full rounded-full" style={{ width: pct + '%', background: 'currentColor', transition: 'width .3s' }} />
          </div>
        </div>
      )}
      {message && <p className="m-0 whitespace-pre-line opacity-80">{message}</p>}
    </div>
  );
}
