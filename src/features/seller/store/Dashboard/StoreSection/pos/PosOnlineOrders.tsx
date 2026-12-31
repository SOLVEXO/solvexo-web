import { useState } from 'react';
import { Badge, Button, Input, Select, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosOnlineOrder, type PosStage } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi, usePage } from './posHooks';
import { money, newRequestId, when } from './posFormat';
import { TYPE_LABEL, canCancel, handsOver, nextStages, stageLabel } from './posOrders.util';

const STAGE_COLOR: Record<PosStage, 'blue' | 'yellow' | 'green' | 'gray' | 'red'> = { new: 'blue', preparing: 'yellow', ready: 'yellow', out_for_delivery: 'yellow', handed_over: 'green', delivered: 'green', cancelled: 'red' };
const PER_PAGE = 20;

/** Owner only: online, pickup and delivery orders with the same stages the till shows. */
export function PosOnlineOrders({ storeId, courier }: { storeId: string; courier: boolean }) {
  const [days, setDays] = useState(30);
  const [type, setType] = useState('');
  const [stage, setStage] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const { data, error, loading, reload } = useApi(() => posStore.onlineOrders(storeId, days, courier), `pos-orders:${storeId}:${days}:${courier}`);
  const { page, setPage } = usePage(`${days}|${type}|${stage}|${search}`);
  const q = search.trim().toLowerCase().replace(/^svxo:/, '');
  const rows = (data?.orders ?? []).filter((o) => (!type || o.type === type) && (!stage || o.stage === stage)
    && (!q || [o.orderNumber, o.customerName ?? '', o.customerPhone ?? ''].some((v) => v.toLowerCase().includes(q))));
  const order = data?.orders.find((o) => o.id === open) ?? null;

  const columns: TableColumn<PosOnlineOrder>[] = [
    { key: 'n', header: 'Order', render: (o) => <span className="font-semibold">{o.orderNumber}</span> },
    { key: 'd', header: 'Date', render: (o) => when(o.createdAt) },
    { key: 'c', header: 'Customer', render: (o) => o.customerName ?? '-' },
    { key: 't', header: 'Type', render: (o) => TYPE_LABEL[o.type] },
    { key: 'v', header: 'Total', align: 'right', render: (o) => money(o.total, o.currency) },
    { key: 'p', header: 'Payment', render: (o) => <Badge color={o.isPaid ? 'green' : 'gray'}>{o.isPaid ? 'Paid' : 'Not paid'}</Badge> },
    { key: 's', header: 'Stage', render: (o) => <Badge color={STAGE_COLOR[o.stage]}>{stageLabel(o.stage, o.type)}</Badge> },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64"><Input label="Find an order" placeholder="Number, name or phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="w-44"><Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option><option value="pickup">Pickup</option><option value="local_delivery">Local delivery</option><option value="ship">Courier</option>
        </Select></div>
        <div className="w-44"><Select aria-label="Stage" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All stages</option>
          {(['new', 'preparing', 'ready', 'out_for_delivery', 'handed_over', 'delivered', 'cancelled'] as const).map((s) => <option key={s} value={s}>{stageLabel(s, 'local_delivery')}</option>)}
        </Select></div>
        <div className="w-44"><Select aria-label="Period" value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
          <option value="7">Changed in 7 days</option><option value="30">Changed in 30 days</option><option value="90">Changed in 90 days</option>
        </Select></div>
        <Button size="sm" variant="outline" onClick={reload}>Refresh</Button>
      </div>
      {data?.truncated && <p className="m-0 text-[12px] text-slate">Too many orders to show all. Choose a shorter period.</p>}
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosOnlineOrder> columns={columns} data={rows.slice((page - 1) * PER_PAGE, page * PER_PAGE)} keyExtractor={(o) => o.id} loading={loading} onRowClick={(o) => setOpen(o.id)}
          pagination={{ page, total: rows.length, perPage: PER_PAGE, onChange: setPage, label: 'orders' }}
          emptyState={{ title: 'No orders', description: 'Pickup, delivery and courier orders show up here.' }} />
      )}
      {order && <OrderDialog storeId={storeId} order={order} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}

