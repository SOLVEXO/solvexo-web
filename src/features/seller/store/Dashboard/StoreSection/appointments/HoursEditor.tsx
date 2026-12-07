import { Button } from '@/components/comman/ui';
import { DAYS, type DayRow } from './hoursRows';

/** Weekly working hours: each day can have several ranges, so a break (lunch, prayer) is just a gap between two. */
export function HoursEditor({ rows, onChange }: { rows: DayRow[]; onChange: (rows: DayRow[]) => void }) {
  const patchDay = (i: number, p: Partial<DayRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const patchRange = (i: number, k: number, p: Partial<{ start: string; end: string }>) =>
    patchDay(i, { ranges: rows[i].ranges.map((x, j) => (j === k ? { ...x, ...p } : x)) });

  return (
    <div className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[110px_1fr] items-start gap-2 text-[13px]">
          <label className="flex h-9 items-center gap-2"><input type="checkbox" checked={r.on} onChange={(e) => patchDay(i, { on: e.target.checked })} /> {DAYS[i]}</label>
          <div className="flex flex-col gap-1.5">
            {r.ranges.map((x, k) => (
              <div key={k} className="flex items-center gap-2">
                <input aria-label={`${DAYS[i]} start ${k + 1}`} type="time" disabled={!r.on} value={x.start} onChange={(e) => patchRange(i, k, { start: e.target.value })} className="h-9 w-full rounded-lg border border-bone px-2 disabled:opacity-40" />
                <span className="text-slate">to</span>
                <input aria-label={`${DAYS[i]} end ${k + 1}`} type="time" disabled={!r.on} value={x.end} onChange={(e) => patchRange(i, k, { end: e.target.value })} className="h-9 w-full rounded-lg border border-bone px-2 disabled:opacity-40" />
                {r.ranges.length > 1 && <Button size="xs" variant="outline" aria-label={`Remove time ${k + 1} on ${DAYS[i]}`} onClick={() => patchDay(i, { ranges: r.ranges.filter((_, j) => j !== k) })}>×</Button>}
              </div>
            ))}
            {r.on && r.ranges.length < 4 && (
              <button type="button" className="self-start text-[12px] text-brand-orange underline" onClick={() => patchDay(i, { ranges: [...r.ranges, { start: '16:00', end: '20:00' }] })}>Add a second time (after a break)</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
