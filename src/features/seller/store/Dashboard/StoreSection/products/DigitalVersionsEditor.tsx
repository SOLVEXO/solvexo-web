import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import client from '@/api/client';
import { apiGetMyProductById, apiListVariants } from '@/api/services/product';

const inp = 'w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

interface VersionRow { id: string | null; name: string; price: string; compareAtPrice: string; fileIndexes: number[] }
interface FileOpt { index: number; label: string }

const MAX_VERSIONS = 20;

/** Digital "versions" (Basic / Pro, ePub / PDF ...): each version has its own price and decides which files the buyer gets. */
export function DigitalVersionsEditor({ productId }: { productId: string }) {
  const [rows, setRows] = useState<VersionRow[]>([]);
  const [files, setFiles] = useState<FileOpt[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [p, v]: any[] = await Promise.all([apiGetMyProductById(productId), apiListVariants(productId)]);
      const serverFiles: any[] = p?.data?.product?.digital?.files ?? [];
      setFiles(serverFiles.map((f, index) => ({ index, label: f.label || f.name, archived: !!f.archived })).filter((f: any) => !f.archived).map(({ index, label }) => ({ index, label })));
      const variants: any[] = (v?.data ?? []).filter((x: any) => !x.isDelete);
      setRows(variants.map((x) => ({
        id: String(x._id),
        name: x.options?.find((o: any) => o.name === 'Version')?.value ?? '',
        price: String(x.price ?? 0),
        compareAtPrice: x.compareAtPrice != null ? String(x.compareAtPrice) : '',
        fileIndexes: Array.isArray(x.digitalFileIndexes) ? x.digitalFileIndexes : [],
      })));
      setState('ready');
    } catch {
      setState('error');
    }
  }, [productId]);

  useEffect(() => { void load(); }, [load]);

  const patch = (i: number, p: Partial<VersionRow>) => { setMsg(null); setRows((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x))); };
  const toggleFile = (i: number, index: number) => {
    const cur = rows[i].fileIndexes;
    patch(i, { fileIndexes: cur.includes(index) ? cur.filter((n) => n !== index) : [...cur, index] });
  };
  const several = rows.length > 1;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await client.put(`/api/products/digital-versions/${productId}`, {
        versions: rows.map((r) => ({
          id: r.id, name: r.name, price: Number(r.price), compareAtPrice: r.compareAtPrice === '' ? null : Number(r.compareAtPrice),
          fileIndexes: r.fileIndexes.length === files.length ? [] : r.fileIndexes,
        })),
      });
      setMsg({ ok: true, text: 'Versions saved.' });
      await load();
    } catch (e: any) {
      setMsg({ ok: false, text: e?.response?.data?.message || e?.message || 'Could not save versions.' });
    } finally {
      setSaving(false);
    }
  };

  if (state === 'loading') return <p className="text-[12.5px] text-slate">Loading versions...</p>;
  if (state === 'error') return <button type="button" onClick={() => void load()} className="text-[12.5px] text-error underline">Could not load versions. Retry</button>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12px] text-slate">
        Sell more than one version of this product (for example Basic and Pro, or ePub and PDF). Each version has its own price and its own files.
        Add the files in Digital Files below and save the product first, then pick which files each version gives.
      </p>
      {rows.map((r, i) => (
        <div key={r.id ?? `new-${i}`} className="rounded-xl border border-bone p-3 flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            {several && <input aria-label={`Version ${i + 1} name`} value={r.name} maxLength={60} onChange={(e) => patch(i, { name: e.target.value })} placeholder="Name (e.g. Pro)" className={inp} />}
            <input aria-label={`Version ${i + 1} price`} type="number" min={0} step="0.01" value={r.price} onChange={(e) => patch(i, { price: e.target.value })} placeholder="Price" className={inp} />
            <div className="flex items-center gap-2">
              <input aria-label={`Version ${i + 1} compare-at price`} type="number" min={0} step="0.01" value={r.compareAtPrice} onChange={(e) => patch(i, { compareAtPrice: e.target.value })} placeholder="Compare-at (optional)" className={inp} />
              {several && <button type="button" aria-label={`Remove version ${i + 1}`} onClick={() => { setMsg(null); setRows(rows.filter((_, j) => j !== i)); }} className="p-1 text-error"><Trash2 size={14} /></button>}
            </div>
          </div>
          {several && files.length > 0 && (
            <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
              <legend className="text-[12px] text-slate mb-1">Files this version gives (none ticked = all files)</legend>
              {files.map((f) => (
                <label key={f.index} className="flex items-center gap-1.5 text-[12px]">
                  <input type="checkbox" checked={r.fileIndexes.includes(f.index)} onChange={() => toggleFile(i, f.index)} /> {f.label}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3">
        {rows.length < MAX_VERSIONS && (
          <button type="button" onClick={() => { setMsg(null); setRows([...rows, { id: null, name: '', price: rows[0]?.price ?? '0', compareAtPrice: '', fileIndexes: [] }]); }} className="text-[12.5px] font-medium text-brand-orange">+ Add a version</button>
        )}
        <button type="button" disabled={saving || rows.length === 0} onClick={() => void save()} className="ml-auto h-9 px-4 rounded-lg bg-carbon text-white text-[13px] disabled:opacity-50">
          {saving ? 'Saving...' : 'Save versions'}
        </button>
      </div>
      {msg && <p role="status" className={`text-[12.5px] ${msg.ok ? 'text-success' : 'text-error'}`}>{msg.text}</p>}
    </div>
  );
}
