import { useState } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Badge, Button, Card, DateField, DateTimeField, Input, Select, TabBar, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { posWeb, type PosAnomaly, type PosAttendanceRecord, type PosRosterShift, type PosTeamReportPerson } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { dayStartIso, daysFromToday, errText, fromLocalInput, hours, statusLabel, toDateInput, toLocalInput, when } from './posFormat';

type Section = 'attention' | 'records' | 'roster' | 'hours';
const KIND_LABEL: Record<string, string> = {
  missing_clock_out: 'Forgot to clock out', overlap: 'Overlapping records', double_clock_in: 'Clocked in twice', clock_gap: 'Device clock was off', late_sync: 'Synced late',
};
const kind = (k: string) => KIND_LABEL[k] ?? k.replace(/_/g, ' ');

/** Who worked when: what needs a look, the clock-in records (with corrections), the roster and the hours per person. */
export function PosAttendance({ storeId }: { storeId: string }) {
  const [section, setSection] = useUrlTab<Section>('attention', { param: 'view', allowed: ['attention', 'records', 'roster', 'hours'] });
  return (
    <div className="flex flex-col gap-4">
      <TabBar dense tabs={[{ id: 'attention', label: 'Needs a look' }, { id: 'records', label: 'Clock records' }, { id: 'roster', label: 'Roster' }, { id: 'hours', label: 'Hours' }]} active={section} onChange={(id) => setSection(id as Section)} />
      {section === 'attention' && <Attention storeId={storeId} />}
      {section === 'records' && <Records storeId={storeId} />}
      {section === 'roster' && <Roster storeId={storeId} />}
      {section === 'hours' && <Hours storeId={storeId} />}
    </div>
  );
}

/** `back` days before today to `ahead` days after it (the roster looks ahead, the records look back). */
function useRange(back = 7, ahead = 0) {
  const [from, setFrom] = useState(daysFromToday(-back));
  const [to, setTo] = useState(ahead ? daysFromToday(ahead) : toDateInput(new Date()));
  const bad = !from || !to || from > to;
  return { from, to, setFrom, setTo, bad, fromIso: bad ? '' : dayStartIso(from), toIso: bad ? '' : dayStartIso(to, true) };
}

function RangePicker({ r }: { r: ReturnType<typeof useRange> }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-40"><DateField label="From" max={r.to} value={r.from} onChange={(e) => r.setFrom(e.target.value)} /></div>
      <div className="w-40"><DateField label="To" min={r.from} value={r.to} onChange={(e) => r.setTo(e.target.value)} /></div>
      {r.bad && <p role="alert" className="m-0 text-[13px] text-error">Pick a start day that is not after the end day.</p>}
    </div>
  );
}

// ── Needs a look ───────────────────────────────────────────────────────────

function Attention({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posWeb.anomalies(storeId), `anomalies:${storeId}`);
  const manage = can('pos.team.manage');
  const [ack, setAck] = useState<PosAnomaly | null>(null);
  const columns: TableColumn<PosAnomaly>[] = [
    { key: 'w', header: 'Person', render: (a) => <span className="font-semibold">{a.employeeName ?? 'Unknown'}</span> },
    { key: 'k', header: 'Problem', render: (a) => <Badge color="yellow">{kind(a.kind)}</Badge> },
    { key: 'at', header: 'When', render: (a) => when(a.at) },
    { key: 'd', header: 'Detail', render: (a) => a.detail ?? '-' },
    { key: 'x', header: 'Actions', render: (a) => (manage ? <Button size="xs" variant="outline" onClick={() => setAck(a)}>Mark as checked</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-[12px] text-slate">The last 14 days. Fix a wrong record under "Clock records", or mark the problem as checked.</p>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosAnomaly> columns={columns} data={data?.anomalies ?? []} keyExtractor={(a) => `${a.eventId}:${a.kind}`} loading={loading}
          emptyState={{ title: 'All clear', description: 'No missing clock-outs, overlaps or other problems in the last 14 days.' }} />
      )}
      {ack && (
        <Confirm title="Mark as checked?" text={`${ack.employeeName ?? 'This person'}: ${kind(ack.kind)}. It will leave this list.`} confirmLabel="Mark as checked" danger={false} onClose={() => setAck(null)}
          onConfirm={async () => { await posWeb.ackAnomaly(storeId, { employeeId: ack.employeeId, eventId: ack.eventId, kind: ack.kind }); toast.success('Marked as checked'); reload(); }} />
      )}
    </div>
  );
}

// ── Clock records ──────────────────────────────────────────────────────────

