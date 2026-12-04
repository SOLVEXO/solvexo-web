import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';

/** Search bar under the header, exactly like the live FreshCart navbar field:
 *  one bordered rounded field with a search icon button inside it. */
export function FreshcartSearchPanel({ visible, onClose }: { visible: boolean; onClose: () => void; suggestions?: ResolvedStorefrontNavItem[] }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigateLazy();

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
      <form onSubmit={submit} role="search" className="mx-auto max-w-screen-xl p-4">
        <div className="relative">
          <label htmlFor="fc-search-navbar" className="invisible hidden">{ts('nav.search', 'Search')}</label>
          <input
            ref={inputRef}
            id="fc-search-navbar"
            className="block w-full rounded-lg border border-gray-300 p-2 px-3 text-base text-gray-900 focus:border-green-600 focus:outline-none focus:ring-0 focus:shadow-[0_0_0_.25rem_rgba(10,173,10,.25)] disabled:pointer-events-none disabled:opacity-50"
            type="search"
            placeholder={ts('nav.searchProducts', 'Search for products')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="absolute right-0 top-0 cursor-pointer border-0 bg-transparent p-3" aria-label={ts('nav.search', 'Search')}>
            <Search size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}

// Kept local so the panel has no router dependency at module load (the layout is inside the router).
import { useNavigate } from 'react-router-dom';
function useNavigateLazy() { return useNavigate(); }