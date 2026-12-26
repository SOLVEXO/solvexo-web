import { useTranslation } from 'react-i18next';
import { FilterValueLabel } from '@/features/storefront/browse/FilterValueLabel';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { currencyLabel, moneyText } from '../../../core/money';
import type { PublicStoreProduct } from '@/api/services/store';
import {
  PRODUCT_TYPE_LABEL, SORT_OPTIONS, clearFilters, hasActiveFilters, toggleIn, toggleOption,
  type BrowseState,
} from '@/features/storefront/browse/browseState';
import { Link } from 'react-router-dom';
import { useBrowseCategories } from '@/features/storefront/browse/useBrowseCategories';
import { useProductBrowse } from '@/features/storefront/browse/useProductBrowse';
import { arrangeFilterGroups, filterLabel, visibleSorts } from '@/features/storefront/browse/filterConfig';
import { useBrowseConfig } from '@/features/storefront/browse/useBrowseConfig';
import { responsiveGridColumnsClass } from '@/features/storefront/browse/gridLayout';
import { fashionTheme as t, type FashionColors } from '../../theme.config';
import { BrowseButton, BrowsePagination, BrowseSkeleton, CheckRow, FilterDrawer, PriceFields, type FacetGroup } from './FashionFilterParts';
import { ts } from '@/utils/tStatic';
import { Eyebrow } from '../../../Eyebrow';

interface Props {
  renderCard: (p: PublicStoreProduct, currency: string) => ReactNode;
  heading?: string;
  /** The section's colours (its colour scheme); omitted = the theme's own. The toolbar follows them, popovers keep the theme surface. */
  colors?: FashionColors;
  /** Small label above the heading (the section's "Small label" setting); omitted = none. */
  eyebrow?: string;
  categoryId?: string;
  collectionId?: string;
  search?: string;
  /** Keep filters/sort/page in the URL (collection, category, search pages). */
  syncUrl?: boolean;
  /** Theme section settings; omitted values keep the storefront defaults. */
  defaultSort?: BrowseState['sort'];
  columns?: number;
  showFilters?: boolean;
  emptyText?: string;
  /** Reports the products currently shown (used for the collection's structured data). */
  onProducts?: (products: PublicStoreProduct[]) => void;
}

