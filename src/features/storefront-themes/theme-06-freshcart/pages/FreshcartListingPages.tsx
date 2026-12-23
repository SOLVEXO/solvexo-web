import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { useParams, useSearchParams } from 'react-router-dom';
import { FreshcartSectionRenderer } from '../sections';
import { splitAround, useLoad, useTemplateSections } from '../../core/pageHooks';
import { ts, tsNodes } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicCollectionBySlug } from '@/api/services/collections';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import type { CategoryNode } from '@/api/services/categories';
import { useLocalize } from '@/hooks/useLocalize';
import { renderRichText } from '@/utils/richText';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { breadcrumbJsonLd, collectionJsonLd, pageUrlBuilder } from '../../core/seo/jsonLd';
import { FreshcartProductBrowser } from '../components/FreshcartProductBrowser';
import { freshcartTheme } from '../theme.config';
import { FreshcartHeroCategoryBanner } from '../components/FreshcartHeroCategoryBanner';
import { FreshcartBox, FreshcartSkeleton, FreshcartError } from '../ui/freshcartUi';
import { FreshcartNotFoundPage } from './FreshcartContentPages';

const flat = (nodes: CategoryNode[]): CategoryNode[] => nodes.flatMap(n => [n, ...flat(n.children ?? [])]);

/** `/collections/:slugOrId`. */
export function FreshcartCollectionPage() {
  const { slugOrId = '' } = useParams();
  const { store } = useStorefront();
  const localize = useLocalize();
  const { data, loading, error, retry } = useLoad(
    () => apiGetPublicCollectionBySlug(store.storeId, slugOrId).then(r => r.data).catch((e: { status?: number }) => { if (e?.status === 404) return null; throw e; }),
    [store.storeId, slugOrId], `collection:${store.storeId}:${slugOrId}`,
  );
  const collection = data ? localize.collection(data) : null;
  useStorefrontSeo({ exact: !!collection?.seo?.metaTitle, title: collection?.seo?.metaTitle || collection?.name, description: collection?.seo?.metaDescription || collection?.description, image: collection?.image });
  const origin = siteOrigin(); const pathname = sitePathname();
  const urlFor = pageUrlBuilder(origin, pathname);
  useJsonLd('collection', collection ? collectionJsonLd({ name: collection.name, description: collection.description, image: collection.image, url: `${origin}${pathname}`, origin, urlFor, products: [] }) : null);
  useJsonLd('breadcrumb', collection ? breadcrumbJsonLd([{ name: store.name, url: urlFor('/') }, { name: collection.name, url: `${origin}${pathname}` }]) : null);

  if (loading) return <FreshcartBox><FreshcartSkeleton h={320} /></FreshcartBox>;
  if (error) return <FreshcartBox><FreshcartError message={ts('pg.we_couldn_t_load_this_collection', "We couldn't load this collection.")} onRetry={retry} /></FreshcartBox>;
  if (!data || !collection) return <FreshcartNotFoundPage />;

  return (
    <div className="w-full pb-20">
      <FreshcartHeroCategoryBanner />
      <FreshcartBox padY={false} className="mt-8">
        <h1 className="mb-6 mt-2 text-center text-[32px] font-bold tracking-tight md:text-[40px]" style={{ color: freshcartTheme.colors.ink }}>{collection.name}</h1>
        {collection.description && <div className="mx-auto mb-8 max-w-[720px] text-center text-sm leading-relaxed text-[#6B7280]">{renderRichText(collection.description)}</div>}
        <FreshcartProductBrowser collectionId={data._id} syncUrl />
      </FreshcartBox>
    </div>
  );
}

/** `/category/:slugOrId`. */
export function FreshcartCategoryPage() {
  const { slugOrId = '' } = useParams();
  const { store } = useStorefront();
  const { tree, loading, error, refetch } = useStoreCategoryTree(store.storeId);
  const category = flat(tree).find(c => c._id === slugOrId || c.slug === slugOrId) ?? null;
  useStorefrontSeo({ title: category?.name, description: category?.description });
  const { before, after, main } = splitAround(useTemplateSections(store.storeId, 'page', 'category'), 'category_product_grid');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- seller-authored section settings
  const grid = (main?.settings ?? {}) as Record<string, any>;
  if (loading) return <FreshcartBox><FreshcartSkeleton h={320} /></FreshcartBox>;
  if (error) return <FreshcartBox><FreshcartError message={ts('pg.we_couldn_t_load_this_category', "We couldn't load this category.")} onRetry={refetch} /></FreshcartBox>;
  if (!category) return <FreshcartNotFoundPage />;
  return (
    <div className="w-full pb-20">
      <FreshcartHeroCategoryBanner activeCategory={category._id} />
      {before.length > 0 && <FreshcartSectionRenderer sections={before} />}
      <FreshcartBox padY={false} className="mt-8">
        <h1 className="mb-6 mt-2 text-center text-[32px] font-bold tracking-tight md:text-[40px]" style={{ color: freshcartTheme.colors.ink }}>{category.name}</h1>
        {category.children?.length > 0 && (
          <ul className="m-0 mb-10 flex list-none flex-wrap justify-center gap-4 p-0">
            <li><span aria-current="page" className="inline-block rounded-full border border-[#9CA3AF] bg-[#9CA3AF] px-6 py-3 text-[16px] font-normal text-white">{category.name}</span></li>
            {category.children.map(c => (
              <li key={c._id}><a href={`/category/${c.slug || c._id}`} className="inline-block rounded-full border border-[#6B7280] bg-transparent px-6 py-3 text-[16px] font-normal text-[#6B7280] no-underline transition hover:border-[#1F2937] hover:text-[#1F2937] md:px-7 md:py-[18px] md:text-[18px]">{c.name}</a></li>
            ))}
          </ul>
        )}
        <FreshcartProductBrowser categoryId={category._id} syncUrl defaultSort={grid.defaultSort} columns={grid.columns} showFilters={grid.showFilters !== false} />
      </FreshcartBox>
      {after.length > 0 && <FreshcartSectionRenderer sections={after} />}
    </div>
  );
}

/** `/search?q=`. */
export function FreshcartSearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  useStorefrontSeo({ title: q ? ts('pg.search_q', 'Search: {{q}}', { q }) : ts('nav.allProducts', 'All products'), noindex: true });
  return (
    <div className="w-full pb-20">
      <FreshcartHeroCategoryBanner />
      <FreshcartBox padY={false} className="mt-10">
        <div className="mb-8">
          <h1 className={q ? 'mt-1 text-[28px] font-medium text-[#1F2937] md:text-[36px]' : 'sr-only'}>
            {q ? tsNodes('h.results_for', 'Results for {{query}}', { query: <span className="text-[var(--fc-accent)]">“{q}”</span> }) : ts('nav.allProducts', 'All products')}
          </h1>
        </div>
        <FreshcartProductBrowser search={q || undefined} syncUrl emptyText={q ? ts('pg.nothing_matched_q_try_a_different_word', 'Nothing matched “{{q}}”. Try a different word.', { q }) : undefined} />
      </FreshcartBox>
    </div>
  );
}
