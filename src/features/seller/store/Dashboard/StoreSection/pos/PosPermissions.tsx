import { useState } from 'react';
import { Badge, Button, Card, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { TokenStorage } from '@/api/services/auth';
import { posWeb, type PosLimit, type PosPermissionAction, type PosPermissionsData } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, fromMinor, toMinor } from './posFormat';

const ROLES = ['cashier', 'manager', 'owner'] as const;
type Role = (typeof ROLES)[number];
const isStaff = () => TokenStorage.getUser<{ role?: string }>()?.role === 'staff';

/** The till's rules: which of its three roles may do what, and how big an action may be before a manager or the owner has to approve it. */
export function PosPermissions({ storeId }: { storeId: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Matrix storeId={storeId} />
      <Limits storeId={storeId} />
    </div>
  );
}

// ── Who may do what ────────────────────────────────────────────────────────

interface Draft { roles: Role[]; approval: { enabled: boolean; approver: string }[] }
const draftOf = (a: PosPermissionAction): Draft => ({
  roles: a.roles as Role[],
  approval: a.approval.map((x) => ({ enabled: x.enabled !== false, approver: x.approver ?? x.defaultApprover ?? 'manager' })),
});
const same = (x: Draft, y: Draft) => JSON.stringify({ r: [...x.roles].sort(), a: x.approval }) === JSON.stringify({ r: [...y.roles].sort(), a: y.approval });

