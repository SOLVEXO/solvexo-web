import { Button, Input, Select } from '@/components/comman/ui';
import type { QuantityTierData } from '@/api/services/product';

/** Form rows keep strings so the inputs stay editable. */
export interface TierRow { qty: string; label: string; type: 'percent' | 'fixed'; value: string }

export const tierRowsFrom = (tiers?: QuantityTierData[] | null): TierRow[] =>
  (tiers ?? []).map((t) => ({ qty: String(t.qty), label: t.label, type: t.type, value: String(t.value) }));

export const tierRowsPayload = (rows: TierRow[]): QuantityTierData[] =>
  rows
    .filter((r) => r.qty.trim() !== '')
    .map((r) => ({ qty: Number(r.qty), label: r.label.trim(), type: r.type, value: Number(r.value || 0) }));

/** Client-side hint only; the server validates again. Returns a message or null. */
export function tierRowsError(rows: TierRow[]): string | null {
  let prev = 0;
  for (const r of rows) {
    const qty = Number(r.qty); const value = Number(r.value || 0);
    if (!Number.isInteger(qty) || qty < 1) return 'Each offer needs a quantity of 1 or more.';
    if (qty <= prev) return 'Quantities must go up (1, 2, 3...).';
    if (r.type === 'percent' && (value < 0 || value >= 100)) return 'A percentage must be from 0 to under 100.';
    if (r.type === 'fixed' && !(value > 0)) return 'A fixed price must be more than 0.';
    prev = qty;
  }
  return null;
}

export function QuantityTiersEditor({ rows, onChange, currency }: { rows: TierRow[]; onChange: (next: TierRow[]) => void; currency?: string }) {
  const set = (i: number, patch: Partial<TierRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const err = tierRowsError(rows);
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p className="text-[12px] text-ash">No offers yet. Example: 2 pieces = 5% off, 3 pieces = 10% off.</p>}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[80px_1fr_130px_110px_auto]">
          <Input type="number" min={1} step={1} placeholder="Qty" value={r.qty} onChange={(e) => set(i, { qty: e.target.value })} aria-label={`Offer ${i + 1} quantity`} />
          <Input value={r.label} maxLength={30} placeholder={r.qty === '1' ? 'SINGLE' : `${r.qty || 2} PCS`} onChange={(e) => set(i, { label: e.target.value })} aria-label={`Offer ${i + 1} label`} />
          <Select value={r.type} onChange={(e) => set(i, { type: e.target.value as TierRow['type'] })} aria-label={`Offer ${i + 1} type`}>
            <option value="percent">% off</option>
            <option value="fixed">Total price{currency ? ` (${currency})` : ''}</option>
          </Select>
          <Input type="number" min={0} step="0.01" placeholder={r.type === 'percent' ? '5' : 'Price'} value={r.value} onChange={(e) => set(i, { value: e.target.value })} aria-label={`Offer ${i + 1} value`} />
          <Button type="button" variant="outline" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={`Remove offer ${i + 1}`}>Remove</Button>
        </div>
      ))}
      {err && <p role="alert" className="text-[12px] text-red-600">{err}</p>}
      {rows.length < 6 && (
        <Button type="button" variant="outline" onClick={() => onChange([...rows, { qty: String((Number(rows[rows.length - 1]?.qty) || 0) + 1), label: '', type: 'percent', value: '' }])}>Add offer</Button>
      )}
    </div>
  );
}
