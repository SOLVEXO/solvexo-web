import { Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { posWeb } from '@/api/services/posWeb';
import { posStore, type PosOfflineApproval } from '@/api/services/posStore';
import { ErrorLine } from './posCommon';
import { useApi, usePage } from './posHooks';
import { when } from './posFormat';
import { SectionTitle } from './PosSectionTitle';

/** Owner review: every approval a manager gave on a till that had no internet. */
export function PosOfflineApprovals({ storeId }: { storeId: string }) {
  const { page, setPage } = usePage(storeId);
  const { data, error, loading, reload } = useApi(() => posStore.offlineApprovals(storeId, page), `offline-approvals:${storeId}:${page}`);
  const { data: employees } = useApi(() => posWeb.employees(storeId), `employees:${storeId}`);
  const columns: TableColumn<PosOfflineApproval>[] = [
    { key: 'm', header: 'Approved by', render: (a) => employees?.find((e) => e._id === a.employeeId)?.name ?? 'Former team member' },
    { key: 'u', header: 'Used on the till', render: (a) => when(a.metadata?.at ?? a.createdAt) },
    { key: 'r', header: 'Received', render: (a) => when(a.createdAt) },
  ];
  return (
    <section>
      <SectionTitle title="Offline approvals" hint="Approvals a manager gave while a till had no internet. Check that each one was expected." />
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosOfflineApproval> columns={columns} data={data?.approvals ?? []} keyExtractor={(a) => a._id} loading={loading}
          emptyState={{ title: 'No offline approvals', description: 'Nothing was approved without internet.' }}
          pagination={{ page, total: data?.pagination.total ?? 0, perPage: 20, onChange: setPage, label: 'approvals' }} />
      )}
    </section>
  );
}
