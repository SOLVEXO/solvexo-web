import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FilterValueLabel } from '@/features/storefront/browse/FilterValueLabel';
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { filterLabel, visibleSorts } from '@/features/storefront/browse/filterConfig';
import { ArrangedFilters, FilterSlot } from '@/features/storefront/browse/ArrangedFilters';
import { useBrowseConfig } from '@/features/storefront/browse/useBrowseConfig';
import { clampPageSize, useProductBrowse } from '@/features/storefront/browse/useProductBrowse';
import { PRODUCT_TYPE_LABEL, SORT_OPTIONS, clearFilters, hasActiveFilters, toggleIn, toggleOption, type BrowseSort, type BrowseState } from '@/features/storefront/browse/browseState';
import { Link } from 'react-router-dom';
import { useBrowseCategories } from '@/features/storefront/browse/useBrowseCategories';
import { moneyText } from '../../core/money';
import { GravityError } from '../ui/gravityUi';
import { GravityDrawer } from '../ui/GravityDrawer';
import { gravityTheme } from '../theme.config';
import { GravityProductCard } from './GravityProductCard';
import '../gravity-home.css';
import '../gravity-browse.css';

/** Which numbered page links to show: always the first and last, and two either side of the current one, with gaps as "…". */
function pageList(current: number, total: number): (number | '…')[] {
  const keep = new Set<number>([1, total, current - 1, current, current + 1]);
  const nums = [...keep].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => { if (i > 0 && n - nums[i - 1] > 1) out.push('…'); out.push(n); });
  return out;
}

type Draft = Pick<BrowseState, 'availability' | 'minPrice' | 'maxPrice' | 'productTypes' | 'options' | 'tags' | 'vendors'>;
const pick = (s: BrowseState): Draft => ({ availability: s.availability, minPrice: s.minPrice, maxPrice: s.maxPrice, productTypes: s.productTypes, options: s.options, tags: s.tags, vendors: s.vendors });

function Group({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="gxbr-group" open={open}>
      <summary><span>{title}</span><ChevronDown size={16} aria-hidden /></summary>
      <div className="gxbr-group-body">{children}</div>
    </details>
  );
}
function Check({ label, count, checked, onToggle }: { label: ReactNode; count?: number; checked: boolean; onToggle: () => void }) {
  return (
    <label className="gxbr-check">
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span className="gxbr-box" aria-hidden />
      <span className="gxbr-lab">{label}</span>
      {count != null && <span className="gxbr-count">({count})</span>}
    </label>
  );
}

/**
 * Collection / category / search list, Gravity style: a "Filters" button (opens a drawer, filters apply with "Apply Filters"),
 * the product count, a native "Sort by" select, a 3-column grid (set by the seller) and numbered pagination with a dark round current page.
 */
