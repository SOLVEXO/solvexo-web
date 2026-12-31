import { useEffect, useState } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Badge, Button, Card, DateField, Input, TabBar, Table } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import type { TableColumn } from '@/components/comman/ui/Table';
import { can } from '@/hooks/auth/useCan';
import { useToast } from '@/contexts/ToastContext';
import { EntityPickerModal } from '@/features/seller/store/Dashboard/OnlineStore/builder/EntityPickerModal';
import { apiGetMyProductById, type ProductVariant, type StoreProduct } from '@/api/services/product';
import { apiGetVariantProductId } from '@/api/services/liquidTheme';
import { posWeb, type PosModifierGroup, type PosModifierOption, type PosPriceBook } from '@/api/services/posWeb';
import { VariantPickModal } from '../orders/VariantPickModal';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, fromMinor, moneyMinor, toMinor } from './posFormat';

/** What the till sells beyond the plain price: price books (a different price list for some customers) and modifiers (sizes, extras). */
import { PosBarcodes } from './PosBarcodes';
import { PosHomeGridEditor } from './PosHomeGridEditor';
import { useOwnerPosFeatures } from './posCaps';
export function PosCatalog({ storeId }: { storeId: string }) {
  const [chosen, setSection] = useUrlTab<'books' | 'modifiers' | 'barcodes' | 'grid'>('books', { param: 'view', allowed: ['books', 'modifiers', 'barcodes', 'grid'] });
  const { has } = useOwnerPosFeatures();
  const tabs = [{ id: 'books', label: 'Price books' }, { id: 'modifiers', label: 'Modifiers' }, ...(has('barcodeGenerate') ? [{ id: 'barcodes', label: 'Barcodes' }] : []), ...(has('homeGrid') ? [{ id: 'grid', label: 'Sell screen' }] : [])];
  const section = tabs.some((t) => t.id === chosen) ? chosen : 'books';
  return (
    <div className="flex flex-col gap-4">
      <TabBar dense tabs={tabs} active={section} onChange={(id) => setSection(id as 'books' | 'modifiers' | 'barcodes' | 'grid')} />
      {section === 'books' && <PriceBooks storeId={storeId} />}
      {section === 'modifiers' && <Modifiers storeId={storeId} />}
      {section === 'barcodes' && <PosBarcodes storeId={storeId} />}
      {section === 'grid' && <PosHomeGridEditor storeId={storeId} />}
    </div>
  );
}

// ── Price books ────────────────────────────────────────────────────────────

function PriceBooks({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.priceBooks(storeId), `books:${storeId}`);
  const [edit, setEdit] = useState<PosPriceBook | 'new' | null>(null);
  const manage = can('pos.settings.manage');
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;
  const columns: TableColumn<PosPriceBook>[] = [
    { key: 'n', header: 'Price book', render: (b) => <span className="font-semibold">{b.name}</span> },
    { key: 'e', header: 'Prices set', render: (b) => b.entries.length },
    { key: 'v', header: 'Valid', render: (b) => (b.validFromDay || b.validToDay ? `${b.validFromDay ?? 'always'} to ${b.validToDay ?? 'no end'}` : 'Always') },
    { key: 's', header: 'Now', render: (b) => <Badge color={b.inForce ? 'green' : 'gray'}>{b.inForce ? 'In use' : b.active ? 'Not in its dates' : 'Off'}</Badge> },
    { key: 'a', header: 'Actions', render: (b) => (manage ? <Button size="xs" variant="outline" onClick={() => setEdit(b)}>Edit</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="m-0 max-w-[620px] text-[12px] text-slate">A price book is a separate price list, for example for wholesale customers. Give a customer a book and the till uses its prices for them. Products without a price in the book keep their normal price.</p>
        {manage && <Button size="sm" onClick={() => setEdit('new')}>Add a price book</Button>}
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosPriceBook> columns={columns} data={data?.books ?? []} keyExtractor={(b) => b.id} loading={loading}
          emptyState={{ title: 'No price books', description: 'Add one when some customers should get different prices.' }} />
      )}
      {edit && <BookDialog storeId={storeId} book={edit === 'new' ? null : edit} currency={cur ?? ''} exp={exp} onClose={() => setEdit(null)} onDone={reload} />}
    </div>
  );
}

