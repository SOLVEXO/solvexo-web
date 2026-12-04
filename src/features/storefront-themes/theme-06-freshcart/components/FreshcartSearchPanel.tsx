import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';

/** Search bar under the header (theme-1 style): a white panel with one bordered field and a green button. Quick links are the store's own top menu entries. */
export function FreshcartSearchPanel({ visible, onClose, suggestions }: { visible: boolean; onClose: () => void; suggestions: ResolvedStorefrontNavItem[] }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(t);
  }, [visible]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setQuery('');
    onClose();
  };

  if (!visible) return null;

  return (
    <div className="border-t border-gray-200 bg-white">
      <form onSubmit={submit} role="search" className="mx-auto flex max-w-screen-xl flex-wrap items-center gap-3 p-4">
        <input ref={inputRef} type="search" value={query} onChange={e => setQuery(e.target.value)}
          className="h-11 flex-1 rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none"
          placeholder={ts('ld.searchPlaceholder', 'Search by name, reference…')} aria-label={ts('nav.search', 'Search')} autoComplete="off" />
        <button type="submit" className="flex h-11 items-center gap-2 rounded-lg bg-green-600 px-5 text-sm font-medium text-white transition hover:bg-green-700" aria-label={ts('nav.search', 'Search')}>
          <Search size={18} aria-hidden /> {ts('nav.search', 'Search')}
        </button>
        {suggestions.length > 0 && (
          <div className="flex w-full flex-wrap gap-2 pt-1">
            {suggestions.slice(0, 8).map(s => {
              const to = s.link.to;
              const cls = 'rounded-full border border-green-600 px-4 py-1.5 text-xs font-medium text-green-700 no-underline transition hover:bg-green-50';
              return to
                ? <Link key={s.id} to={to} onClick={onClose} className={cls}>{s.label}</Link>
                : <a key={s.id} href={s.link.href} className={cls}>{s.label}</a>;
            })}
          </div>
        )}
      </form>
    </div>
  );
}