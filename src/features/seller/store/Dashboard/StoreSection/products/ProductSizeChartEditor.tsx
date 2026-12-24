import { Plus, Trash2 } from 'lucide-react';
import { Select } from '@/components/comman/ui';
import type { SizeChart } from '@/api/services/product';
import { SIZE_CHART_LIMITS, SIZE_CHART_TEMPLATES, emptySizeChart } from './sizeChartTemplates';

const INPUT = 'min-w-0 border border-bone rounded-md px-2 py-1.5 text-[13px] outline-none focus:border-brand-orange/50 bg-white';
const BTN = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-bone bg-white text-[13px] font-medium cursor-pointer hover:bg-mist';

/** Size chart table of a physical product. `value` null = no chart. The storefront shows it in a pop-up next to the product. */
export function ProductSizeChartEditor({ value, onChange }: { value: SizeChart | null; onChange: (chart: SizeChart | null) => void }) {
  const chart = value;

  if (!chart) {
    return (
      <div className="flex flex-col gap-3">
        <p className="m-0 text-[12px] text-slate">Add a table of measurements (for example Chest, Waist, Length). Buyers open it from a "Size chart" button on the product page.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={BTN} onClick={() => onChange(emptySizeChart())}><Plus size={14} /> Add size chart</button>
          <div className="w-60">
            <Select aria-label="Start from a template" placeholder="Start from a template" value="" searchable={false}
              options={SIZE_CHART_TEMPLATES.map(t => ({ value: t.id, label: t.label }))}
              onValueChange={id => { const t = SIZE_CHART_TEMPLATES.find(x => x.id === id); if (t) onChange(t.build()); }} />
          </div>
        </div>
      </div>
    );
  }

  const set = (p: Partial<SizeChart>) => onChange({ ...chart, ...p });
  const setColumn = (i: number, v: string) => set({ columns: chart.columns.map((c, j) => (j === i ? v : c)) });
  const addColumn = () => set({ columns: [...chart.columns, ''], rows: chart.rows.map(r => ({ ...r, values: [...r.values, ''] })) });
  const removeColumn = (i: number) => set({ columns: chart.columns.filter((_, j) => j !== i), rows: chart.rows.map(r => ({ ...r, values: r.values.filter((_, j) => j !== i) })) });
  const setRow = (i: number, p: Partial<SizeChart['rows'][number]>) => set({ rows: chart.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  const setCell = (i: number, c: number, v: string) => setRow(i, { values: chart.rows[i].values.map((x, j) => (j === c ? v : x)) });
  const addRow = () => set({ rows: [...chart.rows, { label: '', values: chart.columns.map(() => '') }] });

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
        <input value={chart.title} maxLength={SIZE_CHART_LIMITS.title} onChange={e => set({ title: e.target.value })} placeholder="Chart title, e.g. Men's tops" aria-label="Size chart title" className={INPUT} />
        <Select aria-label="Size chart unit" value={chart.unit ?? 'none'} searchable={false}
          options={[{ value: 'none', label: 'Unit: not shown' }, { value: 'cm', label: 'Centimetres (cm)' }, { value: 'in', label: 'Inches (in)' }, { value: 'mixed', label: 'cm and inches' }]}
          onValueChange={v => set({ unit: v === 'none' ? undefined : (v as SizeChart['unit']) })} />
      </div>

      <div className="overflow-x-auto border border-bone rounded-lg">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-mist">
              <th className="p-1.5 text-left font-medium text-slate w-28">Size</th>
              {chart.columns.map((c, i) => (
                <th key={i} className="p-1.5 min-w-[96px]">
                  <div className="flex items-center gap-1">
                    <input value={c} maxLength={SIZE_CHART_LIMITS.column} onChange={e => setColumn(i, e.target.value)} placeholder="e.g. Chest" aria-label={`Column ${i + 1} name`} className={`${INPUT} w-full`} />
                    <button type="button" aria-label={`Remove column ${i + 1}`} onClick={() => removeColumn(i)} className="w-7 h-7 shrink-0 flex items-center justify-center rounded-md border-none bg-transparent cursor-pointer text-slate hover:bg-white"><Trash2 size={13} /></button>
                  </div>
                </th>
              ))}
              <th className="p-1.5 w-10">
                {chart.columns.length < SIZE_CHART_LIMITS.columns && (
                  <button type="button" aria-label="Add column" onClick={addColumn} className="w-7 h-7 flex items-center justify-center rounded-md border border-bone bg-white cursor-pointer hover:bg-mist"><Plus size={14} /></button>
                )}
              </th>
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r, i) => (
              <tr key={i} className="border-t border-bone">
                <td className="p-1.5"><input value={r.label} maxLength={SIZE_CHART_LIMITS.label} onChange={e => setRow(i, { label: e.target.value })} placeholder="e.g. M" aria-label={`Row ${i + 1} size`} className={`${INPUT} w-full`} /></td>
                {chart.columns.map((_, c) => (
                  <td key={c} className="p-1.5"><input value={r.values[c] ?? ''} maxLength={SIZE_CHART_LIMITS.value} onChange={e => setCell(i, c, e.target.value)} aria-label={`Row ${i + 1}, ${chart.columns[c] || `column ${c + 1}`}`} className={`${INPUT} w-full`} /></td>
                ))}
                <td className="p-1.5">
                  <button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => set({ rows: chart.rows.filter((_, j) => j !== i) })} className="w-7 h-7 flex items-center justify-center rounded-md border-none bg-transparent cursor-pointer text-slate hover:bg-mist"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {chart.rows.length < SIZE_CHART_LIMITS.rows && <button type="button" className={BTN} onClick={addRow}><Plus size={14} /> Add size row</button>}
        <button type="button" className={BTN} onClick={() => onChange(null)}><Trash2 size={14} /> Remove size chart</button>
      </div>

      <input value={chart.note ?? ''} maxLength={SIZE_CHART_LIMITS.note} onChange={e => set({ note: e.target.value || undefined })} placeholder="Optional note, e.g. Measurements are of the body, not the garment" aria-label="Size chart note" className={INPUT} />
      <p className="m-0 text-[12px] text-slate">Up to {SIZE_CHART_LIMITS.columns} columns and {SIZE_CHART_LIMITS.rows} rows. A chart with no columns or no rows is not saved.</p>
    </div>
  );
}
