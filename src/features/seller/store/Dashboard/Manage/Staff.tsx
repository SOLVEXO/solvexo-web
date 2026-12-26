import { inStoreZone } from '@/utils/storeTimeZone';
import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Check, X, ShieldCheck, KeyRound, Trash2 } from 'lucide-react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { EmptyState, Badge, Modal, Toggle, Select } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';
import client from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { isStaffSession } from '@/hooks/auth/useCan';
import {
  apiListStaff, apiCreateStaff, apiUpdateStaff, apiDeactivateStaff, apiReactivateStaff, apiDeleteStaff, apiResendStaffInvite,
  apiListRoles, apiCreateRole, apiUpdateRole, apiDeleteRole,
  apiListApprovals, apiApproveRequest, apiRejectRequest,
  STAFF_PERMISSIONS, PERMISSION_LABELS, groupPermissions,
  type StaffMember, type Role, type StaffPermission, type ApprovalRequestItem, type StaffInviteResult,
} from '@/api/services/staff';

const EMPTY_STAFF_FORM = { name: '', email: '', role: 'staff' as 'staff' | 'manager', roleId: '' };
/** "2 hours ago" / "3 days ago" — short, dependency-free. */
function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

const EMPTY_ROLE_FORM = { name: '', description: '', permissions: [] as StaffPermission[] };

/** Real, store-wide Staff RBAC management — Shopify-parity Roles (a named,
 *  reusable permission bundle — see the `Role` schema) assigned to staff,
 *  plus the approvals queue for large/damage stock adjustments. Its own
 *  top-level page (`/store/:storeId/staff`, Settings nav group) — moved out
 *  of the Inventory Hub, which is where it originally landed (a real
 *  architectural mismatch: Staff permissions now gate nearly every store
 *  section — Orders/Products/Finance/Settings/etc, not just Inventory — so
 *  burying management for them inside one module's tab bar was misleading).
 *  This is the SELLER-side management surface (reachable from the seller's
 *  own existing dashboard session) — a staff member's own login is at
 *  `/staff-login/:storeId` (see `StaffLoginPage.tsx`), a separate, real
 *  login distinct from the seller's own. */
