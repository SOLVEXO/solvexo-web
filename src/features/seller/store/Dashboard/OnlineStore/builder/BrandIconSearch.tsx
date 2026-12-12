import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { loadBrandIcons, searchBrandIcons, MAX_SHOWN, type BrandIcon, type PickedBrandIcon } from './brandIcons';

/** Search the whole brand-icon library and pick one. Calls `onPick` with the icon's name and SVG path. */
export function BrandIconSearch({ onPick, selectedSlug }: { onPick: (p: PickedBrandIcon) => void; selectedSlug?: string }) {
  const [all, setAll] = useState<BrandIcon[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let live = true;
    loadBrandIcons().then(list => { if (live) setAll(list); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  const results = useMemo(() => (all ? searchBrandIcons(all, query) : []), [all, query]);
  const shown = results.slice(0, MAX_SHOWN);

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search size={14} aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate" />
        <input
          type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search brand icons"
          placeholder="Search any brand — snapchat, telegram, behance…"
          className="w-full rounded-lg border border-bone bg-white py-2 pl-8 pr-3 text-[13px] text-charcoal outline-none"
        />
      </div>
      {failed && <p role="alert" className="m-0 text-[12px] text-[#B3413A]">Could not load the icon library. Check your connection and try again.</p>}
      {!failed && !all && <p className="m-0 text-[12px] text-slate">Loading icons…</p>}
      {all && shown.length === 0 && <p className="m-0 text-[12px] text-slate">No icon matches “{query}”. You can upload your own image instead.</p>}
      {shown.length > 0 && (
        <div role="listbox" aria-label="Brand icons" className="grid max-h-[190px] grid-cols-6 gap-1.5 overflow-y-auto pr-0.5">
          {shown.map(i => {
            const on = i.slug === selectedSlug;
            return (
              <button
                key={i.slug} type="button" role="option" aria-selected={on} title={i.title} aria-label={i.title}
                onClick={() => onPick({ icon: i.slug, iconPath: i.path, title: i.title })}
                className={`grid h-9 cursor-pointer place-items-center rounded border text-charcoal ${on ? 'border-charcoal bg-bone' : 'border-bone bg-white hover:bg-cream'}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden focusable={false} fill="currentColor"><path d={i.path} /></svg>
              </button>
            );
          })}
        </div>
      )}
      {all && results.length > MAX_SHOWN && <p className="m-0 text-[11px] text-slate">Showing {MAX_SHOWN} of {results.length}. Type more to narrow it down.</p>}
    </div>
  );
}
