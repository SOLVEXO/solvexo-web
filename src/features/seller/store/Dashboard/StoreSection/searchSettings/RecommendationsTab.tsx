import { useCallback, useEffect, useState } from 'react';
import { apiBulkRecommendations, apiListRecommendations, type RecommendationRow } from '@/api/services/merchandising';
import { errorMessage } from '@/api/errorMessage';
import { Button, Card, Input, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { EntityPickerField } from '../../OnlineStore/builder/SchemaForm';
import { ErrorLine } from '../wholesale/ErrorLine';

const MAX_PICKS = 10;
const LIMIT = 20;
type Mode = 'ahead' | 'manual';
/** One product (its current picks filled in) or several (bulk). */
interface Editing { ids: string[]; title: string; bulk: boolean; related: string[]; complementary: string[]; mode: Mode; how: 'add' | 'replace' }

/** Which products each product recommends: "Related" (similar) and "Complementary" (goes with it), one by one or in bulk. */
export function RecommendationsTab({ storeId, canEdit }: { storeId: string; canEdit: boolean }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: RecommendationRow[]; total: number } | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saving, setSaving] = useState(false);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let off = false;
    const timer = window.setTimeout(() => {
      apiListRecommendations(storeId, { search, page, limit: LIMIT })
        .then((r) => { if (!off) { setData(r.data); setError(''); } })
        .catch((e: unknown) => { if (!off) setError(errorMessage(e)); });
    }, search ? 300 : 0);
    return () => { off = true; window.clearTimeout(timer); };
  }, [storeId, search, page, nonce]);

  const rows = data?.items ?? [];
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / LIMIT));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const names = (list: { name: string }[]) => (list.length ? list.map((x) => x.name).join(', ') : '—');
  const patch = (p: Partial<Editing>) => setEditing((e) => (e ? { ...e, ...p } : e));

  async function save() {
    if (!editing) return;
    const { ids, bulk, related, complementary, mode, how } = editing;
    setSaving(true);
    try {
      // In bulk an empty list means "leave as it is" when adding, so only lists with picks are sent then.
      await apiBulkRecommendations(storeId, {
        productIds: ids, how: bulk ? how : 'replace', relatedMode: mode,
        ...(!bulk || how === 'replace' || related.length ? { relatedProductIds: related } : {}),
        ...(!bulk || how === 'replace' || complementary.length ? { complementaryProductIds: complementary } : {}),
      });
      toast.success('Recommendations saved');
      setEditing(null); setSelected([]); reload();
    } catch (e) { toast.error(errorMessage(e)); } finally { setSaving(false); }
  }

  const columns: TableColumn<RecommendationRow>[] = [
    { key: 'p', header: 'Product', render: (r) => (
      <label className="flex items-center gap-2">
        {canEdit && <input type="checkbox" aria-label={`Select ${r.name}`} checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />}
        <span>{r.name}</span>
      </label>
    ) },
    { key: 'r', header: 'Related', render: (r) => (r.relatedMode === 'manual' ? `Only: ${names(r.related)}` : names(r.related)) },
    { key: 'c', header: 'Complementary', render: (r) => names(r.complementary) },
    ...(canEdit ? [{ key: 'a', header: 'Actions', align: 'right' as const, render: (r: RecommendationRow) => (
      <Button size="xs" variant="outline" aria-label={`Edit recommendations for ${r.name}`} onClick={() => setEditing({ ids: [r.id], title: r.name, bulk: false, related: r.related.map((x) => x.id), complementary: r.complementary.map((x) => x.id), mode: r.relatedMode, how: 'replace' })}>Edit</Button>
    ) }] : []),
  ];

  return (
    <Card padding="md">
      <p className="mt-0 text-[13px] text-slate">Related products are similar items; complementary products go with the one being viewed. Show them with the "Product recommendations" section on your product page.</p>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Input label="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {canEdit && selected.length > 0 && <Button size="sm" onClick={() => setEditing({ ids: selected, title: `${selected.length} products`, bulk: true, related: [], complementary: [], mode: 'ahead', how: 'add' })}>Edit {selected.length} selected</Button>}
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table columns={columns} data={rows} keyExtractor={(r) => r.id} loading={!data} emptyState={{ title: 'No products', description: search ? 'No product matches that name.' : 'Add products to recommend them.' }} />
      )}
      {pages > 1 && (
        <div className="mt-3 flex items-center gap-3 text-[13px]">
          <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {pages}</span>
          <Button size="xs" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {editing && (
        <Modal title={`Recommendations: ${editing.title}`} onClose={() => setEditing(null)} width={520} mobileSheet
          footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button loading={saving} onClick={() => void save()}>Save</Button></div>}>
          <div className="flex flex-col gap-3 text-[13px]">
            {editing.bulk && (
              <label className="flex items-center gap-2">What to do
                <select className="rounded-lg border border-bone px-2 py-1" value={editing.how} onChange={(e) => patch({ how: e.target.value as 'add' | 'replace' })}>
                  <option value="add">Add to what each product has</option>
                  <option value="replace">Replace what each product has</option>
                </select>
              </label>
            )}
            <EntityPickerField mode="products" multiple value={editing.related} storeId={storeId} label="Related products (up to 10)" onPick={(ids: string[]) => patch({ related: ids.filter((i) => editing.bulk || i !== editing.ids[0]).slice(0, MAX_PICKS) })} />
            <EntityPickerField mode="products" multiple value={editing.complementary} storeId={storeId} label="Complementary products (up to 10)" onPick={(ids: string[]) => patch({ complementary: ids.filter((i) => editing.bulk || i !== editing.ids[0]).slice(0, MAX_PICKS) })} />
            <label className="flex items-center gap-2"><input type="checkbox" checked={editing.mode === 'manual'} onChange={(e) => patch({ mode: e.target.checked ? 'manual' : 'ahead' })} />Related: show only the products I pick (no automatic ones)</label>
          </div>
        </Modal>
      )}
    </Card>
  );
}
