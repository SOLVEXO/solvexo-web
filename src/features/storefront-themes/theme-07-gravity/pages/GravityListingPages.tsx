import { siteOrigin, sitePathname } from '@/utils/siteOrigin';
import { useParams, useSearchParams } from 'react-router-dom';
import { GravitySectionRenderer } from '../sections';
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
import { GravityProductBrowser } from '../components/GravityProductBrowser';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import { GravityBox, GravitySkeleton, GravityError } from '../ui/gravityUi';
import { GravityNotFoundPage } from './GravityContentPages';

const flat = (nodes: CategoryNode[]): CategoryNode[] => nodes.flatMap(n => [n, ...flat(n.children ?? [])]);

/** `/collections/:slugOrId`. */
export function GravityCollectionPage() {
  const { slugOrId = '' } = useParams();
  const { store } = useStorefront();
  const localize = useLocalize();
  const { data, loading, error, retry } = useLoad(
    () => apiGetPublicCollectionBySlug(store.storeId, slugOrId).then(r => r.data).catch((e: { status?: number }) => { if (e?.status === 404) return null; throw e; }),
    [store.storeId, slugOrId], `collection:${store.storeId}:${slugOrId}`,
  );
  const collection = data ? localize.collection(data) : null;
  useGravityPageTitle(collection?.name);
  useStorefrontSeo({ title: collection?.seo?.metaTitle || collection?.name, description: collection?.seo?.metaDescription || collection?.description, image: collection?.image });
  const origin = siteOrigin(); const pathname = sitePathname();
  const urlFor = pageUrlBuilder(origin, pathname);
  useJsonLd('collection', collection ? collectionJsonLd({ name: collection.name, description: collection.description, image: collection.image, url: `${origin}${pathname}`, origin, urlFor, products: [] }) : null);
  useJsonLd('breadcrumb', collection ? breadcrumbJsonLd([{ name: store.name, url: urlFor('/') }, { name: collection.name, url: `${origin}${pathname}` }]) : null);

  if (loading) return <GravityBox><GravitySkeleton h={320} /></GravityBox>;
  if (error) return <GravityBox><GravityError message={ts('pg.we_couldn_t_load_this_collection', "We couldn't load this collection.")} onRetry={retry} /></GravityBox>;
  if (!data || !collection) return <GravityNotFoundPage />;

  return (
    <div className="w-full pb-20">
      <GravityBox padY={false}>
        <h1 className="sr-only">{collection.name}</h1>
        {collection.description && <div className="mx-auto mb-8 max-w-[720px] text-center text-sm leading-relaxed text-[#6B7280]">{renderRichText(collection.description)}</div>}
        <GravityProductBrowser collectionId={data._id} syncUrl />
      </GravityBox>
    </div>
  );
}

/** `/category/:slugOrId`. */
export function GravityCategoryPage() {
  const { slugOrId = '' } = useParams();
  const { store } = useStorefront();
  const { tree, loading, error, refetch } = useStoreCategoryTree(store.storeId);
  const category = flat(tree).find(c => c._id === slugOrId || c.slug === slugOrId) ?? null;
  useGravityPageTitle(category?.name);
  useStorefrontSeo({ title: category?.name, description: category?.description });
  const { before, after, main } = splitAround(useTemplateSections(store.storeId, 'page', 'category'), 'category_product_grid');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- seller-authored section settings
  const grid = (main?.settings ?? {}) as Record<string, any>;
  if (loading) return <GravityBox><GravitySkeleton h={320} /></GravityBox>;
  if (error) return <GravityBox><GravityError message={ts('pg.we_couldn_t_load_this_category', "We couldn't load this category.")} onRetry={refetch} /></GravityBox>;
  if (!category) return <GravityNotFoundPage />;
  return (
    <div className="w-full pb-20">
      {before.length > 0 && <GravitySectionRenderer sections={before} />}
      <GravityBox padY={false} className="mt-8">
        <h1 className="sr-only">{category.name}</h1>
        {category.children?.length > 0 && (
          <ul className="m-0 mb-10 flex list-none flex-wrap justify-center gap-4 p-0">
            <li><span aria-current="page" className="inline-block rounded-full border border-[#9CA3AF] bg-[#9CA3AF] px-6 py-3 text-[16px] font-normal text-white">{category.name}</span></li>
            {category.children.map(c => (
              <li key={c._id}><a href={`/category/${c.slug || c._id}`} className="inline-block rounded-full border border-[#6B7280] bg-transparent px-6 py-3 text-[16px] font-normal text-[#6B7280] no-underline transition hover:border-[#1F2937] hover:text-[#1F2937] md:px-7 md:py-[18px] md:text-[18px]">{c.name}</a></li>
            ))}
          </ul>
        )}
        <GravityProductBrowser categoryId={category._id} syncUrl defaultSort={grid.defaultSort} columns={grid.columns} showFilters={grid.showFilters !== false} />
      </GravityBox>
      {after.length > 0 && <GravitySectionRenderer sections={after} />}
    </div>
  );
}

/** `/search?q=`. */
export function GravitySearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  useGravityPageTitle(q ? ts('pg.search_q', 'Search: {{q}}', { q }) : ts('nav.search', 'Search'));
  useStorefrontSeo({ title: q ? ts('pg.search_q', 'Search: {{q}}', { q }) : ts('nav.allProducts', 'All products'), noindex: !!q });
  return (
    <div className="w-full pb-20">
      <GravityBox padY={false}>
        <div className="mb-8">
          <h1 className="sr-only">
            {q ? tsNodes('h.results_for', 'Results for {{query}}', { query: <span className="text-[var(--gv-accent)]">“{q}”</span> }) : ts('nav.allProducts', 'All products')}
          </h1>
        </div>
        <GravityProductBrowser search={q || undefined} syncUrl emptyText={q ? ts('pg.nothing_matched_q_try_a_different_word', 'Nothing matched “{{q}}”. Try a different word.', { q }) : undefined} />
      </GravityBox>
    </div>
  );
}
