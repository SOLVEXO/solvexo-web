import { useEffect, useState } from 'react';
import { Button, Card, ColorField, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosHomeGrid, type PosHomeTile } from '@/api/services/posStore';
import { posWeb } from '@/api/services/posWeb';
import { apiGetMyProductById } from '@/api/services/product';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import { EntityPickerModal } from '@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal';
import type { CategoryNode } from '@/api/services/categories';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText } from './posFormat';

const MAX_TILES = 60;
const ACTIONS: Record<string, string> = { hold: 'Hold sale', discount: 'Discount' };
const categoryNames = (nodes: CategoryNode[], out: Record<string, string> = {}): Record<string, string> => {
  for (const n of nodes) { out[n._id] = n.name; categoryNames((n as { children?: CategoryNode[] }).children ?? [], out); }
  return out;
};

/** Owner only: the custom tiles of the till's sell screen, for the whole store or one register. Saving replaces them all. */
export function PosHomeGridEditor({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posStore.homeGrid(storeId), `pos-grid:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  return <Form key={JSON.stringify(data)} storeId={storeId} saved={data} onSaved={reload} />;
}

function Form({ storeId, saved, onSaved }: { storeId: string; saved: PosHomeGrid; onSaved: () => void }) {
  const toast = useToast();
  const { data: registers } = useApi(() => posWeb.registers(storeId), `registers:${storeId}`);
  const { tree } = useStoreCategoryTree(storeId, true);
  const [grid, setGrid] = useState<PosHomeGrid>({ tiles: saved.tiles ?? [], registers: saved.registers ?? {} });
  const [scope, setScope] = useState('');
  const [picker, setPicker] = useState<'products' | 'categories' | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [suggestions, setSuggestions] = useState<{ refId: string; label: string | null; qty: number }[] | null>(null);
  const categories = categoryNames(tree);
  const tiles = scope ? grid.registers[scope] ?? [] : grid.tiles;
  const setTiles = (next: PosHomeTile[]) => setGrid((g) => {
    if (!scope) return { ...g, tiles: next };
    const regs = { ...g.registers, [scope]: next };
    if (!next.length) delete regs[scope];
    return { ...g, registers: regs };
  });
  const add = (more: Pick<PosHomeTile, 'type' | 'refId'>[]) => {
    const fresh = more.filter((m) => !tiles.some((t) => t.type === m.type && t.refId === m.refId)).map((m) => ({ ...m, label: null, color: null }));
    setTiles([...tiles, ...fresh].slice(0, MAX_TILES));
  };
  const move = (i: number, by: number) => { const next = [...tiles]; const [t] = next.splice(i, 1); next.splice(i + by, 0, t); setTiles(next); };

  // Product tiles store only an id: look the names up for the list on screen.
  const unknown = tiles.filter((t) => t.type === 'product' && !names[t.refId]).map((t) => t.refId).join(',');
  useEffect(() => {
    if (!unknown) return;
    let gone = false;
    void Promise.all(unknown.split(',').map((id) => apiGetMyProductById(id).then((r) => [id, r.data.product.name] as const).catch(() => [id, 'Deleted product'] as const)))
      .then((pairs) => { if (!gone) setNames((n) => ({ ...n, ...Object.fromEntries(pairs) })); });
    return () => { gone = true; };
  }, [unknown]);

  const nameOf = (t: PosHomeTile) => (t.type === 'product' ? names[t.refId] ?? 'Loading...' : t.type === 'category' ? categories[t.refId] ?? 'Category' : ACTIONS[t.refId] ?? t.refId);

  async function suggest() {
    try { setSuggestions((await posStore.homeGridSuggestions(storeId)).items); } catch (e) { toast.error(errText(e)); }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-[320px]">
        <Select label="Tiles for" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="">All registers (store list)</option>
          {(registers ?? []).map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
        </Select>
      </div>
      {scope && <p className="m-0 -mt-2 text-[12px] text-slate">A register with its own tiles uses them instead of the store list. Leave it empty to use the store list.</p>}
      <div className="flex flex-wrap items-end gap-2">
        <Button size="sm" variant="outline" disabled={tiles.length >= MAX_TILES} onClick={() => setPicker('products')}>Add products</Button>
        <Button size="sm" variant="outline" disabled={tiles.length >= MAX_TILES} onClick={() => setPicker('categories')}>Add categories</Button>
        {Object.entries(ACTIONS).map(([key, label]) => <Button key={key} size="sm" variant="outline" disabled={tiles.length >= MAX_TILES} onClick={() => add([{ type: 'action', refId: key }])}>Add "{label}"</Button>)}
        <Button size="sm" variant="ghost" onClick={() => void suggest()}>Show best sellers</Button>
        <span className="text-[12px] text-slate">{tiles.length} of {MAX_TILES}</span>
      </div>
      {suggestions && (
        <Card padding="sm">
          <p className="m-0 mb-2 text-[12px] text-slate">Best sellers of the last 30 days. Nothing is added until you press it.</p>
          {suggestions.length === 0 ? <p className="m-0 text-[13px] text-carbon">No suggestions.</p> : (
            <div className="flex flex-wrap gap-2">
              {suggestions.filter((s) => !tiles.some((t) => t.refId === s.refId)).map((s) => <Button key={s.refId} size="xs" variant="outline" onClick={() => add([{ type: 'product', refId: s.refId }])}>+ {s.label ?? 'Product'} ({s.qty})</Button>)}
            </div>
          )}
        </Card>
      )}
      {tiles.length === 0 ? <p className="m-0 text-[13px] text-slate">No tiles. The till shows its normal sell screen.</p> : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {tiles.map((t, i) => (
            <li key={t.id ?? `${t.type}:${t.refId}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-silver/40 p-2">
              <span className="min-w-[160px] flex-1 text-[13px] text-carbon"><strong>{nameOf(t)}</strong> <span className="text-slate">{t.type}</span></span>
              <div className="w-44"><Input aria-label={`Label of ${nameOf(t)}`} placeholder="Label (optional)" maxLength={40} value={t.label ?? ''} onChange={(e) => setTiles(tiles.map((x, j) => (j === i ? { ...x, label: e.target.value || null } : x)))} /></div>
              <div className="w-44"><ColorField compact allowEmpty emptyLabel="No colour" name={`colour-${i}`} value={t.color ?? ''} onValueChange={(v) => setTiles(tiles.map((x, j) => (j === i ? { ...x, color: v || null } : x)))} /></div>
              <Button size="xs" variant="ghost" aria-label={`Move ${nameOf(t)} up`} disabled={i === 0} onClick={() => move(i, -1)}>Up</Button>
              <Button size="xs" variant="ghost" aria-label={`Move ${nameOf(t)} down`} disabled={i === tiles.length - 1} onClick={() => move(i, 1)}>Down</Button>
              <Button size="xs" variant="ghost" aria-label={`Remove ${nameOf(t)}`} onClick={() => setTiles(tiles.filter((_, j) => j !== i))}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <div><Button size="sm" onClick={() => setConfirm(true)}>Save sell screen</Button></div>
      {picker && <EntityPickerModal open mode={picker} storeId={storeId} multiple initialSelectedIds={[]} title={picker === 'products' ? 'Add product tiles' : 'Add category tiles'}
        onClose={() => setPicker(null)} onConfirm={(ids) => { add(ids.map((refId) => ({ type: picker === 'products' ? 'product' : 'category', refId }))); setPicker(null); }} />}
      {confirm && <Confirm title="Save the sell screen?" text="It replaces the tiles of the store and of every register." confirmLabel="Save" danger={false} onClose={() => setConfirm(false)}
        onConfirm={async () => { await posStore.saveHomeGrid(storeId, grid); toast.success('Sell screen saved'); onSaved(); }} />}
    </div>
  );
}
