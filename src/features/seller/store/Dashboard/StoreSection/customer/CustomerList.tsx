import { inStoreZone } from '@/utils/storeTimeZone';
import { SegmentsBar } from './SegmentsBar';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, ShoppingBag, DollarSign, Package, ChevronLeft, Download, Tag as TagIcon, Archive, ArchiveRestore, Plus, ShieldAlert, MailCheck, MailX, Trash2, GitMerge } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader, hasNavPermission } from '@/components/layouts/StoreLayout';
import { TokenStorage } from '@/api/services/auth';
import { BulkImportButton } from '@/components/comman/bulk-import/BulkImportButton';
import { CustomerStoreCreditCard } from './CustomerStoreCreditCard';
import { ACCOUNT_OPTIONS, isAccountFilter, signUpMethodLabel } from './customerAccount';
import {
  apiGetStoreCustomers, apiUpdateStoreCustomer, apiUpdateStoreCustomerMeta,
  apiExportStoreCustomers, apiBulkTagCustomers, apiBulkArchiveCustomers, apiCreateStoreCustomer,
  apiExportCustomerData, apiEraseCustomerData, apiBulkCustomerMarketing, apiMergeCustomers,
  type StoreCustomer, type StoreCustomerSegment, type StoreCustomerView, type StoreCustomerMarketingStatus, type StoreCustomerAccountFilter, type GetStoreCustomersParams,
} from '@/api/services/store';
import { apiSetStoreSubscriberStatus, apiDeleteStoreSubscriber } from '@/api/services/newsletter';
import { SUBSCRIBER_SOURCE_LABEL } from '@/utils/subscribers';
import { apiGetSellerOrders, type SellerOrder } from '@/api/services/product';
import { MetricCard } from '@/components/comman/ui/MetricCard';
import { Table, type TableColumn } from '@/components/comman/ui/Table';
import { Badge, StatusBadge } from '@/components/comman/ui/Badge';
import { SearchInput } from '@/components/comman/ui/SearchInput';
import { FilterDropdown } from '@/components/comman/ui/FilterDropdown';
import { TabBar } from '@/components/comman/ui/TabBar';
import { Button } from '@/components/comman/ui/Button';
import { Modal } from '@/components/comman/ui/Modal';
import { formatMoneyCompact, fmt2, markAmount } from '@/utils/currency';
import { DateField } from '@/components/comman/ui';

const PER_PAGE = 20;

function initialsOf(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
}

function fmtDate(d: string | null) {
  return d ? new Date(d).toLocaleDateString(undefined, inStoreZone(d, { day: 'numeric', month: 'short', year: 'numeric' })) : '—';
}

/** Dialog actions as a native phone sheet lays them out: stacked full-width,
 *  primary (DOM-last) on top, Cancel below it — and the usual compact
 *  right-aligned row from `sm` up. Put it in a Modal's `footer`; the stretch
 *  cross-axis is what makes each button full-width, so no per-button widths. */
function SheetActions({ children }: { children: ReactNode }) {
  return <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">{children}</div>;
}

const SEGMENT_META: Record<StoreCustomerSegment, { label: string; color: 'green' | 'blue' | 'orange' | 'red' | 'gray' }> = {
  new:       { label: 'New',       color: 'blue' },
  returning: { label: 'Returning', color: 'green' },
  vip:       { label: 'VIP',       color: 'orange' },
  at_risk:   { label: 'At Risk',   color: 'red' },
  // A customer the seller created/tagged directly but who hasn't ordered
  // yet — real, not a placeholder (see StoreService's $unionWith fix).
  no_orders: { label: 'No Orders', color: 'gray' },
};

const SEGMENT_OPTIONS = Object.entries(SEGMENT_META).map(([value, m]) => ({ value, label: m.label }));

// Shopify's four email-marketing states. Campaigns and automations only ever
// reach "Subscribed"; "Pending" is a double opt-in that was never confirmed.
const MARKETING_META: Record<StoreCustomerMarketingStatus, { label: string; color: 'green' | 'yellow' | 'gray' | 'red' }> = {
  subscribed:     { label: 'Subscribed',     color: 'green' },
  pending:        { label: 'Pending',        color: 'yellow' },
  unsubscribed:   { label: 'Unsubscribed',   color: 'red' },
  not_subscribed: { label: 'Not subscribed', color: 'gray' },
};
const MARKETING_OPTIONS = Object.entries(MARKETING_META).map(([value, m]) => ({ value, label: m.label }));
const isMarketingFilter = (v: string | null): v is StoreCustomerMarketingStatus => !!v && v in MARKETING_META;

/** Why the seller cannot switch marketing on for this customer (null = they can). */
function marketingLockReason(status: StoreCustomerMarketingStatus): string | null {
  if (status === 'unsubscribed') return 'This customer is unsubscribed. Only they can re-subscribe (e.g. from your storefront).';
  if (status === 'pending') return 'Waiting for the customer to confirm from the email we sent.';
  return null;
}

