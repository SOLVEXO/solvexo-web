import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, MapPin, Package, Plus } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useGetProfile } from '@/hooks/auth/useGetProfile';
import { useEditProfile } from '@/hooks/auth/useEditProfile';
import { useChangePassword } from '@/hooks/auth/useChangePassword';
import { useRequireRealAccount } from '@/hooks/auth/useRequireRealAccount';
import type { ProfileData } from '@/api/services/auth';
import { apiDeleteAddress, apiSetDefaultAddress, apiAddAddress, apiUpdateAddress, type Address, type AddressPayload } from '@/api/services/address';
import { apiGetMyOrders, type OrderSummary } from '@/api/services/orders';
import { useCheckoutForm } from '../../core/checkout/useCheckoutForm';
import { addressLines, addressToForm, EMPTY_ADDRESS_FORM, validateAddressForm } from '../../accountUi';
import { useMyAddresses } from '../../useAccountLists';
import { deriveFulfillmentBadge, formatOrderDate } from '../../orderUi';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useLoad } from '../../core/pageHooks';
import { useConfirmAction } from '../../core/account/useConfirmAction';
import { localizedCountryOptions } from '../../core/countryOptions';
import { nativeMoney } from '../../core/money/nativeMoney';
import { EmptyState, ErrorState, Field, Notice, PillButton, SelectInput, SkeletonBlock, TextInput } from '../ui/freshcartForm';
import { FreshcartPasswordInput } from '../ui/freshcartAuth';
import { FreshcartDialog, FreshcartConfirmDialog } from '../ui/freshcartDialog';
import { RequireAccount, FreshcartAccountLayout, FreshcartOrderChip, FreshcartPager, FreshcartSection } from '../ui/freshcartAccount';
import { WithPageSections } from '../ui/freshcartPageSections';
import { freshcartTheme as t } from '../theme.config';

const linkBtn = 'cursor-pointer border-0 bg-transparent p-0 text-sm font-medium underline disabled:opacity-40';

function ProfileForm({ profile, onDone }: { profile: ProfileData; onDone: () => void }) {
  const { execute, loading, error, success } = useEditProfile();
  const [name, setName] = useState(profile.name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  return (
    <form onSubmit={e => { e.preventDefault(); void execute({ name: name.trim(), phone: phone.trim(), address: address.trim() }); }} className="grid gap-4 sm:grid-cols-2">
      <Field label={ts('checkout.fullName', 'Full name')}>{p => <TextInput {...p} autoComplete="name" value={name} onChange={e => setName(e.target.value)} />}</Field>
      <Field label={ts('auth.email', 'Email')}>{p => <TextInput {...p} type="email" dir="ltr" value={profile.email ?? ''} readOnly disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />}</Field>
      <Field label={ts('checkout.phoneNumber', 'Phone number')}>{p => <TextInput {...p} type="tel" dir="ltr" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />}</Field>
      <Field label={ts('auth.address', 'Address')}>{p => <TextInput {...p} autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} />}</Field>
      {error && <div className="sm:col-span-2"><Notice tone="error">{error}</Notice></div>}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <PillButton type="submit" loading={loading}>{ts('pg.save_changes', 'Save changes')}</PillButton>
        <PillButton variant="outline" onClick={onDone}>{ts('pg.close', 'Close')}</PillButton>
        <span aria-live="polite" className="flex items-center gap-1 text-sm font-medium" style={{ color: t.colors.success }}>{success && <><Check size={15} aria-hidden /> {ts('account.saved', 'Saved')}</>}</span>
      </div>
    </form>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const change = useChangePassword();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [formError, setFormError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (next.length < 8) { setFormError(ts('account.err.pwLen', 'New password must be at least 8 characters.')); return; }
    if (next !== confirm) { setFormError(ts('account.err.pwMatch', 'New passwords do not match.')); return; }
    if (await change.execute({ currentPassword: current, newPassword: next })) { setCurrent(''); setNext(''); setConfirm(''); }
  };
  const error = formError || change.error;
  return (
    <form onSubmit={submit} className="grid max-w-[460px] gap-4">
      <Field label={ts('pg.current_password', 'Current password')}>{p => <FreshcartPasswordInput {...p} autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} />}</Field>
      <Field label={ts('pg.new_password', 'New password')} hint={ts('account.pwHint', 'At least 8 characters.')}>{p => <FreshcartPasswordInput {...p} autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} />}</Field>
      <Field label={ts('pg.confirm_new_password', 'Confirm new password')}>{p => <FreshcartPasswordInput {...p} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} />}</Field>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <PillButton type="submit" loading={change.loading} disabled={!current || !next || !confirm}>{ts('pg.update_password', 'Update password')}</PillButton>
        <PillButton variant="outline" onClick={onDone}>{ts('pg.close', 'Close')}</PillButton>
        <span aria-live="polite" className="flex items-center gap-1 text-sm font-medium" style={{ color: t.colors.success }}>{change.success && !error && <><Check size={15} aria-hidden /> {ts('account.updated', 'Updated')}</>}</span>
      </div>
    </form>
  );
}

