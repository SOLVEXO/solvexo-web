import { ts } from '@/utils/tStatic';
import { freshcartTheme as t } from '../../theme.config';
import { localizedCountryOptions } from '../../../core/countryOptions';
import type { BillingChoice } from '../../../core/checkout/useBillingAddress';
import { Field, PillButton, SelectInput, TextInput } from '../../ui/freshcartForm';

/** "Billing address": same as the delivery address (default) or a different one. */
export function BillingAddressField({ billing, sameLabel }: { billing: BillingChoice; sameLabel: boolean }) {
  const { form, set, different } = billing;
  const choice = (value: boolean, label: string) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="radio" name="billing-address" checked={different === value} onChange={() => billing.setDifferent(value)} style={{ accentColor: t.colors.accent }} />
      {label}
    </label>
  );
  return (
    <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
      <legend className="mb-2 p-0 text-base font-medium">{ts('checkout.billingAddress', 'Billing address')}</legend>
      {choice(false, sameLabel ? ts('checkout.billingSame', 'Same as delivery address') : ts('checkout.billingNone', 'No billing address'))}
      {choice(true, ts('checkout.billingDifferent', 'Use a different billing address'))}
      {different && (
        <div className="flex flex-col gap-3">
          <Field label={ts('checkout.fullName', 'Full name')} required>{p => <TextInput {...p} autoComplete="billing name" value={form.recipientName} onChange={e => set('recipientName', e.target.value)} />}</Field>
          <Field label={ts('addresses.country', 'Country')} required>
            {p => (
              <SelectInput {...p} autoComplete="billing country-name" value={form.country} onChange={e => set('country', e.target.value)}>
                <option value="" disabled>{ts('checkout.selectCountryPrompt', 'Select a country')}</option>
                {localizedCountryOptions().map(c => <option key={c.code} value={c.name}>{c.label}</option>)}
              </SelectInput>
            )}
          </Field>
          <Field label={ts('checkout.address', 'Address')} required>{p => <TextInput {...p} autoComplete="billing address-line1" value={form.addressLine1} onChange={e => set('addressLine1', e.target.value)} />}</Field>
          <Field label={ts('checkout.apartment', 'Apartment, suite, etc. (optional)')}>{p => <TextInput {...p} autoComplete="billing address-line2" value={form.addressLine2 ?? ''} onChange={e => set('addressLine2', e.target.value)} />}</Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={ts('checkout.city', 'City')} required>{p => <TextInput {...p} autoComplete="billing address-level2" value={form.city} onChange={e => set('city', e.target.value)} />}</Field>
            <Field label={ts('pg.state_province', 'State / province')}>{p => <TextInput {...p} autoComplete="billing address-level1" value={form.state} onChange={e => set('state', e.target.value)} />}</Field>
            <Field label={ts('checkout.postalCode', 'Postal code')}>{p => <TextInput {...p} autoComplete="billing postal-code" value={form.zipCode} onChange={e => set('zipCode', e.target.value)} />}</Field>
          </div>
          <Field label={ts('checkout.phone', 'Phone')}>{p => <TextInput {...p} type="tel" inputMode="tel" autoComplete="billing tel" value={form.phoneNumber} onChange={e => set('phoneNumber', e.target.value)} />}</Field>
          <div className="flex flex-wrap items-center gap-3">
            <PillButton variant="outline" loading={billing.state === 'saving'} disabled={!billing.canSave || billing.saved} onClick={() => void billing.save()}>{ts('checkout.saveBilling', 'Save billing address')}</PillButton>
            <span role="status" className="text-xs" style={{ color: billing.state === 'error' ? t.colors.danger : t.colors.inkMuted }}>
              {billing.state === 'error' ? ts('checkout.billingError', 'Could not save the billing address.') : billing.saved ? ts('checkout.billingSaved', 'Billing address saved') : ''}
            </span>
          </div>
        </div>
      )}
    </fieldset>
  );
}
