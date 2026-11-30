import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { PlanUpgradeNeeded } from '@/components/layouts/PlanUpgradeNeeded';
import { planGateFor } from '@/components/layouts/planGate';
import { hasNavPermission } from '@/components/layouts/navConfig';
import { TabBar, type Tab } from '@/components/comman/ui/TabBar';
import { TokenStorage } from '@/api/services/auth';
import StoreMobileApp from './MobileApp';

const ConnectedAppsHub = lazy(() => import('@/features/seller/store/Dashboard/StoreSection/appPlatform/ConnectedAppsHub'));

const TABS: Tab[] = [
  { id: 'mobile', label: 'Mobile apps' },
  { id: 'connected', label: 'Connected apps' },
];

/** One place for every kind of app: Solvexo POS + the store's own branded app, and third-party connected apps. */
export default function AppsHub() {
  const { storeId, entitlements } = useStoreWorkspace();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'connected' ? 'connected' : 'mobile';
  const user = TokenStorage.getUser<{ role?: 'admin' | 'seller' | 'staff' | 'user'; permissions?: string[] }>();
  const isStaff = user?.role === 'staff';
  const canSeeConnected = hasNavPermission(user as never, ['apps.view', 'apps.manage']);
  const tabs = canSeeConnected ? TABS : TABS.slice(0, 1);
  const gate = planGateFor(entitlements, 'apiWebhooksAllowed');

  return (
    <>
      <StorePageHeader title="Apps" subtitle="Solvexo POS, your own store app, and apps you connect to your store" />
      <div className="px-4 lg:px-7 pt-5 pb-10 w-full flex flex-col gap-5">
        {tabs.length > 1 && (
          <TabBar tabs={tabs} active={tab} onChange={(id) => setParams(id === 'mobile' ? {} : { tab: id }, { replace: true })} />
        )}
        {tab === 'mobile' || !canSeeConnected ? (
          <StoreMobileApp embedded />
        ) : gate.blocked ? (
          <PlanUpgradeNeeded storeId={storeId} requiredPlan={gate.requiredPlan} canUpgrade={!isStaff} />
        ) : (
          <Suspense fallback={null}><ConnectedAppsHub embedded /></Suspense>
        )}
      </div>
    </>
  );
}