interface Entry { variantId: string; price: string }

/** Names for the variant ids of a book (only the ids are stored): looked up a few at a time, remembered while the dialog is open. */
function useVariantNames(storeId: string, ids: string[]) {
  const [names, setNames] = useState<Record<string, string>>({});
  const missing = ids.filter((i) => !(i in names)).slice(0, 40);
  const key = missing.join(',');
  useEffect(() => {
    if (!key) return;
    let dead = false;
    void Promise.all(key.split(',').map(async (id) => {
      try {
        const r = (await apiGetVariantProductId(id, storeId)) as unknown as { data?: { product?: { name?: string }; variant?: { sku?: string; options?: { value?: string }[] } } | null };
        const p = r.data?.product?.name; const v = r.data?.variant;
        const opt = (v?.options ?? []).map((o) => o.value).filter(Boolean).join(' / ');
        return [id, [p, opt || v?.sku].filter(Boolean).join(' - ') || 'Unnamed variant'] as const;
      } catch { return [id, 'Variant no longer found'] as const; }
    })).then((pairs) => { if (!dead) setNames((n) => ({ ...n, ...Object.fromEntries(pairs) })); });
    return () => { dead = true; };
  }, [key, storeId]);
  return (id: string) => names[id] ?? 'Loading...';
}

