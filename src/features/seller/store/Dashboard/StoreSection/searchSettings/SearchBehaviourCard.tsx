import { useState } from 'react';
import { Button, Card } from '@/components/comman/ui';

interface Props {
  outOfStock: string;
  resultTypes: string[];
  predictiveTypes: string[];
  busy: boolean;
  onSave: (body: { outOfStock: string; resultTypes: string[]; predictiveTypes: string[] }) => void;
}

const RESULTS = [['page', 'Pages'], ['article', 'Blog posts']] as const;
const PREDICTIVE = [['query', 'Search suggestions'], ['product', 'Products'], ['collection', 'Collections'], ['article', 'Blog posts'], ['page', 'Pages']] as const;

/** What shoppers' searches show: sold-out products, and which kinds of results. */
export function SearchBehaviourCard({ outOfStock, resultTypes, predictiveTypes, busy, onSave }: Props) {
  const [stock, setStock] = useState(outOfStock);
  const [results, setResults] = useState(resultTypes);
  const [predictive, setPredictive] = useState(predictiveTypes);
  const toggle = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  const boxes = (options: readonly (readonly [string, string])[], list: string[], set: (v: string[]) => void) => options.map(([key, label]) => (
    <label key={key} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={list.includes(key)} onChange={() => set(toggle(list, key))} />{label}</label>
  ));

  return (
    <Card padding="md">
      <h3 className="m-0 text-[14px] font-semibold">Sold-out products in search</h3>
      <select aria-label="Sold-out products in search" className="mt-2 rounded-lg border border-bone px-2 py-1 text-[13px]" value={stock} onChange={(e) => setStock(e.target.value)}>
        <option value="last">Show after all other results</option>
        <option value="show">Show as usual</option>
        <option value="hide">Hide</option>
      </select>
      <h3 className="mb-1 mt-5 text-[14px] font-semibold">Search results page</h3>
      <p className="m-0 mb-2 text-[13px] text-slate">Products are always listed. Also show:</p>
      <div className="flex flex-col gap-1">{boxes(RESULTS, results, setResults)}</div>
      <h3 className="mb-2 mt-5 text-[14px] font-semibold">Suggestions while typing</h3>
      <div className="flex flex-col gap-1">{boxes(PREDICTIVE, predictive, setPredictive)}</div>
      <div className="mt-4"><Button loading={busy} onClick={() => onSave({ outOfStock: stock, resultTypes: results, predictiveTypes: predictive })}>Save search settings</Button></div>
    </Card>
  );
}
