import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiCreateResource, apiListResources, apiRemoveResource, apiRenameResource, type ServiceResource } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card, Input } from '@/components/comman/ui';

/** Rooms, chairs, treatment beds or machines. A service that needs one is only bookable while one of them is free. */
export function ResourcesPanel({ storeId }: { storeId: string }) {
  const toast = useToast();
  const list = useKeyedLoad<ServiceResource[]>(() => apiListResources(storeId), `resources:${storeId}`);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast.success(ok); list.retry(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Card padding="md" className="flex flex-col gap-3">
      <div>
        <p className="m-0 text-[14px] font-semibold text-carbon">Rooms &amp; equipment</p>
        <p className="m-0 mt-1 text-[12.5px] text-slate">Add the rooms, chairs or machines your appointments use (for example "Room 1", "Laser machine"). In a service, tick which ones it needs: two services can never use the same room at the same time.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1"><Input label="New room or equipment" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Room 1" /></div>
        <Button size="sm" loading={busy} disabled={!name.trim()} onClick={() => void run(async () => { await apiCreateResource(storeId, name.trim()); setName(''); }, 'Added')}>Add</Button>
      </div>
      {list.error ? <p role="alert" className="m-0 text-[13px] text-error">{list.error} <button className="underline" onClick={list.retry}>Retry</button></p>
        : (list.data ?? []).length === 0 ? <p className="m-0 text-[13px] text-slate">None yet. Optional: only needed when a place or machine can be used by one client at a time.</p>
        : (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {(list.data ?? []).map((r) => (
              <li key={r._id} className="flex flex-wrap items-center gap-2 rounded-lg border border-bone px-3 py-2 text-[13px]">
                {editId === r._id ? (
                  <>
                    <input aria-label="Name" value={editName} maxLength={80} onChange={(e) => setEditName(e.target.value)} className="h-8 flex-1 rounded-lg border border-bone px-2 text-[13px]" />
                    <Button size="xs" onClick={() => void run(async () => { await apiRenameResource(storeId, r._id, editName); setEditId(null); }, 'Saved')}>Save</Button>
                    <Button size="xs" variant="outline" onClick={() => setEditId(null)}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 font-medium text-carbon">{r.name}</span>
                    <Button size="xs" variant="outline" onClick={() => { setEditId(r._id); setEditName(r.name); }}>Rename</Button>
                    <Button size="xs" variant="outline" onClick={() => void run(() => apiRemoveResource(storeId, r._id), 'Removed')}>Remove</Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}
