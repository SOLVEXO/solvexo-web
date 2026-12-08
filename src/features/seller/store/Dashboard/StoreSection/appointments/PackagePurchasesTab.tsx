import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiCancelPendingPackage, apiListPackagePurchases, apiMarkPackagePaid, type PackagePurchaseRow } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { Button, Card, Select, StatusBadge, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { Modal } from '@/components/comman/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { money } from './money';

/**
 * Packages (bundles of sessions) a client bought. A package that is paid at the store waits here until the seller has been paid:
 * "Mark as paid" unlocks the sessions. Nothing here moves money, Solvexo only records that the seller was paid.
 */
export function PackagePurchasesTab({ storeId }: { storeId: string; currency?: string }) {
  const toast = useToast();
  const [status, setStatus] = useState('awaiting_payment');
  const [confirm, setConfirm] = useState<{ row: PackagePurchaseRow; kind: 'paid' | 'cancel' } | null>(null);
  const [busy, setBusy] = useState(false);
  const loaded = useKeyedLoad(() => apiListPackagePurchases(storeId, status || undefined), `pkgbuy:${storeId}:${status}`);

  async function run() {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === 'paid') await apiMarkPackagePaid(storeId, confirm.row._id); else await apiCancelPendingPackage(storeId, confirm.row._id);
      toast.success(confirm.kind === 'paid' ? 'Package unlocked' : 'Package cancelled');
      setConfirm(null); loaded.retry();
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }

  const columns: TableColumn<PackagePurchaseRow>[] = [
    { key: 'who', header: 'Client', render: (r) => <div><div className="font-medium">{r.buyerName || '—'}</div><div className="text-[12px] text-slate">{r.buyerEmail}</div></div> },
    { key: 'pkg', header: 'Package', render: (r) => <div><div>{r.packageName}</div><div className="text-[12px] text-slate">{r.serviceName} · {r.sessionsTotal} sessions</div></div> },
    { key: 'amt', header: 'Amount', render: (r) => (r.status === 'awaiting_payment' ? <span>{money(r.amountDue, r.currency)} <span className="text-slate">to collect</span></span> : <span>{money(r.amountPaid, r.currency)}</span>) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status === 'awaiting_payment' ? 'pending' : r.status} /> },
    { key: 'act', header: 'Actions', render: (r) => r.status === 'awaiting_payment' ? (
      <span className="flex gap-1.5"><Button size="xs" onClick={() => setConfirm({ row: r, kind: 'paid' })}>Mark as paid</Button><Button size="xs" variant="outline" onClick={() => setConfirm({ row: r, kind: 'cancel' })}>Cancel</Button></span>
    ) : <span className="text-slate">{r.status === 'active' ? `${r.sessionsRemaining} left` : ''}</span> },
  ];

  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="m-0 text-[12px] text-slate">Packages your clients bought. When a package is paid at the store, it waits here: press <b>Mark as paid</b> once you have been paid (cash, transfer, wallet) and the client can use the sessions. The money goes straight to you.</p>
      <label className="flex max-w-[260px] flex-col gap-1 text-[12px] text-slate">Show
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="awaiting_payment">Waiting for payment</option>
          <option value="active">Active</option>
          <option value="">All</option>
        </Select>
      </label>
      {loaded.error ? <p role="alert" className="m-0 text-[13px] text-error">{loaded.error} <button className="underline" onClick={loaded.retry}>Retry</button></p>
        : !loaded.data ? <p className="m-0 text-[13px] text-slate">Loading…</p>
        : !loaded.data.length ? <p className="m-0 text-[13px] text-slate">{status === 'awaiting_payment' ? 'Nothing is waiting for payment.' : 'No packages here yet.'}</p>
        : <Table columns={columns} data={loaded.data} keyExtractor={(r) => r._id} />}
      {confirm && (
        <Modal title={confirm.kind === 'paid' ? 'Mark this package as paid?' : 'Cancel this package?'} onClose={() => setConfirm(null)} width={440}
          footer={<><Button size="sm" variant="outline" onClick={() => setConfirm(null)}>Back</Button><Button size="sm" loading={busy} onClick={() => void run()}>{confirm.kind === 'paid' ? 'Yes, I was paid' : 'Yes, cancel it'}</Button></>}>
          <p className="m-0 text-[13px]">{confirm.kind === 'paid'
            ? `${confirm.row.buyerName || 'The client'} can use the ${confirm.row.sessionsTotal} sessions of "${confirm.row.packageName}" straight away, and the validity period starts today. Only press this once you have really received ${money(confirm.row.amountDue, confirm.row.currency)}.`
            : `The reservation of "${confirm.row.packageName}" is dropped. Nothing was charged.`}</p>
        </Modal>
      )}
    </Card>
  );
}