export default function StaffPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { storeId } = useStoreWorkspace();
  const [subTab, setSubTab] = useUrlTab<'staff' | 'roles'>('staff', { param: 'view', allowed: ['staff', 'roles'] });
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvalBusy, setApprovalBusy] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');

  // `allSettled`, not `all` — these 3 calls are independent (Staff/Roles/
  // Approvals), so one of them failing (e.g. a real backend error, or a
  // transient network blip) must never silently blank out the other two,
  // or hide whatever just happened in a create/edit action that calls this
  // to refresh. Previously a single failed call here rejected the whole
  // `Promise.all`, so e.g. a successful "Create Role" would close its modal
  // (optimistic) but the new role would never actually show up in the list
  // — no visible error, just "nothing happened" — exactly the reported bug.
  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setLoadError('');
    Promise.allSettled([apiListStaff(storeId), apiListRoles(storeId), apiListApprovals(storeId, 'pending')])
      .then(([s, r, a]) => {
        const errors: string[] = [];
        if (s.status === 'fulfilled') setStaff(s.value.data); else errors.push(`Staff list: ${s.reason instanceof Error ? s.reason.message : 'failed to load'}`);
        if (r.status === 'fulfilled') setRoles(r.value.data); else errors.push(`Roles list: ${r.reason instanceof Error ? r.reason.message : 'failed to load'}`);
        if (a.status === 'fulfilled') setApprovals(a.value.data); else errors.push(`Approvals: ${a.reason instanceof Error ? a.reason.message : 'failed to load'}`);
        if (errors.length > 0) setLoadError(errors.join(' · '));
      })
      .finally(() => setLoading(false));
  }, [storeId]);

  useEffect(() => { load(); }, [load]);

  // Pick up changes made elsewhere (e.g. a staff member accepting their invite)
  // whenever the owner comes back to this tab.
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') load(true); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const roleName = (roleId: string | null) => roles.find(r => r._id === roleId)?.name ?? 'No role assigned';

  const handleApprove = async (id: string) => {
    setApprovalBusy(id);
    try { await apiApproveRequest(storeId, id); load(); } finally { setApprovalBusy(null); }
  };
  const handleReject = async (id: string) => {
    setApprovalBusy(id);
    try { await apiRejectRequest(storeId, id); load(); } finally { setApprovalBusy(null); }
  };

  return (
    <>
      {!embedded && (
        <StorePageHeader title="Staff" subtitle="Give staff their own scoped login and control what they can access across the whole store." />
      )}

      <div className="px-4 lg:px-7 pt-4 pb-8 flex flex-col gap-6">
        {loadError && (
          <div className="bg-error-bg border border-error/30 rounded-lg px-3.5 py-2.5 text-[12px] text-error">
            Couldn't fully refresh this page — {loadError}
          </div>
        )}

        {/* ── Pending approvals ────────────────────────────────────────── */}
        {approvals.length > 0 && (
          <div className="bg-white rounded-xl border border-brand-orange/30 overflow-hidden">
            <div className="px-4 py-3 border-b border-bone bg-brand-pale-orange flex items-center gap-2">
              <ShieldCheck size={15} className="text-brand-deep-orange" />
              <p className="text-[13px] font-bold text-charcoal">Pending Approvals ({approvals.length})</p>
            </div>
            <div className="divide-y divide-bone">
              {approvals.map(a => (
                <div key={a._id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-3">
                  <div className="min-w-0">
                    <p className="text-[12.5px] pointer-coarse:text-[15px] font-semibold text-charcoal sm:truncate">{a.summary}</p>
                    <p className="text-[11px] pointer-coarse:text-[13px] text-slate">Requested by {a.requestedByName ?? 'a staff member'} · {new Date(a.createdAt).toLocaleString(undefined, inStoreZone(a.createdAt))}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 shrink-0 sm:justify-end">
                    <Button size="xs" variant="outline" icon={<X size={12} />} onClick={() => handleReject(a._id)} loading={approvalBusy === a._id}>Reject</Button>
                    <Button size="xs" variant="primary" icon={<Check size={12} />} onClick={() => handleApprove(a._id)} loading={approvalBusy === a._id}>Approve</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Staff / Roles sub-tabs ───────────────────────────────────── */}
        <div className="flex gap-1">
          {(['staff', 'roles'] as const).map(t => (
            <button key={t} type="button" onClick={() => setSubTab(t)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border cursor-pointer pointer-coarse:min-h-11 ${subTab === t ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-slate'}`}>
              {t === 'staff' ? 'Staff Members' : 'Roles'}
            </button>
          ))}
        </div>

        {subTab === 'staff'
          ? <StaffList storeId={storeId} staff={staff} roles={roles} loading={loading} roleName={roleName} onChanged={load} />
          : <RolesList storeId={storeId} roles={roles} loading={loading} onChanged={load} />}
      </div>
    </>
  );
}

// ── Staff Members ──────────────────────────────────────────────────────

function StaffList({ storeId, staff, roles, loading, roleName, onChanged }: {
  storeId: string; staff: StaffMember[]; roles: Role[]; loading: boolean;
  roleName: (roleId: string | null) => string; onChanged: () => void;
}) {
  const [formOpen, setFormOpen] = useState<StaffMember | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY_STAFF_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openNew = () => { setForm(EMPTY_STAFF_FORM); setError(''); setFormOpen('new'); };
  const openEdit = (member: StaffMember) => {
    setForm({ name: member.name, email: member.email, role: member.role, roleId: member.roleId ?? '' });
    setError('');
    setFormOpen(member);
  };

  const handleSave = async () => {
    if (!formOpen) return;
    setError('');
    if (formOpen === 'new' && (!form.name.trim() || !form.email.trim())) {
      setError('Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      if (formOpen === 'new') {
        const res = await apiCreateStaff(storeId, { name: form.name, email: form.email, role: form.role, roleId: form.roleId || undefined });
        showInviteResult(form.email, res);
      } else {
        await apiUpdateStaff(storeId, formOpen._id, { name: form.name, role: form.role, roleId: form.roleId || undefined });
      }
      setFormOpen(null);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState<{ ok: boolean; text: string; inviteUrl?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const showInviteResult = (email: string, res: StaffInviteResult) => {
    setCopied(false);
    setNotice(res.emailSent
      ? { ok: true, text: `Invite emailed to ${email}. If they can't find it, ask them to check their spam/junk folder.`, inviteUrl: res.inviteUrl }
      : { ok: false, text: `We couldn't send the invite email to ${email}. Share the invite link with them directly, or try Resend Invite.`, inviteUrl: res.inviteUrl });
  };
  const copyInviteLink = async (url: string) => {
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setActionError('Could not copy — select the link and copy it manually.'); }
  };
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StaffMember | null>(null);
  // Owner only: which staff members use two-factor (the reset button appears for them).
  const [tfStaff, setTfStaff] = useState<Set<string>>(new Set());
  const [confirmReset, setConfirmReset] = useState<StaffMember | null>(null);
  const owner = !isStaffSession();
  const loadTf = useCallback(() => {
    if (!owner) return;
    (client.get(ENDPOINTS.MEMBER_TWO_FACTOR.POLICY(storeId)) as Promise<{ data?: { staffWithTwoFactor?: string[] } }>)
      .then((r) => setTfStaff(new Set(r.data?.staffWithTwoFactor ?? []))).catch(() => undefined);
  }, [owner, storeId]);
  useEffect(() => { loadTf(); }, [loadTf, staff.length]);
  const handleResetTwoFactor = async (member: StaffMember) => {
    await runAction(member._id, async () => { await client.post(ENDPOINTS.MEMBER_TWO_FACTOR.RESET_STAFF(storeId, member._id), {}); loadTf(); });
    setConfirmReset(null);
  };

  const runAction = async (id: string, fn: () => Promise<unknown>) => {
    setActionError('');
    setBusyId(id);
    try { await fn(); onChanged(); }
    catch (err: unknown) { setActionError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'); }
    finally { setBusyId(null); }
  };
  const handleDeactivate = (member: StaffMember) => runAction(member._id, () => apiDeactivateStaff(storeId, member._id));
  const handleReactivate = (member: StaffMember) => runAction(member._id, () => apiReactivateStaff(storeId, member._id));
  const handleDelete = async (member: StaffMember) => {
    await runAction(member._id, () => apiDeleteStaff(storeId, member._id));
    setConfirmDelete(null);
  };

  const [resendingId, setResendingId] = useState<string | null>(null);
  const handleResendInvite = async (member: StaffMember) => {
    setResendingId(member._id);
    setActionError('');
    try { const res = await apiResendStaffInvite(storeId, member._id); showInviteResult(member.email, res); onChanged(); }
    catch (err: unknown) { setActionError(err instanceof Error ? err.message : 'Could not resend the invite.'); }
    finally { setResendingId(null); }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className="text-[12px] pointer-coarse:text-[13px] text-slate max-w-[520px]">
          Invite staff to their own store-scoped login (at <code className="text-[11px]">/staff-login/{storeId}</code>) with only the Role's permissions — they set their own password from the invite email. You always have full access regardless of what's set here.
        </p>
        <Button size="sm" className="self-start sm:self-auto" icon={<Plus size={13} />} onClick={openNew} disabled={roles.length === 0}>Invite Staff</Button>
      </div>
      {roles.length === 0 && !loading && (
        <p className="text-[12px] text-slate bg-cream rounded-lg px-3 py-2">Create a Role first (see the Roles tab above) before inviting staff.</p>
      )}

      {notice && (
        <div role="status" className={`rounded-lg border px-3.5 py-2.5 text-[12px] flex flex-wrap items-center justify-between gap-2 ${notice.ok ? 'bg-success-bg border-success/30 text-charcoal' : 'bg-error-bg border-error/30 text-error'}`}>
          <span className="min-w-0">{notice.text}</span>
          <span className="flex items-center gap-2 shrink-0">
            {notice.inviteUrl && <Button size="xs" variant="outline" onClick={() => copyInviteLink(notice.inviteUrl!)}>{copied ? 'Link copied' : 'Copy invite link'}</Button>}
            <Button size="xs" variant="ghost" onClick={() => setNotice(null)}>Dismiss</Button>
          </span>
        </div>
      )}
      {actionError && <div role="alert" className="bg-error-bg border border-error/30 rounded-lg px-3.5 py-2.5 text-[12px] text-error">{actionError}</div>}

      {loading ? null : staff.length === 0 ? (
        <EmptyState icon={<Users size={28} className="text-brand-orange opacity-55" />} title="No staff accounts yet" description="Invite one to give a warehouse worker or manager their own scoped login." action={roles.length > 0 ? { label: 'Invite Staff', onClick: openNew, icon: <Plus size={14} /> } : undefined} />
      ) : (
        <div className="bg-white rounded-xl border border-bone divide-y divide-bone overflow-hidden">
          {staff.map(member => {
            const pending = !member.inviteAcceptedAt;
            const expired = pending && !!member.inviteTokenExpiresAt && new Date(member.inviteTokenExpiresAt).getTime() < Date.now();
            const invitedLine = !pending
              ? `Joined ${timeAgo(member.inviteAcceptedAt)}`
              : expired ? 'Invite link expired — resend it' : member.inviteSentAt ? `Invite sent ${timeAgo(member.inviteSentAt)} · waiting for them to accept` : 'Waiting for them to accept';
            return (
              <div key={member._id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-3">
                <button type="button" onClick={() => openEdit(member)} className="min-w-0 flex-1 text-left bg-transparent border-none cursor-pointer">
                  <p className="text-[13px] pointer-coarse:text-[15px] font-semibold text-charcoal sm:truncate">{member.name} <span className="text-slate font-normal">· {member.email}</span></p>
                  <p className="text-[11px] pointer-coarse:text-[13px] text-slate">{roleName(member.roleId)} · {invitedLine}</p>
                </button>
                <div className="flex items-center justify-between gap-2 shrink-0 sm:justify-end">
                  <div className="shrink-0">
                    {pending
                      ? <Badge color={expired ? 'gray' : 'orange'} size="sm">{expired ? 'Invite expired' : 'Invite pending'}</Badge>
                      : <Badge color={member.status === 'active' ? 'green' : 'gray'} size="sm">{member.status === 'active' ? 'Active' : 'Inactive'}</Badge>}
                  </div>
                  <div className="flex items-center gap-2">
                    {owner && tfStaff.has(member._id) && (
                      <Button size="xs" variant="ghost" icon={<ShieldCheck size={12} />} loading={busyId === member._id} onClick={() => setConfirmReset(member)} aria-label={`Reset two-factor for ${member.name}`}>Reset 2FA</Button>
                    )}
                    {pending && member.status === 'active' && (
                      <Button size="xs" variant="ghost" loading={resendingId === member._id} onClick={() => handleResendInvite(member)}>Resend Invite</Button>
                    )}
                    {!pending && member.status === 'active' && (
                      <Button size="xs" variant="ghost" loading={busyId === member._id} onClick={() => handleDeactivate(member)}>Deactivate</Button>
                    )}
                    {member.status !== 'active' && (
                      <Button size="xs" variant="outline" loading={busyId === member._id} onClick={() => handleReactivate(member)}>Reactivate</Button>
                    )}
                    <Button size="xs" variant="ghost" icon={<Trash2 size={12} className="pointer-coarse:size-4" />} onClick={() => setConfirmDelete(member)}>Delete</Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmReset && (
        <Modal title={`Reset two-factor for ${confirmReset.name}?`} onClose={() => setConfirmReset(null)} footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(null)}>Cancel</Button>
            <Button variant="primary" loading={busyId === confirmReset._id} onClick={() => handleResetTwoFactor(confirmReset)}>Reset two-factor</Button>
          </>
        }>
          <p className="text-[13px] text-charcoal">Use this when <strong>{confirmReset.email}</strong> lost their phone and their recovery codes. Their authenticator and recovery codes stop working; they sign in with their password and can set two-factor up again. This is recorded in your activity log.</p>
        </Modal>
      )}

      {confirmDelete && (
        <Modal title={`Delete ${confirmDelete.name}?`} onClose={() => setConfirmDelete(null)} footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="primary" loading={busyId === confirmDelete._id} onClick={() => handleDelete(confirmDelete)}>Delete staff account</Button>
          </>
        }>
          <p className="text-[13px] text-charcoal">This permanently removes <strong>{confirmDelete.email}</strong> and signs them out immediately. You can invite the same email again later.</p>
        </Modal>
      )}

      {formOpen && (
        <Modal title={formOpen === 'new' ? 'Invite Staff' : 'Edit Staff'} onClose={() => setFormOpen(null)} footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(null)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>{formOpen === 'new' ? 'Send Invite' : 'Save'}</Button>
          </>
        }>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="staff-form-name" className="text-[12px] font-medium text-graphite mb-1 block">Name</label>
              <input id="staff-form-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border border-bone rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-orange/40" />
            </div>
            <div>
              <label htmlFor="staff-form-email" className="text-[12px] font-medium text-graphite mb-1 block">Email</label>
              <input id="staff-form-email" type="email" value={form.email} disabled={formOpen !== 'new'} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="w-full border border-bone rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-orange/40 disabled:bg-cream disabled:text-slate" />
              {formOpen === 'new' && <p className="text-[11px] text-slate mt-1">They'll get an email at this address to set their own password.</p>}
            </div>
            <div>
              <label htmlFor="staff-form-role" className="text-[12px] font-medium text-graphite mb-1 block">Role</label>
              <Select id="staff-form-role" value={form.roleId} onChange={e => setForm(f => ({ ...f, roleId: e.target.value }))} wrapperClassName="w-full">
                <option value="">— Select a Role —</option>
                {roles.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
              </Select>
              <p className="text-[11px] text-slate mt-1">Manage what each Role can do from the Roles tab.</p>
            </div>
            <div>
              <span className="text-[12px] font-medium text-graphite mb-1 block">Label</span>
              <div className="flex gap-2">
                {(['staff', 'manager'] as const).map(r => (
                  <button key={r} type="button" onClick={() => setForm(f => ({ ...f, role: r }))}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border cursor-pointer ${form.role === r ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-slate'}`}>
                    {r === 'manager' ? 'Manager' : 'Staff'}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="text-[12px] text-error">{error}</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Roles ───────────────────────────────────────────────────────────────

function RolesList({ storeId, roles, loading, onChanged }: { storeId: string; roles: Role[]; loading: boolean; onChanged: () => void }) {
  const [formOpen, setFormOpen] = useState<Role | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY_ROLE_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openNew = () => { setForm(EMPTY_ROLE_FORM); setError(''); setFormOpen('new'); };
  const openEdit = (role: Role) => {
    // Ignore keys the app no longer has — sending them back would fail validation.
    setForm({ name: role.name, description: role.description ?? '', permissions: role.permissions.filter((p): p is StaffPermission => (STAFF_PERMISSIONS as readonly string[]).includes(p)) });
    setError('');
    setFormOpen(role);
  };

  const setGroup = (items: StaffPermission[], on: boolean) => {
    setForm(f => ({ ...f, permissions: on ? Array.from(new Set([...f.permissions, ...items])) : f.permissions.filter(x => !items.includes(x as StaffPermission)) }));
  };
  const togglePermission = (p: StaffPermission) => {
    setForm(f => ({ ...f, permissions: f.permissions.includes(p) ? f.permissions.filter(x => x !== p) : [...f.permissions, p] }));
  };

  const handleSave = async () => {
    if (!formOpen) return;
    setError('');
    if (!form.name.trim()) { setError('A role name is required.'); return; }
    setSaving(true);
    try {
      if (formOpen === 'new') {
        await apiCreateRole(storeId, { name: form.name, description: form.description || undefined, permissions: form.permissions });
      } else {
        await apiUpdateRole(storeId, formOpen._id, { name: form.name, description: form.description || undefined, permissions: form.permissions });
      }
      setFormOpen(null);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (role: Role) => {
    try { await apiDeleteRole(storeId, role._id); onChanged(); } catch { /* surfaced via the role staying in the list */ }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className="text-[12px] pointer-coarse:text-[13px] text-slate max-w-[520px]">
          A Role is a named, reusable bundle of permissions — assign it to multiple staff instead of picking permissions one-by-one (matches Shopify's own Role model).
        </p>
        <Button size="sm" className="self-start sm:self-auto" icon={<Plus size={13} />} onClick={openNew}>New Role</Button>
      </div>

      {loading ? null : (
        <div className="bg-white rounded-xl border border-bone divide-y divide-bone overflow-hidden">
          {roles.map(role => (
            <div key={role._id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-3">
              <button type="button" onClick={() => openEdit(role)} className="min-w-0 flex-1 text-left bg-transparent border-none cursor-pointer">
                <p className="text-[13px] pointer-coarse:text-[15px] font-semibold text-charcoal flex flex-wrap items-center gap-1.5 sm:flex-nowrap sm:truncate">
                  <KeyRound size={12} className="text-slate shrink-0" />
                  {role.name}
                  {role.isPreset && <Badge color="blue" size="sm">Preset</Badge>}
                </p>
                <p className="text-[11px] pointer-coarse:text-[13px] text-slate">{role.permissions.length} permission{role.permissions.length !== 1 ? 's' : ''}{role.description ? ` · ${role.description}` : ''}</p>
              </button>
              {!role.isPreset && (
                <Button size="xs" className="self-start sm:self-auto" variant="ghost" icon={<Trash2 size={12} className="pointer-coarse:size-4" />} onClick={() => handleDelete(role)}>Delete</Button>
              )}
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <Modal width={1000} title={formOpen === 'new' ? 'New Role' : `Edit "${formOpen.name}"`} onClose={() => setFormOpen(null)} footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(null)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>Save</Button>
          </>
        }>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="role-form-name" className="text-[12px] font-medium text-graphite mb-1 block">Role name</label>
              <input id="role-form-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Warehouse Staff"
                className="w-full border border-bone rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-orange/40" />
            </div>
            <div>
              <label htmlFor="role-form-desc" className="text-[12px] font-medium text-graphite mb-1 block">Description (optional)</label>
              <input id="role-form-desc" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className="w-full border border-bone rounded-[8px] px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-orange/40" />
            </div>
            <div>
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <span className="text-[12px] font-medium text-graphite">Permissions <span className="text-slate font-normal">· {form.permissions.length} of {STAFF_PERMISSIONS.length} selected</span></span>
                <span className="flex items-center gap-3 text-[12px]">
                  <button type="button" className="text-brand-orange hover:underline bg-transparent border-0 cursor-pointer p-0" onClick={() => setGroup([...STAFF_PERMISSIONS], true)}>Select all</button>
                  <button type="button" className="text-slate hover:underline bg-transparent border-0 cursor-pointer p-0" onClick={() => setGroup([...STAFF_PERMISSIONS], false)}>Clear</button>
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 border border-bone rounded-lg p-4 max-h-[58vh] overflow-y-auto">
                {groupPermissions(STAFF_PERMISSIONS).map(g => {
                  const allOn = g.items.every(p => form.permissions.includes(p));
                  const some = g.items.some(p => form.permissions.includes(p));
                  return (
                    <div key={g.title} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-3 border-b border-bone pb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate">{g.title}</span>
                        <button type="button" className="text-[11.5px] text-brand-orange hover:underline bg-transparent border-0 cursor-pointer p-0" onClick={() => setGroup(g.items, !allOn)}>
                          {allOn ? 'Clear group' : some ? 'Select rest' : 'Select group'}
                        </button>
                      </div>
                      {g.items.map(p => (
                        <div key={p} className="flex items-center justify-between gap-3">
                          <span className="text-[12.5px] text-charcoal">{PERMISSION_LABELS[p]}</span>
                          <Toggle checked={form.permissions.includes(p)} onChange={() => togglePermission(p)} size="sm" ariaLabel={PERMISSION_LABELS[p]} />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
            {error && <p className="text-[12px] text-error">{error}</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
