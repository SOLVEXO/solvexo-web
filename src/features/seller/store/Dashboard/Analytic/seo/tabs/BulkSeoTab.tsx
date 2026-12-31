import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Upload, Undo2, Wand2 } from 'lucide-react';
import { clsx } from 'clsx';
import { Card } from '@/components/comman/ui/Card';
import { Button } from '@/components/comman/ui/Button';
import { Input, Select } from '@/components/comman/ui/Input';
import { Toggle } from '@/components/comman/ui/Toggle';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { TableCardSkeleton } from '@/components/comman/analytics/AnalyticsSkeletons';
import { can } from '@/hooks/auth/useCan';
import { downloadTextFile } from '@/utils/csvFile';
import { SEO_LIMITS, seoCounterTone } from '@/utils/seoLimits';
import { apiBulkSeoList, apiBulkSeoSave, type BulkSeoItem, type BulkSeoRow, type BulkSeoType } from '@/api/services/seo/seller/bulk.service';
import { TEMPLATE_HINT, applyTemplate, changedFields, draftOf, exportCsv, importCsv, rowKey, toItem, undoItem, type BulkDraft, type BulkEdits } from './bulkSeo';

export interface BulkSeoFocus { type: BulkSeoType; id: string }

interface BulkSeoTabProps {
  storeId: string;
  storeName: string;
  /** Set when the seller pressed "fix" on an audit issue: show that one page. */
  focus?: BulkSeoFocus | null;
  onClearFocus?: () => void;
}

const TYPES: { id: BulkSeoType; label: string }[] = [
  { id: 'product', label: 'Products' },
  { id: 'collection', label: 'Collections' },
  { id: 'category', label: 'Categories' },
  { id: 'page', label: 'Pages' },
];
const PAGE_SIZE = 25;
const TONE = { empty: 'text-slate', ok: 'text-success', warn: 'text-warning', over: 'text-error' } as const;

function Counter({ text, limit }: { text: string; limit: { ideal: number; max: number } }) {
  return <span className={clsx('text-[11px]', TONE[seoCounterTone(text.length, limit.ideal, limit.max)])}>{text.length}/{limit.ideal}</span>;
}