export default function StoreCustomerList() {
  const navigate = useNavigate();
  const { storeId, store } = useStoreWorkspace();

  // `?search=name@shop.com` opens the list already searched (used by links from Contact Messages).
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => (searchParams.get('search') ?? '').slice(0, 80));
  const [debouncedSearch, setDebouncedSearch] = useState(() => (searchParams.get('search') ?? '').slice(0, 80));
  const [segment, setSegment] = useState('');
  const [segmentId, setSegmentId] = useState<string | null>(null);
  // `?marketing=subscribed` deep-links the old Subscribers screen (now a filter, like Shopify).
  const [marketing, setMarketing] = useState<string>(() => {
    const q = searchParams.get('marketing');
    return isMarketingFilter(q) ? q : '';
  });
  // `?account=enabled` / `not_signed_in`: Shopify's customer account status.
  const [account, setAccount] = useState<string>(() => {
    const q = searchParams.get('account');
    return isAccountFilter(q) ? q : '';
  });
  // Click-to-sort table headers (Shopify convention) rather than a separate sort dropdown.
  const [sortBy, setSortBy] = useState<NonNullable<GetStoreCustomersParams['sortBy']>>('lastOrderAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [view, setView] = useState<StoreCustomerView>('active');
  const [page, setPage] = useState(1);

  const [customers, setCustomers] = useState<StoreCustomer[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ totalOrders: 0, totalRevenue: 0, subscribed: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedKeys, setSelectedKeys] = useState<Set<string | number>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  // Merge two customers (Shopify "Merge customers"): the ids being merged and which one stays.
  const [mergeIds, setMergeIds] = useState<string[] | null>(null);
  const [mergeKeep, setMergeKeep] = useState('');
  const [mergeError, setMergeError] = useState('');
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);

  const [sel, setSel] = useState<StoreCustomer | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [saving, setSaving] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', marketingConsent: false });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createNotice, setCreateNotice] = useState('');

  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState('');
  // Subscriber-only rows: unsubscribe / remove through the subscriber endpoints.
  const [subBusy, setSubBusy] = useState(false);
  const [subError, setSubError] = useState('');
  const [subRemoveOpen, setSubRemoveOpen] = useState(false);

  const [customerOrders, setCustomerOrders] = useState<SellerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  // Real GDPR export/erase — see apiExportCustomerData/apiEraseCustomerData's
  // own doc comments for the exact scope.
  const [exportingData, setExportingData] = useState(false);
  const [eraseConfirmOpen, setEraseConfirmOpen] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [eraseError, setEraseError] = useState('');

  // Debounce search input 300ms before it hits the server — every other
  // filter below applies immediately since changing a dropdown/date is
  // already a deliberate, infrequent action.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Any filter change resets to page 1 and clears the current selection —
  // a selection made against one filtered set shouldn't silently apply to
  // whatever rows a new filter brings in.
  useEffect(() => {
    setPage(1);
    setSelectedKeys(new Set());
  }, [debouncedSearch, segment, segmentId, marketing, account, sortBy, sortDir, dateFrom, dateTo, view]);

  function handleSortChange(key: string) {
    if (key === sortBy) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(key as NonNullable<GetStoreCustomersParams['sortBy']>); setSortDir('desc'); }
  }

  const filterParams: GetStoreCustomersParams = {
    search: debouncedSearch || undefined,
    segment: (segment || undefined) as StoreCustomerSegment | undefined,
    marketing: (marketing || undefined) as StoreCustomerMarketingStatus | undefined,
    account: (account || undefined) as StoreCustomerAccountFilter | undefined,
    sortBy, sortDir,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    view,
    segmentId: segmentId ?? undefined,
  };

  useEffect(() => {
    if (!storeId) return;
    setLoading(true);
    setError('');
    apiGetStoreCustomers(storeId, { ...filterParams, page, limit: PER_PAGE })
      .then(res => {
        setCustomers(res.data.customers ?? []);
        setTotal(res.data.pagination.total);
        setSummary(res.data.summary);
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load customers.'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, page, debouncedSearch, segment, segmentId, marketing, account, sortBy, sortDir, dateFrom, dateTo, view]);

  function refetch() {
    if (!storeId) return;
    apiGetStoreCustomers(storeId, { ...filterParams, page, limit: PER_PAGE }).then(res => {
      setCustomers(res.data.customers ?? []);
      setTotal(res.data.pagination.total);
      setSummary(res.data.summary);
    });
  }

  // The customer detail panel's own order-history list — reuses the same
  // seller-orders endpoint the Orders page uses, just scoped to this one
  // buyer via `userId`, instead of a separate customer-order endpoint.
  useEffect(() => {
    if (!sel || !storeId) { setCustomerOrders([]); return; }
    setOrdersLoading(true);
    setOrdersError('');
    apiGetSellerOrders(storeId, 1, 10, sel._id)
      .then(res => setCustomerOrders(res.data.orders ?? []))
      .catch(err => setOrdersError(err instanceof Error ? err.message : 'Failed to load orders.'))
      .finally(() => setOrdersLoading(false));
  }, [sel, storeId]);

  // The panel scrolls itself into view on a phone (it is now the whole screen
  // there, not a rail below the list) so a tap on a row always lands on it.
  const selId = sel?._id;
  useEffect(() => {
    if (!selId || window.matchMedia('(min-width: 1024px)').matches) return;
    document.querySelector('[data-customer-panel]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selId]);

  function select(c: StoreCustomer) {
    setSel(c);
    setForm({ name: c.name, phone: c.phone ?? '', email: c.email });
    setNotes(c.notes ?? '');
    setTags(c.tags ?? []);
    setMarketingOptIn(c.marketingStatus === 'subscribed');
    setTagInput('');
    setMetaError('');
    setSubError('');
    setEraseConfirmOpen(false);
    setEraseError('');
  }

  async function saveMeta(nextTags: string[], nextNotes: string, nextMarketingOptIn: boolean) {
    if (!sel) return;
    setSavingMeta(true);
    setMetaError('');
    try {
      const res = await apiUpdateStoreCustomerMeta(storeId, sel._id, { tags: nextTags, notes: nextNotes, marketingOptIn: nextMarketingOptIn });
      setCustomers(prev => prev.map(c => c._id === sel._id ? { ...c, ...res.data } : c));
      setSel(prev => prev ? { ...prev, ...res.data } : prev);
      setMarketingOptIn((res.data.marketingStatus ?? (nextMarketingOptIn ? 'subscribed' : 'not_subscribed')) === 'subscribed');
      if (res.data.marketingStatus) refetch(); // the marketing filter / Subscribed count may have changed
    } catch (err) {
      // The server refuses e.g. re-subscribing someone who opted out — show why and put the checkbox back.
      setMetaError(err instanceof Error ? err.message : 'Could not save.');
      setMarketingOptIn(sel.marketingStatus === 'subscribed');
    } finally {
      setSavingMeta(false);
    }
  }

  async function toggleTaxExempt(taxExempt: boolean) {
    if (!sel) return;
    setSavingMeta(true);
    setMetaError('');
    try {
      const res = await apiUpdateStoreCustomerMeta(storeId, sel._id, { taxExempt });
      const patch = { taxExempt: !!res.data.taxExempt };
      setCustomers(prev => prev.map(c => c._id === sel._id ? { ...c, ...patch } : c));
      setSel(prev => prev ? { ...prev, ...patch } : prev);
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleSubscriberUnsubscribe() {
    if (!sel?.isSubscriberOnly) return;
    setSubBusy(true);
    setSubError('');
    try {
      await apiSetStoreSubscriberStatus(storeId, sel._id.replace(/^sub:/, ''), false);
      setSel(prev => prev ? { ...prev, marketingStatus: 'unsubscribed', marketingOptIn: false } : prev);
      refetch();
    } catch (err) {
      setSubError(err instanceof Error ? err.message : 'Could not unsubscribe.');
    } finally {
      setSubBusy(false);
    }
  }

  async function handleSubscriberRemove() {
    if (!sel?.isSubscriberOnly) return;
    setSubBusy(true);
    setSubError('');
    try {
      await apiDeleteStoreSubscriber(storeId, sel._id.replace(/^sub:/, ''));
      setSubRemoveOpen(false);
      setSel(null);
      refetch();
    } catch (err) {
      setSubError(err instanceof Error ? err.message : 'Could not remove.');
    } finally {
      setSubBusy(false);
    }
  }

  function addTag() {
    const t = tagInput.trim();
    if (!t || tags.includes(t)) { setTagInput(''); return; }
    const next = [...tags, t];
    setTags(next);
    setTagInput('');
    saveMeta(next, notes, marketingOptIn);
  }

  function removeTag(t: string) {
    const next = tags.filter(x => x !== t);
    setTags(next);
    saveMeta(next, notes, marketingOptIn);
  }

  function toggleMarketingOptIn() {
    const next = !marketingOptIn;
    setMarketingOptIn(next);
    saveMeta(tags, notes, next);
  }

  async function saveEdit() {
    if (!sel) return;
    setSaving(true);
    try {
      const res = await apiUpdateStoreCustomer(storeId, sel._id, form);
      setCustomers(prev => prev.map(c => c._id === sel._id ? { ...c, ...res.data } : c));
      setSel(prev => prev ? { ...prev, ...res.data } : prev);
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(ids?: string[]) {
    setExporting(true);
    try {
      const blob = await apiExportStoreCustomers(storeId, { ...filterParams, ids });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `customers-${storeId}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  async function handleExportCustomerData() {
    if (!sel) return;
    setExportingData(true);
    try {
      const blob = await apiExportCustomerData(storeId, sel._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `customer-${sel._id}-data.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExportingData(false);
    }
  }

  async function handleEraseCustomerData() {
    if (!sel) return;
    setErasing(true);
    setEraseError('');
    try {
      await apiEraseCustomerData(storeId, sel._id);
      setEraseConfirmOpen(false);
      setCustomers(prev => prev.map(c => c._id === sel._id ? { ...c, isErased: true, tags: [], notes: '' } : c));
      setSel(prev => prev ? { ...prev, isErased: true, tags: [], notes: '' } : prev);
      setTags([]);
      setNotes('');
    } catch (err) {
      setEraseError(err instanceof Error ? err.message : 'Failed to erase customer data.');
    } finally {
      setErasing(false);
    }
  }

  async function handleCreateCustomer() {
    if (!createForm.email.trim()) { setCreateError('Enter an email.'); return; }
    setCreating(true);
    setCreateError('');
    try {
      const res = await apiCreateStoreCustomer(storeId, {
        name: createForm.name.trim() || undefined,
        email: createForm.email.trim(),
        phone: createForm.phone.trim() || undefined,
        marketingConsent: createForm.marketingConsent || undefined,
      });
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', phone: '', marketingConsent: false });
      // They had opted out earlier, so the box was ignored — tell the seller instead of silently dropping it.
      setCreateNotice(createForm.marketingConsent && !res.data.marketingSubscribed
        ? 'Customer added, but not subscribed to marketing emails: they opted out earlier and only they can opt back in.'
        : '');
      refetch();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create customer.');
    } finally {
      setCreating(false);
    }
  }

  async function handleBulkArchive(ids: string[], archived: boolean) {
    setBulkSaving(true);
    try {
      await apiBulkArchiveCustomers(storeId, { customerIds: ids, archived });
      setSelectedKeys(new Set());
      refetch();
    } finally {
      setBulkSaving(false);
    }
  }

  async function handleBulkMarketing(ids: string[], subscribed: boolean) {
    setBulkSaving(true);
    setCreateNotice('');
    try {
      const res = await apiBulkCustomerMarketing(storeId, { customerIds: ids, subscribed });
      setSelectedKeys(new Set());
      // Say plainly when someone was left alone (opted out / unconfirmed) instead of reporting a clean success.
      setCreateNotice(res.message || '');
      refetch();
    } catch (err) {
      setCreateNotice(err instanceof Error ? err.message : 'Could not update email marketing.');
    } finally {
      setBulkSaving(false);
    }
  }

  function openMerge(ids: string[]) {
    setMergeIds(ids);
    setMergeKeep(ids[0] ?? '');
    setMergeError('');
  }

  async function handleMerge() {
    if (!mergeIds || mergeIds.length !== 2 || !mergeKeep) return;
    const secondaryId = mergeIds.find(id => id !== mergeKeep);
    if (!secondaryId) return;
    setBulkSaving(true);
    setMergeError('');
    try {
      const res = await apiMergeCustomers(storeId, { primaryId: mergeKeep, secondaryId });
      setMergeIds(null);
      setSelectedKeys(new Set());
      const skipped = res.data.skippedOrders;
      setCreateNotice('Customers merged. ' + res.data.movedOrders + ' order' + (res.data.movedOrders === 1 ? '' : 's') + ' moved to the customer you kept.'
        + (skipped ? ' ' + skipped + ' order' + (skipped === 1 ? '' : 's') + ' that also belong to another store stayed where they were.' : ''));
      setSel(null);
      refetch();
    } catch (err) {
      setMergeError(err instanceof Error ? err.message : 'Could not merge these customers.');
    } finally {
      setBulkSaving(false);
    }
  }

  async function handleBulkTag() {
    const addTags = bulkTagInput.split(',').map(t => t.trim()).filter(Boolean);
    if (!addTags.length) return;
    setBulkSaving(true);
    try {
      await apiBulkTagCustomers(storeId, { customerIds: Array.from(selectedKeys) as string[], addTags });
      setBulkTagOpen(false);
      setBulkTagInput('');
      setSelectedKeys(new Set());
      refetch();
    } finally {
      setBulkSaving(false);
    }
  }

  const columns: TableColumn<StoreCustomer>[] = [
    {
      key: 'name', header: 'Customer', sortable: true,
      render: c => (
        <div className="flex items-center gap-2.5">
          <div className="w-[30px] h-[30px] rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 bg-[#f0eee6] text-[#5a5852]">{initialsOf(c.name || c.email)}</div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-charcoal leading-[1.3] truncate">{c.name || c.email}</p>
            {c.name && <p className="text-[11px] text-slate truncate">{c.email}</p>}
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: c => <span className="text-slate">{c.phone || '—'}</span> },
    {
      key: 'marketing', header: 'Email marketing',
      render: c => <Badge color={MARKETING_META[c.marketingStatus ?? 'not_subscribed'].color} dot>{MARKETING_META[c.marketingStatus ?? 'not_subscribed'].label}</Badge>,
    },
    {
      key: 'account', header: 'Account',
      render: c => {
        const how = signUpMethodLabel(c.signUpMethod);
        return c.accountEnabled
          ? <Badge color="green" dot>{how ? `Signed up with ${how}` : 'Account enabled'}</Badge>
          : <Badge color="gray">Not signed in</Badge>;
      },
    },
    {
      key: 'segment', header: 'Segment',
      render: c => <Badge color={SEGMENT_META[c.segment].color}>{SEGMENT_META[c.segment].label}</Badge>,
    },
    {
      key: 'orderCount', header: 'Orders', align: 'center', sortable: true,
      render: c => <Badge color={c.orderCount > 1 ? 'green' : 'orange'}>{c.orderCount}</Badge>,
    },
    ...(store?.productTypes?.includes('services_bookings') ? [{
      key: 'bookings', header: 'Appointments', align: 'center' as const,
      render: (c: StoreCustomer) => <span className="text-slate">{c.bookingCount ? c.bookingCount : '—'}</span>,
    }] : []),
    {
      key: 'totalSpent', header: 'Total Spent', align: 'right', sortable: true,
      render: c => <span className="font-semibold text-charcoal">{formatMoneyCompact(c.totalSpent, store?.baseCurrency)}</span>,
    },
    { key: 'lastOrderAt', header: 'Last Order', sortable: true, render: c => <span className="text-slate">{fmtDate(c.lastOrderAt)}</span> },
    { key: 'createdAt', header: 'Member Since', sortable: true, render: c => <span className="text-slate">{fmtDate(c.createdAt)}</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: c => (
        <button onClick={e => { e.stopPropagation(); select(c); }} className="text-xs font-medium text-brand-orange bg-transparent border-none cursor-pointer">{c.isSubscriberOnly ? 'View' : 'Edit'}</button>
      ),
    },
  ];

  return (
    <>
      <StorePageHeader
        title="Customers"
        subtitle="Everyone who bought from, signed up to, or was added to this store — and whether they agreed to marketing emails."
        actions={
          // The sticky header's right cluster (these + store switcher, bell,
          // avatar) is shrink-0, so a wrapping/labelled pair here pushes the
          // whole page wider than a phone. Same convention as BulkImportButton:
          // icon-only under `sm`, labelled from `sm` up.
          <div className="flex items-center gap-2">
            {hasNavPermission(TokenStorage.getUser(), 'customers.edit') && (
              <BulkImportButton
                entityLabel="customers"
                basePath={`/api/store/${storeId}/customers`}
                onImported={refetch}
                consent={{ label: 'These customers agreed to receive marketing from my store (needed for rows marked "yes" in Accepts Email, SMS or WhatsApp Marketing).', optional: true }}
                notes={[
                  'A Shopify customer export works as it is. Name, email, phone, default address, tags and note are imported.',
                  'Email is the unique key — customers that already exist in this store are skipped.',
                  'Customers with a phone number but no email are added to your shop (POS) customers, where the till finds them by phone.',
                  'No password or email is sent; customers can sign in later by resetting their password.',
                  'People who unsubscribed earlier are never re-subscribed by an import.',
                ]}
              />
            )}
            <Button size="sm" icon={<Plus size={14} />} aria-label="Create Customer" onClick={() => { setCreateForm({ name: '', email: '', phone: '', marketingConsent: false }); setCreateError(''); setCreateNotice(''); setCreateOpen(true); }}>
              <span className="hidden sm:inline">Create Customer</span>
            </Button>
          </div>
        }
      />

      <div className="px-4 md:px-7 pt-5 pb-8 flex flex-col gap-5">

        {/* Cards are `flex-1 min-w-[140px]`, so this already lands 2-up on a
            phone and 4-up from `md` — a hard `grid-cols-2` would fight their
            own min-width at ~320px and push the page wider. Hidden while a
            customer is open on a phone, so that screen reads as its own page. */}
        <div className={`${sel ? 'hidden lg:flex' : 'flex'} flex-wrap gap-3`}>
          <MetricCard label="Total Customers" value={total.toLocaleString()} icon={<Users size={16} />} loading={loading && page === 1 && customers.length === 0} />
          <MetricCard label="Subscribed to email" value={summary.subscribed.toLocaleString()} icon={<MailCheck size={16} />} loading={loading && page === 1 && customers.length === 0} />
          <MetricCard label="Total Orders"    value={summary.totalOrders.toLocaleString()} icon={<ShoppingBag size={16} />} loading={loading && page === 1 && customers.length === 0} />
          <MetricCard label="Total Revenue"    value={formatMoneyCompact(summary.totalRevenue, store?.baseCurrency)} icon={<DollarSign size={16} />} loading={loading && page === 1 && customers.length === 0} />
        </div>

        {createNotice && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-warning-bg text-warning text-[12.5px]" role="status">
            <span>{createNotice}</span>
            <button onClick={() => setCreateNotice('')} className="bg-transparent border-none cursor-pointer text-warning text-xs font-semibold">Dismiss</button>
          </div>
        )}

        <div className={`grid grid-cols-1 gap-4 items-start ${sel ? 'lg:grid-cols-[1fr_300px]' : ''}`}>
          {/* Mobile is a drill-in: a selected customer replaces the list (the
             `lg:` rail can't be reached on a phone), with a back bar on top —
             the same shape SettingsShell uses for the Settings hub. */}
          {sel && (
            <div className="lg:hidden -mb-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSel(null)}
                aria-label="Back to customer list"
                className="size-9 -ml-2 flex items-center justify-center rounded-full bg-transparent border-none cursor-pointer text-charcoal active:bg-cream hover:bg-cream transition-colors shrink-0"
              >
                <ChevronLeft size={20} />
              </button>
              <p className="text-[15px] font-bold text-carbon truncate">{sel.name || sel.email}</p>
            </div>
          )}

          <div className={`bg-white border border-bone rounded-[10px] min-w-0 overflow-hidden ${sel ? 'hidden lg:block' : ''}`}>
            <SegmentsBar storeId={storeId} activeId={segmentId} canEdit={hasNavPermission(TokenStorage.getUser(), 'customers.edit')} canExport={hasNavPermission(TokenStorage.getUser(), 'customers.export')} onSelect={id => { setSegmentId(id); setPage(1); }} />
            <TabBar
              tabs={[{ id: 'active', label: 'Active' }, { id: 'archived', label: 'Archived' }]}
              active={view}
              onChange={id => setView(id as StoreCustomerView)}
            />

            {/* One horizontally scrolling control strip (Shopify-mobile style) —
                flex-wrap here stacked search + 2 dropdowns + a date range into a
                block that ate half the screen. */}
            <div className="border-b border-bone overflow-x-auto scrollbar-hide overscroll-x-contain">
              <div className="flex items-center gap-2.5 min-w-max px-4 md:px-5 py-3">
                <SearchInput value={search} onChange={setSearch} placeholder="Search customers…" className="w-[190px] sm:w-[220px] shrink-0" />
                <FilterDropdown placeholder="All Segments" options={SEGMENT_OPTIONS} value={segment} onChange={setSegment} className="shrink-0" />
                <FilterDropdown placeholder="Email marketing" options={MARKETING_OPTIONS} value={marketing} onChange={setMarketing} className="shrink-0" />
                <FilterDropdown placeholder="Account" options={ACCOUNT_OPTIONS} value={account} onChange={setAccount} className="shrink-0" />
                <div className="flex items-center gap-1.5 text-[12px] text-slate shrink-0">
                  <span className="shrink-0">Last order</span>
                  <DateField value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                  <span>–</span>
                  <DateField value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
                <Button size="xs" variant="outline" icon={<Download size={12} />} loading={exporting} onClick={() => handleExport()} className="ml-auto">
                  Export
                </Button>
              </div>
            </div>

            {error ? (
              <p className="p-4 text-xs text-error">{error}</p>
            ) : (
              <Table
                columns={columns}
                data={customers}
                keyExtractor={c => c._id}
                columnsKey="seller-customers"
                onRowClick={select}
                loading={loading}
                sort={{ key: sortBy, direction: sortDir }}
                onSortChange={handleSortChange}
                selectable
                selectedKeys={selectedKeys}
                onSelectionChange={setSelectedKeys}
                bulkActions={keys => (
                  // Up to 5 buttons in the selection bar — `min-w-0` + its own
                  // scroller keeps them reachable without widening the card.
                  <div className="flex min-w-0 max-w-full items-center gap-2 overflow-x-auto scrollbar-hide overscroll-x-contain">
                    <Button size="xs" variant="outline" icon={<TagIcon size={12} />} disabled={bulkSaving} onClick={() => setBulkTagOpen(true)}>
                      Add Tag
                    </Button>
                    {hasNavPermission(TokenStorage.getUser(), 'customers.edit') && (
                      <>
                        <Button size="xs" variant="outline" icon={<MailCheck size={12} />} disabled={bulkSaving} onClick={() => handleBulkMarketing(Array.from(keys) as string[], true)}>
                          Subscribe
                        </Button>
                        <Button size="xs" variant="outline" icon={<MailX size={12} />} disabled={bulkSaving} onClick={() => handleBulkMarketing(Array.from(keys) as string[], false)}>
                          Unsubscribe
                        </Button>
                      </>
                    )}
                    {keys.size === 2 && hasNavPermission(TokenStorage.getUser(), 'customers.edit') && !Array.from(keys).some(k => String(k).startsWith('sub:')) && (
                      <Button size="xs" variant="outline" icon={<GitMerge size={12} />} disabled={bulkSaving} onClick={() => openMerge(Array.from(keys) as string[])}>
                        Merge
                      </Button>
                    )}
                    {view === 'archived' ? (
                      <Button size="xs" variant="outline" icon={<ArchiveRestore size={12} />} loading={bulkSaving} onClick={() => handleBulkArchive(Array.from(keys) as string[], false)}>
                        Restore
                      </Button>
                    ) : (
                      <Button size="xs" variant="outline" icon={<Archive size={12} />} loading={bulkSaving} onClick={() => handleBulkArchive(Array.from(keys) as string[], true)}>
                        Archive
                      </Button>
                    )}
                    <Button size="xs" variant="outline" icon={<Download size={12} />} loading={exporting} onClick={() => handleExport(Array.from(keys) as string[])}>
                      Export
                    </Button>
                  </div>
                )}
                pagination={{ page, total, perPage: PER_PAGE, onChange: setPage, label: 'customers' }}
                emptyState={{
                  icon: <Users size={28} className="text-brand-orange opacity-55" />,
                  title: view === 'archived' ? 'No archived customers' : marketing || account || segment || debouncedSearch ? 'No customers match these filters' : 'No customers found for this store yet',
                  description: view === 'archived'
                    ? 'Customers you archive will show up here.'
                    : marketing || account || segment || debouncedSearch
                      ? 'Try clearing a filter.'
                      : 'People who order, sign up for your emails, or that you add will show up here.',
                }}
              />
            )}
          </div>

          {/* Signed up for marketing email but has no account/orders: only consent can be managed. */}
          {sel && sel.isSubscriberOnly && (
            <div data-customer-panel className="w-full shrink-0 scroll-mt-[124px] lg:w-[300px] lg:scroll-mt-0">
              <div className="bg-white border border-bone rounded-[10px] px-[18px] py-5 lg:sticky lg:top-[70px]">
                <div className="flex flex-col items-center text-center pb-4 border-b border-[#f0eee6] mb-3.5">
                  <div className="w-[52px] h-[52px] rounded-full text-base font-bold flex items-center justify-center mb-2.5 bg-[#f0eee6] text-[#5a5852]">
                    {initialsOf(sel.name || sel.email)}
                  </div>
                  <p className="text-[15px] font-bold text-carbon mb-[3px] break-all">{sel.name || sel.email}</p>
                  {sel.name && <p className="text-xs text-slate break-all">{sel.email}</p>}
                </div>
                <div className="flex flex-col gap-2 text-[12px] text-charcoal">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate">Email marketing</span>
                    <Badge color={MARKETING_META[sel.marketingStatus].color} dot>{MARKETING_META[sel.marketingStatus].label}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate">Joined from</span>
                    <span>{(sel.marketingSource && SUBSCRIBER_SOURCE_LABEL[sel.marketingSource]) || sel.marketingSource || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate">{sel.marketingStatus === 'unsubscribed' ? 'Unsubscribed' : 'Agreed on'}</span>
                    <span>{fmtDate(sel.marketingStatus === 'unsubscribed' ? sel.marketingUnsubscribedAt ?? null : sel.marketingConsentAt ?? sel.createdAt)}</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate leading-[1.4] mt-3">
                  No account or orders yet — they will show full customer details after they order or register with this email.
                </p>
                {subError && <p className="text-[11px] text-error mt-2" role="alert">{subError}</p>}
                {hasNavPermission(TokenStorage.getUser(), 'customers.edit') && (
                  <div className="mt-4 pt-4 border-t border-[#f0eee6] flex flex-col gap-1.5">
                    {(sel.marketingStatus === 'subscribed' || sel.marketingStatus === 'pending') && (
                      <Button size="xs" variant="outline" icon={<MailCheck size={12} />} loading={subBusy} onClick={handleSubscriberUnsubscribe} className="w-full justify-center">
                        Unsubscribe
                      </Button>
                    )}
                    <Button size="xs" variant="danger" icon={<Trash2 size={12} />} disabled={subBusy} onClick={() => setSubRemoveOpen(true)} className="w-full justify-center">
                      Remove from list
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Edit panel */}
          {sel && !sel.isSubscriberOnly && (
            <div data-customer-panel className="w-full shrink-0 scroll-mt-[124px] lg:w-[300px] lg:scroll-mt-0">
              <div className="bg-white border border-bone rounded-[10px] px-[18px] py-5 lg:sticky lg:top-[70px]">
                <div className="flex flex-col items-center text-center pb-4 border-b border-[#f0eee6] mb-3.5">
                  <div className="w-[52px] h-[52px] rounded-full text-base font-bold flex items-center justify-center mb-2.5 bg-[#f0eee6] text-[#5a5852]">
                    {initialsOf(sel.name)}
                  </div>
                  <p className="text-[15px] font-bold text-carbon mb-[3px]">{sel.name}</p>
                  {sel.isErased && (
                    <span className="inline-flex items-center gap-1 px-2 py-[2px] rounded-full bg-red-50 text-red-600 text-[10px] font-semibold mb-1">
                      <ShieldAlert size={11} /> Data erased
                    </span>
                  )}
                  <p className="text-xs text-slate">Customer since {fmtDate(sel.createdAt)}</p>
                  <p className="text-xs text-slate mt-0.5">
                    {sel.accountEnabled
                      ? `Account enabled${signUpMethodLabel(sel.signUpMethod) ? ` · signed up with ${signUpMethodLabel(sel.signUpMethod)}` : ''}`
                      : 'No account yet (has not signed in)'}
                  </p>
                  {sel.accountEnabled && <p className="text-xs text-slate mt-0.5">Last sign-in {sel.lastSignInAt ? fmtDate(sel.lastSignInAt) : 'not recorded yet'}</p>}
                  <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#f0eee6] w-full justify-center">
                    <div className="text-center">
                      <p className="text-[15px] font-bold text-carbon">{sel.orderCount}</p>
                      <p className="text-[10px] text-slate uppercase tracking-[0.05em]">Orders</p>
                    </div>
                    {(sel.bookingCount ?? 0) > 0 && (
                      <div className="text-center">
                        <p className="text-[15px] font-bold text-carbon">{sel.bookingCount}</p>
                        <p className="text-[10px] text-slate uppercase tracking-[0.05em]">Appointments</p>
                      </div>
                    )}
                    <div className="text-center">
                      <p className="text-[15px] font-bold text-carbon">{formatMoneyCompact(sel.totalSpent, store?.baseCurrency)}</p>
                      <p className="text-[10px] text-slate uppercase tracking-[0.05em]">Spent</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 mb-4">
                  <div>
                    <label className="text-xs font-medium text-graphite mb-[5px] block">Name</label>
                    <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-graphite mb-[5px] block">Phone</label>
                    <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                      className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-graphite mb-[5px] block">Email</label>
                    <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
                    <p className="text-[11px] text-slate mt-1">Changing email un-verifies the account until they confirm the new one.</p>
                  </div>
                </div>

                <button onClick={saveEdit} disabled={saving} className="w-full py-2 bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50">
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>

                <div className="mt-4 pt-4 border-t border-[#f0eee6] flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleBulkArchive([sel._id], !sel.isArchived)}
                    className="flex items-center gap-1.5 text-xs font-medium text-slate hover:text-charcoal bg-transparent border-none cursor-pointer p-0"
                  >
                    {sel.isArchived ? <><ArchiveRestore size={13} /> Restore customer</> : <><Archive size={13} /> Archive customer</>}
                  </button>
                </div>

                <CustomerStoreCreditCard storeId={storeId} customerId={sel._id} fallbackCurrency={store?.baseCurrency} canEdit={hasNavPermission(TokenStorage.getUser(), 'customers.edit')} />
                <div className="mt-4 pt-4 border-t border-[#f0eee6]">
                  <label className="text-xs font-medium text-graphite mb-[7px] block">Order History</label>
                  {ordersLoading ? (
                    <div className="flex flex-col gap-1.5">
                      {[0, 1, 2].map(i => <div key={i} className="h-9 rounded-lg bg-cream animate-pulse" />)}
                    </div>
                  ) : ordersError ? (
                    <p className="text-[11px] text-error">{ordersError}</p>
                  ) : customerOrders.length === 0 ? (
                    <p className="text-[11.5px] text-slate">No orders yet.</p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {customerOrders.map(o => (
                        <button
                          key={o.orderId}
                          onClick={() => navigate(`/store/${storeId}/orders/detail/${o.orderId}`)}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-cream hover:bg-bone border-0 cursor-pointer text-left transition-colors"
                        >
                          <Package size={13} className="text-slate shrink-0" />
                          <span className="flex-1 min-w-0">
                            <span className="block text-[12px] font-semibold text-charcoal truncate">{o.orderNumber}</span>
                            <span className="block text-[10.5px] text-slate">{fmtDate(o.date)}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[12px] font-bold text-charcoal">{markAmount(fmt2(o.amount), o.currency)}</span>
                            <StatusBadge status={o.status} size="sm" />
                          </span>
                        </button>
                      ))}
                      {sel.orderCount > customerOrders.length && (
                        <p className="text-[10.5px] text-slate text-center mt-1">+{sel.orderCount - customerOrders.length} more order{sel.orderCount - customerOrders.length === 1 ? '' : 's'}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-[#f0eee6] flex flex-col gap-3">
                  <div>
                    <label className="text-xs font-medium text-graphite mb-[5px] block">Tags <span className="text-slate font-normal">(private to you)</span></label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {tags.map(t => (
                        <span key={t} className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full bg-brand-pale-orange text-brand-deep-orange text-[11px] font-medium">
                          {t}
                          <button onClick={() => removeTag(t)} className="bg-transparent border-none cursor-pointer p-0 text-brand-deep-orange/60 hover:text-brand-deep-orange leading-none">×</button>
                        </span>
                      ))}
                    </div>
                    <input
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                      placeholder="e.g. VIP, Wholesale — press Enter"
                      className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-graphite mb-[5px] block">Notes <span className="text-slate font-normal">(private to you)</span></label>
                    <textarea
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      onBlur={() => saveMeta(tags, notes, marketingOptIn)}
                      placeholder="Anything worth remembering about this customer…"
                      rows={3}
                      className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border resize-y"
                    />
                    {savingMeta && <p className="text-[10px] text-slate mt-1">Saving…</p>}
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-graphite">Email marketing</span>
                      <Badge color={MARKETING_META[sel.marketingStatus ?? 'not_subscribed'].color} dot>{MARKETING_META[sel.marketingStatus ?? 'not_subscribed'].label}</Badge>
                    </div>
                    <label className={`flex items-center gap-2 text-xs font-medium text-graphite ${marketingLockReason(sel.marketingStatus ?? 'not_subscribed') ? 'opacity-60' : 'cursor-pointer'}`}>
                      <input
                        type="checkbox"
                        checked={marketingOptIn}
                        onChange={toggleMarketingOptIn}
                        disabled={savingMeta || (!marketingOptIn && !!marketingLockReason(sel.marketingStatus ?? 'not_subscribed'))}
                        className="accent-brand-orange cursor-pointer"
                      />
                      Customer agreed to receive marketing emails
                    </label>
                    {marketingLockReason(sel.marketingStatus ?? 'not_subscribed') && (
                      <p className="text-[10.5px] text-slate mt-1 leading-[1.4]">{marketingLockReason(sel.marketingStatus ?? 'not_subscribed')}</p>
                    )}
                    {sel.marketingStatus === 'subscribed' && sel.marketingSource && (
                      <p className="text-[10.5px] text-slate mt-1">Joined from {SUBSCRIBER_SOURCE_LABEL[sel.marketingSource] ?? sel.marketingSource}{sel.marketingConsentAt ? ` · ${fmtDate(sel.marketingConsentAt)}` : ''}</p>
                    )}
                    {metaError && <p className="text-[11px] text-error mt-1" role="alert">{metaError}</p>}
                  </div>
                  <div>
                    <span className="text-xs font-medium text-graphite block mb-1.5">Tax</span>
                    <label className="flex items-center gap-2 text-xs font-medium text-graphite cursor-pointer">
                      <input type="checkbox" checked={!!sel.taxExempt} disabled={savingMeta} onChange={e => void toggleTaxExempt(e.target.checked)} className="accent-brand-orange cursor-pointer" />
                      Customer is tax exempt
                    </label>
                    <p className="text-[10.5px] text-slate mt-1 leading-[1.4]">No tax is charged when they check out signed in to this account.</p>
                  </div>
                  {(sel.smsMarketingOptIn || sel.whatsappMarketingOptIn) && (
                    <div>
                      <span className="text-xs font-medium text-graphite block mb-1.5">SMS & WhatsApp marketing</span>
                      <div className="flex flex-wrap gap-1.5">
                        {sel.smsMarketingOptIn && <Badge color="green" dot>SMS: agreed</Badge>}
                        {sel.whatsappMarketingOptIn && <Badge color="green" dot>WhatsApp: agreed</Badge>}
                      </div>
                      <p className="text-[10.5px] text-slate mt-1 leading-[1.4]">Recorded from a customer import. Solvexo doesn't send SMS or WhatsApp marketing yet; this keeps the consent ready.</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-[#f0eee6]">
                  <label className="text-xs font-medium text-graphite mb-[7px] block">Privacy (GDPR)</label>
                  <p className="text-[10.5px] text-slate mb-2.5 leading-[1.4]">
                    Only covers what THIS store holds — their account is shared across stores, so it isn't erased or exported here.
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <Button size="xs" variant="outline" icon={<Download size={12} />} loading={exportingData} onClick={handleExportCustomerData} className="w-full justify-center">
                      Export Customer Data
                    </Button>
                    {!sel.isErased && (
                      <Button size="xs" variant="danger" icon={<ShieldAlert size={12} />} onClick={() => setEraseConfirmOpen(true)} className="w-full justify-center">
                        Erase Customer Data
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {createOpen && (
        <Modal
          title="Create Customer"
          onClose={() => { if (!creating) setCreateOpen(false); }}
          footer={<SheetActions>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={creating}>Cancel</Button>
            <Button variant="primary" onClick={handleCreateCustomer} loading={creating}>Create</Button>
          </SheetActions>}
        >
          {createError && <p className="text-[12px] text-error mb-3">{createError}</p>}
          <p className="text-[12px] text-slate mb-3">
            Adds a customer contact even if they haven't ordered yet — useful for wholesale relationships or importing a known customer. If an account with this email already exists, it's linked instead of creating a duplicate.
          </p>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Name <span className="text-slate font-normal">(optional — the email is shown without one)</span></label>
              <input autoFocus value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
            </div>
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Email</label>
              <input type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
            </div>
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Phone <span className="text-slate font-normal">(optional)</span></label>
              <input value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border" />
            </div>
            <label className="flex items-start gap-2 text-[12px] text-charcoal cursor-pointer">
              <input type="checkbox" checked={createForm.marketingConsent} onChange={e => setCreateForm(f => ({ ...f, marketingConsent: e.target.checked }))} className="mt-[2px] accent-brand-orange cursor-pointer" />
              <span>Customer agreed to receive marketing emails<span className="block text-[11px] text-slate">Only tick this if they actually agreed — you are confirming their consent.</span></span>
            </label>
          </div>
        </Modal>
      )}

      {subRemoveOpen && sel?.isSubscriberOnly && (
        <Modal
          title="Remove from list?"
          onClose={() => { if (!subBusy) setSubRemoveOpen(false); }}
          footer={<SheetActions>
            <Button variant="ghost" onClick={() => setSubRemoveOpen(false)} disabled={subBusy}>Cancel</Button>
            <Button variant="danger" onClick={handleSubscriberRemove} loading={subBusy}>Remove</Button>
          </SheetActions>}
        >
          {subError && <p className="text-[12px] text-error mb-3">{subError}</p>}
          <p className="text-[13px] text-charcoal">
            <strong>{sel.email}</strong> will be deleted from your list, including their consent record. To just stop emailing them, use Unsubscribe instead.
          </p>
        </Modal>
      )}

      {mergeIds && mergeIds.length === 2 && (
        <Modal
          title="Merge customers"
          onClose={() => { if (!bulkSaving) setMergeIds(null); }}
          footer={<SheetActions>
            <Button variant="ghost" onClick={() => setMergeIds(null)} disabled={bulkSaving}>Cancel</Button>
            <Button variant="danger" onClick={handleMerge} loading={bulkSaving}>Merge customers</Button>
          </SheetActions>}
        >
          <div className="flex flex-col gap-3 text-[13px] text-charcoal">
            <p>Choose the customer to keep. The other one is merged into it: their orders, tags and notes move over and their profile is archived.</p>
            <div role="radiogroup" aria-label="Customer to keep" className="flex flex-col gap-2">
              {mergeIds.map(id => {
                const c = customers.find(x => x._id === id);
                return (
                  <label key={id} className={'flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer ' + (mergeKeep === id ? 'border-brand-orange bg-brand-pale-orange' : 'border-bone')}>
                    <input type="radio" name="merge-keep" checked={mergeKeep === id} onChange={() => setMergeKeep(id)} className="mt-0.5 accent-brand-orange" />
                    <span className="min-w-0">
                      <span className="block font-semibold truncate">{c?.name || c?.email || id}</span>
                      {c?.name && <span className="block text-[11px] text-slate truncate">{c.email}</span>}
                      <span className="block text-[11px] text-slate">{c ? c.orderCount + ' order' + (c.orderCount === 1 ? '' : 's') + ' · ' + (c.accountEnabled ? 'has an account' : 'no account yet') : ''}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-[12px] text-slate">This cannot be undone. Customers who have store credit cannot be merged.</p>
            {mergeError && <p role="alert" className="text-[12px] text-red-600">{mergeError}</p>}
          </div>
        </Modal>
      )}

      {bulkTagOpen && (
        <Modal
          title={`Add tag to ${selectedKeys.size} customer${selectedKeys.size === 1 ? '' : 's'}`}
          onClose={() => setBulkTagOpen(false)}
          footer={<SheetActions>
            <Button variant="ghost" onClick={() => setBulkTagOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleBulkTag} loading={bulkSaving}>Add Tag(s)</Button>
          </SheetActions>}
        >
          <input
            autoFocus
            value={bulkTagInput}
            onChange={e => setBulkTagInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleBulkTag(); } }}
            placeholder="e.g. VIP, Wholesale — comma separated"
            className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border"
          />
        </Modal>
      )}

      {eraseConfirmOpen && sel && (
        <Modal
          title="Erase this customer's data?"
          onClose={() => { if (!erasing) setEraseConfirmOpen(false); }}
          footer={<SheetActions>
            <Button variant="ghost" onClick={() => setEraseConfirmOpen(false)} disabled={erasing}>Cancel</Button>
            <Button variant="danger" onClick={handleEraseCustomerData} loading={erasing}>Erase Data</Button>
          </SheetActions>}
        >
          {eraseError && <p className="text-[12px] text-error mb-3">{eraseError}</p>}
          <p className="text-[13px] text-charcoal mb-2.5">
            This permanently clears <strong>{sel.name}</strong>'s tags/notes you've kept, and redacts their name/phone/address on this store's own past orders. This cannot be undone.
          </p>
          <p className="text-[11.5px] text-slate leading-[1.4]">
            Their account and order totals are untouched — the account is shared across every store they've shopped at, not owned by this one, and order records are kept for accounting.
          </p>
        </Modal>
      )}
    </>
  );
}
