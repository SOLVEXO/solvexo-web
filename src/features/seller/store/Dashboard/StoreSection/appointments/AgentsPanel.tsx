import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import {
  apiAgentsReport, apiCreateAgent, apiListAgents, apiMarkAgentPaid, apiRemoveAgent, apiUpdateAgent,
  type AgentReportRow, type BookingAgent,
} from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Badge, Button, Card, Input, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { money } from './money';

function AgentModal({ storeId, agent, onClose, onSaved }: { storeId: string; agent: BookingAgent | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(agent?.name ?? '');
  const [code, setCode] = useState(agent?.code ?? '');
  const [pct, setPct] = useState(String(agent?.commissionPercent ?? 10));
  const [email, setEmail] = useState(agent?.email ?? '');
  const [phone, setPhone] = useState(agent?.phone ?? '');
  const [note, setNote] = useState(agent?.note ?? '');
  const [active, setActive] = useState(agent ? agent.status === 'active' : true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save() {
    if (!name.trim()) { setErr('Give the agent a name.'); return; }
    const c = code.replace(/[^a-zA-Z0-9]/g, '');
    if (c && (c.length < 4 || c.length > 16)) { setErr('The code needs 4 to 16 letters or digits (leave empty to make one).'); return; }
    setBusy(true); setErr('');
    const body = {
      name: name.trim(), ...(c ? { code: c } : {}), commissionPercent: Math.min(100, Math.max(0, Number(pct) || 0)),
      email: email.trim(), phone: phone.trim(), note: note.trim(), status: active ? 'active' as const : 'inactive' as const,
    };
    try {
      if (agent) await apiUpdateAgent(storeId, agent._id, body); else await apiCreateAgent(storeId, body);
      toast.success('Saved'); onSaved(); onClose();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Modal title={agent ? 'Edit agent' : 'Add an agent'} onClose={onClose} width={520}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>Cancel</Button><Button size="sm" loading={busy} onClick={() => void save()}>Save</Button></>}>
      <div className="flex flex-col gap-4 text-[13px]">
        <Input label="Name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ali Travels" />
        <Input label="Code the customer types (4 to 16 letters or digits, empty = made for you)" value={code} maxLength={16} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <Input label="Commission (% of each completed booking)" type="number" min={0} max={100} value={pct} onChange={(e) => setPct(e.target.value)} />
        <Input label="Email (optional)" value={email} maxLength={200} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Phone (optional)" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
        <Input label="Note (optional)" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Code works for new bookings</label>
        <p className="m-0 text-slate">A new commission rate applies to bookings made from now on. Earlier bookings keep the rate they were made with.</p>
        {err && <p role="alert" className="m-0 text-error">{err}</p>}
      </div>
    </Modal>
  );
}

/** Partners who bring customers: a code, a commission, and what each is owed. The seller pays them outside the platform. */
export function AgentsPanel({ storeId, currency }: { storeId: string; currency: string }) {
  const toast = useToast();
  const [editing, setEditing] = useState<BookingAgent | 'new' | null>(null);
  const [remove, setRemove] = useState<BookingAgent | null>(null);
  const [paying, setPaying] = useState<AgentReportRow | null>(null);
  const list = useKeyedLoad(() => apiListAgents(storeId), `agents:${storeId}`);
  const report = useKeyedLoad(() => apiAgentsReport(storeId, {}), `agents-report:${storeId}:${list.data?.length ?? 0}`);

  async function doRemove(a: BookingAgent) {
    try { await apiRemoveAgent(storeId, a._id); toast.success('Agent removed'); list.retry(); report.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }
  async function doPay(r: AgentReportRow) {
    try { await apiMarkAgentPaid(storeId, r.agentId); toast.success('Marked as paid'); report.retry(); } catch (e) { toast.error(errorMessage(e)); }
  }

  const rows = report.data?.agents ?? [];
  const columns: TableColumn<BookingAgent>[] = [
    { key: 'name', header: 'Agent', render: (a) => <span className="font-medium">{a.name}</span> },
    { key: 'code', header: 'Code', render: (a) => <code>{a.code}</code> },
    { key: 'pct', header: 'Commission', render: (a) => `${a.commissionPercent}%` },
    { key: 'status', header: 'Status', render: (a) => (a.status === 'active' ? <Badge color="green" size="sm">Active</Badge> : <Badge color="gray" size="sm">Off</Badge>) },
    { key: 'a', header: 'Actions', align: 'right', render: (a) => (
      <div className="flex flex-wrap justify-end gap-1.5">
        <Button size="xs" variant="outline" onClick={() => setEditing(a)}>Edit</Button>
        <Button size="xs" variant="outline" onClick={() => setRemove(a)}>Remove</Button>
      </div>
    ) },
  ];
  const reportColumns: TableColumn<AgentReportRow>[] = [
    { key: 'name', header: 'Agent', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'bookings', header: 'Bookings', render: (r) => r.bookings },
    { key: 'value', header: 'Completed value', render: (r) => money(r.completedValue, currency) },
    { key: 'commission', header: 'Commission earned', render: (r) => money(r.commission, currency) },
    { key: 'owed', header: 'Still owed', render: (r) => money(r.owed, currency) },
    { key: 'a', header: 'Actions', align: 'right', render: (r) => (r.owed > 0 ? <Button size="xs" variant="outline" onClick={() => setPaying(r)}>I paid this</Button> : <span className="text-slate">Settled</span>) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card padding="md">
        <p className="m-0 text-[13px] text-carbon">Agents are partners (a travel agent, a reseller, a hotel desk) who bring you customers. Give each a code: customers type it when they book and the booking remembers the agent. Commission is counted on completed bookings; you pay the agent yourself, then press "I paid this".</p>
      </Card>
      <div><Button size="sm" onClick={() => setEditing('new')}>Add agent</Button></div>
      {list.error ? <p role="alert" className="m-0 text-[13px] text-error">{list.error} <button className="underline" onClick={list.retry}>Retry</button></p> : (
        <Table columns={columns} data={list.data ?? []} keyExtractor={(a) => a._id} loading={list.loading}
          emptyState={{ title: 'No agents yet', description: 'Optional. Add an agent to give out a booking code.' }} />
      )}
      {rows.length > 0 && (
        <>
          <p className="m-0 text-[13px] font-medium">Agent earnings (last 30 days)</p>
          <Table columns={reportColumns} data={rows} keyExtractor={(r) => r.agentId} loading={report.loading} />
        </>
      )}
      {editing && <AgentModal storeId={storeId} agent={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { list.retry(); report.retry(); }} />}
      {remove && (
        <Modal title="Remove this agent?" onClose={() => setRemove(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setRemove(null)}>Keep</Button><Button variant="danger" size="sm" onClick={() => { const a = remove; setRemove(null); void doRemove(a); }}>Remove</Button></>}>
          <p className="m-0 text-[13px] text-slate">The code "{remove.code}" stops working. Bookings already made through it keep their agent and commission.</p>
        </Modal>
      )}
      {paying && (
        <Modal title="Mark commission as paid?" onClose={() => setPaying(null)} width={420} mobileSheet={false}
          footer={<><Button variant="outline" size="sm" onClick={() => setPaying(null)}>Not yet</Button><Button size="sm" onClick={() => { const r = paying; setPaying(null); void doPay(r); }}>Yes, paid</Button></>}>
          <p className="m-0 text-[13px] text-slate">This marks every completed booking of {paying.name} up to today as paid ({money(paying.owed, currency)} in the last 30 days). Solvexo does not send the money: pay the agent first.</p>
        </Modal>
      )}
    </div>
  );
}
