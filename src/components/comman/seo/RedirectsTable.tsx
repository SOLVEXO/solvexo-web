import { inStoreZone } from '@/utils/storeTimeZone';
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Table, type TableColumn, type TablePagination } from '@/components/comman/ui/Table';
import { Badge } from '@/components/comman/ui/Badge';
import { Toggle } from '@/components/comman/ui/Toggle';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';

export interface RedirectRowData {
  _id:         string;
  source:      string;
  destination: string;
  statusCode:  number;
  isActive:    boolean;
  hitCount?:   number;
  lastHitAt?:  string | null;
}

/** "Never" for a rule nobody has used, else the date of the last visit that followed it. */
export function lastHitLabel(value?: string | null): string {
  if (!value) return 'Never';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 'Never' : d.toLocaleDateString(undefined, inStoreZone(d, { year: 'numeric', month: 'short', day: 'numeric' }));
}

interface RedirectsTableProps {
  data:             RedirectRowData[];
  loading?:         boolean;
  pagination?:      TablePagination;
  onEdit:           (row: RedirectRowData) => void;
  onDelete:         (row: RedirectRowData) => void | Promise<unknown>;
  onToggleActive:   (row: RedirectRowData, next: boolean) => void;
  className?:       string;
}

export function RedirectsTable({ data, pagination, onEdit, onDelete, onToggleActive, className }: RedirectsTableProps) {
  // Deleting a redirect breaks every old link that uses it, so it is always confirmed first.
  const [pendingDelete, setPendingDelete] = useState<RedirectRowData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try { await onDelete(pendingDelete); } finally { setDeleting(false); setPendingDelete(null); }
  };
  const columns: TableColumn<RedirectRowData>[] = [
    { key: 'source', header: 'Source', render: r => <span className="font-mono text-[12px]">{r.source}</span> },
    { key: 'destination', header: 'Destination', render: r => <span className="font-mono text-[12px]">{r.destination}</span> },
    { key: 'statusCode', header: 'Code', align: 'center', render: r => <Badge color="gray">{r.statusCode}</Badge> },
    { key: 'hitCount', header: 'Hits', align: 'right', render: r => r.hitCount ?? 0 },
    { key: 'lastHitAt', header: 'Last hit', render: r => <span className="text-slate text-[12px]">{lastHitLabel(r.lastHitAt)}</span> },
    {
      key: 'isActive', header: 'Active', align: 'center',
      render: r => <Toggle checked={r.isActive} onChange={next => onToggleActive(r, next)} size="sm" />,
    },
    {
      key: 'actions', header: '', align: 'right',
      render: r => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => onEdit(r)} className="p-1.5 rounded-md hover:bg-cream text-slate hover:text-carbon cursor-pointer border-0 bg-transparent" aria-label="Edit redirect">
            <Pencil size={13} />
          </button>
          <button onClick={() => setPendingDelete(r)} className="p-1.5 rounded-md hover:bg-error-bg text-slate hover:text-error cursor-pointer border-0 bg-transparent" aria-label="Delete redirect">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Table
        columns={columns}
        data={data}
        keyExtractor={r => r._id}
        pagination={pagination}
        className={className}
      />
      {pendingDelete && (
        <Modal
          title="Delete this redirect?"
          onClose={() => !deleting && setPendingDelete(null)}
          width={440}
          mobileSheet
          footer={
            <>
              <Button variant="ghost" size="sm" disabled={deleting} onClick={() => setPendingDelete(null)}>Keep it</Button>
              <Button variant="danger" size="sm" loading={deleting} onClick={confirmDelete}>Yes, delete</Button>
            </>
          }
        >
          <p className="text-[13px] text-carbon mb-2">Visitors who open the old link will no longer be sent to the new page.</p>
          <p className="text-[12px] text-slate font-mono break-all">{pendingDelete.source} → {pendingDelete.destination}</p>
          {(pendingDelete.hitCount ?? 0) > 0 && <p className="text-[12px] text-warning mt-2">This redirect was used {pendingDelete.hitCount} time{pendingDelete.hitCount === 1 ? '' : 's'}.</p>}
        </Modal>
      )}
    </>
  );
}
