import { Plus, Trash2 } from 'lucide-react';
import { Button, Input } from '@/components/comman/ui';
import type { ServicePriceOption } from '@/api/services/bookings';

/** One row of the editor: the numbers stay text while typing and are checked when the service is saved. */
export interface PriceOptionRow { id?: string; name: string; priceText: string; minText: string; maxText: string }

export const MAX_PRICE_OPTIONS = 8;

export const rowsFromOptions = (o: ServicePriceOption[] | undefined): PriceOptionRow[] =>
  (o ?? []).map((x) => ({ ...(x.id ? { id: x.id } : {}), name: x.name, priceText: String(x.price), minText: String(x.min), maxText: String(x.max) }));

/** The API options, or an error message when a row is half filled in. Rows with no name are dropped. */
export function optionsFromRows(rows: PriceOptionRow[]): { error: string } | { options: ServicePriceOption[] } {
  const options: ServicePriceOption[] = [];
  const names = new Set<string>();
  for (const r of rows) {
    const name = r.name.trim();
    if (!name) continue;
    const price = Number(r.priceText);
    if (r.priceText.trim() === '' || !(price >= 0)) return { error: `"${name}" needs a price (0 or more).` };
    if (names.has(name.toLowerCase())) return { error: `Two price options are called "${name}". Give each one its own name.` };
    names.add(name.toLowerCase());
    const min = Math.max(0, Math.floor(Number(r.minText) || 0));
    const max = Math.max(1, Math.floor(Number(r.maxText) || 50));
    if (min > max) return { error: `"${name}": the minimum cannot be more than the maximum.` };
    options.push({ ...(r.id ? { id: r.id } : {}), name, price, min, max: Math.min(50, max) });
  }
  return { options };
}

/**
 * Named prices a customer picks a quantity of, for example "Adult" and "Child", or "Standard" and "Premium".
 * Leave it empty to sell the service at one flat price.
 */
export function PriceOptionsField({ rows, onChange, currency }: { rows: PriceOptionRow[]; onChange: (r: PriceOptionRow[]) => void; currency: string }) {
  const set = (i: number, p: Partial<PriceOptionRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
      <p className="m-0 font-medium">Price options <span className="font-normal text-slate">(optional)</span></p>
      <p className="m-0 text-[12px] text-slate">
        Use this when one service has several prices, for example Adult and Child, or Standard and Premium. The customer picks how many of each,
        and the people on the booking are the total. Leave it empty to charge the one price above.
      </p>
      {rows.map((r, i) => (
        <div key={r.id ?? i} className="grid grid-cols-[1fr_96px_64px_64px_auto] items-end gap-2 max-sm:grid-cols-2">
          <Input label="Name" value={r.name} maxLength={60} placeholder="e.g. Adult" onChange={(e) => set(i, { name: e.target.value })} />
          <Input label={`Price (${currency})`} type="number" min={0} step="0.01" value={r.priceText} onChange={(e) => set(i, { priceText: e.target.value })} />
          <Input label="Min" type="number" min={0} max={50} value={r.minText} onChange={(e) => set(i, { minText: e.target.value })} />
          <Input label="Max" type="number" min={1} max={50} value={r.maxText} onChange={(e) => set(i, { maxText: e.target.value })} />
          <Button type="button" variant="outline" size="sm" aria-label={`Remove ${r.name || 'option'}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></Button>
        </div>
      ))}
      {rows.length < MAX_PRICE_OPTIONS && (
        <div><Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, { name: '', priceText: '', minText: '0', maxText: '50' }])}><Plus size={14} /> Add a price option</Button></div>
      )}
      {rows.length > 0 && <p className="m-0 text-[12px] text-slate">Make sure "How many people can book together" below is high enough for the most people you will take at once.</p>}
    </div>
  );
}
