import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useUrlTab } from '@/hooks/useUrlTab';
import client from '@/api/client';
import { errorMessage } from '@/api/errorMessage';
import type { StaffPermission } from '@/api/services/staff';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { Button, Card, EmptyState, Input, TabBar, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { ErrorLine } from '../wholesale/ErrorLine';
import { FilterValuesCard } from './FilterValuesCard';
import { SearchBehaviourCard } from './SearchBehaviourCard';
import type { ValueSetting } from './valueRows';
import { shortDate, useApi } from '../wholesale/wholesaleUtils';

interface Config { synonyms: { terms: string[] }[]; pinned: { query: string; productIds: string[] }[]; filters: { key: string; enabled: boolean; label?: string }[]; sorts: { key: string; enabled: boolean }[]; showCounts: boolean; availableFields?: { key: string; name: string }[]; values?: ValueSetting[]; emptyValues?: string; availableValues?: Record<string, string[]>; outOfStock?: string; resultTypes?: string[]; predictiveTypes?: string[] }
interface Miss { _id: string; query: string; count: number; lastAt: string }
interface Prod { _id: string; name: string }
const FILTER_EXTRA: Record<string, string> = { vendor: 'Brand', type: 'Product type', tags: 'Tags' };
const SORT_LABEL: Record<string, string> = { newest: 'Featured', best_selling: 'Best selling', trending: 'Trending', best_rated: 'Best rated', price_asc: 'Price, low to high', price_desc: 'Price, high to low', title_asc: 'Alphabetically, A-Z', title_desc: 'Alphabetically, Z-A', oldest: 'Date, old to new' };
const FILTER_LABEL: Record<string, string> = { type: 'Product type', availability: 'Availability', price: 'Price', categories: 'Categories & subcategories', vendor: 'Brand', tags: 'Tags', options: 'Options (size, colour…)' };

/** How shoppers find things: words that mean the same, products to show first, which filters appear, and searches that found nothing. */
export default function SearchSettingsPage() {
  const { storeId } = useStoreWorkspace();
  const [tab, setTab] = useUrlTab('synonyms', { allowed: ['synonyms', 'pinned', 'filters', 'settings', 'misses'] });
  return (
    <>
      <StorePageHeader title="Search & discovery" subtitle="Synonyms, pinned products, filters" />
      <div className="flex w-full flex-col gap-4 px-4 pb-8 pt-5 lg:px-7">
        {can('onlinestore.themes.manage' as StaffPermission) ? (
          <>
            <TabBar tabs={[{ id: 'synonyms', label: 'Synonyms' }, { id: 'pinned', label: 'Pinned products' }, { id: 'filters', label: 'Filters' }, { id: 'settings', label: 'Search settings' }, { id: 'misses', label: 'No results' }]} active={tab} onChange={setTab} />
            {tab === 'misses' ? <Misses storeId={storeId} /> : <Editor storeId={storeId} tab={tab} />}
          </>
        ) : <EmptyState icon={<Lock size={22} />} title="No access" description="Your role cannot change search settings." />}
      </div>
    </>
  );
}

function Editor({ storeId, tab }: { storeId: string; tab: string }) {
  const toast = useToast();
  const base = `/api/search-discovery/${storeId}`;
  const cfg = useApi<Config>(base);
  const [syn, setSyn] = useState<string | null>(null);
  const [pins, setPins] = useState<{ query: string; products: Prod[] }[] | null>(null);
  const [filters, setFilters] = useState<Config['filters'] | null>(null);
  const [sorts, setSorts] = useState<Config['sorts'] | null>(null);
  const [showCounts, setShowCounts] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState({ idx: -1, q: '', results: [] as Prod[] });

  useEffect(() => {
    const c = cfg.data; if (!c) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setSyn((v) => v ?? c.synonyms.map((g) => g.terms.join(', ')).join('\n'));
    setFilters((v) => v ?? c.filters);
    setSorts((v) => v ?? c.sorts ?? []);
    setShowCounts((v) => v ?? c.showCounts !== false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [cfg.data]);
  useEffect(() => {
    const c = cfg.data; if (!c || pins) return;
    const ids = [...new Set(c.pinned.flatMap((p) => p.productIds))];
    void Promise.all(ids.map((id) => (client.get(`/api/products/getProductById/${id}`) as Promise<{ data?: { product?: Prod } }>).then((r) => r?.data?.product ?? { _id: id, name: id }).catch(() => ({ _id: id, name: id }))))
      .then((ps) => { const by = new Map(ps.map((p) => [p._id, p])); setPins(c.pinned.map((p) => ({ query: p.query, products: p.productIds.map((i) => by.get(i) ?? { _id: i, name: i }) }))); });
  }, [cfg.data, pins]);

  async function save(body: Partial<Config>) {
    setBusy(true);
    try { await client.put(base, body); toast.success('Saved'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }
  async function search(idx: number, q: string) {
    setFind({ idx, q, results: [] });
    if (q.trim().length < 2) return;
    try { const r = (await client.get(`/api/products/store-products/${storeId}`, { params: { search: q, limit: 6 } })) as { data?: { products?: Prod[] } }; setFind({ idx, q, results: r?.data?.products ?? [] }); } catch { /* typing continues */ }
  }

  if (cfg.error) return <ErrorLine message={errorMessage(cfg.error)} onRetry={cfg.reload} />;
  if (tab === 'settings') return cfg.data ? (
    <SearchBehaviourCard busy={busy} onSave={(body) => void save(body).then(cfg.reload)}
      outOfStock={cfg.data.outOfStock ?? 'last'} resultTypes={cfg.data.resultTypes ?? []} predictiveTypes={cfg.data.predictiveTypes ?? []} />
  ) : null;
  if (tab === 'synonyms') return (
    <Card padding="md">
      <p className="mt-0 text-[13px] text-slate">One group per line, words separated by commas. A shopper who types any word of a group also finds products that match the others (for example <code>sofa, couch, settee</code>).</p>
      <textarea rows={8} aria-label="Synonym groups" className="w-full rounded-lg border border-bone px-3 py-2 text-[13px]" value={syn ?? ''} onChange={(e) => setSyn(e.target.value)} />
      <div className="mt-3"><Button loading={busy} onClick={() => void save({ synonyms: (syn ?? '').split('\n').map((l) => ({ terms: l.split(',') })) })}>Save synonyms</Button></div>
    </Card>
  );
  if (tab === 'filters') {
    const list = filters ?? []; const sl = sorts ?? [];
    const fields = cfg.data?.availableFields ?? [];
    const addable = fields.filter((d) => !list.some((f) => f.key === `mf:${d.key}`));
    const nameOf = (key: string) => FILTER_LABEL[key] ?? fields.find((d) => `mf:${d.key}` === key)?.name ?? key.slice(3);
    const isField = (key: string) => key.startsWith('mf:');
    const move = <T,>(arr: T[], i: number, d: number, set: (v: T[]) => void) => { const a = [...arr]; [a[i + d], a[i]] = [a[i], a[i + d]]; set(a); };
    return (
      <div className="flex flex-col gap-4">
        <Card padding="md">
          <h3 className="m-0 text-[14px] font-semibold">Filters</h3>
          <p className="mt-1 text-[13px] text-slate">Choose which filters shoppers see on collection and search pages, and in what order. You can also give a filter your own name (for example "Vendor" instead of "Brand"); leave it empty to keep the default.</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {list.map((f, i) => (
              <li key={f.key} className="flex items-center gap-3 text-[13px]">
                <label className="flex flex-1 items-center gap-2"><input type="checkbox" checked={f.enabled} onChange={(e) => setFilters(list.map((x) => (x.key === f.key ? { ...x, enabled: e.target.checked } : x)))} />{nameOf(f.key)}</label>
                {f.key !== 'options' && (
                  <input aria-label={`Name shoppers see for ${nameOf(f.key)}`} maxLength={30} placeholder="Name on store (optional)" value={f.label ?? ''}
                    onChange={(e) => setFilters(list.map((x) => (x.key === f.key ? { ...x, label: e.target.value } : x)))}
                    className="w-44 rounded-lg border border-bone px-2 py-1 text-[13px]" />
                )}
                <Button size="xs" variant="outline" aria-label={`Move ${nameOf(f.key)} up`} disabled={i === 0} onClick={() => move(list, i, -1, setFilters)}>Up</Button>
                <Button size="xs" variant="outline" aria-label={`Move ${nameOf(f.key)} down`} disabled={i === list.length - 1} onClick={() => move(list, i, 1, setFilters)}>Down</Button>
                {isField(f.key) && <Button size="xs" variant="outline" aria-label={`Remove ${nameOf(f.key)} filter`} onClick={() => setFilters(list.filter((x) => x.key !== f.key))}>Remove</Button>}
              </li>
            ))}
          </ul>
          <div className="mt-3 text-[13px]">
            {addable.length > 0 && list.length < 25 && (
              <select aria-label="Add a custom field filter" className="rounded-lg border border-bone px-2 py-1 text-[13px]" value=""
                onChange={(e) => { if (e.target.value) setFilters([...list, { key: `mf:${e.target.value}`, enabled: true }]); }}>
                <option value="">Add a filter from a custom field…</option>
                {addable.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
              </select>
            )}
            {fields.length === 0 && <p className="m-0 text-slate">To filter by your own fields (for example Material), add a product custom field and allow storefront access on the <Link to={`/store/${storeId}/metafields`} className="underline">Custom fields</Link> page.</p>}
          </div>
          <label className="mt-3 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={showCounts !== false} onChange={(e) => setShowCounts(e.target.checked)} />Show how many products match next to each filter value, e.g. (12)</label>
        </Card>
        <Card padding="md">
          <h3 className="m-0 text-[14px] font-semibold">Sort menu</h3>
          <p className="mt-1 text-[13px] text-slate">Choose the sort choices shoppers can pick from, and their order. "Featured" is how the list opens, so it always stays.</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {sl.map((f, i) => (
              <li key={f.key} className="flex items-center gap-3 text-[13px]">
                <label className="flex flex-1 items-center gap-2"><input type="checkbox" checked={f.enabled} disabled={f.key === 'newest'} onChange={(e) => setSorts(sl.map((x) => (x.key === f.key ? { ...x, enabled: e.target.checked } : x)))} />{SORT_LABEL[f.key] ?? f.key}</label>
                <Button size="xs" variant="outline" aria-label={`Move ${SORT_LABEL[f.key] ?? f.key} up`} disabled={i === 0} onClick={() => move(sl, i, -1, setSorts)}>Up</Button>
                <Button size="xs" variant="outline" aria-label={`Move ${SORT_LABEL[f.key] ?? f.key} down`} disabled={i === sl.length - 1} onClick={() => move(sl, i, 1, setSorts)}>Down</Button>
              </li>
            ))}
          </ul>
        </Card>
        <div><Button loading={busy} onClick={() => void save({ filters: list, sorts: sl, showCounts: showCounts !== false })}>Save filters and sorting</Button></div>
        {cfg.data && (
          <FilterValuesCard
            values={cfg.data.availableValues ?? {}} saved={cfg.data.values ?? []} emptyValues={cfg.data.emptyValues ?? 'hide'} busy={busy}
            nameOf={(key) => FILTER_EXTRA[key] ?? (key.startsWith('opt:') ? key.slice(4) : nameOf(key))}
            onSave={(values, emptyValues) => void save({ values, emptyValues }).then(cfg.reload)}
          />
        )}
      </div>
    );
  }
  return (
    <Card padding="md">
      <p className="mt-0 text-[13px] text-slate">For an exact search word, these products are shown first (when the shopper has not picked another sort).</p>
      {(pins ?? []).map((p, i) => (
        <div key={i} className="mb-3 flex flex-col gap-2 rounded-lg border border-bone p-3">
          <Input label="When shoppers search for" value={p.query} onChange={(e) => setPins((pins ?? []).map((x, j) => (j === i ? { ...x, query: e.target.value } : x)))} />
          <div className="flex flex-wrap gap-2 text-xs">{p.products.map((pr) => <button key={pr._id} type="button" className="rounded-full border border-bone px-2 py-1" onClick={() => setPins((pins ?? []).map((x, j) => (j === i ? { ...x, products: x.products.filter((y) => y._id !== pr._id) } : x)))}>{pr.name} ✕</button>)}</div>
          <Input label="Add a product (type to search)" value={find.idx === i ? find.q : ''} onChange={(e) => void search(i, e.target.value)} />
          {find.idx === i && find.results.map((r) => <button key={r._id} type="button" className="text-left text-[13px] underline" onClick={() => { setPins((pins ?? []).map((x, j) => (j === i && !x.products.some((y) => y._id === r._id) ? { ...x, products: [...x.products, r] } : x))); setFind({ idx: -1, q: '', results: [] }); }}>{r.name}</button>)}
          <div><Button size="xs" variant="outline" onClick={() => setPins((pins ?? []).filter((_, j) => j !== i))}>Remove</Button></div>
        </div>
      ))}
      <div className="flex gap-2"><Button variant="outline" onClick={() => setPins([...(pins ?? []), { query: '', products: [] }])}>Add a search word</Button><Button loading={busy} onClick={() => void save({ pinned: (pins ?? []).map((p) => ({ query: p.query, productIds: p.products.map((x) => x._id) })) })}>Save pinned products</Button></div>
    </Card>
  );
}

function Misses({ storeId }: { storeId: string }) {
  const toast = useToast();
  const base = `/api/search-discovery/${storeId}/no-results`;
  const r = useApi<{ items: Miss[] }>(base);
  const columns: TableColumn<Miss>[] = [
    { key: 'q', header: 'Searched for', render: (m) => m.query },
    { key: 'c', header: 'Times', align: 'right', render: (m) => m.count },
    { key: 'd', header: 'Last', render: (m) => shortDate(m.lastAt) },
    { key: 'a', header: 'Actions', align: 'right', render: (m) => <Button size="xs" variant="outline" onClick={() => void (async () => { try { await client.delete(base, { params: { query: m.query } }); r.reload(); } catch (e) { toast.error(errorMessage(e)); } })()}>Dismiss</Button> },
  ];
  if (r.error) return <ErrorLine message={errorMessage(r.error)} onRetry={r.reload} />;
  return <Table columns={columns} data={r.data?.items ?? []} keyExtractor={(m) => m._id} loading={r.loading} emptyState={{ title: 'No empty searches', description: 'Searches that find nothing show up here, so you can add synonyms or products.' }} />;
}
