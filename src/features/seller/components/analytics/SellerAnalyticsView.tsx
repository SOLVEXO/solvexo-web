import { useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, DollarSign, Package, Users, Globe2, Activity, FileBarChart2 } from 'lucide-react';
import { TabBar, type Tab } from '@/components/comman/ui';
import { useUrlKeepAliveTabs } from '@/hooks/useUrlKeepAliveTabs';
import { AnalyticsFilterBar } from '@/components/comman/analytics/AnalyticsFilterBar';
import { SavedReportsPanel } from './SavedReportsPanel';
import { useSellerAnalyticsExport } from '@/hooks/seller/useSellerAnalytics';
import type { SellerExportSection, SellerExportParams } from '@/api/services/analytics/analytics';
import type { SupportedCurrency } from '@/api/services/store';
import {
  CSV_SECTION_OPTIONS,
  DEFAULT_SELLER_ANALYTICS_FILTERS,
  TAB_TO_CSV_SECTION,
  toSellerAnalyticsParams,
} from './sellerAnalyticsFilters';
import { SellerOverviewTab } from './tabs/SellerOverviewTab';
import { SellerRevenueTab } from './tabs/SellerRevenueTab';
import { SellerProductsTab } from './tabs/SellerProductsTab';
import { SellerCustomersTab } from './tabs/SellerCustomersTab';
import { SellerTrafficPaymentsTab } from './tabs/SellerTrafficPaymentsTab';
import { SellerSessionsTab } from './tabs/SellerSessionsTab';
import { SellerReportsTab } from './tabs/SellerReportsTab';

const TABS: Tab[] = [
  { id: 'overview',  label: 'Overview',  icon: <LayoutDashboard size={14} /> },
  { id: 'sessions',  label: 'Sessions & Conversion', icon: <Activity size={14} /> },
  { id: 'revenue',   label: 'Revenue',   icon: <DollarSign size={14} /> },
  { id: 'products',  label: 'Products',  icon: <Package size={14} /> },
  { id: 'customers', label: 'Customers', icon: <Users size={14} /> },
  { id: 'traffic',   label: 'Traffic & Payments', icon: <Globe2 size={14} /> },
  { id: 'reports',   label: 'Reports', icon: <FileBarChart2 size={14} /> },
];

interface SellerAnalyticsViewProps {
  /** `null` means "every store the seller owns" — the cross-store view. */
  storeId: string | null;
  /** Passed in by the caller rather than resolved here — this component is
   *  shared across two different layout trees (StoreLayout's per-store page
   *  and SellerLayout's cross-store page) that each source "the current
   *  store's currency" from a different context, and only one of those
   *  contexts (`ActiveStoreProvider`) is actually mounted under SellerLayout.
   *  Calling that hook unconditionally here crashed every visit to the
   *  per-store Analytics page. `null` (cross-store "All Stores" view) means
   *  no single currency can be shown correctly — tabs fall back to a plain
   *  "$" in that case, since the underlying analytics aggregation doesn't
   *  yet convert/group multi-store amounts by currency (a real backend gap,
   *  not something this display alone can safely resolve). */
  currency: SupportedCurrency | null;
}

/**
 * The full analytics dashboard for one store, or for every store the seller owns
 * — shared by `StoreAnalytics` (routed at `/store/:storeId/analytics`,
 * always one store from the URL) and `SellerAnalytics` (routed at
 * `/seller/analytics`, storeId from a store picker that also offers "All Stores").
 * Mirrors the `AdminAnalytics` page structure 1:1 (filter bar + TabBar + tab panels)
 * scoped down to the 5 tabs the seller-side backend module actually supports.
 * Export (PDF/CSV) stays single-store only — hidden when `storeId` is null.
 */
export function SellerAnalyticsView({ storeId, currency }: SellerAnalyticsViewProps) {
  const { activeTab, setActiveTab, isVisited, paneClassName } = useUrlKeepAliveTabs('overview', { allowed: TABS.map((t) => t.id) });
  const [filters, setFilters] = useState(DEFAULT_SELLER_ANALYTICS_FILTERS);
  const [csvSection, setCsvSection] = useState(TAB_TO_CSV_SECTION.overview);
  const { exportReport, exporting, exportingFormats, error: exportError } = useSellerAnalyticsExport();

  useEffect(() => { setCsvSection(TAB_TO_CSV_SECTION[activeTab] ?? 'revenue'); }, [activeTab]);

  const params = useMemo(() => toSellerAnalyticsParams(filters, storeId), [filters, storeId]);

  return (
    <div className="flex flex-col gap-5">
      <AnalyticsFilterBar
        filters={filters}
        onChange={setFilters}
        exporting={exporting}
        exportingFormats={exportingFormats}
        onExportPdf={() => exportReport({ ...params, format: 'pdf' })}
        onExportCsv={() => exportReport({ ...params, format: 'csv', section: csvSection as SellerExportSection })}
        csvSections={CSV_SECTION_OPTIONS}
        csvSection={csvSection}
        onCsvSectionChange={setCsvSection}
        showExport={!!storeId}
      />
      {exportError && <p role="alert" className="text-[12px] text-error -mt-3">{exportError}</p>}

      {storeId && (
        <SavedReportsPanel
          storeId={storeId}
          currentParams={{ ...params, format: 'csv', section: csvSection as SellerExportSection }}
          onRun={(config: SellerExportParams) => {
            setFilters(f => ({
              ...f,
              range: (config.range as typeof f.range) ?? f.range,
              from: config.from ?? f.from,
              to: config.to ?? f.to,
              compareToPreviousPeriod: config.compareToPreviousPeriod ?? f.compareToPreviousPeriod,
            }));
            if (config.section) setCsvSection(config.section);
            // A saved config has no storeId of its own — run it for THIS store (it used to fail every time).
            exportReport({ ...config, storeId });
          }}
        />
      )}

      <TabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />

      {isVisited('overview')  && <div className={paneClassName('overview')}><SellerOverviewTab params={params} compareToPreviousPeriod={filters.compareToPreviousPeriod} currency={currency} /></div>}
      {isVisited('sessions')  && <div className={paneClassName('sessions')}><SellerSessionsTab params={params} storeId={storeId} /></div>}
      {isVisited('revenue')   && <div className={paneClassName('revenue')}><SellerRevenueTab params={params} currency={currency} /></div>}
      {isVisited('products')  && <div className={paneClassName('products')}><SellerProductsTab params={params} currency={currency} /></div>}
      {isVisited('customers') && <div className={paneClassName('customers')}><SellerCustomersTab params={params} currency={currency} /></div>}
      {isVisited('reports')   && <div className={paneClassName('reports')}><SellerReportsTab params={params} storeId={storeId} compare={filters.compareToPreviousPeriod} exporting={exportingFormats.includes('csv')} onExportCsv={section => exportReport({ ...params, format: 'csv', section })} /></div>}
      {isVisited('traffic')   && <div className={paneClassName('traffic')}><SellerTrafficPaymentsTab params={params} currency={currency} /></div>}
    </div>
  );
}