/** Maison product listing: facet pills with popovers (drawer on phones), sort, active chips, grid, pagination. */
export function FashionProductBrowser({ renderCard, heading, colors, eyebrow, categoryId, collectionId, search, syncUrl = false, defaultSort, columns, showFilters = true, emptyText, onProducts }: Props) {
  const { t: tr } = useTranslation('storefront');
  // Toolbar colours: the section's scheme, and the seller's "Text colour" (--sx-tc) on top when they set one.
  const c = colors ?? t.colors;
  const ink = t.filterColor ?? `var(--sx-filter, var(--sx-tc, ${c.ink}))`;
  const { currency } = useCurrencyPreference();
  const browseCfg = useBrowseConfig();
  const { state, update, products, total, totalPages, facets, priceRange, loading, error, retry } = useProductBrowse({ categoryId, collectionId, search, syncUrl, defaultSort, pageSize: t.pagination.productsPerPage, accumulate: t.pagination.mode !== 'pages' });
  const categoryRows = useBrowseCategories(categoryId);
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const symbol = currencyLabel(currency);
  const active = hasActiveFilters(state);
  useEffect(() => { if (products) onProducts?.(products); }, [products, onProducts]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    const onDown = (e: MouseEvent) => { if (barRef.current && !barRef.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  const goPage = (page: number) => {
    update(s => ({ ...s, page }));
    topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  // "Load more" and infinite scroll add the next page below the current one (no scroll jump, no extra history entry).
  const hasNext = state.page < totalPages;
  const loadNext = () => update(s => ({ ...s, page: s.page + 1 }), { replace: true });
  const sentinelRef = useRef<HTMLDivElement>(null);
  const autoLoad = t.pagination.mode === 'infinite' && hasNext && !loading && !error;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!autoLoad || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) loadNext(); }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad, state.page, products?.length]);
  const change = (fn: (s: BrowseState) => BrowseState) => update(s => ({ ...fn(s), page: 1 }));

  const priceMin = priceRange.min;
  const priceMax = priceRange.max;

  // Facet group model shared by the desktop popovers and the phone drawer.
  const allGroups: FacetGroup[] = [];
  const row = (key: string, label: ReactNode, count: number, checked: boolean, onToggle: () => void) => <CheckRow key={key} label={label} count={count} checked={checked} onToggle={onToggle} />;

  if (categoryRows.length > 0) {
    allGroups.push({
      id: 'categories', label: filterLabel(browseCfg.filters, 'categories', tr('browse.categories', 'Categories')), count: 0,
      body: categoryRows.map(r => (
        <Link key={r.id} to={r.href} aria-current={r.active ? 'page' : undefined} className="flex items-center gap-2 py-1 text-[13px] no-underline" style={{ paddingInlineStart: r.depth * 14, color: 'inherit', fontWeight: r.active ? 700 : 400 }}>
          <span className="min-w-0 flex-1 truncate">{r.label}</span>
          {r.count != null && <span className="text-xs opacity-60">{r.count}</span>}
        </Link>
      )),
    });
  }
  if (facets) {
    if ((facets.vendors?.length ?? 0) > 0 || state.vendors.length) {
      allGroups.push({
        id: 'vendor', label: filterLabel(browseCfg.filters, 'vendor', tr('browse.brands', 'Brands')), count: state.vendors.length,
        body: (facets.vendors ?? []).map(o => row(o.value, o.value, o.count, state.vendors.includes(o.value), () => change(s => ({ ...s, vendors: toggleIn(s.vendors, o.value) })))),
      });
    }
    allGroups.push({
      id: 'availability', label: filterLabel(browseCfg.filters, 'availability', tr('browse.availability', 'Availability')), count: state.availability ? 1 : 0,
      body: (
        <>
          {row('in', tr('browse.inStock', 'In stock'), facets.availability.in_stock, state.availability === 'in_stock', () => change(s => ({ ...s, availability: s.availability === 'in_stock' ? undefined : 'in_stock' })))}
          {row('out', tr('browse.outOfStock', 'Out of stock'), facets.availability.out_of_stock, state.availability === 'out_of_stock', () => change(s => ({ ...s, availability: s.availability === 'out_of_stock' ? undefined : 'out_of_stock' })))}
        </>
      ),
    });
    allGroups.push({
      id: 'price', label: filterLabel(browseCfg.filters, 'price', tr('browse.price', 'Price')), count: state.minPrice != null || state.maxPrice != null ? 1 : 0,
      body: (
        <PriceFields key={`${state.minPrice ?? ''}-${state.maxPrice ?? ''}`} symbol={symbol} currency={currency} highest={priceMax} lowest={priceMin}
          minPrice={state.minPrice} maxPrice={state.maxPrice} onApply={(lo, hi) => change(s => ({ ...s, minPrice: lo, maxPrice: hi }))} />
      ),
    });
    if (facets.productTypes.length > 1 || state.productTypes.length) {
      allGroups.push({
        id: 'type', label: tr('browse.productType', 'Product type'), count: state.productTypes.length,
        body: facets.productTypes.map(o => row(o.value, PRODUCT_TYPE_LABEL[o.value] ?? o.value, o.count, state.productTypes.includes(o.value), () => change(s => ({ ...s, productTypes: toggleIn(s.productTypes, o.value) })))),
      });
    }
    for (const opt of facets.options) {
      allGroups.push({
        id: `opt:${opt.name}`, label: opt.label ?? opt.name, count: state.options[opt.name]?.length ?? 0,
        body: opt.values.map(o => row(o.value, <FilterValueLabel value={o.value} swatch={o.swatch} />, o.count, !!state.options[opt.name]?.includes(o.value), () => change(s => ({ ...s, options: toggleOption(s.options, opt.name, o.value) })))),
      });
    }
    if (facets.tags.length || state.tags.length) {
      allGroups.push({
        id: 'tag', label: filterLabel(browseCfg.filters, 'tag', tr('browse.tags', 'Tags')), count: state.tags.length,
        body: facets.tags.map(o => row(o.value, o.value, o.count, state.tags.includes(o.value), () => change(s => ({ ...s, tags: toggleIn(s.tags, o.value) })))),
      });
    }
  }

  const groups = arrangeFilterGroups(allGroups, browseCfg.filters);
  const sortChoices = visibleSorts(SORT_OPTIONS, browseCfg.sorts, state.sort);

  // Active filter chips.
  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (state.availability) chips.push({ key: 'avail', label: tr('browse.availabilityChip', 'Availability: {{value}}', { value: state.availability === 'in_stock' ? tr('browse.inStock', 'In stock') : tr('browse.outOfStock', 'Out of stock') }), remove: () => change(s => ({ ...s, availability: undefined })) });
  if (state.minPrice != null || state.maxPrice != null) {
    chips.push({
      key: 'price',
      label: `${moneyText(state.minPrice ?? 0, currency)} - ${state.maxPrice != null ? moneyText(state.maxPrice, currency) : ts('pg.and_up', 'and up')}`,
      remove: () => change(s => ({ ...s, minPrice: undefined, maxPrice: undefined })),
    });
  }
  state.productTypes.forEach(v => chips.push({ key: `t:${v}`, label: PRODUCT_TYPE_LABEL[v] ?? v, remove: () => change(s => ({ ...s, productTypes: s.productTypes.filter(x => x !== v) })) }));
  Object.entries(state.options).forEach(([name, vals]) => vals.forEach(v => chips.push({ key: `o:${name}:${v}`, label: `${facets?.options.find(o => o.name === name)?.label ?? name}: ${v}`, remove: () => change(s => ({ ...s, options: toggleOption(s.options, name, v) })) })));
  state.tags.forEach(v => chips.push({ key: `g:${v}`, label: v, remove: () => change(s => ({ ...s, tags: s.tags.filter(x => x !== v) })) }));
  state.vendors.forEach(v => chips.push({ key: `v:${v}`, label: v, remove: () => change(s => ({ ...s, vendors: s.vendors.filter(x => x !== v) })) }));

  const sortLabel = SORT_OPTIONS.find(o => o.value === state.sort)?.label;
  const first = products === null;

  const pill = 'flex h-11 cursor-pointer items-center gap-2 rounded-full bg-transparent px-5 text-sm font-medium transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]';
  const pillStyle = (on: boolean) => ({ border: `1px solid ${on ? `color-mix(in srgb, ${ink} 100%, transparent)` : `color-mix(in srgb, ${t.filterColor ?? `var(--sx-filter, var(--sx-tc, ${c.border}))`} 100%, transparent)`}`, color: ink, fontFamily: t.fonts.body }) as const;
  const popover = 'fx-pop absolute top-[calc(100%+8px)] z-20 max-h-[360px] overflow-y-auto p-1.5';
  // A popover is its own surface (theme background), so its text keeps the theme ink whatever the section colour is.
  const popoverStyle = { background: t.colors.bg, color: t.colors.ink, border: `1px solid ${t.colors.border}`, borderRadius: 20 } as const;

  return (
    <div ref={topRef} style={{ scrollMarginTop: 80, fontFamily: t.fonts.body, color: ink }}>
      {eyebrow && <Eyebrow data-sx-eyebrow className="m-0 mb-2 text-sm font-medium" style={{ color: colors ? c.inkMuted : t.colors.inkMuted, fontFamily: t.fonts.body }}>{eyebrow}</Eyebrow>}
      {heading && <h1 className="m-0 mb-7 text-[clamp(26px,3.4vw,40px)] font-medium leading-tight tracking-tight" style={{ fontFamily: t.fonts.display }}>{heading}</h1>}

      <div ref={barRef} className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {showFilters && (
          <div className="hidden flex-wrap items-center gap-2.5 md:flex">
            {groups.map(g => (
              <div key={g.id} className="relative">
                <button type="button" aria-expanded={open === g.id} aria-haspopup="true" onClick={() => setOpen(o => (o === g.id ? null : g.id))} className={pill} style={pillStyle(g.count > 0 || open === g.id)}>
                  {g.label}{g.count > 0 && <span className="grid size-5 place-items-center rounded-full text-[11px] font-semibold" style={{ background: t.colors.accent, color: t.colors.accentInk }}>{g.count}</span>}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {open === g.id && <div data-sx-surface className={`${popover} left-0`} style={{ ...popoverStyle, minWidth: g.id === 'price' ? 300 : 230 }}>{g.body}</div>}
              </div>
            ))}
          </div>
        )}

        {showFilters && (
          <button type="button" className={`${pill} md:hidden`} style={pillStyle(chips.length > 0)} onClick={() => setDrawer(true)} aria-haspopup="dialog">
            <SlidersHorizontal size={15} aria-hidden="true" />
            {chips.length > 0 ? tr('browse.filterCount', 'Filter and sort ({{count}})', { count: chips.length }) : tr('browse.filterAndSort', 'Filter and sort')}
          </button>
        )}

        <div className="ml-auto flex items-center gap-4">
          {!first && <span data-sx-count className="text-sm" style={{ color: `var(--sx-count, ${c.inkMuted})` }} aria-live="polite">{ts('pg.products_count', '{{count}} products', { count: total })}</span>}
          <div className="relative hidden md:block">
            <button type="button" aria-expanded={open === 'sort'} aria-haspopup="listbox" aria-label={tr('browse.sortByAria', 'Sort by')} onClick={() => setOpen(o => (o === 'sort' ? null : 'sort'))} className={pill} style={pillStyle(open === 'sort')}>
              <span style={{ opacity: 0.65 }}>{tr('browse.sortBy', 'Sort by:')}</span> {sortLabel} <ChevronDown size={14} aria-hidden="true" />
            </button>
            {open === 'sort' && (
              <div data-sx-surface role="listbox" aria-label={tr('browse.sortByAria', 'Sort by')} className={`${popover} right-0 min-w-[240px]`} style={popoverStyle}>
                {sortChoices.map(o => (
                  <button key={o.value} type="button" role="option" aria-selected={o.value === state.sort} onClick={() => { change(s => ({ ...s, sort: o.value })); setOpen(null); }}
                    className="block w-full cursor-pointer rounded-xl border-0 bg-transparent px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]" style={{ fontWeight: o.value === state.sort ? 600 : 400, color: t.colors.ink }}>
                    {o.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {chips.map(c => (
            <button key={c.key} type="button" onClick={c.remove} aria-label={tr('browse.removeFilter', 'Remove filter: {{label}}', { label: c.label })}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border-0 py-1.5 pl-3.5 pr-2.5 text-[13px] font-medium" style={{ background: t.colors.bgAlt, color: t.colors.ink }}>
              {c.label} <X size={13} aria-hidden="true" />
            </button>
          ))}
          <button type="button" onClick={() => change(clearFilters)} className="cursor-pointer border-0 bg-transparent px-2 text-[13px] underline" style={{ color: t.colors.ink }}>{tr('browse.removeAll', 'Remove all')}</button>
        </div>
      )}

      {first && !error && <BrowseSkeleton columns={columns} />}

      {error && (
        <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="m-0 text-sm" style={{ color: t.colors.danger }}>{error}</p>
          <BrowseButton onClick={retry}>{tr('orders.tryAgain', 'Try again')}</BrowseButton>
        </div>
      )}

      {products !== null && products.length === 0 && !error && (
        <div className="flex flex-col items-center px-6 py-20 text-center" style={{ background: t.colors.bgAlt, borderRadius: 24 }}>
          <p className="m-0 mb-1.5 text-xl font-medium tracking-tight">{active ? tr('browse.noProducts', 'No products found') : tr('browse.nothingYet', 'Nothing here yet')}</p>
          <p className={`m-0 text-sm ${active ? 'mb-5' : ''}`} style={{ color: t.colors.inkMuted }}>
            {active ? tr('browse.fewerFilters', 'Use fewer filters or remove all.') : (emptyText ?? tr('browse.tryDifferent', 'Try a different search or check back soon.'))}
          </p>
          {active && <BrowseButton onClick={() => change(clearFilters)} solid>{tr('browse.removeAllFilters', 'Remove all filters')}</BrowseButton>}
        </div>
      )}

      {products !== null && products.length > 0 && !error && (
        <div aria-busy={loading} style={{ opacity: loading ? 0.5 : 1, transition: 'opacity .15s' }}>
          <div className={`grid ${responsiveGridColumnsClass(columns)} fx-grid-gap`}>
            {products.map(p => <div key={p._id}>{renderCard(p, currency)}</div>)}
          </div>
          {totalPages > 1 && t.pagination.mode === 'pages' && <BrowsePagination page={state.page} totalPages={totalPages} onPage={goPage} />}
          {t.pagination.mode === 'more' && hasNext && (
            <div className="mt-14 flex justify-center"><BrowseButton onClick={loadNext}>{loading ? tr('common.loading', 'Loading…') : tr('blog.loadMore', 'Load more')}</BrowseButton></div>
          )}
          {t.pagination.mode === 'infinite' && hasNext && <div ref={sentinelRef} aria-hidden className="h-10" />}
        </div>
      )}

      {showFilters && drawer && (
        <FilterDrawer onClose={() => setDrawer(false)} total={total} active={active} onClear={() => change(clearFilters)}
          groups={groups} sortOptions={sortChoices} sort={state.sort} onSort={v => change(s => ({ ...s, sort: v }))} facets={facets} />
      )}
    </div>
  );
}
