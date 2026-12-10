import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useEditorDraft } from '../editorPreview';

export type CheckoutFieldKey = 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode' | 'orderNote' | 'discountBox' | 'marketingBox' | 'registerPhone' | 'registerAddress';
export type CheckoutFieldMode = 'required' | 'optional' | 'hidden';
export type CheckoutFormConfig = Partial<Record<string, CheckoutFieldMode>> | null | undefined;
export type AddressLabelKey = 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode';

/** A seller-defined extra checkout question. */
export interface CheckoutCustomField { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }

/** What a store gets when the seller never changed anything (the form as it always was). */
export const CHECKOUT_FIELD_DEFAULTS: Record<CheckoutFieldKey, CheckoutFieldMode> = {
  phone: 'required', addressLine2: 'optional', city: 'required', state: 'required', zipCode: 'required',
  orderNote: 'optional', discountBox: 'optional', marketingBox: 'optional', registerPhone: 'required', registerAddress: 'required',
};

// Countries without a state/province or postal code in everyday addresses: the field is optional there unless the seller chose otherwise.
const NO_STATE = ['PK', 'AE', 'QA', 'KW', 'BH', 'OM', 'SG', 'HK', 'LB', 'JO', 'Pakistan', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Singapore', 'Hong Kong', 'Lebanon', 'Jordan'];
const NO_POSTAL = ['PK', 'AE', 'QA', 'HK', 'Pakistan', 'United Arab Emirates', 'Qatar', 'Hong Kong'];

export function fieldMode(cfg: CheckoutFormConfig, key: CheckoutFieldKey, country?: string | null): CheckoutFieldMode {
  const v = cfg?.[key];
  if (v === 'required' || v === 'optional' || v === 'hidden') return v;
  const c = (country ?? '').trim();
  if (c && ((key === 'state' && NO_STATE.includes(c)) || (key === 'zipCode' && NO_POSTAL.includes(c)))) return 'optional';
  return CHECKOUT_FIELD_DEFAULTS[key];
}

type StoreCheckout = { checkoutForm?: CheckoutFormConfig; checkoutLabels?: Partial<Record<AddressLabelKey, string>> | null; checkoutFields?: CheckoutCustomField[]; checkoutThankYou?: string; cartSettings?: { freeShippingAbove?: number | null; message?: string } | null };

/** Seller-controlled checkout form (Settings -> Checkout). Themes only draw what `show()` allows. */
export function useCheckoutForm() {
  const { store } = useStorefront();
  const draft = useEditorDraft();
  const s = { ...((store as StoreCheckout | null | undefined) ?? {}), ...(draft ?? {}) } as StoreCheckout;
  const cfg = s.checkoutForm;
  return {
    cfg,
    fields: s.checkoutFields ?? [],
    /** The seller's own message on the order confirmation page. */
    thankYou: (s.checkoutThankYou ?? '').trim(),
    cart: s.cartSettings ?? null,
    show: (key: CheckoutFieldKey, country?: string | null) => fieldMode(cfg, key, country) !== 'hidden',
    required: (key: CheckoutFieldKey, country?: string | null) => fieldMode(cfg, key, country) === 'required',
    /** The seller's own wording for an address field, else the theme's translated text. */
    label: (key: AddressLabelKey, fallback: string) => s.checkoutLabels?.[key]?.trim() || fallback,
  };
}
