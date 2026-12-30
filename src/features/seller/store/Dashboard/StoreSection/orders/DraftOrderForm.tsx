import { inStoreZone } from '@/utils/storeTimeZone';
import { can } from '@/hooks/auth/useCan';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Search, User, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { Button } from '@/components/comman/ui/Button';
import { ConfirmDialog } from '@/features/seller/store/Dashboard/OnlineStore/builder/ConfirmDialog';
import { EntityPickerModal } from '@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal';
import { useToast } from '@/contexts/ToastContext';
import client from '@/api/client';
import { currencySymbol, markAmount } from '@/utils/currency';
import { apiGetMyProductById, type ProductVariant, type StoreProduct } from '@/api/services/product';
import { VariantPickModal } from './VariantPickModal';
import { CustomItemModal } from './CustomItemModal';
import { COUNTRY_OPTIONS } from '@/utils/countries';
import {
  apiSearchDraftOrderCustomers, apiCreateDraftOrder, apiGetDraftOrder, apiUpdateDraftOrder,
  apiCancelDraftOrder, apiCompleteDraftOrder, apiMarkDraftOrderPaid,
  apiDuplicateDraftOrder, apiDeleteDraftOrderPermanently, apiSendDraftOrderInvoice, apiPreviewDraftOrderTax,
  type DraftOrder, type DraftOrderItem, type DraftOrderCustomer,
  type DraftOrderPaymentTerms,
} from '@/api/services/draftOrders';
import { Select } from '@/components/comman/ui';

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white';

