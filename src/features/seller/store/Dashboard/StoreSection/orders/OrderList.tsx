import { inStoreZone } from '@/utils/storeTimeZone';
import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BulkCourierModal } from '@/features/seller/store/Dashboard/courier/BulkCourierModal';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, AlertCircle, RefreshCw,
  DollarSign, Clock, TrendingUp, Printer,
} from 'lucide-react';
import { apiMarkOrderPaid, apiUpdateOrderStatus } from '@/api/services/orders';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { AppointmentsStrip } from './AppointmentsStrip';
import {
  Table,      type TableColumn,
  MetricCard,
  Badge,      StatusBadge,
  Card,
  Avatar,
  SearchInput,
  Modal,
  Field,
  Input,
  Select,
  Button,
} from '@/components/comman/ui';
import { useShippingCarriers } from '@/hooks/shipping/useShippingCarriers';
import { buildTrackingUrl } from '@/api/services/shipping';
import {
  apiGetSellerOrders,
  apiExportOrdersCsv,
  type SellerOrder,
  type SellerOrderStats,
} from '@/api/services/product';
import { formatAmount } from '@/utils/currency';
import { hasNavPermission } from '@/components/layouts/StoreLayout';
import { TokenStorage } from '@/api/services/auth';
import { apiGetSellerOrderDetail } from '@/api/services/product';
import { openOrderDocuments, toDocumentOrder, type DocKind, type DocumentOrder } from '@/utils/orderDocuments';
import { loadOrderFbr } from '@/utils/fbrInvoice';
import { cachedOrderDocuments, loadOrderDocuments } from '@/api/services/orderDocuments';

// ── Customer cell ──────────────────────────────────────────────────────────────
const CHANNEL_NAMES: Record<NonNullable<SellerOrder['channel']>, string> = {
  online: 'Online store', pos: 'Point of sale', draft: 'Draft order', exchange: 'Exchange', import: 'Imported',
};

