import { SettingsCard, SettingsRow } from '@/components/comman/settings';

export type CheckoutFieldKey = 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode' | 'orderNote' | 'discountBox';
export type CheckoutFieldMode = 'required' | 'optional' | 'hidden';
export type CheckoutFormValue = Partial<Record<CheckoutFieldKey, CheckoutFieldMode>>;

export const CHECKOUT_FORM_DEFAULTS: Record<CheckoutFieldKey, CheckoutFieldMode> = {
  phone: 'required', addressLine2: 'optional', city: 'required', state: 'required', zipCode: 'required', orderNote: 'optional', discountBox: 'optional',
};

const ROWS: { key: CheckoutFieldKey; label: string; hint: string; toggle?: boolean }[] = [
  { key: 'phone', label: 'Phone number', hint: 'Needed by most couriers to call the buyer.' },
  { key: 'addressLine2', label: 'Apartment, suite, etc.', hint: 'Second address line.' },
  { key: 'city', label: 'City', hint: 'Hide only if you deliver within one city.' },
  { key: 'state', label: 'State / province', hint: 'Not used in many countries, e.g. Pakistan or UAE.' },
  { key: 'zipCode', label: 'Postal code', hint: 'Not used in many countries, e.g. Pakistan or UAE.' },
  { key: 'orderNote', label: 'Order note box', hint: 'Lets the buyer add a gift message or delivery instructions.', toggle: true },
  { key: 'discountBox', label: 'Discount code / gift card box', hint: 'Hide it if you do not run discounts or gift cards.', toggle: true },
];

/** Shopify "Checkout > Customer information": each address field is Required, Optional or Hidden. */
export function CheckoutFormSection({ value, onChange }: { value: CheckoutFormValue; onChange: (v: CheckoutFormValue) => void }) {
  return (
    <SettingsCard title="Checkout address form" description="Choose which address fields buyers see at checkout. Name, country and street address are always asked.">
      {ROWS.map(r => (
        <SettingsRow key={r.key} label={r.label} description={r.hint}>
          <select
            aria-label={r.label}
            className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
            value={value[r.key] ?? CHECKOUT_FORM_DEFAULTS[r.key]}
            onChange={e => onChange({ ...value, [r.key]: e.target.value as CheckoutFieldMode })}
          >
            {!r.toggle && <option value="required">Required</option>}
            <option value="optional">{r.toggle ? 'Shown' : 'Optional'}</option>
            <option value="hidden">Hidden</option>
          </select>
        </SettingsRow>
      ))}
    </SettingsCard>
  );
}
