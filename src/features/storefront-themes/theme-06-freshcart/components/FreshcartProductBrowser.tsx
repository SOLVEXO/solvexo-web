import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { FilterValueLabel } from '@/features/storefront/browse/FilterValueLabel';
import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { columnCount, responsiveGridColumnsClass } from '@/features/storefront/browse/gridLayout';
import { ts } from '@/utils/tStatic';
import { ArrangedFilters, FilterSlot } from '@/features/storefront/browse/ArrangedFilters';
import { filterLabel, visibleSorts } from '@/features/storefront/browse/filterConfig';
import { useBrowseConfig } from '@/features/storefront/browse/useBrowseConfig';
import { clampPageSize, useProductBrowse } from '@/features/storefront/browse/useProductBrowse';
import { PRODUCT_TYPE_LABEL, SORT_OPTIONS, clearFilters, hasActiveFilters, toggleIn, toggleOption, type BrowseSort, type BrowseState } from '@/features/storefront/browse/browseState';
import { Link } from 'react-router-dom';
import { useBrowseCategories } from '@/features/storefront/browse/useBrowseCategories';
import { moneyText } from '../../core/money';
import { FreshcartSkeleton, FreshcartError } from '../ui/freshcartUi';
import { freshcartTheme } from '../theme.config';
import { FreshcartProductCard } from './FreshcartProductCard';
import { FreshcartFilterCheck, FreshcartFilterGroup, FreshcartFilterShell } from './FreshcartFilterSidebar';


function PriceFilter({ symbol, lowest, highest, minPrice, maxPrice, onApply }: { symbol: string; lowest: number | null; highest: number | null; minPrice?: number; maxPrice?: number; onApply: (lo?: number, hi?: number) => void }) {
  const [lo, setLo] = useState(minPrice != null ? String(minPrice) : '');
  const [hi, setHi] = useState(maxPrice != null ? String(maxPrice) : '');
  const num = (s: string) => { const n = s.trim() === '' ? undefined : Number(s); return n != null && Number.isFinite(n) ? n : undefined; };
  const submit = (e: FormEvent) => { e.preventDefault(); onApply(num(lo), num(hi)); };
  const field = 'w-full rounded-full border border-stone-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-stone-400 focus:outline-none';
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="fc-min">{ts('browse.minPrice', 'Minimum price')}</label>
        <input id="fc-min" inputMode="decimal" value={lo} onChange={e => setLo(e.target.value)} placeholder={lowest != null ? `${symbol}${Math.floor(lowest)}` : symbol} className={field} />
        <span aria-hidden>–</span>
        <label className="sr-only" htmlFor="fc-max">{ts('browse.maxPrice', 'Maximum price')}</label>
        <input id="fc-max" inputMode="decimal" value={hi} onChange={e => setHi(e.target.value)} placeholder={highest != null ? `${symbol}${Math.ceil(highest)}` : symbol} className={field} />
      </div>
      <button type="submit" className="cursor-pointer self-start rounded-full border border-stone-300 bg-white px-4 py-1.5 text-xs font-semibold text-gray-800 hover:border-stone-900">{ts('browse.apply', 'Apply')}</button>
    </form>
  );
}

