import { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';
import { buildCombos, newRowId, type ComboOption, type EditorRow } from './types';

interface Props {
  onClose: () => void;
  /** The handle these variants belong to (blank = a new single product). */
  handle: string;
  /** Existing option-key set in this group, to flag duplicates. */
  existingKeys: Set<string>;
  onApply: (rows: EditorRow[]) => void;
}

interface ComboDraft {
  key: string;
  options: ComboOption[];
  sku: string;
  price: string;
  stock: string;
}

const MAX_OPTIONS = 3;

/** Build the full variant matrix for one product: option names → values → combos. */
export function VariantMatrix({ onClose, handle, existingKeys, onApply }: Props) {
  const [names, setNames] = useState<string[]>(['Size']);
  const [valueText, setValueText] = useState<Record<string, string>>({ Size: 'S, M, L' });
  const [drafts, setDrafts] = useState<ComboDraft[] | null>(null);

  const setOptionName = (i: number, v: string) => setNames(cur => cur.map((n, idx) => idx === i ? v : n));
  const addOption = () => { if (names.length < MAX_OPTIONS) setNames(cur => [...cur, '']); };
  const removeOption = (i: number) => {
    setNames(cur => cur.filter((_, idx) => idx !== i));
    setDrafts(null);
  };

  const valuesFor = (name: string): string[] =>
    (valueText[name] ?? '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);

  const generate = () => {
    const cleanNames = names.map(n => n.trim()).filter(Boolean);
    const valueMap: Record<string, string[]> = {};
    for (const n of cleanNames) valueMap[n] = valuesFor(n);
    const combos = buildCombos(cleanNames, valueMap);
    setDrafts(combos.map(c => {
      const key = c.map(o => `${o.name.trim().toLowerCase()}=${o.value.trim().toLowerCase()}`).sort().join('|');
      return { key, options: c, sku: '', price: '', stock: '0' };
    }));
  };

  const dupInDraft = useMemo(() => {
    const seen = new Set<string>();
    const dup = new Set<string>();
    for (const d of drafts ?? []) { if (seen.has(d.key)) dup.add(d.key); seen.add(d.key); }
    return dup;
  }, [drafts]);

  const patch = (key: string, p: Partial<ComboDraft>) =>
    setDrafts(cur => cur!.map(d => d.key === key ? { ...d, ...p } : d));

  const canApply = !!drafts && drafts.length > 0 && dupInDraft.size === 0 &&
    drafts.every(d => !existingKeys.has(d.key));

  const apply = () => {
    const rows: EditorRow[] = drafts!.map(d => {
      const cells: Record<string, string> = {
        Handle: handle, 'Variant SKU': d.sku, 'Variant Price': d.price, 'Variant Inventory Qty': d.stock,
      };
      d.options.forEach((o, i) => { cells[`Option${i + 1} Name`] = o.name; cells[`Option${i + 1} Value`] = o.value; });
      return { id: newRowId(), cells };
    });
    onApply(rows);
    setDrafts(null);
    onClose();
  };

  return (
    <Modal
      onClose={() => { setDrafts(null); onClose(); }}
      title="Generate variants"
      width={720}
      footer={
        drafts
          ? <><Button variant="outline" onClick={() => setDrafts(null)}>Back</Button><Button variant="primary" icon={<Plus size={14} />} onClick={apply} disabled={!canApply}>Add {drafts.length} variant{drafts.length !== 1 ? 's' : ''} to grid</Button></>
          : <><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Sparkles size={14} />} onClick={generate}>Generate</Button></>
      }
    >
      {!drafts ? (
        <div className="flex flex-col gap-4">
          <p className="text-[13px] text-charcoal">
            Choose up to {MAX_OPTIONS} options (e.g. Size, Color) and list each option's values separated by commas.
            We build every combination — {handle ? <>for <b>{handle}</b></> : 'as a new product'}.
          </p>
          {names.map((n, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-medium text-charcoal w-20 shrink-0">Option {i + 1}</label>
                <input
                  value={n}
                  onChange={e => setOptionName(i, e.target.value)}
                  placeholder="e.g. Size"
                  className="flex-1 min-w-0 px-2.5 py-[7px] text-[13px] border border-bone rounded-md outline-none focus:border-brand-orange"
                />
                {names.length > 1 && (
                  <button type="button" onClick={() => removeOption(i)} aria-label="Remove option" className="size-[28px] rounded-md flex items-center justify-center text-slate hover:text-error bg-transparent border-0 cursor-pointer shrink-0">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <input
                value={valueText[n] ?? ''}
                onChange={e => setValueText(cur => ({ ...cur, [n]: e.target.value }))}
                placeholder="Values, comma separated — e.g. S, M, L"
                className="w-full px-2.5 py-[7px] text-[13px] border border-bone rounded-md outline-none focus:border-brand-orange"
              />
            </div>
          ))}
          {names.length < MAX_OPTIONS && (
            <button type="button" onClick={addOption} className="text-[12px] text-brand-orange underline cursor-pointer bg-transparent border-0 self-start flex items-center gap-1">
              <Plus size={12} /> Add another option
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {dupInDraft.size > 0 && (
            <div className="flex items-center gap-2 text-[12px] text-error"><AlertTriangle size={13} /> A combination appears twice — fix the values.</div>
          )}
          <div className="max-h-[360px] overflow-auto border border-bone rounded-[8px]">
            <table className="w-full text-[12px]">
              <thead className="bg-cream text-left sticky top-0">
                <tr>
                  <th className="px-2 py-1.5 font-semibold">Variant</th>
                  <th className="px-2 py-1.5 font-semibold">SKU</th>
                  <th className="px-2 py-1.5 font-semibold">Price</th>
                  <th className="px-2 py-1.5 font-semibold">Stock</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map(d => {
                  const isDup = dupInDraft.has(d.key) || existingKeys.has(d.key);
                  return (
                    <tr key={d.key} className={`border-t border-bone align-middle ${isDup ? 'bg-error-bg' : ''}`}>
                      <td className="px-2 py-1.5 whitespace-nowrap text-charcoal">
                        {d.options.map(o => o.value).join(' / ') || '—'}
                        {isDup && <span className="ml-1 text-error" title="Duplicate combination">⚠</span>}
                      </td>
                      <td className="px-2 py-1.5"><input value={d.sku} onChange={e => patch(d.key, { sku: e.target.value })} placeholder="auto" className="w-full px-2 py-1 border border-bone rounded outline-none focus:border-brand-orange" /></td>
                      <td className="px-2 py-1.5"><input value={d.price} onChange={e => patch(d.key, { price: e.target.value })} placeholder="0.00" inputMode="decimal" className="w-24 px-2 py-1 border border-bone rounded outline-none focus:border-brand-orange" /></td>
                      <td className="px-2 py-1.5"><input value={d.stock} onChange={e => patch(d.key, { stock: e.target.value })} placeholder="0" inputMode="numeric" className="w-20 px-2 py-1 border border-bone rounded outline-none focus:border-brand-orange" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}