/** The design's order table: product photo + name, order number, date, item count, status badge, amount, view. */
function OrdersTable({ orders }: { orders: OrderSummary[] }) {
  const th = 'py-3 pl-6 text-left';
  const td = 'align-middle px-6 py-3';
  return (
    <div className="block w-full overflow-auto scrolling-touch">
      <table className="w-full max-w-full whitespace-nowrap bg-transparent">
        <caption className="sr-only">{ts('account.orders', 'My orders')}</caption>
        <thead className="bg-gray-100">
          <tr className="border-b border-gray-300">
            <th className={th}>&nbsp;</th>
            <th scope="col" className={th}>{ts('orders.product', 'Product')}</th>
            <th scope="col" className={th}>{ts('orders.orderLabel', 'Order')}</th>
            <th scope="col" className={th}>{ts('orders.date', 'Date')}</th>
            <th scope="col" className={th}>{ts('orders.items', 'Items')}</th>
            <th scope="col" className={th}>{ts('orders.status', 'Status')}</th>
            <th scope="col" className={th}>{ts('checkout.total', 'Amount')}</th>
            <th className={th}>&nbsp;</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => {
            const first = o.stores?.[0]?.items?.[0];
            const count = (o.stores ?? []).reduce((n, s) => n + (s.itemCount ?? 0), 0);
            const variantLabel = first?.options?.map(opt => opt.value).join(', ') ?? '';
            return (
              <tr key={o.orderId} className="border-b border-gray-300">
                <td className={`${td} w-0`}>
                  {first?.image ? <img src={first.image} alt="" className="h-16 w-16" /> : <span className="block h-16 w-16 bg-gray-100" />}
                </td>
                <td className={td}>
                  <Link to={`/orders/${o.orderId}`} className="font-semibold text-inherit no-underline">
                    <h6 className="m-0 text-base font-semibold">{first?.name ?? ts('orders.order', 'Order')}</h6>
                  </Link>
                  {variantLabel && <span><small className="text-gray-500">{variantLabel}</small></span>}
                </td>
                <td className={td}><Link to={`/orders/${o.orderId}`} className="text-inherit no-underline">#<bdi>{o.orderNumber}</bdi></Link></td>
                <td className={td}>{formatOrderDate(o.createdAt)}</td>
                <td className={td}>{count}</td>
                <td className={td}><FreshcartOrderChip badge={deriveFulfillmentBadge(o)} /></td>
                <td className={td}>{nativeMoney(o.totalAmount, o.currency)}</td>
                <td className={`${td} text-gray-500`}>
                  <Link to={`/orders/${o.orderId}`} className="text-inherit no-underline" aria-label={ts('orders.viewOrder', 'View order')}><Eye size={18} aria-hidden /></Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** `/account`: contact information, default address and recent orders. Guest sessions are sent to /login?redirect=/account. */
export function FreshcartAccountPage() {
  return <WithPageSections pageKey="account"><AccountContent /></WithPageSections>;
}
function AccountContent() {
  const guest = useRequireRealAccount();
  useStorefrontSeo({ title: ts('pg.my_account', 'My account'), noindex: true });
  const { profile, loading, error, refetch } = useGetProfile();
  const { addresses } = useMyAddresses();
  const orders = useLoad(() => apiGetMyOrders({ page: 1, limit: 5 }).then(r => r.data.orders), []);
  const [editing, setEditing] = useState<'profile' | 'password' | null>(null);
  if (guest) return null;
  const def = addresses?.find(a => a.isDefault) ?? addresses?.[0];
  return (
    <FreshcartAccountLayout title={ts('tx.account.myDashboard', 'My dashboard')}>
      <FreshcartSection title={ts('tx.account.information', 'Account information')}>
        {loading && !profile ? <SkeletonBlock h={120} />
          : !profile ? <ErrorState message={error ? ts('pg.could_not_load_your_profile', 'Could not load your profile.') : ts('pg.your_profile_is_not_available', 'Your profile is not available.')} onRetry={refetch} />
          : (
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="m-0 mb-2 text-base font-semibold">{ts('tx.account.contact', 'Contact information')}</h3>
                <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{profile.name}</p>
                <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}><bdi>{profile.email}</bdi></p>
                {profile.phone && <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}><bdi>{profile.phone}</bdi></p>}
                <div className="mt-4 flex gap-5">
                  <button type="button" className={linkBtn} style={{ color: t.colors.accent }} onClick={() => setEditing(e => (e === 'profile' ? null : 'profile'))}>{ts('addresses.edit', 'Edit')}</button>
                  <button type="button" className={linkBtn} style={{ color: t.colors.accent }} onClick={() => setEditing(e => (e === 'password' ? null : 'password'))}>{ts('tx.account.changePassword', 'Change password')}</button>
                </div>
              </div>
              <div>
                <h3 className="m-0 mb-2 text-base font-semibold">{ts('tx.account.defaultAddress', 'Default delivery address')}</h3>
                {def ? <>
                  <p className="m-0 text-sm font-medium">{def.recipientName}</p>
                  {addressLines(def).map((l, i) => <p key={i} className="m-0 text-sm" style={{ color: t.colors.inkMuted }}><bdi>{l}</bdi></p>)}
                </> : <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{ts('tx.account.noDefaultAddress', 'You have not saved a delivery address yet.')}</p>}
                <Link to="/addresses" className="mt-4 inline-block text-sm font-medium" style={{ color: t.colors.accent }}>{ts('tx.account.manageAddresses', 'Manage addresses')}</Link>
              </div>
              {editing === 'profile' && <div className="p-5 sm:col-span-2" style={{ background: t.colors.bgAlt }}><ProfileForm key={profile._id} profile={profile} onDone={() => setEditing(null)} /></div>}
              {editing === 'password' && <div className="p-5 sm:col-span-2" style={{ background: t.colors.bgAlt }}><PasswordForm onDone={() => setEditing(null)} /></div>}
            </div>
          )}
      </FreshcartSection>
      <FreshcartSection title={ts('pg.order_history', 'Recent orders')} aside={orders.data && orders.data.length > 0 ? <Link to="/orders" className="text-sm font-medium" style={{ color: t.colors.accent }}>{ts('account.viewAllOrders', 'View all orders')}</Link> : undefined}>
        {orders.loading ? <SkeletonBlock h={48} rows={3} />
          : orders.error ? <ErrorState message={ts('pg.could_not_load_your_orders_right_now', 'Could not load your orders right now.')} onRetry={orders.retry} />
          : !orders.data || orders.data.length === 0 ? <EmptyState icon={<Package size={22} aria-hidden />} title={ts('orders.none', 'No orders yet')} text={ts('pg.when_you_place_an_order_it_will_show_up_', 'When you place an order it will show up here.')} />
          : <OrdersTable orders={orders.data} />}
      </FreshcartSection>
    </FreshcartAccountLayout>
  );
}

/** `/orders`: paginated order history. */
export function FreshcartOrdersPage() {
  return <WithPageSections pageKey="orders"><RequireAccount><OrdersContent /></RequireAccount></WithPageSections>;
}
function OrdersContent() {
  useStorefrontSeo({ title: ts('account.orders', 'Orders'), noindex: true });
  const [page, setPage] = useState(1);
  const { data, loading, error, retry } = useLoad(() => apiGetMyOrders({ page, limit: 10 }), [page]);
  const orders = data?.data.orders ?? [];
  const totalPages = Math.max(1, data?.data.pagination?.totalPages ?? 1);
  return (
    <FreshcartAccountLayout title={ts('account.orders', 'My orders')}>
      {loading ? <div role="status" aria-label={ts('pg.loading_orders', 'Loading orders')}><SkeletonBlock h={48} rows={4} /></div>
        : error ? <ErrorState message={ts('pg.we_could_not_load_your_orders', 'We could not load your orders.')} onRetry={retry} />
        : orders.length === 0 ? <EmptyState icon={<Package size={24} aria-hidden />} title={ts('orders.none', 'No orders yet')} text={ts('pg.when_you_place_an_order_it_will_show_up_', 'When you place an order it will show up here.')} action={<Link to="/search" className="lb-btn no-underline" style={{ background: t.colors.accent, color: t.colors.accentInk, borderColor: t.colors.accent, borderRadius: t.buttonRadiusPx }}>{ts('cart.startShopping', 'Start shopping')}</Link>} />
        : <><OrdersTable orders={orders} /><FreshcartPager page={page} totalPages={totalPages} onChange={setPage} /></>}
    </FreshcartAccountLayout>
  );
}

function AddressDialog({ address, isFirst, onClose, onSaved }: { address?: Address; isFirst: boolean; onClose: () => void; onSaved: () => void }) {
  const cf = useCheckoutForm();

  const [form, setForm] = useState<AddressPayload>(() => (address ? addressToForm(address) : { ...EMPTY_ADDRESS_FORM, isDefault: isFirst }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<AddressPayload>) => setForm(f => ({ ...f, ...patch }));
  async function submit() {
    const invalid = validateAddressForm(form, cf.cfg);
    if (invalid) { setError(invalid); return; }
    setSaving(true); setError('');
    try { if (address) await apiUpdateAddress(address._id, form); else await apiAddAddress(form); onSaved(); }
    catch (err) { setError(err instanceof Error ? err.message : ts('checkout.err.address', 'Failed to save address.')); setSaving(false); }
  }
  return (
    <FreshcartDialog title={address ? ts('addresses.editTitle', 'Edit address') : ts('addresses.add', 'Add a new address')} onClose={onClose}
      footer={<><PillButton variant="outline" className="flex-1" onClick={onClose}>{ts('common.cancel', 'Cancel')}</PillButton><PillButton className="flex-1" loading={saving} onClick={submit}>{address ? ts('addresses.updateBtn', 'Update address') : ts('addresses.saveBtn', 'Save address')}</PillButton></>}>
      <form onSubmit={e => { e.preventDefault(); void submit(); }} className="grid gap-4 sm:grid-cols-2">
        <Field label={ts('checkout.recipientName', 'Recipient name')} required>{p => <TextInput {...p} autoComplete="name" value={form.recipientName} onChange={e => set({ recipientName: e.target.value })} />}</Field>
        {cf.show('phone') && (<Field label={cf.label('phone', ts('checkout.phoneNumber', 'Phone number'))} required={cf.required('phone')}>{p => <TextInput {...p} type="tel" autoComplete="tel" value={form.phoneNumber} onChange={e => set({ phoneNumber: e.target.value })} />}</Field>)}
        <div className="sm:col-span-2"><Field label={ts('checkout.addressLine1', 'Address line 1')} required>{p => <TextInput {...p} autoComplete="address-line1" value={form.addressLine1} onChange={e => set({ addressLine1: e.target.value })} />}</Field></div>
        {cf.show('addressLine2') && (<div className="sm:col-span-2"><Field label={cf.label('addressLine2', ts('checkout.addressLine2', 'Address line 2 (optional)'))}>{p => <TextInput {...p} autoComplete="address-line2" value={form.addressLine2 ?? ''} onChange={e => set({ addressLine2: e.target.value })} />}</Field></div>)}
        {cf.show('city') && (<Field label={cf.label('city', ts('checkout.city', 'City'))} required={cf.required('city')}>{p => <TextInput {...p} autoComplete="address-level2" value={form.city} onChange={e => set({ city: e.target.value })} />}</Field>)}
        {cf.show('state', form.country) && (<Field label={cf.label('state', ts('pg.state_province', 'State / province'))} required={cf.required('state', form.country)}>{p => <TextInput {...p} autoComplete="address-level1" value={form.state} onChange={e => set({ state: e.target.value })} />}</Field>)}
        {cf.show('zipCode', form.country) && (<Field label={cf.label('zipCode', ts('checkout.zip', 'Zip code'))} required={cf.required('zipCode', form.country)}>{p => <TextInput {...p} autoComplete="postal-code" value={form.zipCode} onChange={e => set({ zipCode: e.target.value })} />}</Field>)}
        <Field label={ts('addresses.country', 'Country')} required>
          {p => <SelectInput {...p} autoComplete="country-name" value={form.country ?? ''} onChange={e => set({ country: e.target.value })}>
            <option value="" disabled>{ts('checkout.selectCountry', 'Select country')}</option>
            {localizedCountryOptions().map(c => <option key={c.code} value={c.name}>{c.label}</option>)}
          </SelectInput>}
        </Field>
        {!address?.isDefault && (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm sm:col-span-2">
            <input type="checkbox" checked={!!form.isDefault} onChange={e => set({ isDefault: e.target.checked })} style={{ accentColor: t.colors.accent, width: 18, height: 18 }} />
            {ts('addresses.setDefaultAddr', 'Set as default address')}
          </label>
        )}
        {error && <div className="sm:col-span-2"><Notice tone="error">{error}</Notice></div>}
        <button type="submit" className="sr-only">{ts('pg.save', 'Save')}</button>
      </form>
    </FreshcartDialog>
  );
}

/** `/addresses`: the buyer's saved addresses (add, edit, delete, set default). */
export function FreshcartAddressesPage() {
  return <WithPageSections pageKey="addresses"><AddressesContent /></WithPageSections>;
}
function AddressesContent() {
  const guest = useRequireRealAccount();
  useStorefrontSeo({ title: ts('account.addresses', 'Addresses'), noindex: true });
  const { addresses, loading, error, reload } = useMyAddresses();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');
  const del = useConfirmAction<Address>(a => apiDeleteAddress(a._id).then(() => undefined), reload);
  if (guest) return null;
  async function makeDefault(a: Address) {
    setBusyId(a._id); setActionError('');
    try { await apiSetDefaultAddress(a._id); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : ts('addresses.err.default', 'Could not update your default address.')); }
    finally { setBusyId(''); }
  }
  const add = <PillButton variant="outline" onClick={() => setEditing('new')}><Plus size={16} aria-hidden />{ts('addresses.add', 'Add a new address')}</PillButton>;
  return (
    <FreshcartAccountLayout title={ts('account.addresses', 'Address book')} actions={addresses && addresses.length > 0 ? add : undefined}>
      {actionError && <div className="mb-4"><Notice tone="error">{actionError}</Notice></div>}
      {loading && !addresses ? <div aria-busy="true"><SkeletonBlock h={140} rows={2} /></div>
        : error && !addresses ? <ErrorState message={error} onRetry={reload} />
        : !addresses || addresses.length === 0 ? <EmptyState icon={<MapPin size={22} aria-hidden />} title={ts('pg.no_saved_addresses_yet', 'No saved addresses yet')} text={ts('pg.save_an_address_to_check_out_faster', 'Save an address to check out faster.')} action={add} />
        : (
          <div className="grid grid-cols-12 gap-6" style={{ opacity: loading ? 0.6 : 1 }}>
            {addresses.map(a => (
              <div key={a._id} className="col-span-12 mb-4 lg:col-span-6 xl:col-span-5 2xl:col-span-4">
                <div className="card">
                  <div className="card-body p-6">
                    <div className="mb-4 flex items-center">
                      <input type="radio" checked={!!a.isDefault} readOnly tabIndex={-1} aria-hidden
                        className="h-4 w-4 border-gray-300" style={{ accentColor: t.colors.accent }} />
                      <span className="ms-3 font-semibold text-gray-800">{a.recipientName}</span>
                    </div>
                    <p className="mb-6">
                      {addressLines(a).map((l, i) => <span key={i} className="block"><bdi>{l}</bdi></span>)}
                      {a.phoneNumber && <span className="block"><bdi>{a.phoneNumber}</bdi></span>}
                    </p>
                    {a.isDefault
                      ? <span className="lb-btn lb-btn-sm bg-cyan-400 text-white" style={{ borderColor: '#22d3ee' }}>{ts('addresses.default', 'Default address')}</span>
                      : <button type="button" disabled={busyId === a._id} onClick={() => void makeDefault(a)} className="lb-btn lb-btn-sm bg-cyan-400 text-white" style={{ borderColor: '#22d3ee' }}>{busyId === a._id ? ts('pg.word_saving', 'Saving...') : ts('addresses.setDefault', 'Set as default')}</button>}
                    <div className="mt-4">
                      <button type="button" onClick={() => setEditing(a)} className="cursor-pointer border-0 bg-transparent p-0 text-inherit underline">{ts('addresses.edit', 'Edit')}</button>
                      <button type="button" onClick={() => del.open(a)} className="ms-3 cursor-pointer border-0 bg-transparent p-0 text-red-600 underline">{ts('addresses.delete', 'Delete')}</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      {editing && <AddressDialog address={editing === 'new' ? undefined : editing} isFirst={!addresses || addresses.length === 0} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {del.target && (
        <FreshcartConfirmDialog title={ts('addresses.deleteTitle', 'Delete address')} confirmLabel={ts('addresses.delete', 'Delete')} tone="destructive" busy={del.busy} error={del.error} onClose={del.close} onConfirm={() => void del.confirm()}
          message={del.target.isDefault ? ts('addresses.deleteDefaultMsg', 'This is your default address. Are you sure you want to delete it?') : ts('addresses.deleteMsg', 'Are you sure you want to delete this address?')} />
      )}
    </FreshcartAccountLayout>
  );
}
