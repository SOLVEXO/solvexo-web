import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { apiSetCheckoutTip, type Checkout } from '@/api/services/checkout';
import { useStorefrontOptional } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';

export type TipIntent = { percent: number } | { amount: number };

const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Shopify tipping. The buyer's choice is kept here and sent to whatever checkout is current, so it survives the checkout
 * being re-created and a percentage follows the items total. `blocker` holds payment back while the total is updating.
 */
export function useTip(checkout: Checkout | null | undefined, setCheckout: Dispatch<SetStateAction<Checkout | null>>) {
  const settings = useStorefrontOptional()?.store?.tipping;
  const [picked, setPicked] = useState<TipIntent | null>(null);
  const [failed, setFailed] = useState('');
  const sending = useRef('');

  const subtotal = checkout?.subtotal ?? 0;
  const saved = checkout?.tipAmount ?? 0;
  // Untouched: whatever a reused checkout already holds.
  const intent: TipIntent = picked ?? (checkout?.tipPercent ? { percent: checkout.tipPercent } : { amount: saved });
  const amountOf = (i: TipIntent) => ('percent' in i ? round((subtotal * i.percent) / 100) : i.amount);
  const wanted = amountOf(intent);
  const id = checkout?._id;
  const stale = !!id && picked !== null && Math.abs(wanted - saved) > 0.001;
  const key = `${id}|${wanted}`;

  useEffect(() => {
    if (!stale || !id || !picked || sending.current === key) return;
    sending.current = key;
    apiSetCheckoutTip(id, picked)
      .then(res => {
        setFailed('');
        setCheckout(c => (c && c._id === id ? { ...c, ...res.data } : c));
      })
      .catch(() => setFailed(key))
      .finally(() => { sending.current = ''; });
  }, [stale, key, id, picked, setCheckout]);

  return {
    show: !!settings?.enabled && !!checkout,
    presets: (settings?.presets ?? []).map(percent => ({ percent, amount: amountOf({ percent }) })),
    intent,
    amount: saved,
    error: failed === key && stale ? ts('checkout.tipError', 'Could not add the tip.') : '',
    choose: (next: TipIntent) => { setFailed(''); setPicked(next); },
    blocker: stale && failed !== key ? ts('checkout.tipSaving', 'Updating your total…') : null,
    /** The largest own amount the store accepts. */
    max: subtotal,
  };
}
export type TipChoice = ReturnType<typeof useTip>;
