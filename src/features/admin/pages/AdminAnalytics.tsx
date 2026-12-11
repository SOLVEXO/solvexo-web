import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, DollarSign, Store, Users, Package, ShoppingCart, CreditCard, TrendingUp,
} from 'lucide-react';
import { Button, TabBar, type Tab } from '@/components/comman/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAdminAnalyticsExport } from '@/hooks/admin/useAdminAnalytics';
import { AnalyticsFilterBar } from '@/components/comman/analytics/AnalyticsFilterBar';
import type { ExportSection } from '@/api/services/analytics/adminAnalytics';
import { apiSearchStores } from '@/api/services/search';
import { apiListAdminUsers } from '@/api/services/users/adminUsers';
import {
  CSV_SECTION_OPTIONS,
  DEFAULT_ANALYTICS_FILTERS,
  GRANULARITY_OPTIONS,
  TAB_TO_CSV_SECTION,
  toBaseAnalyticsParams,
} from '../components/analytics/analyticsFilters';
import { EntitySearchSelect, type EntityOption } from '../components/analytics/EntitySearchSelect';
import { OverviewTab } from './analytics/OverviewTab';
import { RevenueTab } from './analytics/RevenueTab';
import { SellersTab } from './analytics/SellersTab';
import { CustomersTab } from './analytics/CustomersTab';
import { ProductsTab } from './analytics/ProductsTab';
import { OrdersTab } from './analytics/OrdersTab';
import { PaymentsTab } from './analytics/PaymentsTab';
import { PlatformTab } from './analytics/PlatformTab';
import { useKeepAliveTabs } from '@/hooks/useKeepAliveTabs';

async function searchStoresByName(query: string): Promise<EntityOption[]> {
  const res = await apiSearchStores(query, 1, 8);
  return res.data.stores.map(s => ({ id: s.storeId, label: s.name, sub: `/${s.slug}` }));
}

async function searchSellersByName(query: string): Promise<EntityOption[]> {
  // apiListAdminUsers is sellers-only now (see AdminUsersService's doc
  // comment) — no `role` filter needed/accepted any more.
  const res = await apiListAdminUsers({ search: query, limit: 8 });
  return res.data.items.map(u => ({ id: u.id, label: u.name || u.email, sub: u.email }));
}

const TABS: Tab[] = [
  { id: 'overview',  label: 'Overview',  icon: <LayoutDashboard size={14} /> },
  { id: 'revenue',   label: 'Revenue',   icon: <DollarSign size={14} /> },
  { id: 'sellers',   label: 'Sellers',   icon: <Store size={14} /> },
  { id: 'customers', label: 'Customers', icon: <Users size={14} /> },
  { id: 'products',  label: 'Products',  icon: <Package size={14} /> },
  { id: 'orders',    label: 'Orders',    icon: <ShoppingCart size={14} /> },
  { id: 'payments',  label: 'Payments',  icon: <CreditCard size={14} /> },
  { id: 'platform',  label: 'Platform',  icon: <TrendingUp size={14} /> },
];

/**
 * The power-user report: full filter bar (custom ranges, compare-to-previous,
 * store/seller drill-down, PDF/CSV export) + every section as its own tab —
 * distinct from `AdminOverview` (`/admin`), the fixed-range glance dashboard
 * with no filter chrome. Same 8 tab components/hooks/endpoints as before
 * (zero duplicated logic), just switched via an underline `TabBar` here.
 */
export function AdminAnalytics() {
  usePageTitle('Analytics');
  const { activeTab, setActiveTab, isVisited, paneClassName } = useKeepAliveTabs('overview');
  const [filters, setFilters] = useState(DEFAULT_ANALYTICS_FILTERS);
  const [csvSection, setCsvSection] = useState(TAB_TO_CSV_SECTION.overview);
  const { exportReport, exporting, exportingFormats, error: exportError } = useAdminAnalyticsExport();

  // Re-point the CSV section at whatever's most relevant to the tab the user just opened —
  // but only as a default; `setCsvSection` below still lets them override it explicitly.
  useEffect(() => { setCsvSection(TAB_TO_CSV_SECTION[activeTab] ?? 'revenue'); }, [activeTab]);

  const params = useMemo(() => toBaseAnalyticsParams(filters), [filters]);

  return (
    <div className="px-4 sm:px-7 pt-6 pb-8 flex flex-col gap-5">
      <div>
        <h1 className="text-[18px] font-bold text-charcoal mb-[3px]">Platform Analytics</h1>
        <p className="text-[12px] text-slate">Marketplace-wide revenue, sellers, customers, products, orders, payments & growth.</p>
      </div>

      <AnalyticsFilterBar
        filters={filters}
        onChange={setFilters}
        exporting={exporting}
        exportingFormats={exportingFormats}
        onExportPdf={() => exportReport({ ...params, format: 'pdf' })}
        onExportCsv={() => exportReport({ ...params, format: 'csv', section: csvSection as ExportSection })}
        granularityOptions={GRANULARITY_OPTIONS}
        granularity={filters.granularity}
        onGranularityChange={v => setFilters({ ...filters, granularity: v as typeof filters.granularity })}
        csvSections={CSV_SECTION_OPTIONS}
        csvSection={csvSection}
        onCsvSectionChange={setCsvSection}
        advanced={
          <>
            <EntitySearchSelect
              label="Store"
              placeholder="Search by store name…"
              selectedId={filters.storeId}
              onSelect={opt => setFilters({ ...filters, storeId: opt?.id ?? '' })}
              search={searchStoresByName}
            />
            <EntitySearchSelect
              label="Seller"
              placeholder="Search by seller name…"
              selectedId={filters.sellerId}
              onSelect={opt => setFilters({ ...filters, sellerId: opt?.id ?? '' })}
              search={searchSellersByName}
            />
            {(filters.storeId || filters.sellerId) && (
              <Button variant="ghost" size="sm" onClick={() => setFilters({ ...filters, storeId: '', sellerId: '' })}>
                Clear
              </Button>
            )}
          </>
        }
      />
      {exportError && <p role="alert" className="text-[12px] text-error">{exportError}</p>}

      <TabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {isVisited('overview')  && <div className={paneClassName('overview')}><OverviewTab params={params} compareToPreviousPeriod={filters.compareToPreviousPeriod} /></div>}
      {isVisited('revenue')   && <div className={paneClassName('revenue')}><RevenueTab params={params} compareToPreviousPeriod={filters.compareToPreviousPeriod} /></div>}
      {isVisited('sellers')   && <div className={paneClassName('sellers')}><SellersTab params={params} /></div>}
      {isVisited('customers') && <div className={paneClassName('customers')}><CustomersTab params={params} /></div>}
      {isVisited('products')  && <div className={paneClassName('products')}><ProductsTab params={params} /></div>}
      {isVisited('orders')    && <div className={paneClassName('orders')}><OrdersTab params={params} /></div>}
      {isVisited('payments')  && <div className={paneClassName('payments')}><PaymentsTab params={params} /></div>}
      {isVisited('platform')  && <div className={paneClassName('platform')}><PlatformTab params={params} /></div>}
    </div>
  );
}
