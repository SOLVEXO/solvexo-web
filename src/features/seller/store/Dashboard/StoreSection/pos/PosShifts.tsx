import { useState } from 'react';
import { Badge, Button, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { TokenStorage } from '@/api/services/auth';
import { useToast } from '@/contexts/ToastContext';
import { newIdempotencyKey, posWeb, type PosSession } from '@/api/services/posWeb';
import { Confirm, ErrorLine } from './posCommon';
import { ShiftReport } from './PosShiftReport';
import { useApi, usePage } from './posHooks';
import { PAGE_SIZE, errText, money, statusLabel, when } from './posFormat';

const COLOR: Record<string, 'green' | 'yellow' | 'gray'> = { open: 'green', closed: 'gray', force_closed: 'yellow' };

/** The cash shifts of the tills: who opened which drawer, what was counted, any difference, plus the two manager actions the web allows. */
export function PosShifts({ storeId }: { storeId: string }) {
  const [status, setStatus] = useState('');
  const { page, setPage } = usePage(status);
  const { data, error, loading, reload } = useApi(() => posWeb.sessions(storeId, { page, ...(status ? { status } : {}) }), `sessions:${storeId}:${status}:${page}`);
  const { data: registers } = useApi(() => posWeb.registers(storeId), `registers:${storeId}`);
  const [cash, setCash] = useState<PosSession | null>(null);
  const [force, setForce] = useState<PosSession | null>(null);
  const [report, setReport] = useState<PosSession | null>(null);
  const toast = useToast();
  const regName = (id: string) => registers?.find((r) => r._id === id)?.name ?? 'Register';
  const canCash = can('pos.cash.manage');

  const columns: TableColumn<PosSession>[] = [
    { key: 'reg', header: 'Register', render: (s) => <span className="font-semibold">{regName(s.registerId)}</span> },
    { key: 'open', header: 'Opened', render: (s) => when(s.openedAt) },
    { key: 'close', header: 'Closed', render: (s) => (s.closedAt ? when(s.closedAt) : '-') },
    { key: 'float', header: 'Opening cash', align: 'right', render: (s) => money(s.openingCash, s.currency, s.currencyExponent ?? 2) },
    { key: 'sales', header: 'Sales', align: 'right', render: (s) => `${money(s.totalSales, s.currency, s.currencyExponent ?? 2)} (${s.totalTransactions})` },
    { key: 'counted', header: 'Counted cash', align: 'right', render: (s) => (s.closingCash == null ? '-' : money(s.closingCash, s.currency, s.currencyExponent ?? 2)) },
    { key: 'diff', header: 'Difference', align: 'right', render: (s) => (s.status === 'open' ? '-' : <span className={s.cashDifference === 0 ? '' : 'font-semibold text-error'}>{money(s.cashDifference, s.currency, s.currencyExponent ?? 2)}</span>) },
    { key: 'st', header: 'Status', render: (s) => <Badge color={COLOR[s.status] ?? 'gray'}>{statusLabel(s.status)}</Badge> },
    { key: 'act', header: 'Actions', render: (s) => (
      <div className="flex flex-wrap gap-1.5">
        {can('pos.reports.view') && <Button size="xs" variant="outline" onClick={() => setReport(s)}>Report</Button>}
        {s.status === 'open' && canCash && <>
          <Button size="xs" variant="outline" onClick={() => setCash(s)}>Cash in / out</Button>
          <Button size="xs" variant="danger" onClick={() => setForce(s)}>Force close</Button>
        </>}
      </div>
    ) },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="w-48">
        <Select aria-label="Filter shifts by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All shifts</option><option value="open">Open now</option><option value="closed">Closed</option><option value="force_closed">Force closed</option>
        </Select>
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosSession> columns={columns} data={data?.sessions ?? []} keyExtractor={(s) => s._id} loading={loading}
          pagination={{ page, total: data?.pagination.total ?? 0, perPage: 10, onChange: setPage, label: 'shifts' }}
          emptyState={{ title: 'No shifts yet', description: `A shift is recorded when a cashier opens a till on the POS app (${PAGE_SIZE} per page on other lists).` }} />
      )}
      {report && <ShiftReport storeId={storeId} sessionId={report._id} title={regName(report.registerId)} onClose={() => setReport(null)} />}
      {cash && <CashDialog storeId={storeId} session={cash} onClose={() => setCash(null)} onDone={() => { toast.success('Cash movement recorded'); reload(); }} />}
      {force && (
        <ForceCloseDialog session={force} onClose={() => setForce(null)}
          onConfirm={async (reason) => { await posWeb.forceClose(storeId, force._id, reason); toast.success('Shift closed'); reload(); }} />
      )}
    </div>
  );
}

function CashDialog({ storeId, session, onClose, onDone }: { storeId: string; session: PosSession; onClose: () => void; onDone: () => void }) {
  const [type, setType] = useState<'cash_in' | 'cash_out'>('cash_in');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [key] = useState(newIdempotencyKey);
  async function save() {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) { setError('Enter an amount above zero.'); return; }
    if (!reason.trim()) { setError('Say why the cash is moving.'); return; }
    setBusy(true); setError('');
    try {
      // The server records the logged-in person as the one who moved the cash; this id only satisfies the request format.
      const me = TokenStorage.getUser<{ _id?: string; id?: string }>();
      await posWeb.cashAdjustment(storeId, session._id, { type, amount: n, reason: reason.trim(), employeeId: me?._id ?? me?.id ?? 'dashboard' }, key);
      onDone(); onClose();
    } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title="Cash in / out" onClose={onClose} width={440} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Record'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value as 'cash_in' | 'cash_out')}>
          <option value="cash_in">Cash in (add to the drawer)</option><option value="cash_out">Cash out (take from the drawer)</option>
        </Select>
        <Input label={`Amount${session.currency ? ` (${session.currency})` : ''}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Input label="Reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
    </Modal>
  );
}

function ForceCloseDialog({ session, onClose, onConfirm }: { session: PosSession; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('');
  return (
    <Confirm title="Force close this shift?" text={`The open shift on this till started ${when(session.openedAt)}. The cashier did not count the drawer, so the cash is closed at what the system expects. Use it only when the till cannot close the shift itself.`}
      confirmLabel="Force close" onClose={onClose}
      onConfirm={() => onConfirm(reason.trim() || 'Closed from the dashboard')}>
      <div className="mt-3"><Input label="Reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} /></div>
    </Confirm>
  );
}
