import { useCallback } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Lock } from 'lucide-react';
import { EmptyState, TabBar } from '@/components/comman/ui';
import { can } from '@/hooks/auth/useCan';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { PosOverview } from './PosOverview';
import { PosSales } from './PosSales';
import { PosShifts } from './PosShifts';
import { PosPeople } from './PosPeople';
import { PosReports } from './PosReports';
import { PosCash } from './PosCash';
import { PosCustomers } from './PosCustomers';
import { PosAttendance } from './PosAttendance';
import { PosCatalog } from './PosCatalog';
import { PosSettings } from './PosSettings';
import { PosInsightsTab } from './PosInsightsTab';
import { PosOnlineOrders } from './PosOnlineOrders';
import { useOwnerPosFeatures } from './posCaps';
import { activePosTab, visiblePosTabs, type PosTab } from './posTabs';

/**
 * ONE page for the POS back office, in tabs. The till is the POS app; here the owner (and staff with `pos.*` permissions) watch the shop and
 * manage it. Plan: POS is part of Grow and up; on Basic the sidebar item is hidden and the page URL shows the upgrade page (`GatedOutlet`).
 */
export default function PosHub() {
  const { storeId } = useStoreWorkspace();
  const { has } = useOwnerPosFeatures();
  const allowed = visiblePosTabs((perm) => can(perm));
  // Insights comes from an owner-only route, so it is added here and not in the permission list.
  const visible: { id: PosTab; label: string }[] = [
    ...allowed,
    ...(has('onlineOrders') ? [{ id: 'orders' as const, label: 'Online orders' }] : []),
    ...(has('insights') ? [{ id: 'insights' as const, label: 'Insights' }] : []),
  ];
  const [chosen, setTab] = useUrlTab<PosTab>(visible[0]?.id ?? 'overview', { clear: ['view'] });
  const tab = activePosTab(chosen, visible);
  const change = useCallback((id: string) => setTab(id as PosTab), [setTab]);
  return (
    <>
      <StorePageHeader title="POS" subtitle="Sales, shifts, cash and team of your shop. Selling happens on the POS app." />
      <div className="flex w-full flex-col gap-4 px-4 pb-8 pt-5 lg:px-7">
        {visible.length === 0 ? <EmptyState icon={<Lock size={22} />} title="No access" description="Your role does not include any POS permission." /> : (
          <>
            {/* Wide screens show every tab (a second row if needed); phones keep the sideways swipe. */}
            <TabBar tabs={visible.map((t) => ({ id: t.id, label: t.label }))} active={tab} onChange={change} className="lg:[&>div]:min-w-0 lg:[&>div]:flex-wrap" />
            {tab === 'overview' && <PosOverview storeId={storeId} />}
            {tab === 'sales' && <PosSales storeId={storeId} />}
            {tab === 'shifts' && <PosShifts storeId={storeId} />}
            {tab === 'cash' && <PosCash storeId={storeId} />}
            {tab === 'customers' && <PosCustomers storeId={storeId} />}
            {tab === 'people' && <PosPeople storeId={storeId} />}
            {tab === 'attendance' && <PosAttendance storeId={storeId} />}
            {tab === 'catalog' && <PosCatalog storeId={storeId} />}
            {tab === 'reports' && <PosReports storeId={storeId} />}
            {tab === 'settings' && <PosSettings storeId={storeId} />}
            {tab === 'orders' && <PosOnlineOrders storeId={storeId} courier={has('courierOrders')} />}
            {tab === 'insights' && <PosInsightsTab storeId={storeId} email={has('insightsEmail')} />}
          </>
        )}
      </div>
    </>
  );
}
