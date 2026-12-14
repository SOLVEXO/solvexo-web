import { WithSideBanner } from '../../WithSideBanner';
import { gravityTheme as sbTheme } from '../theme.config';
import { ProductTabsSection } from '../../ProductTabsSection';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CardOverridesProvider } from '../../core/product/cardOverrides';
import { useRef } from 'react';
import { columnCount, sectionGridColumnsClass } from '@/features/storefront/browse/gridLayout';
/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module registers renderers as a side effect */
import { ts } from '@/utils/tStatic';
import { Link } from 'react-router-dom';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProductsParams } from '@/api/services/store';
import { useLoad } from '../../core/pageHooks';
import { featuredProductsQuery, featuredViewAllPath } from '../../core/sectionProductQuery';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import type { CategoryNode } from '@/api/services/categories';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { eyebrowText } from '../../sectionCopy';
import { GravityProductCard } from '../components/GravityProductCard';
import { baseTheme as t, type BaseColors } from '../theme.base';
import { registerGravitySection } from './gravitySectionRegistry';
import { SectionShell, TextLink } from './SectionShell';

const cols = (n: unknown) => sectionGridColumnsClass(columnCount(n, 4));

/** The products query of a Featured products section: one shared implementation (sources + rules), see core/sectionProductQuery.ts. */
const queryFor = (s: Record<string, unknown>): PublicStoreProductsParams => featuredProductsQuery(s, 8);

function Skeleton({ n, columns }: { n: number; columns: unknown }) {
  return (
    <div className={`grid lb-grid-gap ${cols(columns)}`} aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}><div className="animate-pulse" style={{ aspectRatio: '3 / 4', background: t.colors.bgAlt }} /><div className="mt-4 h-3 w-3/4 animate-pulse" style={{ background: t.colors.bgAlt }} /></div>
      ))}
    </div>
  );
}

function FeaturedProducts({ settings: s, colors }: { settings: Record<string, any>; colors: BaseColors }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const key = JSON.stringify(queryFor(s));
  const { data: items, error: failed, retry: load } = useLoad(
    () => apiGetPublicStoreProducts(store.storeId, JSON.parse(key) as PublicStoreProductsParams).then(r => r.data?.products ?? []),
    [store.storeId, key],
    `products:${store.storeId}:${key}`,
  );
  if (items && items.length === 0) return null;
  return (
    <SectionShell colors={colors} heading={s.heading} eyebrow={eyebrowText(s)}
      action={<TextLink to={featuredViewAllPath(s)} colors={colors}>{ts('pg.view_all', 'View all')}</TextLink>}>
      {failed ? (
        <p className="m-0 text-sm" role="alert" style={{ color: colors.inkMuted }}>{ts('pg.we_couldn_t_load_these_products', 'We couldn\'t load these products.')} <button type="button" onClick={load} className="cursor-pointer border-0 bg-transparent p-0 underline" style={{ color: colors.ink }}>{ts('checkout.tryAgain', 'Try again')}</button></p>
      ) : items === null ? <Skeleton n={columnCount(s.columns, 4)} columns={s.columns} /> : (
        <div className={`grid lb-grid-gap ${cols(s.columns)}`}>
          {items.map(p => <GravityProductCard key={p._id} product={p} currency={currency} />)}
        </div>
      )}
    </SectionShell>
  );
}

function flatten(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap(n => [n, ...flatten(n.children ?? [])]);
}

function CategoryGrid({ settings: s, colors }: { settings: Record<string, any>; colors: BaseColors }) {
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
        <div className="relative"><ul ref={rowRef} className="m-0 grid list-none gap-6 p-0" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {shown.map(c => {
            const name = localize.collection(c).name ?? c.name;
            return (
              <li key={c._id} className="w-full">
                <Link to={`/category/${c.slug || c._id}`} className="block rounded-3xl bg-gray-200 p-4 shadow-lg no-underline transition-transform hover:scale-105" style={{ color: colors.ink }}>
                  {c.image && <img src={c.image} alt="" loading="lazy" className="mb-3 w-full rounded-3xl object-cover" />}
                  <h4 className="m-0 text-center text-lg font-semibold text-gray-700">{name}</h4>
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

registerGravitySection('featured_products', (section, _b, colors) => <WithSideBanner settings={section.settings} colors={colors} look={{ radius: sbTheme.imageRadiusPx, buttonRadius: sbTheme.buttonRadiusPx, font: sbTheme.fonts.display, weight: 500, upper: true }} render={st => <CardOverridesProvider settings={st}><FeaturedProducts settings={st} colors={colors} /></CardOverridesProvider>} />);
registerGravitySection('product_tabs', (section, blocks, colors) => <CardOverridesProvider settings={section.settings}><ProductTabsSection section={section} blocks={blocks} colors={colors} Shell={SectionShell} renderCard={(p, currency) => <GravityProductCard key={p._id} product={p} currency={currency} />} /></CardOverridesProvider>);
registerGravitySection('featured_category_grid', (section, _b, colors) => <CategoryGrid settings={section.settings} colors={colors} />);
