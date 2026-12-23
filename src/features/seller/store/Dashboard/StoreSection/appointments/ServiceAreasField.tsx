import { Plus, Trash2 } from 'lucide-react';
import { Button, Input } from '@/components/comman/ui';
import type { ServiceArea } from '@/api/services/bookings';

/** One row of the editor: places stay one text (comma separated) and the fee stays text until the service is saved. */
export interface AreaRow { id?: string; name: string; placesText: string; feeText: string }
export const MAX_AREAS = 20;

export const areaRowsFrom = (a: ServiceArea[] | undefined): AreaRow[] =>
  (a ?? []).map((x) => ({ ...(x.id ? { id: x.id } : {}), name: x.name, placesText: (x.places ?? []).join(', '), feeText: String(x.travelFee ?? 0) }));

export function areasFrom(rows: AreaRow[]): { error: string } | { areas: ServiceArea[] } {
  const areas: ServiceArea[] = [];
  for (const r of rows) {
    if (!r.name.trim() && !r.placesText.trim()) continue;
    const places = r.placesText.split(',').map((p) => p.trim()).filter(Boolean);
    const fee = Number(r.feeText || 0);
    if (!r.name.trim()) return { error: 'Give each area a name.' };
    if (!places.length) return { error: 'Area "' + r.name.trim() + '": list at least one city or neighbourhood.' };
    if (!Number.isFinite(fee) || fee < 0) return { error: 'Area "' + r.name.trim() + '": the travel fee must be 0 or more.' };
    areas.push({ ...(r.id ? { id: r.id } : {}), name: r.name.trim(), places, travelFee: Math.round(fee * 100) / 100 });
  }
  return { areas };
}

/** Where the team goes for visits to the customer's address, and what each place costs to travel to. */
export function ServiceAreasField({ rows, onChange, windowText, onWindow, currency }: { rows: AreaRow[]; onChange: (r: AreaRow[]) => void; windowText: string; onWindow: (v: string) => void; currency: string }) {
  const set = (i: number, p: Partial<AreaRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
      <p className="m-0 font-medium">Visit areas and arrival time <span className="font-normal text-slate">(optional)</span></p>
      <p className="m-0 text-[12px] text-slate">For services where you go to the customer. No areas = you go anywhere, with no travel fee. With areas, an address outside them is refused.</p>
      {rows.map((r, i) => (
        <div key={r.id ?? i} className="grid gap-2 sm:grid-cols-[1fr_1.6fr_110px_auto] sm:items-end">
          <Input label="Area name" maxLength={60} value={r.name} onChange={(e) => set(i, { name: e.target.value })} />
          <Input label="Cities or neighbourhoods (comma separated)" maxLength={400} value={r.placesText} onChange={(e) => set(i, { placesText: e.target.value })} />
          <Input label={'Travel fee (' + currency + ')'} type="number" min={0} step="0.01" value={r.feeText} onChange={(e) => set(i, { feeText: e.target.value })} />
          <Button size="xs" variant="outline" aria-label={'Remove area ' + (r.name || i + 1)} onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></Button>
        </div>
      ))}
      {rows.length < MAX_AREAS && <Button size="xs" variant="outline" onClick={() => onChange([...rows, { name: '', placesText: '', feeText: '0' }])}><Plus size={14} /> Add an area</Button>}
      <Input label="Arrival window (minutes after the start time, 0 = exact time)" type="number" min={0} max={480} step={15} value={windowText} onChange={(e) => onWindow(e.target.value)} />
      <p className="m-0 text-[12px] text-slate">Example: start 10:00 and 120 minutes = the customer is told "between 10:00 and 12:00".</p>
    </div>
  );
}
