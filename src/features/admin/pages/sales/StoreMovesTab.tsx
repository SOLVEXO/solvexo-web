import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft } from 'lucide-react';
import { Badge, MetricCard, Table, type TableColumn } from '@/components/comman/ui';
import { apiShopifyMoves } from '@/api/services/shopifyMigration';
import { apiWooMoves } from '@/api/services/wooMigration';
import type { MoveListCommon } from '@/api/services/storeMove';
import type { BadgeColor } from '@/types';
import { longDate } from './sales.utils';

const STATUS: Record<MoveListCommon['status'], { label: string; color: BadgeColor }> = {
  connected: { label: 'Connected', color: 'gray' }, queued: { label: 'Starting', color: 'blue' }, running: { label: 'Moving', color: 'blue' },
  done: { label: 'Finished', color: 'green' }, failed: { label: 'Stopped', color: 'red' },
};

type From = 'shopify' | 'wordpress';
const FROM: Record<From, { label: string; color: BadgeColor; path: string }> = {
  shopify: { label: 'Shopify', color: 'green', path: 'shopify-move' },
  wordpress: { label: 'WordPress', color: 'blue', path: 'wordpress-move' },
};

/** One row of the list, whichever platform the store is moving from. */
interface MoveRow extends MoveListCommon {
  from: From; storeId: string; storeName: string | null;
  /** The old shop: its name and address. */
  sourceName: string | null; sourceAddress: string | null;
  /** WordPress only: API keys and/or which export files. */
  via?: string;
}

const UPLOAD_NAMES: Record<string, string> = { products_csv: 'products CSV', wordpress_xml: 'WordPress export' };

/** Both lists, newest change first. A list that fails to load is named, and what did load is still shown. */
async function loadMoves(): Promise<{ rows: MoveRow[]; failed: From[] }> {
  const [shopify, wordpress] = await Promise.allSettled([apiShopifyMoves(), apiWooMoves()]);
  const rows: MoveRow[] = [];
  const failed: From[] = [];
  if (shopify.status === 'fulfilled') {
    rows.push(...(shopify.value ?? []).map(r => ({ ...r, from: 'shopify' as const, sourceName: r.shopName, sourceAddress: r.shopDomain })));
  } else failed.push('shopify');
  if (wordpress.status === 'fulfilled') {
    rows.push(...(wordpress.value ?? []).map(r => ({
      ...r, from: 'wordpress' as const, sourceName: r.siteName, sourceAddress: r.siteUrl,
      via: [r.via?.api && 'API keys', ...(r.via?.uploads ?? []).map(u => UPLOAD_NAMES[u] ?? u)].filter(Boolean).join(' + '),
    })));
  } else failed.push('wordpress');
  rows.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  return { rows, failed };
}

/** Super Admin → Sales Ops → Store moves: every seller's move from Shopify or WordPress, so onboarding can see who needs a hand. */
export function StoreMovesTab() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<MoveRow[] | null>(null);
  const [failed, setFailed] = useState<From[]>([]);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadMoves().then(r => { if (live) { setRows(r.rows); setFailed(r.failed); } });
    return () => { live = false; };
  }, [attempt]);
  // While a move runs, refresh every 30 seconds so "Moving now" and the no-progress flag stay current. A failed refresh keeps the last list.
  const anyRunning = (rows ?? []).some(r => r.status === 'queued' || r.status === 'running');
  useEffect(() => {
    if (!anyRunning) return;
    const t = setInterval(() => { loadMoves().then(r => { if (!r.failed.length) setRows(r.rows); }).catch(() => undefined); }, 30_000);
    return () => clearInterval(t);
  }, [anyRunning]);
  const retry = useCallback(() => { setRows(null); setFailed([]); setAttempt(a => a + 1); }, []);

  const list = rows ?? [];
  const loading = !rows;
  // Any list missing: the cards show a dash, never a number that looks complete.
  const complete = !!rows && !failed.length;
  const linkTo = (r: MoveRow) => `/admin/${FROM[r.from].path}/${r.storeId}`;
  const needsLook = (r: MoveRow) => r.stuck || r.status === 'failed' || r.problems > 0;
  const columns: TableColumn<MoveRow>[] = [
    { key: 'store', header: 'Store', essential: true, render: r => (
      <div className="min-w-0">
        {/* A real link, so the row can be opened from the keyboard too. */}
        <Link to={linkTo(r)} onClick={e => e.stopPropagation()} className="block text-[13px] font-medium text-charcoal no-underline hover:text-brand-orange truncate">{r.storeName ?? 'Store removed'}</Link>
        <p className="m-0 text-[11.5px] text-slate truncate">{[r.sourceName, r.sourceAddress].filter(Boolean).join(' · ')}</p>
      </div>
    ) },
    { key: 'from', header: 'From', render: r => (
      <div className="min-w-0">
        <Badge color={FROM[r.from].color} size="sm">{FROM[r.from].label}</Badge>
        {r.via && <p className="m-0 mt-0.5 text-[11.5px] text-slate truncate">{r.via}</p>}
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
  const metric = (n: number) => (complete ? n : '—');

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Stores connected" value={metric(list.length)} loading={loading} />
        <MetricCard label="Moving now" value={metric(list.filter(r => r.status === 'queued' || r.status === 'running').length)} loading={loading} />
        <MetricCard label="Finished" value={metric(list.filter(r => r.status === 'done').length)} loading={loading} />
        <MetricCard label="Needs a look" value={metric(list.filter(needsLook).length)} loading={loading} sub="Stopped, stuck, or records to check" />
      </div>
      {!!failed.length && !!list.length && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-bone bg-white px-4 py-3 text-[12.5px] text-charcoal">
          <span className="flex-1">{failed.map(f => FROM[f].label).join(' and ')} moves could not be loaded, so this list is not complete.</span>
          <button type="button" onClick={retry} className="bg-transparent border-0 p-0 cursor-pointer text-[12.5px] font-semibold text-brand-orange">Try again</button>
        </div>
      )}
      <Table
        columns={columns}
        data={list}
        loading={loading}
        keyExtractor={r => `${r.from}:${r.storeId}`}
        onRowClick={r => navigate(linkTo(r))}
        emptyState={failed.length
          ? { icon: <ArrowRightLeft size={28} className="text-slate/50" />, title: 'Could not load the moves', description: 'Check your connection and try again.', action: { label: 'Try again', onClick: retry } }
          : { icon: <ArrowRightLeft size={28} className="text-slate/50" />, title: 'No store has started a move yet', description: 'Open a client’s store and choose Move from Shopify or Move from WordPress to start one for them.' }}
      />
    </div>
  );
}
