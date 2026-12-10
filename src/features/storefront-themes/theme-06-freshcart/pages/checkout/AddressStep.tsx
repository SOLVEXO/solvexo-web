import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { Plus } from 'lucide-react';
import { localizedCountryOptions } from '../../../core/countryOptions';
import type { AddressPayload } from '@/api/services/address';
import { freshcartTheme as t } from '../../theme.config';
import { ErrorState, Field, Notice, PillButton, SelectInput, SkeletonBlock, TextInput } from '../../ui/freshcartForm';
import { RadioRow, StepCard, TextLinkButton } from './CheckoutParts';
import { useCheckoutForm } from '../../../core/checkout/useCheckoutForm';
import { validateAddress, type AddressErrors } from '../../../core/checkout/checkoutMath';
import { EMPTY_ADDRESS, type useAddressBook } from '../../../core/checkout/useAddressBook';

type Book = ReturnType<typeof useAddressBook>;

function AddressForm({ book }: { book: Book }) {
  const [form, setForm] = useState<AddressPayload>(EMPTY_ADDRESS);
  const [errors, setErrors] = useState<AddressErrors>({});
  const cf = useCheckoutForm();
  const set = <K extends keyof AddressPayload>(key: K, value: AddressPayload[K]) => setForm(f => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateAddress(form, cf.cfg);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Move keyboard / screen-reader focus to the first field that needs fixing.
      const formEl = e.currentTarget;
      requestAnimationFrame(() => formEl.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (await book.save({ ...form, addressLine2: form.addressLine2?.trim() ?? '' })) setForm(EMPTY_ADDRESS);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-label={ts('checkout.deliveryAddressAria', 'New delivery address')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={ts('checkout.fullName', 'Full name')} required error={errors.recipientName}>
          {p => <TextInput {...p} autoComplete="name" value={form.recipientName} onChange={e => set('recipientName', e.target.value)} invalid={!!errors.recipientName} />}
        </Field>
        {cf.show('phone') && (
          <Field label={cf.label('phone', ts('checkout.phone', 'Phone'))} required={cf.required('phone')} error={errors.phoneNumber}>
            {p => <TextInput {...p} type="tel" inputMode="tel" autoComplete="tel" value={form.phoneNumber} onChange={e => set('phoneNumber', e.target.value)} invalid={!!errors.phoneNumber} />}
          </Field>
        )}
      </div>
      <Field label={ts('addresses.country', 'Country')} required error={errors.country}>
        {p => (
          <SelectInput {...p} autoComplete="country-name" value={form.country ?? ''} onChange={e => set('country', e.target.value)} invalid={!!errors.country}>
            <option value="" disabled>{ts('checkout.selectCountryPrompt', 'Select a country')}</option>
            {localizedCountryOptions().map(c => <option key={c.code} value={c.name}>{c.label}</option>)}
          </SelectInput>
        )}
      </Field>
      <Field label={ts('checkout.address', 'Address')} required error={errors.addressLine1}>
        {p => <TextInput {...p} autoComplete="address-line1" value={form.addressLine1} onChange={e => set('addressLine1', e.target.value)} invalid={!!errors.addressLine1} />}
      </Field>
      {cf.show('addressLine2') && (
        <Field label={cf.label('addressLine2', ts('checkout.apartment', 'Apartment, suite, etc. (optional)'))}>
          {p => <TextInput {...p} autoComplete="address-line2" value={form.addressLine2 ?? ''} onChange={e => set('addressLine2', e.target.value)} />}
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {cf.show('city') && (
          <Field label={cf.label('city', ts('checkout.city', 'City'))} required={cf.required('city')} error={errors.city}>
            {p => <TextInput {...p} autoComplete="address-level2" value={form.city} onChange={e => set('city', e.target.value)} invalid={!!errors.city} />}
          </Field>
        )}
        {cf.show('state', form.country) && (
          <Field label={cf.label('state', ts('pg.state_province', 'State / province'))} required={cf.required('state', form.country)} error={errors.state}>
            {p => <TextInput {...p} autoComplete="address-level1" value={form.state} onChange={e => set('state', e.target.value)} invalid={!!errors.state} />}
          </Field>
        )}
        {cf.show('zipCode', form.country) && (
          <Field label={cf.label('zipCode', ts('checkout.postalCode', 'Postal code'))} required={cf.required('zipCode', form.country)} error={errors.zipCode}>
            {p => <TextInput {...p} autoComplete="postal-code" value={form.zipCode} onChange={e => set('zipCode', e.target.value)} invalid={!!errors.zipCode} />}
          </Field>
        )}
      </div>
      {book.saveError && <Notice tone="error">{book.saveError}</Notice>}
      <div className="flex flex-wrap items-center gap-4">
        <PillButton type="submit" loading={book.saving}>{ts('checkout.saveAddressBtn', 'Save address')}</PillButton>
        {book.canCancelForm && <TextLinkButton onClick={book.closeForm} disabled={book.saving}>{ts('common.cancel', 'Cancel')}</TextLinkButton>}
      </div>
    </form>
  );
}

interface Props { step: number; book: Book; pickup: boolean }

export function AddressStep({ step, book, pickup }: Props) {
  const done = pickup || (!!book.selected && !book.showForm);
  let body;
  if (pickup) {
    body = <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{ts('checkout.noAddressNeededPickup', 'No delivery address needed - you will collect this order at the pickup location chosen below.')}</p>;
  } else if (book.loading) {
    body = <SkeletonBlock h={72} rows={2} />;
  } else if (book.showForm) {
    body = (
      <div className="flex flex-col gap-4">
        {book.error && <Notice tone="error" action={<TextLinkButton onClick={book.retry}>{ts('cart.retry', 'Retry')}</TextLinkButton>}>{ts('checkout.savedAddressesLoadFailedHint', 'We could not load your saved addresses. You can still add a new one.')}</Notice>}
        <AddressForm book={book} />
      </div>
    );
  } else if (book.error) {
    body = <ErrorState message={ts('checkout.savedAddressesLoadFailed', 'We could not load your saved addresses.')} onRetry={book.retry} />;
  } else {
    body = (
      <div className="flex flex-col gap-3">
        <div role="radiogroup" aria-label={ts('checkout.savedAddresses', 'Saved addresses')} className="flex flex-col gap-3">
          {book.list.map(a => (
            <RadioRow key={a._id} name="delivery-address" checked={book.selected?._id === a._id} onChange={() => book.select(a._id)} label={`${a.recipientName}, ${a.addressLine1}, ${a.city}`}>
              <p className="m-0 text-sm font-medium">{a.recipientName} <span style={{ color: t.colors.inkMuted, fontWeight: 400 }}>- <bdi>{a.phoneNumber}</bdi></span></p>
              <p className="m-0 mt-1 text-sm" style={{ color: t.colors.inkMuted }}>
                <bdi>{a.addressLine1}{a.addressLine2 ? `, ${a.addressLine2}` : ''}, {a.city}, {a.state} {a.zipCode}{a.country ? `, ${a.country}` : ''}</bdi>
              </p>
            </RadioRow>
          ))}
        </div>
        {book.selected && !book.selected.country && (
          <Notice tone="error">{ts('checkout.addressNoCountry', 'This address has no country, so delivery options cannot be matched. Add it again with a country.')}</Notice>
        )}
        <div>
          <button type="button" onClick={book.openForm} className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-sm font-medium" style={{ color: t.colors.ink }}>
            <Plus size={15} aria-hidden /> {ts('addresses.add', 'Add a new address')}
          </button>
        </div>
      </div>
    );
  }
  return <StepCard step={step} title={ts('checkout.deliveryAddressTitle', 'Delivery address')} done={done}>{body}</StepCard>;
}