export function GravityProductBrowser({ categoryId, collectionId, search, syncUrl = true, emptyText, heading, defaultSort, showFilters = true, columns, onProducts }: { categoryId?: string; collectionId?: string; search?: string; syncUrl?: boolean; emptyText?: string; heading?: ReactNode; defaultSort?: BrowseSort; showFilters?: boolean; columns?: number | string; onProducts?: (p: { slug: string; name: string; images?: string[] }[]) => void }) {
  const pageSize = clampPageSize(gravityTheme.pagination.productsPerPage);
  const browseCfg = useBrowseConfig();
  const { state, update, products, total, totalPages, facets, priceRange, error, retry, currency } = useProductBrowse({ categoryId, collectionId, search, syncUrl, pageSize, accumulate: gravityTheme.pagination.mode !== 'pages', defaultSort });
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMode = gravityTheme.pagination.mode;
  useEffect(() => {
    if (loadMode !== 'infinite' || !sentinel.current || state.page >= totalPages) return;
    const el = sentinel.current;
    const io = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting) update(s => (s.page >= totalPages ? s : { ...s, page: s.page + 1 })); }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMode, state.page, totalPages, update, products?.length]);
  useEffect(() => { if (products && onProducts) onProducts(products.map(p => ({ slug: p.slug, name: p.name, images: p.images }))); }, [products, onProducts]);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => pick(state));
  const [lo, setLo] = useState('');
  const [hi, setHi] = useState('');
  const openDrawer = () => { setDraft(pick(state)); setLo(state.minPrice != null ? String(state.minPrice) : ''); setHi(state.maxPrice != null ? String(state.maxPrice) : ''); setOpen(true); };
  const num = (s: string) => { const n = s.trim() === '' ? undefined : Number(s); return n != null && Number.isFinite(n) ? n : undefined; };
  const apply = () => { update(s => ({ ...s, ...draft, minPrice: num(lo), maxPrice: num(hi), page: 1 })); setOpen(false); };
  const clear = () => { update(s => ({ ...clearFilters(s), page: 1 })); setOpen(false); };
  const symbol = moneyText(0, currency).replace(/[\d.,\s]/g, '');
  const cols = Math.min(6, Math.max(1, Number(columns) || 3));
  const goto = (n: number) => { update(s => ({ ...s, page: n })); document.getElementById('gxbr-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const activeCount = (state.availability ? 1 : 0) + (state.minPrice != null || state.maxPrice != null ? 1 : 0) + state.productTypes.length + Object.values(state.options).reduce((n, v) => n + v.length, 0) + state.tags.length + state.vendors.length;
  const categoryRows = useBrowseCategories(categoryId);

  return (
    <div id="gxbr-top" className="gxbr">
      {heading}
      <div className="gxbr-bar">
        <div className="gxbr-bar-l">
          {showFilters && (
            <button type="button" className="gxbr-filterbtn" onClick={openDrawer} aria-haspopup="dialog">
              <SlidersHorizontal size={16} aria-hidden /><span>{ts('browse.filters', 'Filters')}</span>{activeCount > 0 && <b>{activeCount}</b>}
            </button>
          )}
          <p className="gxbr-count-text" aria-live="polite">{ts('gv.productCount', '{{count}} products', { count: total })}</p>
        </div>
        <label className="gxbr-sort">
          <span>{ts('browse.sortBy', 'Sort by:')}</span>
          <select value={state.sort} onChange={e => update(s => ({ ...s, sort: e.target.value as BrowseSort, page: 1 }))}>
            {visibleSorts(SORT_OPTIONS, browseCfg.sorts, state.sort).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </div>

      {error ? <GravityError message={error} onRetry={retry} />
        : products === null ? <div className="gxbr-grid" style={{ ['--gxbr-cols' as string]: cols }}>{Array.from({ length: Math.min(pageSize, cols * 2) }, (_, i) => <div key={i} className="gxbr-skel" />)}</div>
        : products.length === 0 ? <p className="gxbr-empty">{emptyText ?? ts('browse.noProducts', 'No products found.')}</p>
        : (
          <>
            <div className="gxbr-grid" style={{ ['--gxbr-cols' as string]: cols }}>
              {products.map(p => <GravityProductCard key={p._id} product={p} currency={currency} panel={gravityTheme.cardInfo === 'over' ? 'glass' : 'below'} />)}
            </div>
            {loadMode === 'infinite' && state.page < totalPages && <div ref={sentinel} aria-hidden style={{ height: 1 }} />}
            {loadMode === 'more' && state.page < totalPages && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 36 }}><button type="button" className="gxl-btn" style={{ height: 44, padding: '0 32px' }} onClick={() => update(s => ({ ...s, page: s.page + 1 }))}>{ts('gv.loadMore', 'Load more')}</button></div>
            )}
            {loadMode === 'pages' && totalPages > 1 && (
              <nav className="gxbr-pages" aria-label={ts('gv.pagination', 'Pagination')}>
                <button type="button" disabled={state.page <= 1} onClick={() => goto(state.page - 1)} aria-label={ts('gv.prev', 'Previous')}><ChevronLeft size={16} aria-hidden /></button>
                {pageList(state.page, totalPages).map((n, i) => n === '…'
                  ? <span key={`g${i}`} className="gxbr-gap">…</span>
                  : <button key={n} type="button" className={n === state.page ? 'is-on' : ''} aria-current={n === state.page ? 'page' : undefined} onClick={() => goto(n)}>{n}</button>)}
                <button type="button" disabled={state.page >= totalPages} onClick={() => goto(state.page + 1)} aria-label={ts('gv.next', 'Next')}><ChevronRight size={16} aria-hidden /></button>
              </nav>
            )}
          </>
        )}

      <GravityDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={ts('browse.filters', 'Filters')}
        footer={(
          <div className="gv-root gxbr-foot">
            <button type="button" className="gxbr-clear" onClick={clear} disabled={!hasActiveFilters(state)}>{ts('browse.clearAll', 'Clear all')}</button>
            <button type="button" className="gxh-btn gxbr-apply" onClick={apply}>{ts('browse.applyFilters', 'Apply Filters')}</button>
          </div>
        )}
      >
        <div className="gv-root gxbr-filters"><ArrangedFilters>
          {categoryRows.length > 0 && (
            <FilterSlot id="categories" count={0}><Group title={filterLabel(browseCfg.filters, 'categories', ts('browse.categories', 'Categories'))}>
              {categoryRows.map(r => (
                <Link key={r.id} to={r.href} onClick={() => setOpen(false)} aria-current={r.active ? 'page' : undefined} className="gxbr-check" style={{ paddingInlineStart: r.depth * 14, fontWeight: r.active ? 700 : 400, textDecoration: 'none', color: 'inherit' }}>
                  <span className="gxbr-lab">{r.label}</span>
                  {r.count != null && <span className="gxbr-count">({r.count})</span>}
                </Link>
              ))}
            </Group></FilterSlot>
          )}
          {facets && ((facets.vendors?.length ?? 0) > 0 || draft.vendors.length > 0) && (
            <FilterSlot id="vendor" count={draft.vendors.length}><Group title={filterLabel(browseCfg.filters, 'vendor', ts('browse.brands', 'Brands'))}>
              {(facets.vendors ?? []).map(o => <Check key={o.value} label={o.value} count={o.count} checked={draft.vendors.includes(o.value)} onToggle={() => setDraft(d => ({ ...d, vendors: toggleIn(d.vendors, o.value) }))} />)}
            </Group></FilterSlot>
          )}
          {facets && (facets.availability.in_stock + facets.availability.out_of_stock > 0) && (
            <FilterSlot id="availability" count={draft.availability ? 1 : 0}><Group title={filterLabel(browseCfg.filters, 'availability', ts('browse.availability', 'Availability'))}>
              <Check label={ts('browse.inStock', 'In stock')} count={facets.availability.in_stock} checked={draft.availability === 'in_stock'} onToggle={() => setDraft(d => ({ ...d, availability: d.availability === 'in_stock' ? undefined : 'in_stock' }))} />
              <Check label={ts('browse.outOfStock', 'Out of stock')} count={facets.availability.out_of_stock} checked={draft.availability === 'out_of_stock'} onToggle={() => setDraft(d => ({ ...d, availability: d.availability === 'out_of_stock' ? undefined : 'out_of_stock' }))} />
            </Group></FilterSlot>
          )}
          {(priceRange.min != null || state.minPrice != null || state.maxPrice != null) && (
            <FilterSlot id="price" count={draft.minPrice != null || draft.maxPrice != null ? 1 : 0}><Group title={filterLabel(browseCfg.filters, 'price', ts('browse.price', 'Price'))}>
              <div className="gxbr-price">
                <label><span>{symbol}</span><input inputMode="decimal" value={lo} onChange={e => setLo(e.target.value)} placeholder={priceRange.min != null ? String(Math.floor(priceRange.min)) : ts('browse.from', 'From')} aria-label={ts('browse.minPrice', 'Minimum price')} /></label>
                <label><span>{symbol}</span><input inputMode="decimal" value={hi} onChange={e => setHi(e.target.value)} placeholder={priceRange.max != null ? String(Math.ceil(priceRange.max)) : ts('browse.to', 'To')} aria-label={ts('browse.maxPrice', 'Maximum price')} /></label>
              </div>
            </Group></FilterSlot>
          )}
          {facets && (facets.productTypes.length > 1 || draft.productTypes.length > 0) && (
            <FilterSlot id="type" count={draft.productTypes.length}><Group title={ts('browse.productType', 'Product type')}>
              {facets.productTypes.map(o => <Check key={o.value} label={PRODUCT_TYPE_LABEL[o.value] ?? o.value} count={o.count} checked={draft.productTypes.includes(o.value)} onToggle={() => setDraft(d => ({ ...d, productTypes: toggleIn(d.productTypes, o.value) }))} />)}
            </Group></FilterSlot>
          )}
          {facets?.options.map(opt => (
            <FilterSlot key={opt.name} id={`opt:${opt.name}`} count={draft.options[opt.name]?.length ?? 0}><Group title={opt.label ?? opt.name}>
              {opt.values.map(o => <Check key={o.value} label={<FilterValueLabel value={o.value} swatch={o.swatch} />} count={o.count} checked={!!draft.options[opt.name]?.includes(o.value)} onToggle={() => setDraft(d => ({ ...d, options: toggleOption(d.options, opt.name, o.value) }))} />)}
            </Group></FilterSlot>
          ))}
          {facets && (facets.tags.length > 0 || draft.tags.length > 0) && (
            <FilterSlot id="tag" count={draft.tags.length}><Group title={filterLabel(browseCfg.filters, 'tag', ts('browse.tags', 'Tags'))} open={false}>
              {facets.tags.map(o => <Check key={o.value} label={o.value} count={o.count} checked={draft.tags.includes(o.value)} onToggle={() => setDraft(d => ({ ...d, tags: toggleIn(d.tags, o.value) }))} />)}
            </Group></FilterSlot>
          )}
        </ArrangedFilters></div>
      </GravityDrawer>
    </div>
  );
}