function Records({ storeId }: { storeId: string }) {
  const toast = useToast();
  const r = useRange(7);
  const { data, error, loading, reload } = useApi(() => posWeb.attendance(storeId, r.fromIso, r.toIso), `att:${storeId}:${r.fromIso}:${r.toIso}`, !r.bad);
  const [fix, setFix] = useState<PosAttendanceRecord | null>(null);
  const manage = can('pos.team.manage');
  const columns: TableColumn<PosAttendanceRecord>[] = [
    { key: 'w', header: 'Person', render: (x) => <span className="font-semibold">{x.employeeName ?? 'Unknown'}</span> },
    { key: 'in', header: 'Clocked in', render: (x) => when(x.clockInAt) },
    { key: 'out', header: 'Clocked out', render: (x) => (x.clockOutAt ? when(x.clockOutAt) : '-') },
    { key: 'h', header: 'Worked', render: (x) => hours(x.workedMinutes) },
    { key: 'b', header: 'Breaks', render: (x) => hours(x.breakMinutes) },
    { key: 's', header: 'Status', render: (x) => (<span className="flex flex-wrap gap-1"><Badge color={x.status === 'open' ? 'green' : x.status === 'voided' ? 'red' : 'gray'}>{statusLabel(x.status)}</Badge>{x.corrected && <Badge color="blue">Corrected</Badge>}</span>) },
    { key: 'a', header: 'Actions', render: (x) => (manage ? <Button size="xs" variant="outline" onClick={() => setFix(x)}>Correct</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <RangePicker r={r} />
      {error ? <ErrorLine message={error} onRetry={reload} /> : !r.bad && (
        <Table<PosAttendanceRecord> columns={columns} data={data?.records ?? []} keyExtractor={(x) => x.recordId} loading={loading}
          emptyState={{ title: 'No clock records', description: 'Team members clock in and out on the POS app.' }} />
      )}
      {fix && <CorrectDialog storeId={storeId} record={fix} onClose={() => setFix(null)} onDone={() => { toast.success('Record corrected'); reload(); }} />}
    </div>
  );
}

function CorrectDialog({ storeId, record, onClose, onDone }: { storeId: string; record: PosAttendanceRecord; onClose: () => void; onDone: () => void }) {
  const [clockIn, setClockIn] = useState(toLocalInput(record.clockInAt));
  const [clockOut, setClockOut] = useState(toLocalInput(record.clockOutAt));
  const [reason, setReason] = useState('');
  const [voided, setVoided] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    if (!reason.trim()) { setError('Say why you are correcting it.'); return; }
    const body: Parameters<typeof posWeb.correctAttendance>[1] = { employeeId: record.employeeId, recordId: record.recordId, reason: reason.trim() };
    if (voided) body.voided = true;
    else {
      const i = fromLocalInput(clockIn); const o = fromLocalInput(clockOut);
      if (i && i !== record.clockInAt) body.clockInAt = i;
      if (o && o !== record.clockOutAt) body.clockOutAt = o;
      if (!body.clockInAt && !body.clockOutAt) { setError('Change a time, or void the record.'); return; }
    }
    setBusy(true); setError('');
    try { await posWeb.correctAttendance(storeId, body); onDone(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title={`Correct ${record.employeeName ?? 'record'}`} onClose={onClose} width={460} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save correction'}</Button></>}>
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[12px] text-slate">The original punches stay in the history. Your change and reason are recorded.</p>
        <DateTimeField label="Clocked in" value={clockIn} onChange={(e) => setClockIn(e.target.value)} disabled={voided} />
        <DateTimeField label="Clocked out" value={clockOut} onChange={(e) => setClockOut(e.target.value)} disabled={voided} />
        <label className="flex items-center gap-2 text-[13px] text-carbon"><input type="checkbox" checked={voided} onChange={(e) => setVoided(e.target.checked)} /> Void this record (it did not happen)</label>
        <Input label="Reason" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}

// ── Roster ─────────────────────────────────────────────────────────────────

function Roster({ storeId }: { storeId: string }) {
  const toast = useToast();
  const r = useRange(0, 13);
  const { data, error, loading, reload } = useApi(() => posWeb.roster(storeId, r.fromIso, r.toIso), `roster:${storeId}:${r.fromIso}:${r.toIso}`, !r.bad);
  const [edit, setEdit] = useState<PosRosterShift | 'new' | null>(null);
  const [cancel, setCancel] = useState<PosRosterShift | null>(null);
  const manage = can('pos.team.manage');
  const columns: TableColumn<PosRosterShift>[] = [
    { key: 'w', header: 'Person', render: (x) => <span className="font-semibold">{x.employeeName ?? 'Unknown'}</span> },
    { key: 's', header: 'Starts', render: (x) => when(x.startAt) },
    { key: 'e', header: 'Ends', render: (x) => when(x.endAt) },
    { key: 'n', header: 'Note', render: (x) => x.note ?? '-' },
    { key: 'a', header: 'Actions', render: (x) => (manage ? (
      <div className="flex gap-1.5"><Button size="xs" variant="outline" onClick={() => setEdit(x)}>Edit</Button><Button size="xs" variant="danger" onClick={() => setCancel(x)}>Cancel shift</Button></div>
    ) : null) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <RangePicker r={r} />
        {manage && <Button size="sm" onClick={() => setEdit('new')}>Add a shift</Button>}
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : !r.bad && (
        <Table<PosRosterShift> columns={columns} data={data?.shifts ?? []} keyExtractor={(x) => x.id} loading={loading}
          emptyState={{ title: 'No shifts planned', description: 'Plan who works when. The Hours tab compares it with when they really clocked in.' }} />
      )}
      {edit && <RosterDialog storeId={storeId} shift={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onDone={() => { toast.success('Roster saved'); reload(); }} />}
      {cancel && <Confirm title="Cancel this shift?" text={`${cancel.employeeName ?? 'The team member'} will no longer be rostered for ${when(cancel.startAt)}.`} confirmLabel="Cancel shift" onClose={() => setCancel(null)}
        onConfirm={async () => { await posWeb.cancelRosterShift(storeId, cancel.id); toast.success('Shift cancelled'); reload(); }} />}
    </div>
  );
}

function RosterDialog({ storeId, shift, onClose, onDone }: { storeId: string; shift: PosRosterShift | null; onClose: () => void; onDone: () => void }) {
  const { data: people } = useApi(() => posWeb.employees(storeId), `employees:${storeId}`);
  const [employeeId, setEmployeeId] = useState(shift?.employeeId ?? '');
  const [startAt, setStartAt] = useState(toLocalInput(shift?.startAt));
  const [endAt, setEndAt] = useState(toLocalInput(shift?.endAt));
  const [note, setNote] = useState(shift?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    const s = fromLocalInput(startAt); const e = fromLocalInput(endAt);
    if (!employeeId) { setError('Choose the team member.'); return; }
    if (!s || !e) { setError('Set when the shift starts and ends.'); return; }
    setBusy(true); setError('');
    try {
      const body = { employeeId, startAt: s, endAt: e, note: note.trim() || undefined };
      if (shift) await posWeb.updateRosterShift(storeId, shift.id, body); else await posWeb.addRosterShift(storeId, body);
      onDone(); onClose();
    } catch (x) { setError(errText(x)); setBusy(false); }
  }
  return (
    <Modal title={shift ? 'Edit shift' : 'Add a shift'} onClose={onClose} width={460} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Select aria-label="Team member" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
          <option value="">Choose a team member</option>{(people ?? []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </Select>
        <DateTimeField label="Starts" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        <DateTimeField label="Ends" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
        <Input label="Note (optional)" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}

// ── Hours ──────────────────────────────────────────────────────────────────

function Hours({ storeId }: { storeId: string }) {
  const r = useRange(6);
  const { data, error, loading, reload } = useApi(() => posWeb.teamReport(storeId, r.fromIso, r.toIso), `hours:${storeId}:${r.fromIso}:${r.toIso}`, !r.bad);
  const columns: TableColumn<PosTeamReportPerson>[] = [
    { key: 'w', header: 'Person', render: (x) => <span className="font-semibold">{x.employeeName ?? 'Unknown'}</span> },
    { key: 'd', header: 'Days', render: (x) => x.daysWorked },
    { key: 'h', header: 'Worked', render: (x) => hours(x.workedMinutes) },
    { key: 'r', header: 'Rostered', render: (x) => hours(x.rosteredMinutes) },
    { key: 'b', header: 'Breaks', render: (x) => hours(x.breakMinutes) },
    { key: 'l', header: 'Late', render: (x) => (x.lateCount ? `${x.lateCount}x (${x.lateMinutes} min)` : '-') },
    { key: 'm', header: 'Forgot clock-out', render: (x) => x.missingClockOuts || '-' },
    { key: 'c', header: 'Corrections', render: (x) => x.corrections || '-' },
  ];
  return (
    <div className="flex flex-col gap-3">
      <RangePicker r={r} />
      <Card padding="sm"><p className="m-0 text-[12px] text-slate">Late means clocking in more than {data?.lateGraceMinutes ?? 5} minutes after the rostered start. Hours only; this is not payroll.</p></Card>
      {error ? <ErrorLine message={error} onRetry={reload} /> : !r.bad && (
        <Table<PosTeamReportPerson> columns={columns} data={data?.people ?? []} keyExtractor={(x) => x.employeeId} loading={loading}
          emptyState={{ title: 'No hours in this period' }} />
      )}
    </div>
  );
}