function Matrix({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.permissions(storeId), `perm:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  // a new version of the data (after a save) rebuilds the editor from it
  return <MatrixEditor key={data.version} storeId={storeId} data={data} onSaved={reload} />;
}

function MatrixEditor({ storeId, data, onSaved }: { storeId: string; data: PosPermissionsData; onSaved: () => void }) {
  const toast = useToast();
  const canEdit = data.canEdit && !isStaff();
  const original = Object.fromEntries(data.actions.map((a) => [a.action, draftOf(a)])) as Record<string, Draft>;
  const [draft, setDraft] = useState<Record<string, Draft>>(original);
  const [preset, setPreset] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<'reset' | 'preset' | null>(null);
  const changed = data.actions.filter((a) => !a.pinned && !same(draft[a.action], original[a.action]));

  const toggleRole = (action: string, role: Role) => setDraft((d) => {
    const cur = d[action]; const has = cur.roles.includes(role);
    return { ...d, [action]: { ...cur, roles: has ? cur.roles.filter((r) => r !== role) : [...cur.roles, role] } };
  });
  const setApproval = (action: string, i: number, patch: Partial<Draft['approval'][number]>) => setDraft((d) => ({ ...d, [action]: { ...d[action], approval: d[action].approval.map((x, j) => (j === i ? { ...x, ...patch } : x)) } }));

  async function save() {
    setBusy(true); setError('');
    try {
      const changes = Object.fromEntries(changed.map((a) => [a.action, { roles: draft[a.action].roles, approval: draft[a.action].approval }]));
      await posWeb.savePermissions(storeId, { changes, expectedVersion: data.version });
      toast.success('Rules saved'); onSaved();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 text-[14px] font-semibold text-carbon">Who may do what at the till</h3>
        <p className="m-0 text-[12px] text-slate">The owner can always do everything. Tick the roles that may do each action; some actions also need a manager or the owner to approve them above a limit.{!canEdit && ' Only the store owner can change these rules.'}</p>
      </div>
      {canEdit && data.presets.length > 0 && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-64"><Select aria-label="Starting point" value={preset} onChange={(e) => setPreset(e.target.value)}><option value="">Start from a ready-made set...</option>{data.presets.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</Select></div>
          <Button size="sm" variant="outline" disabled={!preset} onClick={() => setConfirm('preset')}>Apply</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm('reset')}>Back to the defaults</Button>
        </div>
      )}
      {preset && data.presets.find((p) => p.key === preset)?.summary && <p className="m-0 text-[12px] text-slate">{data.presets.find((p) => p.key === preset)?.summary}</p>}
      <div className="overflow-x-auto rounded-lg border border-bone">
        <table className="w-full min-w-[640px] border-collapse text-[13px]">
          <thead><tr className="bg-mist text-left text-[12px] text-slate"><th className="px-3 py-2 font-medium">Action</th>{ROLES.map((r) => <th key={r} className="px-3 py-2 text-center font-medium capitalize">{r}</th>)}</tr></thead>
          <tbody>
            {data.actions.map((a) => {
              const d = draft[a.action];
              const edited = !a.pinned && !same(d, original[a.action]);
              return (
                <tr key={a.action} className="border-t border-bone align-top">
                  <td className="px-3 py-2">
                    <p className="m-0 text-carbon">{a.label} {a.changed && <Badge color="blue" size="sm">Changed</Badge>} {edited && <Badge color="orange" size="sm">Not saved</Badge>}</p>
                    {a.approval.map((ap, i) => (
                      <div key={i} className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-slate">
                        <label className="flex items-center gap-1.5"><input type="checkbox" disabled={!canEdit || a.pinned} checked={d.approval[i]?.enabled ?? true} onChange={(e) => setApproval(a.action, i, { enabled: e.target.checked })} />
                          {ap.always ? 'Always needs approval from' : `Above "${ap.limitLabel ?? ap.limit}" needs approval from`}</label>
                        <div className="w-36"><Select aria-label="Who approves" disabled={!canEdit || a.pinned || !(d.approval[i]?.enabled ?? true)} value={d.approval[i]?.approver ?? 'manager'} onChange={(e) => setApproval(a.action, i, { approver: e.target.value })}>
                          <option value="manager">a manager</option><option value="owner">the owner</option>
                        </Select></div>
                      </div>
                    ))}
                  </td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2 text-center">
                      <input type="checkbox" aria-label={`${r} may: ${a.label}`} checked={r === 'owner' ? true : d.roles.includes(r)} disabled={!canEdit || a.pinned || r === 'owner'} onChange={() => toggleRole(a.action, r)} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      {canEdit && <div className="flex items-center gap-2"><Button size="sm" onClick={() => void save()} disabled={busy || changed.length === 0}>{busy ? 'Saving...' : `Save${changed.length ? ` (${changed.length} change${changed.length === 1 ? '' : 's'})` : ''}`}</Button>{changed.length > 0 && <Button size="sm" variant="ghost" onClick={() => setDraft(original)}>Undo my changes</Button>}</div>}
      {confirm === 'reset' && <Confirm title="Go back to the defaults?" text="Every rule returns to the standard set. Tills pick this up the next time they sync." confirmLabel="Reset rules" onClose={() => setConfirm(null)} onConfirm={async () => { await posWeb.resetPermissions(storeId, {}); toast.success('Rules reset'); onSaved(); }} />}
      {confirm === 'preset' && <Confirm title="Apply this set?" text="It replaces the rules you changed with the ready-made set." confirmLabel="Apply" danger={false} onClose={() => setConfirm(null)} onConfirm={async () => { await posWeb.applyPermissionPreset(storeId, { preset, expectedVersion: data.version }); toast.success('Rules applied'); onSaved(); }} />}
    </section>
  );
}

// ── Approval limits ────────────────────────────────────────────────────────

function Limits({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.approvalLimits(storeId), `limits:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return null;
  return <LimitsForm key={JSON.stringify(data.limits.map((l) => l.value))} storeId={storeId} limits={data.limits} currency={data.currency} exp={data.currencyExponent} onSaved={reload} />;
}

function LimitsForm({ storeId, limits, currency, exp, onSaved }: { storeId: string; limits: PosLimit[]; currency: string; exp: number; onSaved: () => void }) {
  const toast = useToast();
  const canEdit = !isStaff();
  const show = (l: PosLimit) => (l.kind === 'minor' ? fromMinor(l.value, exp) : String(l.value));
  const [vals, setVals] = useState<Record<string, string>>(Object.fromEntries(limits.map((l) => [l.key, show(l)])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = limits.filter((l) => vals[l.key] !== show(l));
  async function save() {
    const body: Record<string, number> = {};
    for (const l of changed) {
      const n = l.kind === 'minor' ? toMinor(vals[l.key], exp) : Number(vals[l.key]);
      if (!Number.isSafeInteger(n) || n < 0) { setError(`"${l.label}" must be a number, zero or more.`); return; }
      body[l.key] = n;
    }
    setBusy(true); setError('');
    try { await posWeb.saveApprovalLimits(storeId, body); toast.success('Limits saved'); onSaved(); } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 text-[14px] font-semibold text-carbon">Approval limits</h3>
        <p className="m-0 text-[12px] text-slate">Above these amounts the till asks a manager or the owner to approve. Money amounts are in {currency}.{!canEdit && ' Only the store owner can change them.'}</p>
      </div>
      <Card padding="md">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {limits.map((l) => (
            <div key={l.key}>
              <Input label={l.label} inputMode="decimal" leftAddon={l.kind === 'minor' ? currency : undefined} disabled={!canEdit} value={vals[l.key]} onChange={(e) => setVals((v) => ({ ...v, [l.key]: e.target.value }))} />
              <p className="m-0 mt-1 text-[11px] text-slate">Standard: {l.kind === 'minor' ? fromMinor(l.defaultValue, exp) : l.defaultValue}</p>
            </div>
          ))}
        </div>
        {error && <p role="alert" className="m-0 mt-2 text-[13px] text-error">{error}</p>}
        {canEdit && <div className="mt-3"><Button size="sm" onClick={() => void save()} disabled={busy || changed.length === 0}>{busy ? 'Saving...' : 'Save limits'}</Button></div>}
      </Card>
    </section>
  );
}
