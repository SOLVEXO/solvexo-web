import { useRef, useState } from 'react';
import { apiSetBillingAddress, type BillingAddress } from '@/api/services/checkout';
import { ts } from '@/utils/tStatic';

const EMPTY: BillingAddress = { recipientName: '', phoneNumber: '', addressLine1: '', addressLine2: '', city: '', state: '', zipCode: '', country: '' };
const complete = (a: BillingAddress) => !!(a.recipientName.trim() && a.addressLine1.trim() && a.city.trim() && a.country);
const keyOf = (a: BillingAddress | null) => (a ? JSON.stringify(Object.keys(EMPTY).map(k => String(a[k as keyof BillingAddress] ?? '').trim())) : '');

/**
 * Shopify's "billing address: same as shipping / a different one". `blocker` is the reason payment must wait
 * (null when what is on screen is what the server holds). One per checkout: a new checkout takes the choice over.
 */
export function useBillingAddress(checkout: { _id: string; billingAddress?: BillingAddress | null } | null | undefined) {
  const initial = checkout?.billingAddress ?? null;
  // null = the buyer has not touched it yet: show what the checkout already holds (it can arrive after the first render).
  const [choice, setDifferentState] = useState<boolean | null>(null);
  const [edited, setForm] = useState<BillingAddress | null>(null);
  const different = choice ?? !!initial;
  const form: BillingAddress = edited ?? { ...EMPTY, ...(initial ?? {}) };
  const [saved, setSaved] = useState<{ checkoutId: string | null; key: string }>({ checkoutId: checkout?._id ?? null, key: keyOf(initial) });
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle');
  const busy = useRef(false);

  const checkoutId = checkout?._id ?? null;
  // What the server holds for THIS checkout (a re-created checkout starts with whatever it came with).
  const serverKey = saved.checkoutId === checkoutId ? saved.key : keyOf(initial);
  const wanted = different ? keyOf(form) : '';

  async function send(address: BillingAddress | null) {
    if (!checkoutId || busy.current) return;
    busy.current = true;
    setState('saving');
    try {
      await apiSetBillingAddress(checkoutId, address);
      setSaved({ checkoutId, key: keyOf(address) });
      setState('idle');
    } catch {
      setState('error');
    } finally {
      busy.current = false;
    }
  }

  return {
    different,
    form,
    state,
    saved: different && wanted === serverKey,
    canSave: complete(form),
    set: (field: keyof BillingAddress, value: string) => { setForm(f => ({ ...(f ?? { ...EMPTY, ...(initial ?? {}) }), [field]: value })); setState('idle'); },
    setDifferent: (next: boolean) => {
      setDifferentState(next);
      setState('idle');
      if (!next && serverKey) void send(null);
    },
    save: () => (complete(form) ? send(form) : Promise.resolve()),
    blocker: wanted === serverKey ? null : ts('checkout.saveBillingFirst', 'Save your billing address to continue to payment.'),
  };
}
export type BillingChoice = ReturnType<typeof useBillingAddress>;
