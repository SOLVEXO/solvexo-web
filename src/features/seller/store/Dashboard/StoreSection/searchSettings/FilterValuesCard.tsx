import { useState } from 'react';
import { Button, Card, ColorField } from '@/components/comman/ui';
import { toRows, toSetting, type ValueRow, type ValueSetting } from './valueRows';

interface Props {
  values: Record<string, string[]>;
  saved: ValueSetting[];
  emptyValues: string;
  busy: boolean;
  nameOf: (key: string) => string;
  onSave: (values: ValueSetting[], emptyValues: string) => void;
}

/** Group, order and colour the values of one filter, choose AND / OR, and what happens to values with no products. */
export function FilterValuesCard({ values, saved, emptyValues, busy, nameOf, onSave }: Props) {
  const keys = Object.keys(values).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const [key, setKey] = useState('');
  const [rows, setRows] = useState<ValueRow[]>([]);
  const [and, setAnd] = useState(false);
  const [manual, setManual] = useState(false);
  const [empty, setEmpty] = useState(emptyValues);

  const pick = (next: string) => {
    const s = saved.find((v) => v.filter === next);
    setKey(next);
    setRows(next ? toRows(values[next] ?? [], s) : []);
    setAnd(s?.logic === 'and');
    setManual(!!s?.order.length);
  };
  const patch = (i: number, p: Partial<ValueRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: number) => {
    const next = [...rows];
    [next[i + d], next[i]] = [next[i], next[i + d]];
    setRows(next);
    setManual(true);
  };
  const save = () => onSave(key ? [...saved.filter((v) => v.filter !== key), toSetting(key, rows, and, manual)] : saved, empty);
  const field = 'rounded-lg border border-bone px-2 py-1 text-[13px]';

  return (
    <Card padding="md">
      <h3 className="m-0 text-[14px] font-semibold">Filter values</h3>
      <p className="mt-1 text-[13px] text-slate">Give two or more values the same group name to show them as one (for example Navy and Sky as "Blue"). Order them and add colour swatches.</p>
      <div className="flex flex-wrap gap-3 text-[13px]">
        <label className="flex items-center gap-2">Filter
          <select className={field} value={key} onChange={(e) => pick(e.target.value)}>
            <option value="">{keys.length ? 'Choose a filter…' : 'No values yet'}</option>
            {keys.map((k) => <option key={k} value={k}>{nameOf(k)}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">Values with no products
          <select className={field} value={empty} onChange={(e) => setEmpty(e.target.value)}>
            <option value="hide">Hide</option>
            <option value="end">Show at the end</option>
            <option value="default">Show in default order</option>
          </select>
        </label>
      </div>
      {key && (
        <>
          {(key === 'tags' || key.startsWith('mf:')) && (
            <label className="mt-3 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={and} onChange={(e) => setAnd(e.target.checked)} />Products must match every selected value (AND). Off: any one of them (OR).</label>
          )}
          <label className="mt-2 flex items-center gap-2 text-[13px]"><input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />Use my own order (off: automatic A to Z, sizes from small to large)</label>
          <ul className="m-0 mt-2 flex max-h-96 list-none flex-col gap-2 overflow-y-auto p-0">
            {rows.map((r, i) => (
              <li key={r.value} className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="min-w-24 flex-1 truncate">{r.value}</span>
                <input aria-label={`Group for ${r.value}`} placeholder="Group (optional)" maxLength={100} value={r.group} onChange={(e) => patch(i, { group: e.target.value })} className={`w-36 ${field}`} />
                <ColorField compact aria-label={`Swatch colour for ${r.value}`} value={r.color || '#ffffff'} onChange={(e) => patch(i, { color: e.target.value })} />
                {r.color && <Button size="xs" variant="outline" onClick={() => patch(i, { color: '' })}>No colour</Button>}
                <Button size="xs" variant="outline" aria-label={`Move ${r.value} up`} disabled={i === 0} onClick={() => move(i, -1)}>Up</Button>
                <Button size="xs" variant="outline" aria-label={`Move ${r.value} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>Down</Button>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-3"><Button loading={busy} onClick={save}>Save filter values</Button></div>
    </Card>
  );
}
