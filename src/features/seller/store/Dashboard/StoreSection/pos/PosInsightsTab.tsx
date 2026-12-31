import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Input, Select, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspaceOptional } from '@/components/layouts/StoreLayout';
import { posStore, type PosInsights, type PosInsightsEmail } from '@/api/services/posStore';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, moneyMinor } from './posFormat';
import { SwitchRow } from './PosSwitchRow';

/** Owner only: what sells, what to buy again, what sits on the shelf, and the end-of-day e-mail. */
export function PosInsightsTab({ storeId, email }: { storeId: string; email: boolean }) {
  const [days, setDays] = useState(30);
  const currency = useStoreWorkspaceOptional()?.store?.baseCurrency ?? 'USD';
  const summary = useApi(() => posStore.daySummary(storeId), `pos-summary:${storeId}`);
  const { data, error, loading, reload } = useApi(() => posStore.insights(storeId, days), `pos-insights:${storeId}:${days}`);
  const m = (v: number | null | undefined) => (v == null ? '-' : moneyMinor(v, currency, 2));
  return (
    <div className="flex flex-col gap-5">
      {summary.data && <Card padding="md"><h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">Today</h3><p className="m-0 text-[13px] text-carbon">{summary.data.text}</p></Card>}
      <div className="w-44">
        <Select aria-label="Period" value={String(days)} onChange={(e) => setDays(Number(e.target.value))}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
        </Select>
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : loading || !data ? <p className="m-0 text-[13px] text-slate">Loading...</p> : <Lists storeId={storeId} data={data} money={m} />}
      {email && <EmailSettings storeId={storeId} />}
    </div>
  );
}

function Lists({ storeId, data, money }: { storeId: string; data: PosInsights; money: (v: number | null | undefined) => string }) {
  const reorder: TableColumn<PosInsights['reorder'][number]>[] = [
    { key: 'n', header: 'Buy again', render: (r) => <span className="font-semibold">{r.name ?? r.sku}</span> },
    { key: 's', header: 'In stock', align: 'right', render: (r) => r.stock },
    { key: 'd', header: 'Days left', align: 'right', render: (r) => r.daysOfCover ?? '-' },
    { key: 'q', header: 'Suggested', align: 'right', render: (r) => r.suggestedQty },
    ...(data.costsHidden ? [] : [{ key: 'c', header: 'About', align: 'right' as const, render: (r: PosInsights['reorder'][number]) => money(r.estimatedCostMinor) }]),
  ];
  const simple = (title: string, rows: { variantId: string; name?: string | null; sku?: string | null; stock?: number }[], empty: string) => (
    <Card padding="md">
      <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">{title}</h3>
      {rows.length === 0 ? <p className="m-0 text-[13px] text-slate">{empty}</p> : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-carbon">
          {rows.slice(0, 10).map((r) => <li key={r.variantId} className="flex justify-between gap-3"><span>{r.name ?? r.sku}</span><span className="text-slate">{r.stock ?? 0} in stock</span></li>)}
        </ul>
      )}
    </Card>
  );
  return (
    <>
      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-[14px] font-semibold text-carbon">Reorder suggestions</h3>
          <Link className="text-[13px] font-semibold text-brand-orange" to={`/store/${storeId}/purchase-orders`}>Make a purchase order</Link>
        </div>
        <Table<PosInsights['reorder'][number]> columns={reorder} data={data.reorder} keyExtractor={(r) => r.variantId} emptyState={{ title: 'Nothing to reorder' }} />
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card padding="md">
          <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Best sellers</h3>
          {data.bestSellers.length === 0 ? <p className="m-0 text-[13px] text-slate">No sales in this period.</p> : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-carbon">
              {data.bestSellers.map((b) => <li key={b.variantId} className="flex justify-between gap-3"><span>{b.name} <span className="text-slate">({b.qty}{b.unit ? ` ${b.unit}` : ''})</span></span><span>{money(b.netMinor)}</span></li>)}
            </ul>
          )}
        </Card>
        <Card padding="md">
          <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Margin alerts</h3>
          {data.costsHidden ? <p className="m-0 text-[13px] text-slate">Costs are hidden.</p> : data.marginAlerts.length === 0 ? <p className="m-0 text-[13px] text-slate">None.</p> : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-carbon">
              {data.marginAlerts.slice(0, 10).map((a) => <li key={a.variantId} className="flex justify-between gap-3"><span>{a.name ?? a.sku}</span>{a.belowCost ? <Badge color="red">Below cost</Badge> : <span className="text-slate">{a.marginPercent}% margin</span>}</li>)}
            </ul>
          )}
        </Card>
        {simple('Slow movers', data.slowMovers, 'None.')}
        {simple('Not sold in this period', data.deadStock, 'None.')}
      </div>
    </>
  );
}

function EmailSettings({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posStore.insightsEmail(storeId), `pos-eod:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return null;
  return <EmailForm key={JSON.stringify(data)} storeId={storeId} saved={data} onSaved={reload} />;
}

function EmailForm({ storeId, saved, onSaved }: { storeId: string; saved: PosInsightsEmail; onSaved: () => void }) {
  const toast = useToast();
  const [enabled, setEnabled] = useState(saved.enabled);
  const [to, setTo] = useState(saved.to ?? '');
  const [hour, setHour] = useState(saved.hour);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    if (enabled && !/^\S+@\S+\.\S+$/.test(to.trim())) { setError('Enter a valid email address.'); return; }
    setBusy(true); setError('');
    try { await posStore.saveInsightsEmail(storeId, { enabled, to: to.trim(), hour }); toast.success('Saved'); onSaved(); }
    catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  return (
    <Card padding="md">
      <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">End-of-day e-mail</h3>
      <div className="flex max-w-[420px] flex-col gap-3">
        <SwitchRow label="Send me the day's summary" checked={enabled} onChange={setEnabled} disabled={!saved.canEdit} />
        <Input label="Send to" type="email" value={to} disabled={!saved.canEdit} onChange={(e) => setTo(e.target.value)} />
        <Select label="Time (store time zone)" value={String(hour)} disabled={!saved.canEdit} onChange={(e) => setHour(Number(e.target.value))}>
          {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{`${String(h).padStart(2, '0')}:00`}</option>)}
        </Select>
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
        {saved.canEdit && <div><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></div>}
      </div>
    </Card>
  );
}