function CustomerCell({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} size={30} />
      <div>
        <p className="text-[13px] font-medium text-charcoal mb-[1px]">{name}</p>
        <p className="text-[11px] text-slate">{email}</p>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function StoreOrderList() {
  const navigate = useNavigate();
  const { storeId, store } = useStoreWorkspace();

  const [orders,      setOrders]      = useState<SellerOrder[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [stats,       setStats]       = useState<SellerOrderStats | null>(null);
  const [page,        setPage]        = useState(1);
  const [search,      setSearch]      = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusF,     setStatusF]     = useState('');
  const [typeF,       setTypeF]       = useState('');
  const [channelF,    setChannelF]    = useState('');
  const [preorderOnly, setPreorderOnly] = useState(false);
  const [view, setView] = useState('');
  const [localOnly, setLocalOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [refreshKey,    setRefreshKey]    = useState(0);

  // Shipping an order requires a tracking number server-side — this modal is what
  // actually collects it before the status update is sent, instead of firing the
  // update immediately and letting it fail against that requirement.
  const [shippingOrder, setShippingOrder] = useState<SellerOrder | null>(null);
  const [trackingForm, setTrackingForm] = useState({ carrier: '', trackingNumber: '', trackingUrl: '' });
  const [trackingErrors, setTrackingErrors] = useState<{ carrier?: string; trackingNumber?: string }>({});
  const [submittingTracking, setSubmittingTracking] = useState(false);
  // Quick-pick from the seller's own saved Carriers list (Shipping page) — ''
  // means "type it manually", the original free-text behavior.
  const { carriers } = useShippingCarriers(storeId);
  const [selectedCarrierId, setSelectedCarrierId] = useState('');

  // Bulk selection (current page only) - cleared whenever the list reloads.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<null | 'print' | 'processing' | 'paid'>(null);
  const [bulkProgress, setBulkProgress] = useState('');
  const [bulkResult, setBulkResult] = useState<{ tone: 'success' | 'error'; message: string; failures: string[] } | null>(null);
  const staffUser = TokenStorage.getUser<{ role?: string; permissions?: string[] }>() as Parameters<typeof hasNavPermission>[0];
  const canPrint = hasNavPermission(staffUser, 'orders.view');
  const canFulfill = hasNavPermission(staffUser, 'orders.fulfill');
  const canRecordPayment = hasNavPermission(staffUser, 'orders.record_payment');
  const canBookCourier = hasNavPermission(staffUser, 'orders.buy_shipping_label');
  const { t: tc } = useTranslation();
  const [showBulkCourier, setShowBulkCourier] = useState(false);

  const LIMIT = 10;
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    // Search, status and type are applied by the SERVER over every order (paginated), not on the loaded page.
    apiGetSellerOrders(storeId, page, LIMIT, undefined, {
      status: statusF || undefined,
      type: typeF || undefined,
      channel: channelF || undefined,
      preorder: preorderOnly || undefined,
      view: view || undefined,
      localDelivery: localOnly || undefined,
      q: debouncedSearch.trim() || undefined,
    })
      .then(res => {
        if (cancelled) return;
        setOrders(res.data.orders ?? []);
        setSelected(new Set());
        setStats(res.data.stats);
        setTotalOrders(res.data.pagination.totalOrders);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load orders.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [storeId, page, refreshKey, debouncedSearch, statusF, typeF, channelF, preorderOnly, localOnly, view]);

  const handlePageChange = (p: number) => {
    setSelected(new Set());
    setBulkResult(null);
    setLoading(true);
    setError('');
    setPage(p);
  };

  // A new search / filter always starts from page 1.
  useEffect(() => { setPage(1); }, [debouncedSearch, statusF, typeF, channelF, preorderOnly, localOnly, view]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setRefreshKey(k => k + 1);
  };

  const [exporting, setExporting] = useState(false);
  const handleExportCsv = () => {
    setExporting(true);
    setError('');
    apiExportOrdersCsv(storeId, {
      status: statusF || undefined,
      type: typeF || undefined,
      channel: channelF || undefined,
    })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to export orders.'))
      .finally(() => setExporting(false));
  };

  const handleSubmitTracking = () => {
    if (!shippingOrder) return;
    const carrier = trackingForm.carrier.trim();
    const trackingNumber = trackingForm.trackingNumber.trim();
    const errors: { carrier?: string; trackingNumber?: string } = {};
    if (!carrier) errors.carrier = 'Carrier is required.';
    if (!trackingNumber) errors.trackingNumber = 'Tracking number is required.';
    if (Object.keys(errors).length) {
      setTrackingErrors(errors);
      return;
    }

    const orderId = shippingOrder.orderId;
    setSubmittingTracking(true);
    apiUpdateOrderStatus({
      orderId,
      storeId,
      status: 'shipped',
      tracking: {
        carrier,
        trackingNumber,
        trackingUrl: trackingForm.trackingUrl.trim(),
      },
    })
      .then(() => {
        setOrders(prev =>
          prev.map(x => x.orderId === orderId ? { ...x, status: 'shipped' } : x)
        );
        setShippingOrder(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to mark order as shipped.');
        setShippingOrder(null);
      })
      .finally(() => setSubmittingTracking(false));
  };

  const filtered = orders; // already filtered + searched server-side

  const selectedOrders = useMemo(() => orders.filter(o => selected.has(o.orderId)), [orders, selected]);
  const allSelected = orders.length > 0 && selectedOrders.length === orders.length;
  const pendingSelected = selectedOrders.filter(o => o.status === 'pending');

  const toggleOne = (id: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(orders.map(o => o.orderId)));

  const handleBulkPrint = async (kind: DocKind = 'slip') => {
    if (bulkBusy || selectedOrders.length === 0) return;
    setBulkBusy('print');
    setBulkResult(null);
    const targets = [...selectedOrders];
    const slips: DocumentOrder[] = [];
    const failures: string[] = [];
    for (let i = 0; i < targets.length; i += 5) {
      const batch = targets.slice(i, i + 5);
      setBulkProgress(`Loading ${Math.min(i + batch.length, targets.length)} of ${targets.length}...`);
      const [results, fbrs] = await Promise.all([
        Promise.allSettled(batch.map(o => apiGetSellerOrderDetail(storeId, o.orderId))),
        kind === 'invoice' ? Promise.all(batch.map(o => loadOrderFbr(storeId, o.orderId))) : Promise.resolve([] as DocumentOrder['fbr'][]),
      ]);
      results.forEach((r, idx) => {
        const o = batch[idx];
        if (r.status === 'fulfilled') slips.push({ ...toDocumentOrder(r.value.data, o.orderNumber), fbr: fbrs[idx] ?? null });
        else failures.push(`${o.orderNumber}: ${r.reason instanceof Error ? r.reason.message : 'failed to load'}`);
      });
    }
    let blocked = false;
    if (slips.length > 0) {
      const fallback = { name: store?.name ?? '', logo: store?.logo ?? null, contactEmail: null, phone: null, currency: store?.baseCurrency ?? null };
      const docs = cachedOrderDocuments(storeId) ?? await loadOrderDocuments(storeId, fallback);
      blocked = !openOrderDocuments(kind, slips, docs.settings, docs.store);
    }
    setBulkBusy(null);
    setBulkProgress('');
    if (blocked) {
      setBulkResult({ tone: 'error', message: 'Your browser blocked the print window. Allow pop-ups for this site and try again.', failures });
    } else if (failures.length > 0) {
      setBulkResult({
        tone: 'error',
        message: slips.length > 0
          ? `Opened ${slips.length} packing slip${slips.length !== 1 ? 's' : ''}; ${failures.length} failed.`
          : `Could not load any of the ${failures.length} selected orders.`,
        failures,
      });
    } else {
      setBulkResult({ tone: 'success', message: `Opened ${slips.length} packing slip${slips.length !== 1 ? 's' : ''}.`, failures: [] });
    }
  };

  const unpaidSelected = selectedOrders.filter(o => !o.isPaid && o.status !== 'cancelled' && o.status !== 'refunded');

  const handleBulkPaid = async () => {
    if (bulkBusy || unpaidSelected.length === 0) return;
    setBulkBusy('paid');
    setBulkResult(null);
    const targets = [...unpaidSelected];
    const failures: string[] = [];
    const done = new Set<string>();
    for (let i = 0; i < targets.length; i++) {
      setBulkProgress(`Updating ${i + 1} of ${targets.length}...`);
      try {
        await apiMarkOrderPaid(storeId, targets[i].orderId);
        done.add(targets[i].orderId);
      } catch (err: unknown) {
        failures.push(`${targets[i].orderNumber}: ${err instanceof Error ? err.message : 'failed'}`);
      }
    }
    setOrders(prev => prev.map(x => (done.has(x.orderId) ? { ...x, isPaid: true } : x)));
    setBulkBusy(null);
    setBulkProgress('');
    const skipped = selectedOrders.length - targets.length;
    setBulkResult({
      tone: failures.length > 0 ? 'error' : 'success',
      message: `${done.size} order${done.size !== 1 ? 's' : ''} marked as paid${failures.length ? `, ${failures.length} failed` : ''}${skipped ? `, ${skipped} skipped (already paid or closed)` : ''}.`,
      failures,
    });
  };

  // CSV of the selected rows (current page). Cells starting with = + - @ are prefixed so a spreadsheet never runs them as a formula.
  const handleBulkExport = () => {
    const cell = (v: unknown) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = selectedOrders.map(o => [o.orderNumber, o.date, o.customer?.name, o.customer?.email, o.status, o.isPaid ? 'paid' : 'unpaid', o.paymentType, o.amount, o.currency ?? store?.baseCurrency ?? ''].map(cell).join(','));
    const csv = ['Order,Date,Customer,Email,Status,Payment status,Payment type,Amount,Currency', ...rows].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'orders.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkProcessing = async () => {
    if (bulkBusy || pendingSelected.length === 0) return;
    setBulkBusy('processing');
    setBulkResult(null);
    const targets = [...pendingSelected];
    const skipped = selectedOrders.length - targets.length;
    const failures: string[] = [];
    let ok = 0;
    for (let i = 0; i < targets.length; i++) {
      setBulkProgress(`Updating ${i + 1} of ${targets.length}...`);
      try {
        await apiUpdateOrderStatus({ orderId: targets[i].orderId, storeId, status: 'processing' });
        ok++;
      } catch (err: unknown) {
        failures.push(`${targets[i].orderNumber}: ${err instanceof Error ? err.message : 'failed'}`);
      }
    }
    setBulkBusy(null);
    setBulkProgress('');
    setBulkResult({
      tone: failures.length > 0 ? 'error' : 'success',
      message: `${ok} order${ok !== 1 ? 's' : ''} marked as processing${failures.length ? `, ${failures.length} failed` : ''}${skipped ? `, ${skipped} skipped (not pending)` : ''}.`,
      failures,
    });
    if (ok > 0) setRefreshKey(k => k + 1);
  };

  // ── Columns ──────────────────────────────────────────────────────────────────
  const columns: TableColumn<SellerOrder>[] = [
    {
      key: 'select', header: '', width: '40px',
      render: o => (
        <span role="presentation" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} className="flex items-center">
          <input
            type="checkbox"
            checked={selected.has(o.orderId)}
            onChange={() => toggleOne(o.orderId)}
            disabled={bulkBusy !== null}
            aria-label={`Select order ${o.orderNumber}`}
            className="accent-brand-orange cursor-pointer"
          />
        </span>
      ),
    },
    {
      key: 'no', header: '#', width: '48px',
      render: (_, i) => (
        <span className="text-[12px] text-slate font-medium">
          {(page - 1) * LIMIT + i + 1}
        </span>
      ),
    },
    {
      key: 'orderNumber', header: 'Order',
      render: o => (
        <span className="text-[12px] font-bold text-brand-deep-orange font-mono">
          {o.orderNumber}
        </span>
      ),
    },
    {
      key: 'customer', header: 'Customer',
      render: o => <CustomerCell name={o.customer.name} email={o.customer.email} />,
    },
    {
      key: 'product', header: 'Product',
      render: o => (
        <span className="text-[13px] text-carbon max-w-[180px] truncate block">{o.product}</span>
      ),
    },
    {
      key: 'type', header: 'Type',
      render: o => (
        <Badge color={o.type === 'digital' ? 'blue' : 'orange'}>
          {o.type === 'digital' ? (o.productType === 'educational' ? 'Educational' : 'Digital') : 'Physical'}
        </Badge>
      ),
    },
    {
      key: 'channel', header: 'Channel',
      render: o => <span className="text-[12px] text-slate whitespace-nowrap">{CHANNEL_NAMES[o.channel ?? 'online']}</span>,
    },
    {
      key: 'date', header: 'Date',
      render: o => (
        <span className="text-[12px] text-slate whitespace-nowrap">
          {new Date(o.date).toLocaleDateString('en-PK', inStoreZone(o.date, { year: 'numeric', month: 'short', day: 'numeric' }))}
        </span>
      ),
    },
    {
      key: 'amount', header: 'Amount', align: 'right',
      render: o => (
        <div className="flex flex-col items-end leading-tight">
          <span className="text-[13px] font-bold text-charcoal whitespace-nowrap">
            {formatAmount(o.amount, o.currency ?? store?.baseCurrency)}
          </span>
          {/* Shopify parity: the customer's own currency under the store-currency total when the order was placed in another one. */}
          {o.orderCurrency && o.orderAmount != null && o.orderCurrency !== (o.currency ?? store?.baseCurrency) && (
            <span className="text-[11px] text-slate whitespace-nowrap" title={`Customer paid in ${o.orderCurrency}`}>
              {formatAmount(o.orderAmount, o.orderCurrency)} {o.orderCurrency}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'paymentType', header: 'Payment',
      render: o => (
        <div className="flex flex-col gap-[2px]">
          <span className="text-[12px] text-slate capitalize">{o.paymentType.replace(/_/g, ' ')}</span>
          {o.refundStatus && o.refundStatus !== 'none'
            ? <span className="text-[10px] font-semibold text-error">{o.refundStatus === 'refunded' ? 'Refunded' : 'Partially refunded'}</span>
            : o.isPaid
            ? <span className="text-[10px] font-semibold text-success">Paid</span>
            : <span className="text-[10px] font-semibold text-[#b36200]">Unpaid</span>
          }
        </div>
      ),
    },
    {
      key: 'status', header: 'Status',
      render: o => <StatusBadge status={o.status} />,
    },
  ];

  return (
    <>
      <StorePageHeader
        title="Orders"
        subtitle={loading ? 'Loading…' : `${totalOrders} order${totalOrders !== 1 ? 's' : ''}`}
        actions={
          <button
            onClick={handleExportCsv}
            disabled={exporting}
            className="flex items-center gap-1.5 bg-white text-graphite border border-bone rounded-[9px] px-4 py-[9px] text-[13px] font-medium cursor-pointer hover:bg-cream transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        }
      />

      <div className="px-4 lg:px-7 py-5 flex flex-col gap-5">

        <AppointmentsStrip storeId={storeId} />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricCard
            label="Total Orders"
            value={stats?.totalOrders ?? 0}
            icon={<ShoppingCart size={16} />}
            loading={loading && !stats}
          />
          <MetricCard
            label="Net sales (all time)"
            value={stats ? formatAmount(stats.revenue, store?.baseCurrency) : 0}
            icon={<DollarSign size={16} />}
            loading={loading && !stats}
          />
          <MetricCard
            label="Pending"
            value={stats?.pending ?? 0}
            icon={<Clock size={16} />}
            loading={loading && !stats}
          />
          <MetricCard
            label="Avg. Order"
            value={stats ? formatAmount(stats.avgOrder, store?.baseCurrency) : 0}
            icon={<TrendingUp size={16} />}
            loading={loading && !stats}
          />
        </div>

        {/* Error */}
        {error && (
          <div className="bg-error-bg border border-error-border rounded-[10px] px-4 py-3 flex items-center gap-3">
            <AlertCircle size={16} className="text-error shrink-0" />
            <span className="text-[13px] text-error flex-1">{error}</span>
            <button
              onClick={handleRetry}
              className="flex items-center gap-1 text-[12px] text-error font-semibold cursor-pointer"
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        )}

        {showBulkCourier && (
          <BulkCourierModal
            storeId={storeId}
            orders={selectedOrders.map(o => ({ orderId: o.orderId, orderNumber: o.orderNumber }))}
            onClose={() => setShowBulkCourier(false)}
            onDone={() => setRefreshKey(k => k + 1)}
          />
        )}

        {/* Table */}
        {!error && (
          <Card padding="none">
            <div className="px-4 sm:px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-[14px] font-bold text-charcoal shrink-0">All Orders</p>
                {(canPrint || canFulfill || canBookCourier) && orders.length > 0 && (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {bulkProgress && <span className="text-[12px] text-slate" role="status">{bulkProgress}</span>}
                    {selectedOrders.length > 0 && (
                      <>
                        {canPrint && (
                          <>
                          <Button variant="outline" size="sm" onClick={() => void handleBulkPrint('slip')} loading={bulkBusy === 'print'} disabled={bulkBusy !== null}>
                            <Printer size={13} /> Print packing slips
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => void handleBulkPrint('invoice')} disabled={bulkBusy !== null}>
                            <Printer size={13} /> Print invoices
                          </Button>
                          </>
                        )}
                        {canRecordPayment && (
                          <Button variant="outline" size="sm" onClick={() => void handleBulkPaid()} loading={bulkBusy === 'paid'} disabled={bulkBusy !== null || unpaidSelected.length === 0}>
                            Mark as paid{unpaidSelected.length > 0 ? ` (${unpaidSelected.length})` : ''}
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={handleBulkExport} disabled={bulkBusy !== null}>Export selected</Button>
                        {canBookCourier && (
                          <Button variant="outline" size="sm" onClick={() => setShowBulkCourier(true)} disabled={bulkBusy !== null}>
                            {tc('courier.bulkBook')}
                          </Button>
                        )}
                        {canFulfill && (
                          <Button
                            variant="outline" size="sm" onClick={handleBulkProcessing}
                            loading={bulkBusy === 'processing'}
                            disabled={bulkBusy !== null || pendingSelected.length === 0}
                          >
                            <RefreshCw size={13} /> Mark as processing{pendingSelected.length > 0 ? ` (${pendingSelected.length})` : ''}
                          </Button>
                        )}
                        <button
                          onClick={() => setSelected(new Set())}
                          disabled={bulkBusy !== null}
                          className="text-[12px] text-slate cursor-pointer hover:underline disabled:opacity-50"
                        >
                          Clear
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-end sm:ml-auto">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search orders…"
                  className="w-[180px] sm:w-[200px] shrink-0"
                />
                <button type="button" onClick={() => setFiltersOpen(true)} className="sm:hidden shrink-0 px-3 py-2 rounded-lg border border-bone bg-white text-[13px] text-charcoal cursor-pointer">
                  Filters{[statusF, typeF, channelF].filter(Boolean).length > 0 ? ` (${[statusF, typeF, channelF].filter(Boolean).length})` : ''}
                </button>
                <Select aria-label="Order views" value={preorderOnly ? 'preorders' : view} onChange={e => { const id = e.target.value; if (id === 'preorders') { setView(''); setPreorderOnly(true); } else { setPreorderOnly(false); setView(id); } }} variant="filter" wrapperClassName="shrink-0">
                  {([['', 'All'], ['unfulfilled', 'Unfulfilled'], ['unpaid', 'Unpaid'], ['open', 'Open'], ['preorders', 'Pre-orders'], ['cod_awaiting', 'COD awaiting confirmation']] as const).map(([id, label]) => (
                    <option key={id || 'all'} value={id}>{label}</option>
                  ))}
                </Select>
                <Select value={statusF || 'All Status'} onChange={e => setStatusF(e.target.value === 'All Status' ? '' : e.target.value)} variant="filter" wrapperClassName="max-sm:hidden shrink-0">
                  {['All Status', 'pending', 'processing', 'shipped', 'completed', 'cancelled'].map(o => (
                    <option key={o} value={o}>{o === 'All Status' ? 'All Status' : o.charAt(0).toUpperCase() + o.slice(1)}</option>
                  ))}
                </Select>
                <label className="flex items-center gap-1.5 text-[13px] text-charcoal cursor-pointer shrink-0">
                  <input type="checkbox" className="accent-brand-orange" checked={localOnly} onChange={e => setLocalOnly(e.target.checked)} /> Local delivery
                </label>
                <Select aria-label="Channel" value={channelF} onChange={e => setChannelF(e.target.value)} variant="filter" wrapperClassName="max-sm:hidden shrink-0">
                  <option value="">All channels</option>
                  {Object.entries(CHANNEL_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </Select>
                <Select value={typeF || 'All Types'} onChange={e => setTypeF(e.target.value === 'All Types' ? '' : e.target.value)} variant="filter" wrapperClassName="max-sm:hidden shrink-0">
                  {['All Types', 'digital', 'physical'].map(o => (
                    <option key={o} value={o}>{o === 'All Types' ? 'All Types' : o.charAt(0).toUpperCase() + o.slice(1)}</option>
                  ))}
                </Select>
                {(canPrint || canFulfill || canBookCourier) && orders.length > 0 && (
                  <label className="flex items-center gap-1.5 text-[13px] text-charcoal cursor-pointer shrink-0 whitespace-nowrap">
                    <input type="checkbox" className="accent-brand-orange cursor-pointer" checked={allSelected} onChange={toggleAll} disabled={bulkBusy !== null} />
                    {selectedOrders.length > 0 ? `${selectedOrders.length} selected` : 'Select all'}
                  </label>
                )}
              </div>
            </div>

            {bulkResult && (
              <div
                role="status"
                className={`mx-4 sm:mx-5 mt-3 rounded-[10px] px-4 py-3 text-[12.5px] border ${bulkResult.tone === 'success' ? 'bg-white border-bone text-charcoal' : 'bg-error-bg border-error-border text-error'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex-1">{bulkResult.message}</span>
                  <button onClick={() => setBulkResult(null)} className="text-[12px] font-semibold cursor-pointer">Dismiss</button>
                </div>
                {bulkResult.failures.length > 0 && (
                  <ul className="mt-2 list-disc pl-5">
                    {bulkResult.failures.map(f => <li key={f}>{f}</li>)}
                  </ul>
                )}
              </div>
            )}

            <Table
              columns={columns}
              data={filtered}
              keyExtractor={o => o.orderId}
              columnsKey="seller-orders"
              onRowClick={o => navigate(`/store/${storeId}/orders/detail/${o.orderId}`)}
              loading={loading}
              emptyState={{
                icon: <ShoppingCart size={30} className="text-brand-orange opacity-55" />,
                title: search || statusF || typeF || channelF ? 'No orders match your filters' : 'No orders yet',
                description:
                  search || statusF || typeF || channelF
                    ? 'Try adjusting your search or filters.'
                    : 'Orders from your store will appear here once customers start purchasing.',
              }}
              pagination={{
                page,
                total:    totalOrders,
                perPage:  LIMIT,
                onChange: handlePageChange,
                label:    'orders',
              }}
            />
          </Card>
        )}

      </div>

      {filtersOpen && (
        <Modal
          title="Filters"
          onClose={() => setFiltersOpen(false)}
          footer={<>
            <Button variant="outline" size="sm" onClick={() => { setStatusF(''); setTypeF(''); setChannelF(''); setView(''); setPreorderOnly(false); setLocalOnly(false); setFiltersOpen(false); }}>Reset</Button>
            <Button size="sm" onClick={() => setFiltersOpen(false)}>Done</Button>
          </>}
        >
          <div className="flex flex-col gap-3">
            <label className="text-[13px] text-slate">Status
              <Select value={statusF} onChange={e => setStatusF(e.target.value)} wrapperClassName="mt-1 w-full">
                {['', 'pending', 'processing', 'shipped', 'completed', 'cancelled'].map(o => <option key={o} value={o}>{o ? o.charAt(0).toUpperCase() + o.slice(1) : 'All Status'}</option>)}
              </Select>
            </label>
            <label className="text-[13px] text-slate">Channel
              <Select value={channelF} onChange={e => setChannelF(e.target.value)} wrapperClassName="mt-1 w-full">
                <option value="">All channels</option>
                {Object.entries(CHANNEL_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </Select>
            </label>
            <label className="text-[13px] text-slate">Type
              <Select value={typeF} onChange={e => setTypeF(e.target.value)} wrapperClassName="mt-1 w-full">
                {['', 'digital', 'physical'].map(o => <option key={o} value={o}>{o ? o.charAt(0).toUpperCase() + o.slice(1) : 'All Types'}</option>)}
              </Select>
            </label>
          </div>
        </Modal>
      )}

      {shippingOrder && (
        <Modal
          title={`Mark ${shippingOrder.orderNumber} as Shipped`}
          onClose={() => { if (!submittingTracking) setShippingOrder(null); }}
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setShippingOrder(null)} disabled={submittingTracking}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmitTracking} loading={submittingTracking}>
                Mark Shipped
              </Button>
            </>
          }
        >
          <p className="text-[12.5px] text-slate mb-4">
            Add the shipment's tracking details so the customer can follow their delivery.
          </p>
          {carriers.length > 0 && (
            <Field label="Carrier" hint="Pick a saved carrier to auto-build the tracking link, or choose Other to type it manually.">
              <Select
                value={selectedCarrierId}
                disabled={submittingTracking}
                onChange={e => {
                  const id = e.target.value;
                  setSelectedCarrierId(id);
                  const picked = carriers.find(c => c._id === id);
                  setTrackingForm(f => ({
                    ...f,
                    carrier: picked ? picked.name : '',
                    trackingUrl: picked ? buildTrackingUrl(picked.trackingUrlTemplate, f.trackingNumber) : f.trackingUrl,
                  }));
                }}
              >
                <option value="">Other (type manually)</option>
                {carriers.filter(c => c.isActive).map(c => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </Select>
            </Field>
          )}
          {(carriers.length === 0 || selectedCarrierId === '') && (
            <Field label={carriers.length > 0 ? 'Carrier name' : 'Carrier'} required error={trackingErrors.carrier}>
              <Input
                placeholder="e.g. DHL, FedEx, Local Courier"
                value={trackingForm.carrier}
                onChange={e => setTrackingForm(f => ({ ...f, carrier: e.target.value }))}
                disabled={submittingTracking}
              />
            </Field>
          )}
          <Field label="Tracking Number" required error={trackingErrors.trackingNumber}>
            <Input
              placeholder="e.g. 1Z999AA10123456784"
              value={trackingForm.trackingNumber}
              onChange={e => {
                const trackingNumber = e.target.value;
                const picked = carriers.find(c => c._id === selectedCarrierId);
                setTrackingForm(f => ({
                  ...f,
                  trackingNumber,
                  trackingUrl: picked?.trackingUrlTemplate ? buildTrackingUrl(picked.trackingUrlTemplate, trackingNumber) : f.trackingUrl,
                }));
              }}
              disabled={submittingTracking}
            />
          </Field>
          <Field label="Tracking Link" hint="Optional — lets the customer open the carrier's tracking page directly.">
            <Input
              type="url"
              placeholder="https://…"
              value={trackingForm.trackingUrl}
              onChange={e => setTrackingForm(f => ({ ...f, trackingUrl: e.target.value }))}
              disabled={submittingTracking}
            />
          </Field>
        </Modal>
      )}
    </>
  );
}
