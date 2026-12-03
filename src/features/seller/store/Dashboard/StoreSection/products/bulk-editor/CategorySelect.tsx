import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { apiGetStoreCategoryTree, type CategoryNode } from '@/api/services/categories';

/** Flatten a category tree to {value: name, label: indented name} options. */
function flatten(nodes: CategoryNode[], depth = 0): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (const n of nodes) {
    out.push({ value: n.name, label: `${'  '.repeat(depth)}${n.name}` });
    if (n.children?.length) out.push(...flatten(n.children, depth + 1));
  }
  return out;
}

interface Props {
  storeId: string;
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
}

/** Searchable category picker — the import matches categories by NAME. */
export function CategorySelect({ storeId, value, onChange, placeholder = 'Select category' }: Props) {
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGetStoreCategoryTree(storeId)
      .then(res => { if (!cancelled) setOptions(flatten(res.data ?? [])); })
      .catch(() => { if (!cancelled) setOptions([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [storeId]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = useMemo(() => {
    if (!q.trim()) return options;
    const s = q.toLowerCase();
    return options.filter(o => o.value.toLowerCase().includes(s));
  }, [options, q]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => { setOpen(o => !o); setQ(''); }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-[7px] text-[13px] border border-bone rounded-md bg-white text-charcoal hover:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
      >
        <span className={`truncate ${value ? 'text-charcoal' : 'text-slate'}`}>{value || (loading ? 'Loading…' : placeholder)}</span>
        <ChevronDown size={14} className="shrink-0 text-slate" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full min-w-[200px] max-h-[260px] overflow-auto bg-white border border-bone rounded-md shadow-lg">
          <div className="sticky top-0 flex items-center gap-1.5 px-2 py-1.5 bg-white border-b border-bone">
            <Search size={13} className="text-slate" />
            <input
              autoFocus
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search…"
              className="flex-1 min-w-0 text-[12px] outline-none bg-transparent"
            />
          </div>
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-[12px] text-slate">{loading ? 'Loading…' : 'No categories'}</p>
          ) : filtered.map(o => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={value === o.value}
              onClick={() => { onChange(o.value); setOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-cream whitespace-pre"
            >
              <Check size={13} className={value === o.value ? 'text-brand-orange' : 'invisible'} />
              <span className="truncate">{o.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}