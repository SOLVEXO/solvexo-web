import { useState } from 'react';
import { Badge, Button, Card, CopyIconButton, Input, Select, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosApiKey } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, when } from './posFormat';

const SCOPE_LABEL: Record<string, string> = { 'sales:read': 'Read sales', 'inventory:read': 'Read stock', 'accounting:read': 'Read accounting' };

/** Owner only: keys that let another program read this store's POS data, and whether the till can receive push messages. */
export function PosApiKeys({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posStore.apiKeys(storeId), `pos-keys:${storeId}`);
  const push = useApi(() => posStore.pushStatus(), 'pos-push');
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<string[]>([]);
  const [days, setDays] = useState(90);
  const [created, setCreated] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [revoke, setRevoke] = useState<PosApiKey | null>(null);

  async function create() {
    if (!name.trim()) { setProblem('Give the key a name, for example the program it is for.'); return; }
    if (!scopes.length) { setProblem('Choose at least one thing the key may read.'); return; }
    setBusy(true); setProblem('');
    try {
      const { key } = await posStore.createApiKey(storeId, { name: name.trim(), scopes, expiresInDays: days });
      setCreated(key); setName(''); setScopes([]); reload();
    } catch (e) { setProblem(errText(e)); } finally { setBusy(false); }
  }

  const columns: TableColumn<PosApiKey>[] = [
    { key: 'n', header: 'Name', render: (k) => <span className="font-semibold">{k.name}</span> },
    { key: 'p', header: 'Starts with', render: (k) => <code>sxk_{k.prefix}</code> },
    { key: 's', header: 'May', render: (k) => k.scopes.map((s) => SCOPE_LABEL[s] ?? s).join(', ') },
    { key: 'u', header: 'Last used', render: (k) => (k.lastUsedAt ? when(k.lastUsedAt) : 'Never') },
    { key: 'e', header: 'Expires', render: (k) => when(k.expiresAt) },
    { key: 't', header: 'Status', render: (k) => <Badge color={k.status === 'active' ? 'green' : 'gray'}>{k.status}</Badge> },
    { key: 'a', header: 'Actions', render: (k) => (k.status === 'active' ? <Button size="xs" variant="danger" onClick={() => setRevoke(k)}>Revoke</Button> : null) },
  ];

  return (
    <div className="flex flex-col gap-4">
      {push.data && <p className="m-0 text-[13px] text-carbon">Push messages to the till: <Badge color={push.data.ready ? 'green' : 'gray'}>{push.data.ready ? 'Ready' : 'Not configured'}</Badge></p>}
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Create a key</h3>
        <div className="flex max-w-[460px] flex-col gap-3">
          <Input label="Name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
          {(data?.scopes ?? []).map((s) => (
            <label key={s} className="flex items-center gap-2 text-[13px] text-carbon">
              <input type="checkbox" className="accent-brand-orange" checked={scopes.includes(s)} onChange={(e) => setScopes((all) => (e.target.checked ? [...all, s] : all.filter((x) => x !== s)))} /> {SCOPE_LABEL[s] ?? s}
            </label>
          ))}
          <Select label="Expires after" value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
            <option value="30">30 days</option><option value="90">90 days</option><option value="365">1 year</option>
          </Select>
          {problem && <p role="alert" className="m-0 text-[13px] text-error">{problem}</p>}
          <div><Button size="sm" onClick={() => void create()} disabled={busy}>{busy ? 'Creating...' : 'Create key'}</Button></div>
        </div>
        {created && (
          <div role="status" className="mt-3 rounded-lg border border-silver/40 p-3 text-[13px] text-carbon">
            <p className="m-0 mb-1 font-semibold">Copy the key now. It is shown only once.</p>
            <div className="flex items-center gap-2"><code className="min-w-0 break-all">{created}</code><CopyIconButton value={created} title="Copy key" /></div>
          </div>
        )}
      </Card>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosApiKey> columns={columns} data={data?.keys ?? []} keyExtractor={(k) => k.id} loading={loading} emptyState={{ title: 'No keys yet' }} />
      )}
      {revoke && <Confirm title={`Revoke ${revoke.name}?`} text="Programs using this key stop working at once. This cannot be undone." confirmLabel="Revoke" onClose={() => setRevoke(null)}
        onConfirm={async () => { await posStore.revokeApiKey(storeId, revoke.id); toast.success('Key revoked'); reload(); }} />}
    </div>
  );
}
