import { useState } from 'react';
import { Plus, Repeat } from 'lucide-react';
import { Badge, Button, Table, type TableColumn } from '@/components/comman/ui';
import type { BadgeColor } from '@/types';
import { INTERVAL_LABELS, adminInvoicesApi, money, type InvoiceClient, type Schedule } from '@/api/services/customInvoices';
import { dateLabel } from '../payroll/payroll.utils';
import { errMsg, loadErrorState, useLoad, useStableToast } from './invoices.utils';
import { InvoiceEditor } from './InvoiceEditor';

const STATUS: Record<Schedule['status'], { label: string; color: BadgeColor }> = { active: { label: 'Active', color: 'green' }, paused: { label: 'Paused', color: 'yellow' }, ended: { label: 'Ended', color: 'gray' } };

/** Recurring invoices: the same invoice made (and emailed) every month, quarter or year. */
export function RecurringTab() {
  const toast = useStableToast();
  const [rows, reload, failed] = useLoad<Schedule[]>(() => adminInvoicesApi.schedules(), [], 'Could not load recurring invoices.');
  const [clients] = useLoad<InvoiceClient[]>(() => adminInvoicesApi.clients(), [], 'Could not load clients.');
  const [editing, setEditing] = useState<Schedule | 'new' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const clientName = (id: string) => { const c = clients?.find(x => x._id === id); return c ? c.company || c.name : '—'; };
  const total = (s: Schedule) => (s.lines ?? []).reduce((t, l) => t + (l.amount ?? 0), 0);

  const act = async (s: Schedule, action: 'pause' | 'resume' | 'end' | 'run-now') => {
    setBusy(`${s._id}:${action}`);
    try {
      await adminInvoicesApi.scheduleAction(s._id, action);
      toast.success({ pause: 'Paused.', resume: 'Resumed. The next invoice goes on the next date.', end: 'Stopped. No more invoices will be made.', 'run-now': 'Invoice made now.' }[action]);
      reload();
    } catch (e) { toast.error(errMsg(e, 'Could not do that.')); } finally { setBusy(null); }
  };

  const columns: TableColumn<Schedule>[] = [
    { key: 'name', header: 'Recurring invoice', render: s => <div><p className="font-medium text-charcoal">{s.name}</p><p className="text-[11.5px] text-slate">{clientName(s.clientId)}</p>{s.lastError && <p className="text-[11.5px] text-error">{s.lastError}</p>}</div> },
    { key: 'every', header: 'Repeats', render: s => `${INTERVAL_LABELS[s.interval]}${s.autoSend ? ', emailed' : ''}` },
    { key: 'amount', header: 'Before tax', align: 'right', render: s => <span className="tabular-nums">{money(total(s), s.currency)}</span> },
    { key: 'next', header: 'Next invoice', render: s => (s.nextRunAt && s.status === 'active' ? dateLabel(s.nextRunAt) : '—') },
    { key: 'runs', header: 'Made', render: s => `${s.runCount}${s.endAfterCount ? ` of ${s.endAfterCount}` : ''}` },
    { key: 'status', header: 'Status', render: s => <Badge size="sm" color={STATUS[s.status].color}>{STATUS[s.status].label}</Badge> },
    { key: 'actions', header: '', align: 'right', render: s => (
      <div className="flex justify-end gap-1">
        {s.status !== 'ended' && <Button size="xs" variant="ghost" onClick={() => setEditing(s)}>Edit</Button>}
        {s.status === 'active' && <Button size="xs" variant="ghost" loading={busy === `${s._id}:run-now`} disabled={!!busy} onClick={() => act(s, 'run-now')}>Make one now</Button>}
        {s.status === 'active' && <Button size="xs" variant="ghost" loading={busy === `${s._id}:pause`} disabled={!!busy} onClick={() => act(s, 'pause')}>Pause</Button>}
        {s.status === 'paused' && <Button size="xs" variant="ghost" loading={busy === `${s._id}:resume`} disabled={!!busy} onClick={() => act(s, 'resume')}>Resume</Button>}
        {s.status !== 'ended' && <Button size="xs" variant="ghost" loading={busy === `${s._id}:end`} disabled={!!busy} onClick={() => act(s, 'end')}>Stop</Button>}
      </div>
    ) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div><Button onClick={() => setEditing('new')}><Plus size={14} /> New recurring invoice</Button></div>
      <Table columns={columns} data={rows ?? []} keyExtractor={s => s._id} loading={!rows && !failed}
        emptyState={failed ? loadErrorState(reload) : { icon: <Repeat size={28} className="text-slate/50" />, title: 'No recurring invoices', description: 'Bill a retainer, hosting or maintenance every month, quarter or year without making each invoice by hand.' }} />
      {editing && <InvoiceEditor mode="schedule" source={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}