function CustomerPicker({ customerId, customerName, customerEmail, customerPhone, storeId, onChange }: {
  customerId: string | null; customerName: string; customerEmail: string; customerPhone: string;
  storeId: string;
  onChange: (v: { customerId: string | null; customerName: string; customerEmail: string; customerPhone: string }) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<DraftOrderCustomer[]>([]);
  const [open, setOpen] = useState(false);
  const [guestMode, setGuestMode] = useState(!customerId && !!customerName);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const t = setTimeout(() => {
      apiSearchDraftOrderCustomers(storeId, query.trim()).then(res => setResults(res.data)).catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(t);
  }, [query, storeId]);

  if (customerId) {
    return (
      <div className="flex items-center justify-between gap-2 p-3 rounded-lg border border-bone bg-cream">
        <div className="flex items-center gap-2 min-w-0">
          <User size={15} className="text-slate shrink-0" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-charcoal truncate">{customerName}</p>
            <p className="text-[11px] text-slate truncate">{customerEmail}</p>
          </div>
        </div>
        <button type="button" onClick={() => onChange({ customerId: null, customerName: '', customerEmail: '', customerPhone: '' })}
          className="text-[11px] font-semibold text-error bg-transparent border-none cursor-pointer shrink-0">Change</button>
      </div>
    );
  }

  if (guestMode) {
    return (
      <div className="flex flex-col gap-2">
        <input className={inp} placeholder="Customer name" value={customerName} onChange={e => onChange({ customerId: null, customerName: e.target.value, customerEmail, customerPhone })} />
        <div className="grid grid-cols-2 gap-2">
          <input className={inp} placeholder="Email (optional)" value={customerEmail} onChange={e => onChange({ customerId: null, customerName, customerEmail: e.target.value, customerPhone })} />
          <input className={inp} placeholder="Phone (optional)" value={customerPhone} onChange={e => onChange({ customerId: null, customerName, customerEmail, customerPhone: e.target.value })} />
        </div>
        <div className="flex items-start gap-1.5 text-[11px] text-slate bg-cream rounded-lg px-2.5 py-2">
          <AlertTriangle size={12} className="mt-[1px] shrink-0" />
          A guest draft can be priced, saved and invoiced by email (the customer account is created when they pay). You can also complete it yourself — it needs an email so the customer account can be created.
        </div>
        <button type="button" onClick={() => setGuestMode(false)} className="text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left">
          Search for a registered customer instead
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" />
        <input className={`${inp} pl-9`} placeholder="Search customers by name or email…" value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} />
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-10 top-full mt-1 w-full bg-white border border-bone rounded-lg shadow-lg max-h-[220px] overflow-y-auto">
          {results.map(c => (
            <button key={c.id} type="button" onClick={() => { onChange({ customerId: c.id, customerName: c.name, customerEmail: c.email, customerPhone: c.phone }); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-cream border-none bg-transparent cursor-pointer block">
              <span className="font-semibold text-charcoal">{c.name}</span> <span className="text-slate">· {c.email}</span>
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setGuestMode(true)} className="text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer text-left mt-1.5">
        Or enter guest details manually
      </button>
    </div>
  );
}

export default function DraftOrderForm() {
  const { storeId, store } = useStoreWorkspace();
  const { draftId } = useParams<{ draftId: string }>();
  const isNew = !draftId || draftId === 'new';
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [draft, setDraft] = useState<DraftOrder | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  // Wholesale: an approved company (new drafts only). Items are then priced by the server from the company's catalog unless the price is typed.
  const [companies, setCompanies] = useState<{ _id: string; name: string }[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [editedPrices, setEditedPrices] = useState<string[]>([]);
  const [items, setItems] = useState<DraftOrderItem[]>([]);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed' | ''>('');
  const [discountValue, setDiscountValue] = useState(0);
  const [shippingAmount, setShippingAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  // Shopify's default for a new draft: the store's tax settings work the tax out.
  const [autoTax, setAutoTax] = useState(isNew);
  const [preview, setPreview] = useState<{ taxAmount: number; includedTaxAmount: number } | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [shipCountry, setShipCountry] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [confirmingComplete, setConfirmingComplete] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [markingPaid, setMarkingPaid] = useState(false);
  const [needsShipping, setNeedsShipping] = useState(false);
  const [shipRecipientName, setShipRecipientName] = useState('');
  const [shipAddressLine1, setShipAddressLine1] = useState('');
  const [shipAddressLine2, setShipAddressLine2] = useState('');
  const [shipCity, setShipCity] = useState('');
  const [shipState, setShipState] = useState('');
  const [shipZip, setShipZip] = useState('');
  const [shipPhone, setShipPhone] = useState('');
  const [paymentTerms, setPaymentTerms] = useState<DraftOrderPaymentTerms | ''>('');
  const [duplicating, setDuplicating] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const currency = draft?.currency ?? store?.baseCurrency ?? 'USD';
  const symbol = currencySymbol(currency);
  // Staff: viewing needs draft_orders.view; creating/editing/sending/completing needs draft_orders.manage; marking paid has its own permission.
  const canManage = can('draft_orders.manage');
  const canMarkPaid = can('draft_orders.mark_paid');
  const isEditable = canManage && (isNew || draft?.status === 'open');
  const loadedOnce = useRef(false);

  const loadDraft = useCallback(() => {
    if (isNew || !draftId) return;
    setLoading(true);
    apiGetDraftOrder(storeId, draftId).then(res => {
      const d = res.data;
      setDraft(d);
      setCustomerId(d.customerId);
      setCustomerName(d.customerName);
      setCustomerEmail(d.customerEmail ?? '');
      setCustomerPhone(d.customerPhone ?? '');
      setItems(d.items);
      setDiscountType(d.discountType ?? '');
      setDiscountValue(d.discountValue);
      setShippingAmount(d.shippingAmount);
      setTaxAmount(d.taxAmount);
      setAutoTax(!!d.autoTax);
      setPreview({ taxAmount: d.taxAmount, includedTaxAmount: d.includedTaxAmount ?? 0 });
      setNotes(d.notes);
      setNeedsShipping(!!d.shippingAddress);
      setShipRecipientName(d.shippingAddress?.recipientName ?? '');
      setShipAddressLine1(d.shippingAddress?.addressLine1 ?? '');
      setShipAddressLine2(d.shippingAddress?.addressLine2 ?? '');
      setShipCity(d.shippingAddress?.city ?? '');
      setShipState(d.shippingAddress?.state ?? '');
      setShipZip(d.shippingAddress?.zipCode ?? '');
      setShipPhone(d.shippingAddress?.phoneNumber ?? '');
      setShipCountry(d.shippingAddress?.country ?? '');
      setPaymentTerms(d.paymentTerms ?? '');
    }).finally(() => setLoading(false));
  }, [storeId, draftId, isNew]);

  useEffect(() => { if (!loadedOnce.current) { loadedOnce.current = true; loadDraft(); } }, [loadDraft]);
  useEffect(() => {
    if (!isNew || !can('b2b.view')) return;
    let off = false;
    (client.get(`/api/b2b/${storeId}/companies`, { params: { status: 'approved', limit: 100 } }) as Promise<{ items: { _id: string; name: string }[] }>)
      .then(r => { if (!off) setCompanies(r.items ?? []); })
      .catch(() => undefined); // wholesale is optional: a failed list just hides the picker
    return () => { off = true; };
  }, [isNew, storeId]);

  const [pickQueue, setPickQueue] = useState<{ product: StoreProduct; variants: ProductVariant[] }[]>([]);

  const addVariants = (product: StoreProduct, picked: ProductVariant[]) => {
    setItems(prev => {
      const next = [...prev];
      for (const v of picked) {
        const at = next.findIndex(i => i.variantId === v._id);
        if (at >= 0) { next[at] = { ...next[at], quantity: next[at].quantity + 1 }; continue; }
        next.push({
          productId: product._id, variantId: v._id, type: (product.type as 'physical' | 'digital' | undefined) ?? 'physical', name: product.name,
          image: v.images?.[0] ?? product.images?.[0] ?? null, sku: v.sku, options: v.options.map(o => ({ name: o.name, value: o.value })),
          quantity: 1, unitPrice: v.price,
        });
      }
      return next;
    });
  };

  const addProduct = async (productIds: string[]) => {
    setPickerOpen(false);
    if (productIds.length === 0) return;
    try {
      const queue: { product: StoreProduct; variants: ProductVariant[] }[] = [];
      let skipped = 0;
      // Fetched a few at a time so selecting a whole catalogue does not fire everything at once.
      for (let at = 0; at < productIds.length; at += 8) {
        const chunk = await Promise.all(productIds.slice(at, at + 8).map(id => apiGetMyProductById(id).then(r => r.data)));
        for (const { product, variants } of chunk) {
          if (variants.length === 0) skipped++;
          // One variant: add it straight away. Several: the seller chooses which ones, product by product.
          else if (variants.length === 1) addVariants(product, variants);
          else queue.push({ product, variants });
        }
      }
      if (skipped > 0) toast.error(`${skipped} product${skipped === 1 ? ' has' : 's have'} no purchasable variant and ${skipped === 1 ? 'was' : 'were'} skipped.`);
      setPickQueue(queue);
    } catch {
      toast.error('Failed to load product details.');
    }
  };

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountAmount = discountType === 'percentage' ? subtotal * (discountValue / 100) : discountType === 'fixed' ? Math.min(discountValue, subtotal) : 0;
  const shownTax = autoTax ? preview?.taxAmount ?? 0 : taxAmount;
  const total = Math.max(0, subtotal - discountAmount + shippingAmount + shownTax);

  const taxKey = JSON.stringify([items.map(i => [i.variantId, i.productId, i.quantity, i.unitPrice, i.taxable]), discountType, discountValue, shippingAmount, customerId, shipCountry, shipState, needsShipping]);

  const companyName = () => (companyId ? companies.find(c => c._id === companyId)?.name ?? customerName : customerName);

  const buildPayload = () => ({
    ...(companyId ? { companyId, poNumber: poNumber.trim() || undefined } : {}),
    customerId: companyId ? undefined : customerId ?? undefined,
    customerName: companyName(),
    customerEmail: customerEmail || undefined,
    customerPhone: customerPhone || undefined,
    // For a company the server prices each line from its catalog; only a price the seller typed is sent.
    items: items.map(i => i.custom
      ? { custom: true as const, productId: i.productId || undefined, name: i.name, unitPrice: i.unitPrice, quantity: i.quantity, taxable: i.taxable !== false, requiresShipping: i.type === 'physical' }
      : { productId: i.productId, variantId: i.variantId, quantity: i.quantity, ...(!companyId || editedPrices.includes(i.variantId) ? { unitPrice: i.unitPrice } : {}) }),
    autoTax,
    discountType: discountType || undefined,
    discountValue,
    shippingAmount,
    taxAmount,
    notes,
    shippingAddress: needsShipping && shipRecipientName.trim() && shipAddressLine1.trim() && shipCity.trim() && shipPhone.trim()
      ? { recipientName: shipRecipientName.trim(), addressLine1: shipAddressLine1.trim(), addressLine2: shipAddressLine2.trim() || undefined, city: shipCity.trim(), state: shipState.trim() || undefined, zipCode: shipZip.trim() || undefined, phoneNumber: shipPhone.trim(), country: shipCountry || undefined }
      : undefined,
    paymentTerms: paymentTerms || undefined,
  });

  useEffect(() => {
    if (!autoTax || !isEditable || items.length === 0) return;
    let off = false;
    const timer = setTimeout(() => {
      const payload = buildPayload();
      // The address counts for tax as soon as a country is chosen, even before the rest of it is typed.
      apiPreviewDraftOrderTax(storeId, { ...payload, shippingAddress: needsShipping && shipCountry ? { recipientName: '-', addressLine1: '-', city: '-', phoneNumber: '-', state: shipState.trim() || undefined, country: shipCountry } : undefined })
        .then(res => { if (!off) { setPreview(res.data); setPreviewFailed(false); } })
        .catch(() => { if (!off) setPreviewFailed(true); });
    }, 400);
    return () => { off = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `taxKey` holds everything the tax depends on
  }, [taxKey, autoTax, isEditable, storeId]);

  /** Saves what is on screen (an existing draft only) so Send Invoice / Complete Order never act on stale saved data.
   *  Returns false (after showing why) when it could not be saved. */
  const persistEdits = async (): Promise<boolean> => {
    if (!draftId || !isEditable) return true;
    if (!customerName.trim()) { toast.error('Enter a customer name.'); return false; }
    if (items.length === 0) { toast.error('Add at least one item.'); return false; }
    try {
      await apiUpdateDraftOrder(storeId, draftId, buildPayload());
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save draft order.');
      return false;
    }
  };

  const handleSave = async () => {
    if (!customerName.trim()) { toast.error('Enter a customer name.'); return; }
    if (items.length === 0) { toast.error('Add at least one item.'); return; }
    setSaving(true);
    try {
      if (isNew) {
        const res = await apiCreateDraftOrder(storeId, buildPayload());
        toast.success('Draft order created.');
        navigate(`/store/${storeId}/draft-orders/${res.data._id}`, { replace: true });
      } else if (draftId) {
        await apiUpdateDraftOrder(storeId, draftId, buildPayload());
        toast.success('Draft order saved.');
        loadDraft();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save draft order.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!draftId) return;
    await apiCancelDraftOrder(storeId, draftId);
    toast.success('Draft order cancelled.');
    setConfirmingCancel(false);
    loadDraft();
  };

  const handleDuplicate = async () => {
    if (!draftId) return;
    setDuplicating(true);
    try {
      const res = await apiDuplicateDraftOrder(storeId, draftId);
      toast.success('Draft order duplicated.');
      navigate(`/store/${storeId}/draft-orders/${res.data._id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to duplicate draft order.');
    } finally {
      setDuplicating(false);
    }
  };

  const handleDelete = async () => {
    if (!draftId) return;
    setDeleting(true);
    try {
      await apiDeleteDraftOrderPermanently(storeId, draftId);
      toast.success('Draft order deleted.');
      navigate(`/store/${storeId}/draft-orders`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete draft order.');
      setDeleting(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!draftId) return;
    setSendingInvoice(true);
    try {
      if (!(await persistEdits())) return;
      await apiSendDraftOrderInvoice(storeId, draftId);
      toast.success(`Invoice sent to ${customerEmail}.`);
      loadDraft();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send invoice.');
    } finally {
      setSendingInvoice(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!draftId) return;
    setMarkingPaid(true);
    try {
      await apiMarkDraftOrderPaid(storeId, draftId);
      toast.success('Draft order marked as paid.');
      loadDraft();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to mark draft order as paid.');
    } finally {
      setMarkingPaid(false);
    }
  };

  const handleComplete = async () => {
    if (!draftId) return;
    setCompleting(true);
    try {
      if (!(await persistEdits())) return;
      const res = await apiCompleteDraftOrder(storeId, draftId);
      toast.success(`Order ${res.data.orderNumber} created.`);
      navigate(`/store/${storeId}/orders/detail/${res.data.orderId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete draft order.');
    } finally {
      setCompleting(false);
      setConfirmingComplete(false);
    }
  };

  if (loading) return <div className="px-4 lg:px-7 py-8 text-[13px] text-slate">Loading…</div>;

  return (
    <>
      <StorePageHeader
        title={isNew ? 'New Draft Order' : `Draft Order${draft?.orderNumber ? ` · ${draft.orderNumber}` : ''}`}
        subtitle={!isNew && draft ? `Status: ${draft.status}${draft.status === 'open' ? ` · ${draft.isPaid ? 'Paid' : 'Unpaid'}` : ''}` : 'Build a manually-priced order for a phone, in-person, or wholesale sale.'}
        actions={
          <div className="flex flex-wrap gap-2 justify-end">
            {!isNew && canManage && (
              <Button variant="outline" size="sm" loading={duplicating} onClick={handleDuplicate}>Duplicate</Button>
            )}
            {!isNew && canManage && draft?.status !== 'completed' && (
              <Button variant="outline" size="sm" onClick={() => setConfirmingDelete(true)} className="!text-error !border-error/30 hover:!bg-error-bg">Delete</Button>
            )}
            {!isNew && canManage && draft?.status === 'open' && !draft.isPaid && customerEmail.trim() && (
              <Button variant="outline" size="sm" loading={sendingInvoice} onClick={handleSendInvoice}>
                {draft.invoiceSentAt ? 'Resend Invoice' : 'Send Invoice'}
              </Button>
            )}
            {!isNew && canManage && draft?.status === 'open' && (
              <Button variant="outline" size="sm" onClick={() => setConfirmingCancel(true)}>Cancel Draft</Button>
            )}
            {isEditable && <Button size="sm" loading={saving} onClick={handleSave}>{isNew ? 'Create' : 'Save'}</Button>}
            {!isNew && canMarkPaid && draft?.status === 'open' && !draft.isPaid && (
              <Button size="sm" variant="outline" loading={markingPaid} onClick={handleMarkPaid}>Mark as Paid</Button>
            )}
            {!isNew && canManage && draft?.status === 'open' && (
              <Button size="sm" variant="primary" icon={<CheckCircle2 size={13} />} onClick={() => setConfirmingComplete(true)}>Complete Order</Button>
            )}
          </div>
        }
      />

      <div className="px-4 lg:px-7 pt-5 pb-10 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_320px] gap-5">
        <div className="flex flex-col gap-5">
          {isNew && companies.length > 0 && (
            <div className="bg-white rounded-xl border border-bone p-4">
              <p className="text-[13px] font-bold text-charcoal mb-1">Wholesale company (optional)</p>
              <p className="text-[12px] text-slate mb-3">Prices follow the company's catalog, tax follows its exemption, and the order is placed on its payment terms. The customer is the company's location admin.</p>
              <Select value={companyId} onChange={e => setCompanyId(e.target.value)} aria-label="Wholesale company">
                <option value="">No company (retail draft)</option>
                {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
              {companyId && <input className={`${inp} mt-2`} placeholder="Purchase order number (optional)" maxLength={60} value={poNumber} onChange={e => setPoNumber(e.target.value)} />}
            </div>
          )}

          {!companyId && (
          <div className="bg-white rounded-xl border border-bone p-4">
            <p className="text-[13px] font-bold text-charcoal mb-3">Customer</p>
            <CustomerPicker
              customerId={customerId} customerName={customerName} customerEmail={customerEmail} customerPhone={customerPhone}
              storeId={storeId}
              onChange={v => { setCustomerId(v.customerId); setCustomerName(v.customerName); setCustomerEmail(v.customerEmail); setCustomerPhone(v.customerPhone); }}
            />
          </div>
          )}

          <div className="bg-white rounded-xl border border-bone p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[13px] font-bold text-charcoal">Items</p>
              {isEditable && (
                <div className="flex flex-wrap gap-2 justify-end">
                  <Button size="xs" variant="outline" icon={<Plus size={12} />} onClick={() => setCustomOpen(true)}>Add custom item</Button>
                  <Button size="xs" variant="outline" icon={<Plus size={12} />} onClick={() => setPickerOpen(true)}>Add product</Button>
                </div>
              )}
            </div>
            {items.length === 0 ? (
              <p className="text-[12.5px] text-slate py-4 text-center">No items yet.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {items.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg border border-bone">
                    <div className="w-10 h-10 rounded-lg bg-cream border border-bone shrink-0 overflow-hidden flex items-center justify-center">
                      {item.image ? <img src={item.image} alt="" className="w-full h-full object-cover" /> : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-semibold text-charcoal truncate">{item.name}</p>
                      {item.custom && <p className="text-[11px] text-slate">Custom item{item.taxable === false ? ' · no tax' : ''}</p>}
                      {item.options.length > 0 && <p className="text-[11px] text-slate truncate">{item.options.map(o => o.value).join(' / ')}</p>}
                    </div>
                    {isEditable ? (
                      <>
                        <input type="number" min={1} value={item.quantity} className="w-14 px-2 py-1.5 text-[12px] border border-bone rounded-md text-center"
                          onChange={e => setItems(prev => prev.map((it, j) => j === i ? { ...it, quantity: Math.max(1, Number(e.target.value)) } : it))} />
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate">{symbol}</span>
                          <input type="number" min={0} value={item.unitPrice} className="w-20 pl-5 pr-2 py-1.5 text-[12px] border border-bone rounded-md"
                            onChange={e => { setEditedPrices(p => (p.includes(item.variantId) ? p : [...p, item.variantId])); setItems(prev => prev.map((it, j) => j === i ? { ...it, unitPrice: Math.max(0, Number(e.target.value)) } : it)); }} />
                        </div>
                        <button type="button" onClick={() => setItems(prev => prev.filter((_, j) => j !== i))} className="text-error bg-transparent border-none cursor-pointer p-1">
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <p className="text-[12px] font-semibold text-charcoal shrink-0">{item.quantity} × {markAmount(item.unitPrice.toFixed(2), currency)}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-bone p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[13px] font-bold text-charcoal">Shipping Address</p>
              <label className="flex items-center gap-1.5 text-[11.5px] text-slate cursor-pointer">
                <input type="checkbox" checked={needsShipping} onChange={e => setNeedsShipping(e.target.checked)} disabled={!isEditable} />
                This order ships
              </label>
            </div>
            {needsShipping && (
              <div className="flex flex-col gap-2">
                <input className={inp} placeholder="Recipient name" value={shipRecipientName} onChange={e => setShipRecipientName(e.target.value)} disabled={!isEditable} />
                <input className={inp} placeholder="Address line 1" value={shipAddressLine1} onChange={e => setShipAddressLine1(e.target.value)} disabled={!isEditable} />
                <input className={inp} placeholder="Address line 2 (optional)" value={shipAddressLine2} onChange={e => setShipAddressLine2(e.target.value)} disabled={!isEditable} />
                <div className="grid grid-cols-3 gap-2">
                  <input className={inp} placeholder="City" value={shipCity} onChange={e => setShipCity(e.target.value)} disabled={!isEditable} />
                  <input className={inp} placeholder="State" value={shipState} onChange={e => setShipState(e.target.value)} disabled={!isEditable} />
                  <input className={inp} placeholder="ZIP" value={shipZip} onChange={e => setShipZip(e.target.value)} disabled={!isEditable} />
                </div>
                <Select value={shipCountry} onChange={e => setShipCountry(e.target.value)} disabled={!isEditable} aria-label="Country">
                  <option value="">Country (store's country)</option>
                  {COUNTRY_OPTIONS.map(c => <option key={c.code} value={c.name}>{c.name}</option>)}
                </Select>
                <input className={inp} placeholder="Phone number" value={shipPhone} onChange={e => setShipPhone(e.target.value)} disabled={!isEditable} />
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-bone p-4">
            <p className="text-[13px] font-bold text-charcoal mb-3">Payment Terms</p>
            <Select value={paymentTerms} onChange={e => setPaymentTerms(e.target.value as DraftOrderPaymentTerms | '')} disabled={!isEditable}>
              <option value="">No payment terms</option>
              <option value="due_on_receipt">Due on receipt</option>
              <option value="net_15">Net 15</option>
              <option value="net_30">Net 30</option>
              <option value="net_60">Net 60</option>
            </Select>
            {draft?.dueDate && paymentTerms && <p className="text-[11.5px] text-slate mt-2">Due {new Date(draft.dueDate).toLocaleDateString(undefined, inStoreZone(draft.dueDate))}</p>}
          </div>

          <div className="bg-white rounded-xl border border-bone p-4">
            <p className="text-[13px] font-bold text-charcoal mb-3">Notes</p>
            <textarea className={`${inp} resize-y min-h-[70px]`} placeholder="Internal note (not shown to the customer)" value={notes} onChange={e => setNotes(e.target.value)} disabled={!isEditable} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-bone p-4 h-fit flex flex-col gap-3">
          <p className="text-[13px] font-bold text-charcoal">Summary</p>
          <div className="flex justify-between text-[12.5px]"><span className="text-slate">Subtotal</span><span className="text-charcoal font-medium">{markAmount(subtotal.toFixed(2), currency)}</span></div>

          <div className="flex items-center gap-2">
            <Select value={discountType} onChange={e => setDiscountType(e.target.value as '' | 'percentage' | 'fixed')} disabled={!isEditable}>
              <option value="">No discount</option>
              <option value="percentage">% discount</option>
              <option value="fixed">Fixed discount</option>
            </Select>
            {discountType && (
              <input type="number" min={0} className="w-20 px-2 py-2 text-[13px] border border-bone rounded-lg" value={discountValue}
                onChange={e => setDiscountValue(Math.max(0, Number(e.target.value)))} disabled={!isEditable} />
            )}
          </div>
          {discountAmount > 0 && <div className="flex justify-between text-[12.5px]"><span className="text-slate">Discount</span><span className="text-[#16a34a]">-{markAmount(discountAmount.toFixed(2), currency)}</span></div>}

          <div className="flex items-center justify-between gap-2">
            <label className="text-[12px] text-slate">Shipping</label>
            <input type="number" min={0} className="w-24 px-2 py-1.5 text-[12.5px] border border-bone rounded-lg text-right" value={shippingAmount}
              onChange={e => setShippingAmount(Math.max(0, Number(e.target.value)))} disabled={!isEditable} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[12px] text-slate">Tax</label>
            {autoTax
              ? <span className="text-[12.5px] text-charcoal font-medium">{markAmount(shownTax.toFixed(2), currency)}</span>
              : <input type="number" min={0} aria-label="Tax amount" className="w-24 px-2 py-1.5 text-[12.5px] border border-bone rounded-lg text-right" value={taxAmount}
                  onChange={e => setTaxAmount(Math.max(0, Number(e.target.value)))} disabled={!isEditable} />}
          </div>
          <label className="flex items-center gap-1.5 text-[11.5px] text-slate cursor-pointer">
            <input type="checkbox" checked={autoTax} onChange={e => { if (!e.target.checked) setTaxAmount(shownTax); setAutoTax(e.target.checked); }} disabled={!isEditable} />
            Calculate tax automatically
          </label>
          {autoTax && !!preview?.includedTaxAmount && <p className="text-[11px] text-slate">Includes {markAmount(preview.includedTaxAmount.toFixed(2), currency)} tax already in the prices.</p>}
          {autoTax && previewFailed && <p className="text-[11px] text-error" role="alert">Could not work out the tax. It will be calculated when you save.</p>}

          <div className="h-px bg-bone" />
          <div className="flex justify-between text-[16px] font-bold text-charcoal"><span>Total</span><span>{markAmount(total.toFixed(2), currency)}</span></div>
        </div>
      </div>

      {pickerOpen && (
        <EntityPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} mode="products" storeId={storeId} multiple initialSelectedIds={[]} onConfirm={addProduct} title="Add a product" currencySymbol={symbol} />
      )}

      {customOpen && <CustomItemModal currencySymbol={symbol} onClose={() => setCustomOpen(false)} onAdd={item => { setItems(prev => [...prev, item]); setCustomOpen(false); }} />}

      {pickQueue.length > 0 && (
        <VariantPickModal key={pickQueue[0].product._id} productName={pickQueue[0].product.name} variants={pickQueue[0].variants} currencySymbol={symbol}
          step={pickQueue.length > 1 ? `${pickQueue.length} left` : undefined}
          onClose={() => setPickQueue([])} onAdd={picked => { addVariants(pickQueue[0].product, picked); setPickQueue(q => q.slice(1)); }} />
      )}

      {confirmingCancel && (
        <ConfirmDialog title="Cancel this draft order?" message="This cannot be undone." confirmLabel="Cancel Draft" onConfirm={handleCancel} onCancel={() => setConfirmingCancel(false)} />
      )}
      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this draft order?"
          message="This permanently removes it from your draft orders. This cannot be undone."
          confirmLabel="Delete"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
      {confirmingComplete && (
        <ConfirmDialog
          title="Complete this order?"
          message={`This will create a real order for ${markAmount(total.toFixed(2), currency)} and reduce stock for each item. This cannot be undone.${draft && !draft.isPaid ? ' This draft has not been marked as paid — the order will be created with payment pending, not paid.' : ''}`}
          confirmLabel="Complete Order"
          loading={completing}
          onConfirm={handleComplete}
          onCancel={() => setConfirmingComplete(false)}
        />
      )}
    </>
  );
}
