import { apiSellerWaitlist, type WaitlistRow } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { Card, StatusBadge, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';

/** People waiting for a day to open up. They are emailed automatically when a slot frees. */
export function WaitlistTab({ storeId }: { storeId: string }) {
  const loaded = useKeyedLoad(() => apiSellerWaitlist(storeId), `waitlist:${storeId}`);
  const columns: TableColumn<WaitlistRow>[] = [
    { key: 'who', header: 'Client', render: (r) => <div><div className="font-medium">{r.customerName || '—'}</div><div className="text-[12px] text-slate">{r.customerEmail}</div></div> },
    { key: 'service', header: 'Service', render: (r) => r.serviceName },
    { key: 'date', header: 'Wants', render: (r) => r.date },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="m-0 text-[12px] text-slate">When a full day gets a free time (a cancellation, a reschedule), everyone waiting for that day is emailed a link to book it. The first to book gets it.</p>
      {loaded.error ? <p role="alert" className="m-0 text-[13px] text-error">{loaded.error} <button className="underline" onClick={loaded.retry}>Retry</button></p> : !loaded.data ? <p className="m-0 text-[13px] text-slate">Loading…</p> : !loaded.data.length ? (
        <p className="m-0 text-[13px] text-slate">Nobody is waiting right now.</p>
      ) : <Table columns={columns} data={loaded.data} keyExtractor={(r) => r._id} />}
    </Card>
  );
}
