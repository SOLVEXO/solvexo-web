import { useState, type ReactNode } from 'react';
import { Badge, Button, Input, Table, Toggle } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { posReleaseNotes, type PosReleaseNote } from '@/api/services/posReleaseNotes';
import { Confirm, ErrorLine } from '@/features/seller/store/Dashboard/StoreSection/pos/posCommon';
import { useApi } from '@/features/seller/store/Dashboard/StoreSection/pos/posHooks';
import { errText, when } from '@/features/seller/store/Dashboard/StoreSection/pos/posFormat';

/** The "What's new" notes the till shows after an update. */
export function AdminPosReleaseNotes({ tabs }: { tabs?: ReactNode }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posReleaseNotes.list(), 'pos-release-notes');
  const [editing, setEditing] = useState<PosReleaseNote | 'new' | null>(null);
  const [remove, setRemove] = useState<PosReleaseNote | null>(null);

  const columns: TableColumn<PosReleaseNote>[] = [
    { key: 'v', header: 'Version', render: (n) => <span className="font-semibold">{n.version}</span> },
    { key: 't', header: 'Title', render: (n) => n.title },
    { key: 'd', header: 'Published', render: (n) => when(n.publishedAt) },
    { key: 's', header: 'Status', render: (n) => <Badge color={n.active ? 'green' : 'gray'}>{n.active ? 'Shown' : 'Hidden'}</Badge> },
    { key: 'a', header: 'Actions', render: (n) => (
      <div className="flex gap-2"><Button size="xs" variant="outline" onClick={() => setEditing(n)}>Edit</Button><Button size="xs" variant="ghost" onClick={() => setRemove(n)}>Delete</Button></div>
    ) },
  ];

  return (
    <div>
      <AdminPageHeader title="Site Content" subtitle="What's new notes shown in the POS app" />
      {tabs}
      <div className="flex flex-col gap-3 px-4 pb-10 pt-5 sm:px-7">
        <div><Button size="sm" onClick={() => setEditing('new')}>Add note</Button></div>
        {error ? <ErrorLine message={error} onRetry={reload} /> : (
          <Table<PosReleaseNote> columns={columns} data={data ?? []} keyExtractor={(n) => n._id} loading={loading} emptyState={{ title: 'No release notes yet' }} />
        )}
      </div>
      {editing && <NoteDialog note={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {remove && <Confirm title={`Delete the ${remove.version} note?`} text="The till stops showing it." confirmLabel="Delete" onClose={() => setRemove(null)}
        onConfirm={async () => { await posReleaseNotes.remove(remove._id); toast.success('Deleted'); reload(); }} />}
    </div>
  );
}

function NoteDialog({ note, onClose, onSaved }: { note: PosReleaseNote | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [version, setVersion] = useState(note?.version ?? '');
  const [title, setTitle] = useState(note?.title ?? '');
  const [lines, setLines] = useState(note?.items.join('\n') ?? '');
  const [active, setActive] = useState(note?.active ?? true);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    const items = lines.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!/^\d+(\.\d+){1,3}$/.test(version.trim())) { setProblem('Version must look like 1.0.5.'); return; }
    if (!title.trim()) { setProblem('Give the note a title.'); return; }
    if (items.length > 12 || items.some((l) => l.length > 200)) { setProblem('At most 12 lines of 200 characters each.'); return; }
    setBusy(true); setProblem('');
    try {
      const body = { version: version.trim(), title: title.trim(), items, active };
      if (note) await posReleaseNotes.update(note._id, body); else await posReleaseNotes.create(body);
      toast.success('Saved'); onSaved(); onClose();
    } catch (e) { setProblem(errText(e)); setBusy(false); }
  }

  return (
    <Modal title={note ? 'Edit note' : 'New note'} onClose={onClose} width={520}>
      <div className="flex flex-col gap-3">
        <Input label="App version" placeholder="1.0.5" value={version} maxLength={20} onChange={(e) => setVersion(e.target.value)} />
        <Input label="Title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        <label className="flex flex-col gap-1 text-[13px] text-carbon">What changed (one per line)
          <textarea className="min-h-[140px] w-full rounded-lg border border-silver/50 p-3 text-[13px]" value={lines} onChange={(e) => setLines(e.target.value)} />
        </label>
        <div className="flex items-center gap-2 text-[13px] text-carbon"><Toggle checked={active} onChange={setActive} ariaLabel="Show in the till" /> Show in the till</div>
        {problem && <p role="alert" className="m-0 text-[13px] text-error">{problem}</p>}
        <div><Button size="sm" disabled={busy} onClick={() => void save()}>{busy ? 'Saving...' : 'Save'}</Button></div>
      </div>
    </Modal>
  );
}