export function BulkSeoTab({ storeId, storeName, focus, onClearFocus }: BulkSeoTabProps) {
  const [type, setType] = useState<BulkSeoType>(focus?.type ?? 'product');
  const [rows, setRows] = useState<Partial<Record<BulkSeoType, BulkSeoRow[]>>>({});
  const [loadError, setLoadError] = useState('');
  const [edits, setEdits] = useState<BulkEdits>({});
  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [page, setPage] = useState(1);
  const [titleTemplate, setTitleTemplate] = useState('');
  const [descriptionTemplate, setDescriptionTemplate] = useState('');
  const [replace, setReplace] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [undo, setUndo] = useState<BulkSeoItem[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const canSave = can('seo.manage');

  const load = useCallback((which: BulkSeoType) => apiBulkSeoList(storeId, which).then(
    res => { setRows(prev => ({ ...prev, [which]: res.data })); setLoadError(''); },
    (err: unknown) => setLoadError(err instanceof Error ? err.message : 'Could not load these pages.'),
  ), [storeId]);

  useEffect(() => { void load(type); }, [load, type]);
  // A new "fix this page" request from the audit moves the table to it (adjusted while rendering, so typed edits are kept).
  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focus) { setType(focus.type); setPage(1); setSearch(''); setOnlyMissing(false); }
  }

  const list = rows[type];
  const shown = useMemo(() => {
    const all = list ?? [];
    if (focus && focus.type === type) return all.filter(r => r.id === focus.id);
    const q = search.trim().toLowerCase();
    return all.filter(r => (!q || r.name.toLowerCase().includes(q) || r.path.toLowerCase().includes(q)) && (!onlyMissing || !r.metaTitle || !r.metaDescription));
  }, [list, focus, type, search, onlyMissing]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const allRows = useMemo(() => Object.values(rows).flatMap(r => r ?? []), [rows]);
  const pending = useMemo(() => allRows.filter(r => changedFields(r, edits).length), [allRows, edits]);

  const setField = <K extends keyof BulkDraft>(row: BulkSeoRow, key: K, value: BulkDraft[K]) =>
    setEdits(prev => ({ ...prev, [rowKey(row)]: { ...prev[rowKey(row)], [key]: value } }));

  const send = async (items: BulkSeoItem[]) => {
    for (let i = 0; i < items.length; i += 500) await apiBulkSeoSave(storeId, items.slice(i, i + 500));
  };
  const reload = async () => { await Promise.all((Object.keys(rows) as BulkSeoType[]).map(load)); };

  const run = async (items: BulkSeoItem[], done: string, after: () => void) => {
    setSaving(true);
    setMessage(null);
    try {
      await send(items);
      after();
      setMessage({ tone: 'ok', text: done });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Saving failed. Your changes are still here.' });
    } finally {
      await reload();
      setSaving(false);
    }
  };

  const save = () => {
    const items: BulkSeoItem[] = [];
    const back: BulkSeoItem[] = [];
    for (const row of pending) {
      const item = toItem(row, edits);
      if (item) { items.push(item); back.push(undoItem(row, item)); }
    }
    if (items.length) void run(items, `Saved ${items.length} page${items.length === 1 ? '' : 's'}.`, () => { setEdits({}); setUndo(back); });
  };

  const fill = () => {
    if (!titleTemplate.trim() && !descriptionTemplate.trim()) { setMessage({ tone: 'error', text: 'Write a title or a description template first.' }); return; }
    setEdits(applyTemplate(shown, edits, { title: titleTemplate, description: descriptionTemplate, replace, storeName }));
    setMessage({ tone: 'ok', text: 'Filled below (highlighted). Check the text, then press Save.' });
  };

  const onFile = async (picked: File | undefined) => {
    if (!picked || !list) return;
    try {
      const result = importCsv(await picked.text(), list, edits);
      setEdits(result.edits);
      setMessage({ tone: 'ok', text: `${result.matched} row(s) read${result.unknown.length ? `, ${result.unknown.length} not found (${result.unknown.slice(0, 3).join(', ')})` : ''}. Check the highlighted text, then press Save.` });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'That file could not be read.' });
    }
  };

  if (loadError && !list) return <AnalyticsErrorState message={loadError} onRetry={() => void load(type)} />;

  const changed = (row: BulkSeoRow, key: keyof BulkDraft) => changedFields(row, edits).includes(key) && 'bg-[#fdf6e3]';

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label htmlFor="bulk-type" className="flex flex-col gap-1 text-[12px] text-slate">Show
            <Select id="bulk-type" value={type} onChange={e => { setType(e.target.value as BulkSeoType); setPage(1); onClearFocus?.(); }}>
              {TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          </label>
          <label htmlFor="bulk-search" className="flex flex-col gap-1 text-[12px] text-slate grow min-w-[180px]">Search
            <Input id="bulk-search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); onClearFocus?.(); }} />
          </label>
          <label className="flex items-center gap-2 text-[12px] text-carbon pb-2">
            <input type="checkbox" checked={onlyMissing} onChange={e => { setOnlyMissing(e.target.checked); setPage(1); onClearFocus?.(); }} /> Only missing text
          </label>
          <Button variant="outline" size="sm" icon={<Download size={13} />} disabled={!list?.length} onClick={() => downloadTextFile(`seo-${type}.csv`, exportCsv(shown, edits))}>Download CSV</Button>
          <Button variant="outline" size="sm" icon={<Upload size={13} />} disabled={!list?.length || !canSave} onClick={() => file.current?.click()}>Upload CSV</Button>
          <input ref={file} type="file" accept=".csv,text/csv" hidden aria-label="SEO CSV file" onChange={e => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label htmlFor="bulk-title-tpl" className="flex flex-col gap-1 text-[12px] text-slate">Title template ({TEMPLATE_HINT})
            <Input id="bulk-title-tpl" value={titleTemplate} placeholder="{{name}} | {{storeName}}" onChange={e => setTitleTemplate(e.target.value)} />
          </label>
          <label htmlFor="bulk-desc-tpl" className="flex flex-col gap-1 text-[12px] text-slate">Description template
            <Input id="bulk-desc-tpl" value={descriptionTemplate} placeholder="Buy {{name}} online from {{storeName}}." onChange={e => setDescriptionTemplate(e.target.value)} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" icon={<Wand2 size={13} />} disabled={!shown.length || !canSave} onClick={fill}>Fill {shown.length} row{shown.length === 1 ? '' : 's'}</Button>
          <label className="flex items-center gap-2 text-[12px] text-carbon"><input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} /> Also replace text I already wrote</label>
        </div>
      </Card>

      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-white py-2">
        <p role="status" className={clsx('text-[12px]', message?.tone === 'error' ? 'text-error' : 'text-slate')}>
          {message?.text ?? (pending.length ? `${pending.length} unsaved change(s)` : 'Empty fields use the name and description automatically.')}
        </p>
        <div className="flex gap-2">
          {pending.length > 0 && <Button variant="outline" size="sm" disabled={saving} onClick={() => { setEdits({}); setMessage(null); }}>Discard</Button>}
          {undo.length > 0 && pending.length === 0 && <Button variant="outline" size="sm" icon={<Undo2 size={13} />} loading={saving} onClick={() => void run(undo, 'Last save undone.', () => setUndo([]))}>Undo last save</Button>}
          <Button variant="primary" size="sm" loading={saving} disabled={!pending.length || !canSave} onClick={save}>Save {pending.length || ''} change{pending.length === 1 ? '' : 's'}</Button>
        </div>
      </div>

      {!list ? <TableCardSkeleton rows={6} /> : visible.length === 0 ? (
        <Card><p className="text-[13px] text-slate text-center py-6">{type === 'category' && !list.length ? 'Your store has no categories of its own.' : 'Nothing to show here.'}</p></Card>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map(row => {
            const draft = draftOf(row, edits);
            return (
              <Card key={rowKey(row)}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-carbon truncate">{row.name}</p>
                    <p className="text-[11px] text-slate truncate">{row.path}</p>
                  </div>
                  <span className="flex items-center gap-2 text-[12px] text-slate">Hide from search
                    <Toggle size="sm" ariaLabel={`Hide ${row.name} from search`} checked={draft.noindex} disabled={!canSave} onChange={v => setField(row, 'noindex', v)} />
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
                  <label className="flex flex-col gap-1 text-[12px] text-slate">
                    <span className="flex justify-between">Title <Counter text={draft.metaTitle} limit={SEO_LIMITS.title} /></span>
                    <Input className={clsx(changed(row, 'metaTitle'))} value={draft.metaTitle} maxLength={SEO_LIMITS.title.max} disabled={!canSave} placeholder={`${row.name} – ${storeName}`} onChange={e => setField(row, 'metaTitle', e.target.value)} />
                    {row.type !== 'page' && (
                      <Input className={clsx(changed(row, 'keywords'))} value={draft.keywords} disabled={!canSave} aria-label={`Keywords for ${row.name}`} placeholder="Keywords, separated by commas" onChange={e => setField(row, 'keywords', e.target.value)} />
                    )}
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] text-slate">
                    <span className="flex justify-between">Description <Counter text={draft.metaDescription} limit={SEO_LIMITS.description} /></span>
                    <textarea rows={3} className={clsx('w-full rounded-lg border border-[#e8e4d8] px-3 py-2 text-[13px] text-carbon', changed(row, 'metaDescription'))} value={draft.metaDescription} maxLength={SEO_LIMITS.description.max} disabled={!canSave} placeholder={row.fallbackDescription || 'Automatic'} onChange={e => setField(row, 'metaDescription', e.target.value)} />
                  </label>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-[12px] text-slate">
          <Button variant="outline" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
          Page {current} of {pages}
          <Button variant="outline" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