function BookDialog({ storeId, book, currency, exp, onClose, onDone }: { storeId: string; book: PosPriceBook | null; currency: string; exp: number; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(book?.name ?? '');
  const [active, setActive] = useState(book?.active ?? true);
  const [from, setFrom] = useState(book?.validFromDay ?? '');
  const [to, setTo] = useState(book?.validToDay ?? '');
  const [note, setNote] = useState(book?.note ?? '');
  const [entries, setEntries] = useState<Entry[]>((book?.entries ?? []).map((e) => ({ variantId: e.variantId, price: fromMinor(e.priceMinor, exp) })));
  const [picker, setPicker] = useState(false);
  const [queue, setQueue] = useState<{ product: StoreProduct; variants: ProductVariant[] }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nameOf = useVariantNames(storeId, entries.map((e) => e.variantId));

  const addVariants = (picked: ProductVariant[]) => setEntries((prev) => {
    const next = [...prev];
    for (const v of picked) if (!next.some((e) => e.variantId === v._id)) next.push({ variantId: v._id, price: String(v.price) });
    return next;
  });
  async function addProducts(ids: string[]) {
    setPicker(false);
    if (!ids.length) return;
    try {
      const q: { product: StoreProduct; variants: ProductVariant[] }[] = [];
      for (const id of ids) {
        const { product, variants } = (await apiGetMyProductById(id)).data;
        if (variants.length === 1) addVariants(variants); else if (variants.length > 1) q.push({ product, variants });
      }
      setQueue(q);
    } catch { toast.error('Could not load those products.'); }
  }
  async function save() {
    if (!name.trim()) { setError('Give the price book a name.'); return; }
    const out: { variantId: string; priceMinor: number }[] = [];
    for (const e of entries) {
      const m = toMinor(e.price, exp);
      if (!Number.isFinite(m) || m < 0) { setError(`The price of "${nameOf(e.variantId)}" is not a number.`); return; }
      out.push({ variantId: e.variantId, priceMinor: m });
    }
    setBusy(true); setError('');
    try {
      await posWeb.savePriceBook(storeId, book?.id ?? null, { name: name.trim(), active, note: note.trim() || null, validFrom: from || null, validTo: to || null, entries: out });
      toast.success('Price book saved'); onDone(); onClose();
    } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title={book ? 'Edit price book' : 'Add a price book'} onClose={onClose} width={640} mobileSheet
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Input label="Name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DateField label="Valid from (optional)" value={from} onChange={(e) => setFrom(e.target.value)} />
          <DateField label="Valid until (optional)" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <p className="m-0 -mt-1 text-[12px] text-slate">Days are counted in the store's time zone. Give a customer this price book from the Customers tab.</p>
        <Input label="Note (optional)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        <label className="flex items-center gap-2 text-[13px] text-carbon"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> This price book is on</label>
        <div>
          <div className="mb-2 flex items-center justify-between gap-2"><h4 className="m-0 text-[13px] font-semibold text-carbon">Prices ({entries.length})</h4><Button size="xs" variant="outline" onClick={() => setPicker(true)}>Add products</Button></div>
          {entries.length === 0 ? <p className="m-0 text-[12px] text-slate">No prices yet. Add the products that get a different price.</p> : (
            <ul className="m-0 flex max-h-[300px] list-none flex-col gap-2 overflow-y-auto p-0">
              {entries.map((e) => (
                <li key={e.variantId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[13px] text-carbon">{nameOf(e.variantId)}</span>
                  <div className="w-32"><Input aria-label={`Price of ${nameOf(e.variantId)}`} inputMode="decimal" leftAddon={currency} value={e.price} onChange={(ev) => setEntries((p) => p.map((x) => (x.variantId === e.variantId ? { ...x, price: ev.target.value } : x)))} /></div>
                  <Button size="xs" variant="ghost" aria-label="Remove" onClick={() => setEntries((p) => p.filter((x) => x.variantId !== e.variantId))}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
      {picker && <EntityPickerModal open={picker} onClose={() => setPicker(false)} mode="products" storeId={storeId} multiple initialSelectedIds={[]} onConfirm={(ids) => void addProducts(ids)} title="Add products to this price book" />}
      {queue.length > 0 && (
        <VariantPickModal key={queue[0].product._id} productName={queue[0].product.name} variants={queue[0].variants} currencySymbol={currency}
          step={queue.length > 1 ? `${queue.length} left` : undefined} onClose={() => setQueue([])}
          onAdd={(picked) => { addVariants(picked); setQueue((q) => q.slice(1)); }} />
      )}
    </Modal>
  );
}

// ── Modifiers ──────────────────────────────────────────────────────────────

function Modifiers({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.modifiers(storeId), `mods:${storeId}`);
  const [edit, setEdit] = useState<PosModifierGroup | 'new' | null>(null);
  const manage = can('pos.settings.manage');
  const exp = data?.currencyExponent ?? 2;
  const columns: TableColumn<PosModifierGroup>[] = [
    { key: 'n', header: 'Group', render: (g) => <span className="font-semibold">{g.name}</span> },
    { key: 'o', header: 'Options', render: (g) => g.options.filter((o) => o.active).map((o) => (o.priceDeltaMinor ? `${o.name} (${o.priceDeltaMinor > 0 ? '+' : ''}${moneyMinor(o.priceDeltaMinor, data?.currency, exp)})` : o.name)).join(', ') || '-' },
    { key: 'r', header: 'Choose', render: (g) => (g.minSelect ? `${g.minSelect} to ${g.maxSelect}` : `up to ${g.maxSelect}`) },
    { key: 'p', header: 'On products', render: (g) => g.productIds.length },
    { key: 's', header: 'Status', render: (g) => <Badge color={g.active ? 'green' : 'gray'}>{g.active ? 'On' : 'Off'}</Badge> },
    { key: 'a', header: 'Actions', render: (g) => (manage ? <Button size="xs" variant="outline" onClick={() => setEdit(g)}>Edit</Button> : null) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="m-0 max-w-[620px] text-[12px] text-slate">Modifiers are choices a cashier asks for on a product, such as a size or an extra topping, each with an optional price change.</p>
        {manage && <Button size="sm" onClick={() => setEdit('new')}>Add a modifier group</Button>}
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosModifierGroup> columns={columns} data={data?.groups ?? []} keyExtractor={(g) => g.id} loading={loading}
          emptyState={{ title: 'No modifier groups', description: 'Add one for products that come with choices.' }} />
      )}
      {edit && <ModifierDialog storeId={storeId} group={edit === 'new' ? null : edit} currency={data?.currency ?? ''} exp={exp} onClose={() => setEdit(null)} onDone={reload} />}
    </div>
  );
}

interface OptionDraft { id?: string; name: string; delta: string; active: boolean }

function ModifierDialog({ storeId, group, currency, exp, onClose, onDone }: { storeId: string; group: PosModifierGroup | null; currency: string; exp: number; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(group?.name ?? '');
  const [min, setMin] = useState(String(group?.minSelect ?? 0));
  const [max, setMax] = useState(String(group?.maxSelect ?? 1));
  const [active, setActive] = useState(group?.active ?? true);
  const [options, setOptions] = useState<OptionDraft[]>((group?.options ?? [{ name: '', priceDeltaMinor: 0, active: true } as PosModifierOption]).map((o) => ({ id: o.id, name: o.name, delta: fromMinor(o.priceDeltaMinor, exp), active: o.active })));
  const [productIds, setProductIds] = useState<string[]>(group?.productIds ?? []);
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    const minSelect = Number(min); const maxSelect = Number(max);
    if (!name.trim()) { setError('Give the group a name.'); return; }
    if (!Number.isInteger(minSelect) || !Number.isInteger(maxSelect) || minSelect < 0 || maxSelect < 1 || minSelect > maxSelect) { setError('Choose how many options a cashier picks: at least 0, at most 1 or more, and the minimum cannot be above the maximum.'); return; }
    const opts: PosModifierOption[] = [];
    for (const o of options) {
      if (!o.name.trim()) { setError('Every option needs a name.'); return; }
      const d = o.delta.trim() === '' ? 0 : toMinor(o.delta, exp);
      if (!Number.isFinite(d)) { setError(`The price change of "${o.name}" is not a number.`); return; }
      opts.push({ ...(o.id ? { id: o.id } : {}), name: o.name.trim(), priceDeltaMinor: d, active: o.active });
    }
    if (opts.length === 0) { setError('Add at least one option.'); return; }
    setBusy(true); setError('');
    try { await posWeb.saveModifier(storeId, group?.id ?? null, { name: name.trim(), minSelect, maxSelect, active, options: opts, productIds }); toast.success('Modifier group saved'); onDone(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); }
  }
  return (
    <Modal title={group ? 'Edit modifier group' : 'Add a modifier group'} onClose={onClose} width={620} mobileSheet
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button size="sm" onClick={() => void save()} disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <div className="flex flex-col gap-3">
        <Input label="Group name (for example Size)" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Pick at least" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} />
          <Input label="Pick at most" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} />
        </div>
        <div>
          <h4 className="m-0 mb-2 text-[13px] font-semibold text-carbon">Options</h4>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {options.map((o, i) => (
              <li key={o.id ?? `new-${i}`} className="flex flex-wrap items-center gap-2">
                <div className="min-w-[140px] flex-1"><Input aria-label="Option name" placeholder="Option name" value={o.name} maxLength={60} onChange={(e) => setOptions((p) => p.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></div>
                <div className="w-32"><Input aria-label="Price change" placeholder="+ price" inputMode="decimal" leftAddon={currency} value={o.delta} onChange={(e) => setOptions((p) => p.map((x, j) => (j === i ? { ...x, delta: e.target.value } : x)))} /></div>
                <label className="flex items-center gap-1 text-[12px] text-carbon"><input type="checkbox" checked={o.active} onChange={(e) => setOptions((p) => p.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} /> On</label>
                {!o.id && <Button size="xs" variant="ghost" onClick={() => setOptions((p) => p.filter((_, j) => j !== i))}>Remove</Button>}
              </li>
            ))}
          </ul>
          <div className="mt-2"><Button size="xs" variant="outline" onClick={() => setOptions((p) => [...p, { name: '', delta: '', active: true }])}>Add an option</Button></div>
        </div>
        <Card padding="sm">
          <p className="m-0 text-[13px] text-carbon">On {productIds.length} product(s). {productIds.length === 0 && <span className="text-slate">The group is not offered anywhere until you add products.</span>}</p>
          <div className="mt-2 flex gap-2"><Button size="xs" variant="outline" onClick={() => setPicker(true)}>Choose products</Button>{productIds.length > 0 && <Button size="xs" variant="ghost" onClick={() => setProductIds([])}>Clear</Button>}</div>
        </Card>
        <label className="flex items-center gap-2 text-[13px] text-carbon"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> This group is on</label>
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
      </div>
      {picker && <EntityPickerModal open={picker} onClose={() => setPicker(false)} mode="products" storeId={storeId} multiple initialSelectedIds={productIds} onConfirm={(ids) => { setProductIds(ids); setPicker(false); }} title="Products that offer this group" />}
    </Modal>
  );
}
