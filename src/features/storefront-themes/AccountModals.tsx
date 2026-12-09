import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';
import { apiAddAddress, apiUpdateAddress, type Address, type AddressPayload } from '@/api/services/address';
import { localizedCountryOptions } from './core/countryOptions';
import { EMPTY_ADDRESS_FORM, addressToForm, validateAddressForm } from './accountUi';

const field = 'w-full border border-bone rounded-lg px-3 py-2 text-[13px] text-charcoal outline-none box-border focus:border-brand-orange bg-white';

/** Add / edit an address. Same fields + validation as the checkout's new-address form. */
export function AddressFormModal({ address, isFirst, onClose, onSaved }: {
  address?: Address; isFirst: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<AddressPayload>(() =>
    address ? addressToForm(address) : { ...EMPTY_ADDRESS_FORM, isDefault: isFirst });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { t: tr } = useTranslation('storefront');
  const set = (patch: Partial<AddressPayload>) => setForm(f => ({ ...f, ...patch }));

  async function submit() {
    const invalid = validateAddressForm(form);
    if (invalid) { setError(invalid); return; }
    setSaving(true);
    setError('');
    try {
      if (address) await apiUpdateAddress(address._id, form);
      else await apiAddAddress(form);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('checkout.err.address', "Failed to save address."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={address ? tr('addresses.editTitle', "Edit address") : tr('checkout.addAddress', "Add a new address")}
      onClose={onClose}
      width={520}
      footer={
        <>
          <Button variant="outline" onClick={onClose} fullWidth>{tr('common.cancel', "Cancel")}</Button>
          <Button onClick={submit} loading={saving} fullWidth>{address ? tr('addresses.update', "Update address") : tr('addresses.addBtn', "Add address")}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input className={field} aria-label={tr('checkout.recipientName', tr('checkout.recipientName', "Recipient name"))} placeholder={tr('checkout.recipientName', tr('checkout.recipientName', "Recipient name"))} value={form.recipientName} onChange={e => set({ recipientName: e.target.value })} />
          <input className={field} aria-label={tr('checkout.phoneNumber', tr('checkout.phoneNumber', "Phone number"))} placeholder={tr('checkout.phoneNumber', tr('checkout.phoneNumber', "Phone number"))} value={form.phoneNumber} onChange={e => set({ phoneNumber: e.target.value })} />
        </div>
        <input className={field} aria-label={tr('checkout.addressLine1', tr('checkout.addressLine1', "Address line 1"))} placeholder={tr('checkout.addressLine1', tr('checkout.addressLine1', "Address line 1"))} value={form.addressLine1} onChange={e => set({ addressLine1: e.target.value })} />
        <input className={field} aria-label={tr('addresses.line2Aria', tr('addresses.line2Aria', "Address line 2"))} placeholder={tr('checkout.addressLine2', tr('checkout.addressLine2', "Address line 2 (optional)"))} value={form.addressLine2 ?? ''} onChange={e => set({ addressLine2: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input className={field} aria-label={tr('checkout.city', tr('checkout.city', "City"))} placeholder={tr('checkout.city', tr('checkout.city', "City"))} value={form.city} onChange={e => set({ city: e.target.value })} />
          <input className={field} aria-label={tr('addresses.stateAria', tr('addresses.stateAria', "State or province"))} placeholder={tr('checkout.state', tr('checkout.state', "State/Province"))} value={form.state} onChange={e => set({ state: e.target.value })} />
          <input className={field} aria-label={tr('checkout.zip', tr('checkout.zip', "Zip code"))} placeholder={tr('checkout.zip', tr('checkout.zip', "Zip code"))} value={form.zipCode} onChange={e => set({ zipCode: e.target.value })} />
        </div>
        <select className={field} aria-label={tr('addresses.country', tr('addresses.country', "Country"))} value={form.country ?? ''} onChange={e => set({ country: e.target.value })}>
          <option value="" disabled>{tr('checkout.selectCountry', "Select country")}</option>
          {localizedCountryOptions().map(c => <option key={c.code} value={c.name}>{c.label}</option>)}
        </select>
        {!address?.isDefault && (
          <label className="flex items-center gap-2 text-[12px] text-slate cursor-pointer">
            <input type="checkbox" checked={!!form.isDefault} onChange={e => set({ isDefault: e.target.checked })} />
            {tr('addresses.setDefaultAddr', "Set as default address")}
          </label>
        )}
        {error && <p role="alert" className="text-[12px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}

/** Generic confirm dialog that runs an async action and shows its error in place. */
export function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }: {
  title: string; message: string; confirmLabel: string; onConfirm: () => Promise<void>; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { t: tr } = useTranslation('storefront');
  async function run() {
    setBusy(true);
    setError('');
    try { await onConfirm(); } catch (err) {
      setError(err instanceof Error ? err.message : tr('common.somethingWrong', "Something went wrong."));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} fullWidth>{tr('common.cancel', "Cancel")}</Button>
          <Button onClick={run} loading={busy} fullWidth>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-[13px] text-charcoal">{message}</p>
      {error && <p role="alert" className="text-[12px] text-error mt-3">{error}</p>}
    </Modal>
  );
}