/** Product list for a collection, category or search: real filters from the store's own products (stock, price, type, options, tags), sort, count and a "Load more" button. */
export function FreshcartProductBrowser({ categoryId, collectionId, search, syncUrl = true, emptyText, heading, defaultSort, showFilters = true, columns, onProducts }: { categoryId?: string; collectionId?: string; search?: string; syncUrl?: boolean; emptyText?: string; heading?: ReactNode; defaultSort?: BrowseSort; showFilters?: boolean; columns?: number; onProducts?: (products: { slug: string; name: string; images?: string[] }[]) => void }) {
  const pageSize = clampPageSize(freshcartTheme.pagination.productsPerPage);
  // In-list search (the round button next to Sort): filters this list; a page opened with ?q= keeps its own term.
  const [searchOpen, setSearchOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [typed, setTyped] = useState('');
  useEffect(() => { const id = window.setTimeout(() => setTyped(draft.trim()), 350); return () => window.clearTimeout(id); }, [draft]);
  const effectiveSearch = search || typed || undefined;
  const browseCfg = useBrowseConfig();
  const { state, update, products, total, totalPages, facets, priceRange, loading, error, retry, currency } = useProductBrowse({ categoryId, collectionId, search: effectiveSearch, syncUrl, pageSize, accumulate: true, defaultSort });
  useEffect(() => { if (products && onProducts) onProducts(products.map(p => ({ slug: p.slug, name: p.name, images: p.images }))); }, [products, onProducts]);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const change = (fn: (s: BrowseState) => BrowseState) => update(s => ({ ...fn(s), page: 1 }));
  const loadMore = () => update(s => ({ ...s, page: s.page + 1 }));
  const canMore = products !== null && state.page < totalPages;
  const symbol = moneyText(0, currency).replace(/[\d.,\s]/g, '');

  const categoryRows = useBrowseCategories(categoryId);
  const filters = facets && (
    <FreshcartFilterShell canClear={hasActiveFilters(state)} onClear={() => change(clearFilters)}>
    <ArrangedFilters>
      {categoryRows.length > 0 && (
        <FilterSlot id="categories"><FreshcartFilterGroup title={filterLabel(browseCfg.filters, 'categories', ts('browse.categories', 'Categories'))}>
          {categoryRows.map(r => (
            <Link key={r.id} to={r.href} aria-current={r.active ? 'page' : undefined} className="flex items-center gap-2 py-1 text-[13px] no-underline" style={{ paddingInlineStart: r.depth * 14, color: 'inherit', fontWeight: r.active ? 700 : 400 }}>
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              {r.count != null && <span className="text-xs opacity-60">{r.count}</span>}
            </Link>
          ))}
        </FreshcartFilterGroup></FilterSlot>
      )}
      {((facets.vendors?.length ?? 0) > 0 || state.vendors.length > 0) && (
        <FilterSlot id="vendor" count={state.vendors.length}><FreshcartFilterGroup title={filterLabel(browseCfg.filters, 'vendor', ts('browse.brands', 'Brands'))}>
          {(facets.vendors ?? []).map(o => <FreshcartFilterCheck key={o.value} label={o.value} count={o.count} checked={state.vendors.includes(o.value)} onToggle={() => change(s => ({ ...s, vendors: toggleIn(s.vendors, o.value) }))} />)}
        </FreshcartFilterGroup></FilterSlot>
      )}
      {(facets.availability.in_stock + facets.availability.out_of_stock > 0) && (
        <FilterSlot id="availability" count={state.availability ? 1 : 0}><FreshcartFilterGroup title={filterLabel(browseCfg.filters, 'availability', ts('browse.availability', 'Availability'))}>
          <FreshcartFilterCheck label={ts('browse.inStock', 'In stock')} count={facets.availability.in_stock} checked={state.availability === 'in_stock'} onToggle={() => change(s => ({ ...s, availability: s.availability === 'in_stock' ? undefined : 'in_stock' }))} />
          <FreshcartFilterCheck label={ts('browse.outOfStock', 'Out of stock')} count={facets.availability.out_of_stock} checked={state.availability === 'out_of_stock'} onToggle={() => change(s => ({ ...s, availability: s.availability === 'out_of_stock' ? undefined : 'out_of_stock' }))} />
        </FreshcartFilterGroup></FilterSlot>
      )}
      {(priceRange.min != null || state.minPrice != null || state.maxPrice != null) && (
        <FilterSlot id="price" count={state.minPrice != null || state.maxPrice != null ? 1 : 0}><FreshcartFilterGroup title={filterLabel(browseCfg.filters, 'price', ts('browse.price', 'Price'))}>
          <PriceFilter key={`${state.minPrice ?? ''}-${state.maxPrice ?? ''}`} symbol={symbol} lowest={priceRange.min} highest={priceRange.max} minPrice={state.minPrice} maxPrice={state.maxPrice} onApply={(lo, hi) => change(s => ({ ...s, minPrice: lo, maxPrice: hi }))} />
        </FreshcartFilterGroup></FilterSlot>
      )}
      {(facets.productTypes.length > 1 || state.productTypes.length > 0) && (
        <FilterSlot id="type" count={state.productTypes.length}><FreshcartFilterGroup title={ts('browse.productType', 'Product type')}>
          {facets.productTypes.map(o => <FreshcartFilterCheck key={o.value} label={PRODUCT_TYPE_LABEL[o.value] ?? o.value} count={o.count} checked={state.productTypes.includes(o.value)} onToggle={() => change(s => ({ ...s, productTypes: toggleIn(s.productTypes, o.value) }))} />)}
        </FreshcartFilterGroup></FilterSlot>
      )}
      {facets.options.map(opt => (
        <FilterSlot key={opt.name} id={`opt:${opt.name}`} count={state.options[opt.name]?.length ?? 0}><FreshcartFilterGroup title={opt.label ?? opt.name}>
          {opt.values.map(o => <FreshcartFilterCheck key={o.value} label={<FilterValueLabel value={o.value} swatch={o.swatch} />} count={o.count} checked={!!state.options[opt.name]?.includes(o.value)} onToggle={() => change(s => ({ ...s, options: toggleOption(s.options, opt.name, o.value) }))} />)}
        </FreshcartFilterGroup></FilterSlot>
      ))}
      {(facets.tags.length > 0 || state.tags.length > 0) && (
        <FilterSlot id="tag" count={state.tags.length}><FreshcartFilterGroup title={filterLabel(browseCfg.filters, 'tag', ts('browse.tags', 'Tags'))} defaultOpen={false}>
          {facets.tags.map(o => <FreshcartFilterCheck key={o.value} label={o.value} count={o.count} checked={state.tags.includes(o.value)} onToggle={() => change(s => ({ ...s, tags: toggleIn(s.tags, o.value) }))} />)}
        </FreshcartFilterGroup></FilterSlot>
      )}
    </ArrangedFilters>
    </FreshcartFilterShell>
  );

  const shown = products?.length ?? 0;

  return (
    <div>
      {heading}
      <div className="mb-8 flex items-center justify-end gap-6 pb-2">
        <p data-sx-count className="m-0 text-[13px] font-normal" style={{ color: 'var(--sx-count, var(--sx-tc, #000))' }} aria-live="polite">
          {ts('browse.showingCount', 'Showing {{shown}} of {{total}} products', { shown, total })}
        </p>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button type="button" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen(v => !v)} className="flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-base" style={{ color: 'var(--sx-filter, var(--sx-tc, #111827))' }}>
              {ts('browse.sortLabel', 'Sort')}
              <ChevronDown size={18} className={`transition-transform duration-300 ${sortOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {sortOpen && (
              <div className="fc-sortpop fc-pop" role="listbox" aria-label={ts('browse.sortBy', 'Sort by:')}>
                {visibleSorts(SORT_OPTIONS, browseCfg.sorts, state.sort).map(o => (
                  <button key={o.value} type="button" role="option" aria-selected={state.sort === o.value} onClick={() => { change(s => ({ ...s, sort: o.value as BrowseSort })); setSortOpen(false); }}>{o.label}</button>
                ))}
              </div>
            )}
          </div>
          <button type="button" aria-expanded={mobileFilters} aria-label={ts('browse.filters', 'Filters')} onClick={() => setMobileFilters(v => !v)} className="fc-iconbtn lg:hidden">
            <SlidersHorizontal size={16} aria-hidden />
          </button>
          {searchOpen && (
            <input type="search" autoFocus value={draft} onChange={e => setDraft(e.target.value)} aria-label={ts('nav.search', 'Search')} placeholder={ts('nav.search', 'Search')} className="h-10 w-44 rounded-full border border-[#F3F4F6] bg-[#F9FAFB] px-4 text-sm outline-none sm:w-56" />
          )}
          <button type="button" aria-expanded={searchOpen} aria-label={ts('nav.search', 'Search')} onClick={() => { setSearchOpen(v => { if (v) { setDraft(''); setTyped(''); } return !v; }); }} className="fc-iconbtn"><Search size={16} aria-hidden /></button>
        </div>
      </div>

      <div className="flex flex-col items-start gap-10 lg:flex-row">
        {showFilters && <div className={`${mobileFilters ? 'block' : 'hidden'} w-full lg:block lg:w-auto`}>{filters}</div>}

        <div className="min-w-0 flex-1">
          {error ? (
            <FreshcartError message={error} onRetry={retry} />
          ) : products === null ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <FreshcartSkeleton key={i} h={320} />)}</div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-gray-50 p-12 text-center text-gray-500">{emptyText ?? ts('browse.noProducts', 'No products found.')}</div>
          ) : (
            <>
              <div className={`grid gap-5 ${columns ? responsiveGridColumnsClass(columnCount(columns, 6)) : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-6'}`}>
                {products.map(p => <FreshcartProductCard key={p._id} product={p} currency={currency} />)}
              </div>
              {canMore && (
                <div className="mt-12 flex justify-center">
                  <button type="button" disabled={loading} onClick={loadMore} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#1F2937] bg-transparent px-[35px] py-3 text-base font-normal text-[#1F2937] transition hover:bg-[#1F2937] hover:text-white disabled:opacity-60">
                    {loading ? ts('browse.loadingMore', 'Loading…') : ts('browse.loadMore', 'Load more')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
