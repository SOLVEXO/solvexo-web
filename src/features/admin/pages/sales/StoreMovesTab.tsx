import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft } from 'lucide-react';
import { Badge, MetricCard, Table, type TableColumn } from '@/components/comman/ui';
import { apiShopifyMoves, type ShopifyMoveRow } from '@/api/services/shopifyMigration';
import type { BadgeColor } from '@/types';
import { longDate } from './sales.utils';

const STATUS: Record<ShopifyMoveRow['status'], { label: string; color: BadgeColor }> = {
  connected: { label: 'Connected', color: 'gray' }, queued: { label: 'Starting', color: 'blue' }, running: { label: 'Moving', color: 'blue' },
  done: { label: 'Finished', color: 'green' }, failed: { label: 'Stopped', color: 'red' },
};

/** Super Admin → Sales Ops → Store moves: every seller's move from Shopify, so onboarding can see who needs a hand. */
export function StoreMovesTab() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<ShopifyMoveRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    apiShopifyMoves().then(r => { if (live) { setRows(r); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  // While a move runs, refresh every 30 seconds so "Moving now" and the no-progress flag stay current.
  const anyRunning = (rows ?? []).some(r => r.status === 'queued' || r.status === 'running');
  useEffect(() => {
    if (!anyRunning) return;
    const t = setInterval(() => { apiShopifyMoves().then(setRows).catch(() => undefined); }, 30_000);
    return () => clearInterval(t);
  }, [anyRunning]);

  const list = rows ?? [];
  const needsLook = (r: ShopifyMoveRow) => r.stuck || r.status === 'failed' || r.problems > 0;
  const columns: TableColumn<ShopifyMoveRow>[] = [
    { key: 'store', header: 'Store', essential: true, render: r => (
      <div className="min-w-0">
        {/* A real link, so the row can be opened from the keyboard too. */}
        <Link to={`/admin/shopify-move/${r.storeId}`} onClick={e => e.stopPropagation()} className="block text-[13px] font-medium text-charcoal no-underline hover:text-brand-orange truncate">{r.storeName ?? 'Store removed'}</Link>
        <p className="m-0 text-[11.5px] text-slate truncate">{r.shopName ? `${r.shopName} · ` : ''}{r.shopDomain}</p>
      </div>
    ) },
    { key: 'status', header: 'Status', essential: true, render: r => (
      <div className="flex flex-wrap gap-1">
        <Badge color={STATUS[r.status]?.color ?? 'gray'} size="sm">{STATUS[r.status]?.label ?? r.status}</Badge>
        {r.stuck && <Badge color="yellow" size="sm">No progress for 20 minutes</Badge>}
      </div>
    ) },
    { key: 'brought', header: 'Brought over', align: 'right', render: r => r.brought.toLocaleString() },
    { key: 'check', header: 'To check', align: 'right', render: r => (r.problems ? <span className="text-charcoal font-medium">{r.problems.toLocaleString()}</span> : '0') },
    { key: 'invites', header: 'Invites', render: r => (r.invites ? `${r.invites.sent.toLocaleString()} of ${r.invites.total.toLocaleString()}` : 'Not sent') },
    { key: 'started', header: 'Started', render: r => (
      <span className="text-slate">{r.startedAt ? longDate(r.startedAt) : '—'}{r.startedBy ? ` · ${r.startedBy.kind === 'admin' ? `${r.startedBy.name ?? 'Solvexo'} (Solvexo team)` : 'seller'}` : ''}</span>
    ) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* After a failed load the cards show a dash, never a zero that looks like real data. */}
        <MetricCard label="Stores connected" value={rows ? list.length : '—'} loading={!rows && !failed} />
        <MetricCard label="Moving now" value={rows ? list.filter(r => r.status === 'queued' || r.status === 'running').length : '—'} loading={!rows && !failed} />
        <MetricCard label="Finished" value={rows ? list.filter(r => r.status === 'done').length : '—'} loading={!rows && !failed} />
        <MetricCard label="Needs a look" value={rows ? list.filter(needsLook).length : '—'} loading={!rows && !failed} sub="Stopped, stuck, or records to check" />
      </div>
      <Table
        columns={columns}
        data={list}
        loading={!rows && !failed}
        keyExtractor={r => r.storeId}
        onRowClick={r => navigate(`/admin/shopify-move/${r.storeId}`)}
        emptyState={failed
          ? { icon: <ArrowRightLeft size={28} className="text-slate/50" />, title: 'Could not load the moves', description: 'Check your connection and try again.', action: { label: 'Try again', onClick: () => setAttempt(a => a + 1) } }
          : { icon: <ArrowRightLeft size={28} className="text-slate/50" />, title: 'No store has connected Shopify yet', description: 'Open a client’s store and choose Move from Shopify to start one for them.' }}
      />
    </div>
  );
}
