import { useStorefront } from '@/features/storefront/StorefrontContext';

export type CheckoutFieldKey = 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode' | 'orderNote' | 'discountBox';
export type CheckoutFieldMode = 'required' | 'optional' | 'hidden';
export type CheckoutFormConfig = Partial<Record<CheckoutFieldKey, CheckoutFieldMode>> | null | undefined;

/** What a store gets when the seller never changed anything (the form as it always was). */
export const CHECKOUT_FIELD_DEFAULTS: Record<CheckoutFieldKey, CheckoutFieldMode> = {
  phone: 'required', addressLine2: 'optional', city: 'required', state: 'required', zipCode: 'required', orderNote: 'optional', discountBox: 'optional',
};

export function fieldMode(cfg: CheckoutFormConfig, key: CheckoutFieldKey): CheckoutFieldMode {
  const v = cfg?.[key];
  return v === 'required' || v === 'optional' || v === 'hidden' ? v : CHECKOUT_FIELD_DEFAULTS[key];
}

/** Seller-controlled address fields (Settings -> Checkout). Themes only draw what `show()` allows. */
export function useCheckoutForm() {
  const { store } = useStorefront();
  const cfg = (store as { checkoutForm?: CheckoutFormConfig } | null | undefined)?.checkoutForm;
  return {
    cfg,
    show: (key: CheckoutFieldKey) => fieldMode(cfg, key) !== 'hidden',
    required: (key: CheckoutFieldKey) => fieldMode(cfg, key) === 'required',
  };
}
