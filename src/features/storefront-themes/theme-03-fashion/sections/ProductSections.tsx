import { WithSideBanner } from '../../WithSideBanner';
import { ProductTabsSection } from '../../ProductTabsSection';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CardOverridesProvider } from '../../core/product/cardOverrides';
import { useRef } from 'react';
import { columnCount, sectionGridColumnsClass } from '@/features/storefront/browse/gridLayout';
/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { ts } from '@/utils/tStatic';
import { Link } from 'react-router-dom';
import { FashionProductBrowser } from '../components/browse/FashionProductBrowser';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProductsParams } from '@/api/services/store';
import { useLoad } from '../../core/pageHooks';
import { featuredProductsQuery, featuredViewAllPath } from '../../core/sectionProductQuery';
import { useViewAll } from '../../core/useViewAll';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import type { CategoryNode } from '@/api/services/categories';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { eyebrowText, showEyebrow } from '../../sectionCopy';
import { FashionProductCard } from '../components/FashionProductCard';
import { fashionTheme as t, type FashionColors } from '../theme.config';
import { registerFashionSection } from './sectionRegistry';
import { SectionShell, TextLink } from './SectionShell';

const cols = (n: unknown) => sectionGridColumnsClass(columnCount(n, 4));

/** The products query of a Featured products section: one shared implementation (sources + rules), see core/sectionProductQuery.ts. */
const queryFor = (s: Record<string, unknown>): PublicStoreProductsParams => featuredProductsQuery(s, 8);

function Skeleton({ n, columns }: { n: number; columns: unknown }) {
  return (
    <div className={`grid fx-grid-gap ${cols(columns)}`} aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}><div className="animate-pulse" style={{ aspectRatio: '3 / 4', background: t.colors.bgAlt }} /><div className="mt-4 h-3 w-3/4 animate-pulse" style={{ background: t.colors.bgAlt }} /></div>
      ))}
    </div>
  );
}

function FeaturedProducts({ settings: s, colors }: { settings: Record<string, any>; colors: FashionColors }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const key = JSON.stringify(queryFor(s));
  const { data: items, error: failed, retry: load } = useLoad(
    () => apiGetPublicStoreProducts(store.storeId, JSON.parse(key) as PublicStoreProductsParams).then(r => r.data?.products ?? []),
    [store.storeId, key],
    `products:${store.storeId}:${key}`,
  );
  const viewAll = useViewAll(s, ts('pg.view_all', 'View all'), featuredViewAllPath(s));
  if (items && items.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)}
      action={viewAll ? <TextLink to={viewAll.to} href={viewAll.href} newTab={viewAll.newTab} colors={colors}>{viewAll.label}</TextLink> : undefined}>
      {failed ? (
        <p className="m-0 text-sm" role="alert" style={{ color: colors.inkMuted }}>{ts('pg.we_couldn_t_load_these_products', 'We couldn\'t load these products.')} <button type="button" onClick={load} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button></p>
      ) : items === null ? <Skeleton n={columnCount(s.columns, 4)} columns={s.columns} /> : (
        <div className={`grid fx-grid-gap ${cols(s.columns)}`}>
          {items.map(p => <FashionProductCard key={p._id} product={p} currency={currency} />)}
        </div>
      )}
    </SectionShell>
  );
}

function flatten(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap(n => [n, ...flatten(n.children ?? [])]);
}