function OrderDialog({ storeId, order, onClose, onChanged }: { storeId: string; order: PosOnlineOrder; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [target, setTarget] = useState<PosStage | null>(null);
  const [requestId, setRequestId] = useState('');
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState('cash');
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');
  const ask = (s: PosStage) => { setRequestId(newRequestId()); setReason(''); setTarget(s); };

  async function move() {
    if (!target) return;
    if (target === 'cancelled' && !reason.trim()) throw new Error('Say why the order is cancelled.');
    const result = await posStore.setOrderStage(storeId, order.id, {
      stage: target, requestId,
      ...(target === 'cancelled' ? { reason: reason.trim() } : {}),
      ...(handsOver(target) && !order.isPaid ? { collect: { method } } : {}),
      ...(target === 'out_for_delivery' && (carrier.trim() || tracking.trim()) ? { tracking: { carrier: carrier.trim(), trackingNumber: tracking.trim() } } : {}),
    });
    toast.success(result.refund?.note ?? 'Order updated');
    onChanged();
  }

  return (
    <Modal title={`Order ${order.orderNumber}`} onClose={onClose} width={580}>
      <div className="flex flex-col gap-3 text-[13px] text-carbon">
        <div className="flex flex-wrap items-center gap-2">
          <Badge color={STAGE_COLOR[order.stage]}>{stageLabel(order.stage, order.type)}</Badge>
          <span className="text-slate">{TYPE_LABEL[order.type]} - {when(order.createdAt)}</span>
        </div>
        <p className="m-0">{[order.customerName, order.customerPhone, order.address].filter(Boolean).join(', ') || 'No customer details'}</p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {order.items.map((i) => <li key={i.itemId} className="flex justify-between gap-3"><span>{i.qty} x {i.name}{i.returnedQty ? ` (${i.returnedQty} returned)` : ''}</span><span>{money(i.total, order.currency)}</span></li>)}
          <li className="flex justify-between gap-3 font-semibold"><span>Total ({order.isPaid ? 'paid' : 'not paid'})</span><span>{money(order.total, order.currency)}</span></li>
        </ul>
        {order.notes && <p className="m-0 text-slate">{order.notes}</p>}
        {order.shipping?.trackingNumber && <p className="m-0">{order.shipping.carrier ?? 'Courier'}: {order.shipping.trackingUrl
          ? <a className="text-brand-orange underline" href={order.shipping.trackingUrl} target="_blank" rel="noreferrer">{order.shipping.trackingNumber}</a> : order.shipping.trackingNumber}</p>}
        {order.cancelRefund?.note && <p className="m-0">{order.cancelRefund.note}</p>}
        {order.log.length > 0 && <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-[12px] text-slate">
          {order.log.map((l, i) => <li key={i}>{stageLabel(l.stage as PosStage, order.type)}, {when(l.at)}{l.employeeName ? `, ${l.employeeName}` : ''}</li>)}
        </ul>}
        <div className="flex flex-wrap gap-2">
          {nextStages(order.type, order.stage).map((s) => <Button key={s} size="sm" variant="outline" onClick={() => ask(s)}>Mark {stageLabel(s, order.type).toLowerCase()}</Button>)}
          {canCancel(order.stage) && <Button size="sm" variant="danger" onClick={() => ask('cancelled')}>Cancel order</Button>}
        </div>
      </div>
      {target && (
        <Confirm title={target === 'cancelled' ? 'Cancel this order?' : `Mark as ${stageLabel(target, order.type).toLowerCase()}?`}
          text={target === 'cancelled'
            ? (order.isPaid ? 'This order is paid: cancelling returns the money (to the card or wallet for online payments, from the drawer or by hand for till payments) and releases the stock.' : 'The order is not paid, so no money moves. The reserved stock is released.')
            : 'The customer is told the same way as for any online order.'}
          confirmLabel={target === 'cancelled' ? 'Cancel order' : 'Confirm'} danger={target === 'cancelled'} onClose={() => setTarget(null)} onConfirm={move}>
          <div className="mt-3 flex flex-col gap-2">
            {target === 'cancelled' && <Input label="Reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />}
            {handsOver(target) && !order.isPaid && (
              <Select label="The payment was collected by" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="cash">Cash</option><option value="card">Card</option><option value="other">Bank or other</option>
              </Select>
            )}
            {target === 'out_for_delivery' && order.type !== 'pickup' && (
              <>
                <Input label="Courier (optional)" value={carrier} maxLength={60} onChange={(e) => setCarrier(e.target.value)} />
                <Input label="Tracking number (optional)" value={tracking} maxLength={80} onChange={(e) => setTracking(e.target.value)} />
              </>
            )}
          </div>
        </Confirm>
      )}
    </Modal>
  );
}
