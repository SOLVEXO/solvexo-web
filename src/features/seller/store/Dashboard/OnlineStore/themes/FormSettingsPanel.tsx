import { useEffect, useState } from 'react';
import { setEditorDraft } from '@/features/storefront-themes/core/editorPreview';
import { Link } from 'react-router-dom';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { apiUpdateStore } from '@/api/services/store';
import { Input } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';
import { CheckoutFormSection, type CheckoutFieldDef, type CheckoutFormValue, type CheckoutLabels } from '../../Manage/CheckoutFormSection';

export const FORM_SETTING_SCOPES = ['checkout', 'register', 'cart', 'login'];
/** Every page that shows a real-looking preview of its form/list in the editor. */
export const PREVIEW_PAGE_SCOPES = [...FORM_SETTING_SCOPES, 'forgotPassword', 'resetPassword', 'verifyOtp', 'account', 'orders', 'orderDetail', 'addresses', 'wishlist'];

/** Form settings of the page being customized (checkout, cart, sign-up, sign-in): the same switches as Settings, right next to the preview. */
export function FormSettingsPanel({ scope }: { scope: string }) {
  const { store, storeId, refetch } = useStoreWorkspace();
  const [form, setForm] = useState<CheckoutFormValue>({});
  const [labels, setLabels] = useState<CheckoutLabels>({});
  const [fields, setFields] = useState<CheckoutFieldDef[]>([]);
  const [thankYou, setThankYou] = useState('');
  const [freeShip, setFreeShip] = useState('');
  const [cartMsg, setCartMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!store) return;
    setForm(store.checkoutForm ?? {});
    setLabels(store.checkoutLabels ?? {});
    setFields(store.checkoutFields ?? []);
    setThankYou(store.checkoutThankYou ?? '');
    setFreeShip(store.cartSettings?.freeShippingAbove ? String(store.cartSettings.freeShippingAbove) : '');
    setCartMsg(store.cartSettings?.message ?? '');
    setLoaded(true);
  }, [store]);

  // Every change reaches the preview at once, before anything is saved.
  useEffect(() => {
    if (!loaded) return;
    setEditorDraft({ checkoutForm: form, checkoutLabels: labels, checkoutFields: fields, checkoutThankYou: thankYou, cartSettings: { freeShippingAbove: Number(freeShip) > 0 ? Number(freeShip) : null, message: cartMsg } });
  }, [loaded, form, labels, fields, thankYou, freeShip, cartMsg]);
  useEffect(() => () => setEditorDraft(null), []);

  const save = async () => {
    if (!storeId || saving) return;
    setSaving(true); setMsg(null);
    try {
      if (scope === 'cart') {
        const n = Number(freeShip);
        await apiUpdateStore({ storeId, cartSettings: { freeShippingAbove: n > 0 ? n : null, message: cartMsg } });
      } else {
        await apiUpdateStore({ storeId, checkoutForm: form, checkoutLabels: labels, checkoutFields: fields, checkoutThankYou: thankYou });
      }
      refetch();
      setMsg({ ok: true, text: 'Saved.' });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally { setSaving(false); }
  };

  const title = scope === 'cart' ? 'Cart settings' : scope === 'register' ? 'Sign-up form settings' : scope === 'login' ? 'Sign-in settings' : 'Checkout form settings';
  return (
    <details className="rounded-xl border border-bone bg-white" open>
      <summary className="cursor-pointer select-none px-4 py-3 text-[13px] font-semibold text-charcoal">{title}</summary>
      <div className="flex flex-col gap-4 border-t border-fog px-4 py-4">
        {scope === 'checkout' && (
          <>
            <CheckoutFormSection compact value={form} onChange={setForm} labels={labels} onLabels={setLabels} fields={fields} onFields={setFields} thankYou={thankYou} onThankYou={setThankYou} />
            <Link to={`/store/${storeId}/settings/checkout`} className="text-[13px] font-medium underline">Checkout logo, colour and footer links</Link>
          </>
        )}
        {scope === 'register' && (
          <CheckoutFormSection compact only={['registerPhone', 'registerAddress']} extras={false} value={form} onChange={setForm} labels={labels} onLabels={setLabels} fields={fields} onFields={setFields} thankYou={thankYou} onThankYou={setThankYou} />
        )}
        {scope === 'cart' && (
          <div className="flex flex-col gap-3 text-[13px]">
            <Input label="Free shipping progress bar: free above (store currency, empty = off)" inputMode="decimal" value={freeShip} onChange={e => setFreeShip(e.target.value.replace(/[^\d.]/g, ''))} placeholder="e.g. 5000" />
            <Input label="Short message under the cart total" maxLength={120} value={cartMsg} onChange={e => setCartMsg(e.target.value)} placeholder="Cash on delivery available all over Pakistan" />
            <p className="m-0 text-slate">Cart note and discount code are asked at checkout: switch them in the Checkout page settings.</p>
          </div>
        )}
        {scope === 'login' && (
          <p className="m-0 text-[13px] text-slate">
            Google and Facebook sign-in buttons are managed in <Link to={`/store/${storeId}/settings/customer-accounts/authentication`} className="font-medium underline">Customer accounts, Authentication</Link>.
            Name, email and password are always needed to sign in.
          </p>
        )}
        {(scope === 'checkout' || scope === 'register' || scope === 'cart') && (
          <div className="flex items-center gap-3">
            <Button variant="dark" size="sm" loading={saving} onClick={save}>Save</Button>
            {msg && <span role="status" className={`text-[12px] ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>{msg.text}</span>}
          </div>
        )}
      </div>
    </details>
  );
}