function CategoryGrid({ settings: s, colors }: { settings: Record<string, any>; colors: FashionColors }) {
  const { store } = useStorefront();
  const { tree, loading, error, refetch } = useStoreCategoryTree(store.storeId);
  const localize = useLocalize();
  const rowRef = useRef<HTMLUListElement>(null);
  const scrollRow = (dir: 1 | -1) => rowRef.current?.scrollBy({ left: dir * Math.max(240, (rowRef.current?.clientWidth ?? 600) * 0.8), behavior: 'smooth' });
  const all = flatten(tree);
  const chosen: string[] = Array.isArray(s.categoryIds) ? (s.categoryIds as string[]) : [];
  const n = columnCount(s.columns, 4);
  const shown = chosen.length
    ? chosen.map(id => all.find(c => c._id === id)).filter((c): c is CategoryNode => !!c)
    : tree.slice(0, n);

  if (!loading && !error && shown.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)}>
      {error ? (
        <p className="m-0 text-sm" role="alert" style={{ color: colors.inkMuted }}>{ts('pg.we_couldn_t_load_categories', 'We couldn\'t load categories.')} <button type="button" onClick={refetch} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button></p>
      ) : loading ? <Skeleton n={n} columns={n} /> : (
        <div className="relative"><ul ref={rowRef} className="fx-hide-scroll m-0 flex list-none gap-5 overflow-x-auto scroll-smooth p-0 pb-1">
          {shown.map(c => {
            const name = localize.collection(c).name ?? c.name;
            if (s.tileStyle === 'simple') {
              const ratio = ({ portrait: '3 / 4', square: '1 / 1', landscape: '4 / 3' } as Record<string, string>)[String(s.imageRatio)] ?? '4 / 5';
              return (
                <li key={c._id} className="w-[260px] max-w-[70vw] shrink-0">
                  <Link to={`/category/${c.slug || c._id}`} className="group block no-underline" style={{ color: colors.ink, textAlign: s.textAlign === 'left' ? 'left' : 'center' }}>
                    <div className="relative overflow-hidden" style={{ aspectRatio: ratio, background: colors.bgAlt, borderRadius: 16 }}>
                      {c.image && <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                    </div>
                    <p data-sx-tt className="m-0 mt-3 text-base font-medium">{name}</p>
                    {c.productCount != null && s.showCount !== false && <p data-sx-tt className="m-0 mt-0.5 text-sm" style={{ color: colors.inkMuted }}>{ts('pg.products_items', '{{count}} items', { count: c.productCount })}</p>}
                  </Link>
                </li>
              );
            }
            return (
              <li key={c._id} className="w-[270px] max-w-[80vw] shrink-0">
                <Link to={`/category/${c.slug || c._id}`} className="group flex items-center overflow-hidden no-underline transition-colors hover:border-current" style={{ border: `1px solid ${colors.border}`, borderRadius: 16, background: colors.bg, color: colors.ink }}>
                  <div className="relative size-24 shrink-0 overflow-hidden" style={{ background: colors.bgAlt, borderRight: `1px solid ${colors.border}` }}>
                    {c.image && <img src={c.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />}
                  </div>
                  <div className="min-w-0 flex-1 p-5">
                    <p data-sx-tt className="m-0 truncate text-base font-medium">{name}</p>
                    {c.productCount != null && s.showCount !== false && <p data-sx-tt className="m-0 mt-0.5 text-sm" style={{ color: colors.inkMuted }}>{ts('pg.products_items', '{{count}} items', { count: c.productCount })}</p>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        {s.showArrows !== false && shown.length > 2 && (
          <>
            <button type="button" aria-label="Previous" onClick={() => scrollRow(-1)} className="absolute left-0 top-1/3 grid size-10 -translate-x-1/2 cursor-pointer place-items-center rounded-full border-0 shadow" style={{ background: colors.bg, color: colors.ink }}><ChevronLeft size={18} aria-hidden /></button>
            <button type="button" aria-label="Next" onClick={() => scrollRow(1)} className="absolute right-0 top-1/3 grid size-10 translate-x-1/2 cursor-pointer place-items-center rounded-full border-0 shadow" style={{ background: colors.bg, color: colors.ink }}><ChevronRight size={18} aria-hidden /></button>
          </>
        )}
        </div>
      )}
    </SectionShell>
  );
}

function ProductCatalog({ settings: s, colors, sort }: { settings: Record<string, any>; colors: FashionColors; sort?: string }) {
  return (
    <SectionShell colors={colors}>
      <div id="shop">
        <FashionProductBrowser renderCard={(p, currency) => <FashionProductCard product={p} currency={currency} />}
          colors={colors} heading={s.heading} eyebrow={showEyebrow(s) && typeof s.eyebrow === 'string' && s.eyebrow.trim() ? s.eyebrow : undefined} categoryId={s.categoryId || undefined} collectionId={s.collectionId || undefined}
          defaultSort={(sort ?? s.defaultSort) as never} columns={s.columns ? columnCount(s.columns, 4) : undefined} showFilters={s.showFilters !== false} />
      </div>
    </SectionShell>
  );
}

registerFashionSection('featured_products', (section, _b, colors) => <WithSideBanner settings={section.settings} colors={colors} look={{ radius: t.imageRadiusPx, buttonRadius: t.buttonRadiusPx, font: t.fonts.display, weight: t.headingWeight }} render={st => <CardOverridesProvider settings={st}><FeaturedProducts settings={st} colors={colors} /></CardOverridesProvider>} />);
registerFashionSection('product_tabs', (section, blocks, colors) => <CardOverridesProvider settings={section.settings}><ProductTabsSection section={section} blocks={blocks} colors={colors} Shell={SectionShell} renderCard={(p, currency) => <FashionProductCard key={p._id} product={p} currency={currency} />} /></CardOverridesProvider>);
registerFashionSection('featured_category_grid', (section, _b, colors) => <CategoryGrid settings={section.settings} colors={colors} />);
registerFashionSection('product_catalog', (section, _b, colors) => <ProductCatalog settings={section.settings} colors={colors} />);
