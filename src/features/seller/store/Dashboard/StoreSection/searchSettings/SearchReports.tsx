import { useState, type FormEvent } from 'react';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { Button, Card, Input, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { ErrorLine } from '../wholesale/ErrorLine';
import { useApi } from '../wholesale/wholesaleUtils';

interface QueryRow { query: string; searches: number; clicks: number; purchases: number; results: number }
interface Report { searches: number; clickRate: number; purchaseRate: number; top: QueryRow[]; noResults: QueryRow[]; noClicks: QueryRow[] }
interface Hit { _id: string; name: string; clicks: number; purchases: number; position: number }

const columns: TableColumn<QueryRow>[] = [
  { key: 'q', header: 'Search', render: (r) => r.query },
  { key: 's', header: 'Times', align: 'right', render: (r) => r.searches },
  { key: 'c', header: 'With a click', align: 'right', render: (r) => r.clicks },
  { key: 'p', header: 'With a purchase', align: 'right', render: (r) => r.purchases },
];

export function SearchReportsTab({ storeId }: { storeId: string }) {
  const [days, setDays] = useState(30);
  const r = useApi<Report>(`/api/search-discovery/${storeId}/analytics?days=${days}`);
  const data = r.data;
  const section = (title: string, rows: QueryRow[], empty: string) => (
    <Card padding="md">
      <h3 className="m-0 mb-2 text-[14px] font-semibold">{title}</h3>
      <Table columns={columns} data={rows} keyExtractor={(x) => x.query} loading={r.loading} emptyState={{ title: empty }} />
    </Card>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 text-[13px]">
        <label className="flex items-center gap-2">Period
          <select className="rounded-lg border border-bone px-2 py-1" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
          </select>
        </label>
        <span className="text-slate">Only visitors who allowed analytics are counted.</span>
      </div>
      {r.error ? <ErrorLine message={errorMessage(r.error)} onRetry={r.reload} /> : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([['Searches', data?.searches], ['Click rate', data ? `${data.clickRate}%` : undefined], ['Purchase rate', data ? `${data.purchaseRate}%` : undefined]] as const).map(([label, value]) => (
              <Card key={label} padding="md"><p className="m-0 text-[12px] text-slate">{label}</p><p className="m-0 text-[22px] font-semibold text-charcoal">{value ?? '…'}</p></Card>
            ))}
          </div>
          {section('Top searches', data?.top ?? [], 'No searches yet')}
          {section('Searches with no results', data?.noResults ?? [], 'None')}
          {section('Searches with no clicks', data?.noClicks ?? [], 'None')}
        </>
      )}
    </div>
  );
}

/** The results a shopper gets for a word, in order, with how often each product was opened and bought from it. */
export function SearchPreviewTab({ storeId }: { storeId: string }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    setBusy(true); setError('');
    try {
      const [list, stats] = await Promise.all([
        apiGetPublicStoreProducts(storeId, { search: term, limit: 24, preview: true }),
        client.get(`/api/search-discovery/${storeId}/preview-stats`, { params: { q: term } }) as Promise<Record<string, { clicks: number; purchases: number }>>,
      ]);
      setTotal(list.data?.pagination?.total ?? 0);
      setHits((list.data?.products ?? []).map((p, i) => ({ _id: p._id, name: p.name, position: i + 1, clicks: stats[p._id]?.clicks ?? 0, purchases: stats[p._id]?.purchases ?? 0 })));
    } catch (err) { setError(errorMessage(err)); setHits(null); } finally { setBusy(false); }
  }

  const cols: TableColumn<Hit>[] = [
    { key: 'n', header: 'Product', render: (h) => `${h.position}. ${h.name}` },
    { key: 'c', header: 'Clicks (90 days)', align: 'right', render: (h) => h.clicks },
    { key: 'p', header: 'Purchases (90 days)', align: 'right', render: (h) => h.purchases },
  ];
  return (
    <Card padding="md">
      <form onSubmit={run} className="flex flex-wrap items-end gap-3">
        <Input label="Search like a shopper" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" loading={busy}>Search</Button>
      </form>
      {error && <p role="alert" className="text-[13px] text-error">{error}</p>}
      {hits && (
        <>
          <p className="text-[13px] text-slate">{total} result{total === 1 ? '' : 's'}{total > hits.length ? `, first ${hits.length} shown` : ''}</p>
          <Table columns={cols} data={hits} keyExtractor={(h) => h._id} emptyState={{ title: 'No results', description: 'Add a synonym or boost a product for this word.' }} />
        </>
      )}
    </Card>
  );
}
