import { Plus, Trash2 } from 'lucide-react';
import { Button, Input } from '@/components/comman/ui';
import type { RoomType } from '@/api/services/bookings';

/** One row of the editor: the numbers stay text while typing and are checked when the service is saved. */
export interface RoomRow { id?: string; name: string; capacityText: string; extraText: string }

export const MAX_ROOM_TYPES = 6;

export const roomRowsFrom = (r: RoomType[] | undefined): RoomRow[] =>
  (r ?? []).map((x) => ({ ...(x.id ? { id: x.id } : {}), name: x.name, capacityText: String(x.capacity), extraText: String(x.extra) }));

/** The API room types, or an error message when a row is half filled in. Rows with no name are dropped. */
export function roomTypesFrom(rows: RoomRow[]): { error: string } | { rooms: RoomType[] } {
  const rooms: RoomType[] = [];
  const names = new Set<string>();
  for (const r of rows) {
    const name = r.name.trim();
    if (!name) continue;
    if (names.has(name.toLowerCase())) return { error: `Two room types are called "${name}". Give each one its own name.` };
    names.add(name.toLowerCase());
    const capacity = Math.floor(Number(r.capacityText));
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 8) return { error: `"${name}": a room holds 1 to 8 people.` };
    const extra = r.extraText.trim() === '' ? 0 : Number(r.extraText);
    if (!(extra >= 0)) return { error: `"${name}": the extra charge must be 0 or more.` };
    rooms.push({ ...(r.id ? { id: r.id } : {}), name, capacity, extra });
  }
  return { rooms };
}

/**
 * Room types for stays and trips (Single, Double, Triple). The extra is added once for each such room, so a "Single" room with an
 * extra covers the single supplement. Leave it empty if the service has no rooms.
 */
export function RoomTypesField({ rows, onChange, currency }: { rows: RoomRow[]; onChange: (r: RoomRow[]) => void; currency: string }) {
  const set = (i: number, p: Partial<RoomRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
      <p className="m-0 font-medium">Room types <span className="font-normal text-slate">(optional)</span></p>
      <p className="m-0 text-[12px] text-slate">
        For trips and stays. The customer picks rooms that hold all travellers. The extra is added once for each room of that type, for example
        a Single room with an extra of 5000 is your single supplement. Leave it empty if there are no rooms.
      </p>
      {rows.map((r, i) => (
        <div key={r.id ?? i} className="grid grid-cols-[1fr_80px_110px_auto] items-end gap-2 max-sm:grid-cols-2">
          <Input label="Name" value={r.name} maxLength={40} placeholder="e.g. Single" onChange={(e) => set(i, { name: e.target.value })} />
          <Input label="Sleeps" type="number" min={1} max={8} value={r.capacityText} onChange={(e) => set(i, { capacityText: e.target.value })} />
          <Input label={`Extra (${currency})`} type="number" min={0} step="0.01" value={r.extraText} onChange={(e) => set(i, { extraText: e.target.value })} />
          <Button type="button" variant="outline" size="sm" aria-label={`Remove ${r.name || 'room type'}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></Button>
        </div>
      ))}
      {rows.length < MAX_ROOM_TYPES && (
        <div><Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, { name: '', capacityText: '1', extraText: '0' }])}><Plus size={14} /> Add a room type</Button></div>
      )}
    </div>
  );
}
