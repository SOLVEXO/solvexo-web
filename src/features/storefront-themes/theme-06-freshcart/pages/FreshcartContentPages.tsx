import { useParams, Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { Section } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicHomePage, apiGetPublicStorePage, apiPublicPageMayExist } from '@/api/services/storePages';
import { useLocalize } from '@/hooks/useLocalize';
import { EnsureH1 } from '../../core/seo/oneH1';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { descriptionFromSections } from '../../core/seo/pageText';
import { PageTitleH1 } from '../../core/seo/PageTitleH1';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { useLoad } from '../../core/pageHooks';
import { siteOrigin } from '@/utils/siteOrigin';
import { FreshcartSectionRenderer } from '../sections';
import { FreshcartBox, FreshcartSkeleton, FreshcartError } from '../ui/freshcartUi';

export function FreshcartHomePage() {
  const { store } = useStorefront();
  const { data, loading, error, retry } = useLoad(
    () => apiGetPublicHomePage(store.storeId).then(r => r.data),
    [store.storeId],
    `home:${store.storeId}`,
  );

  useStorefrontSeo({
    exact: !!data?.seo?.metaTitle,
    title: data?.seo?.metaTitle || store.name,
    description: data?.seo?.metaDescription || store.description || undefined,
    image: data?.seo?.ogImage,
  });
  useJsonLd('website', { '@context': 'https://schema.org', '@type': 'WebSite', name: store.name, url: siteOrigin() });

  if (loading) return <FreshcartBox><FreshcartSkeleton h={320} rows={3} /></FreshcartBox>;
  if (error || !data) return <FreshcartBox><FreshcartError message={ts('pg.we_couldn_t_load_this_page', "We couldn't load this page.")} onRetry={retry} /></FreshcartBox>;

  // A store that has not built its home yet shows a plain FreshCart starter: a hero slider, a category strip, then its newest products in a 6-up grid.
  const starter: Section[] = [
    { _id: 'hero', type: 'hero_banner', settings: {}, blocks: [] } as unknown as Section,
    { _id: 'categories', type: 'featured_category_grid', settings: { heading: ts('ld.shopByCategory', 'Shop by category'), columns: 6 }, blocks: [] } as unknown as Section,
    { _id: 'featured', type: 'featured_products', settings: { heading: ts('ld.newProducts', 'New products'), limit: 12, columns: 6 }, blocks: [] } as unknown as Section,
  ];
  const sections = data.sections && data.sections.length > 0 ? data.sections : starter;

  return <><EnsureH1 title={store.name} /><FreshcartSectionRenderer sections={sections} /></>;
}

export function FreshcartCustomPage({ slug }: { slug?: string } = {}) {
  const params = useParams();
  const pageSlug = slug ?? params.pageSlug ?? '';
  const { store } = useStorefront();
  const localize = useLocalize();

  const { data, loading, error, retry } = useLoad(
    async () => {
      if (!(await apiPublicPageMayExist(store.storeId, pageSlug))) return null;
      return apiGetPublicStorePage(store.storeId, pageSlug).then(r => r.data).catch((e: { status?: number }) => {
        if (e?.status === 404) return null;
        throw e;
      });
    },
    [store.storeId, pageSlug], `page:${store.storeId}:${pageSlug}`,
  );

  const page = data ? localize.page(data) : null;
  useStorefrontSeo({ exact: !!page?.seo?.metaTitle, title: page?.seo?.metaTitle || page?.title, description: page?.seo?.metaDescription || page?.seo?.metaDesc || descriptionFromSections(page?.sections), image: page?.seo?.ogImage, noindex: page?.seo?.noindex });

  if (loading) return <FreshcartBox><FreshcartSkeleton h={240} rows={2} /></FreshcartBox>;
  if (error) return <FreshcartBox><FreshcartError message={ts('pg.we_couldn_t_load_this_page', "We couldn't load this page.")} onRetry={retry} /></FreshcartBox>;
  if (!page) return <FreshcartNotFoundPage />;

  // Same as the other themes: the page is made only of the seller's sections (no automatic title above them).
  return (
    <>
      <PageTitleH1 title={page.title} sections={page.sections} />
      <FreshcartSectionRenderer sections={page.sections ?? []} />
    </>
  );
}

export function FreshcartNotFoundPage() {
  return (
    <div className="py-24 text-center">
      <FreshcartBox narrow>
        <span className="text-6xl font-light text-[var(--fc-accent)]">404</span>
        <h1 className="mt-4 text-3xl font-bold text-gray-900">{ts('pg.page_not_found', 'Page not found')}</h1>
        <p className="mt-3 text-sm text-gray-500">{ts('pg.the_page_you_are_looking_for_does_not_exist', 'The page you are looking for does not exist or has moved.')}</p>
        <div className="mt-8">
          <Link to="/" className="inline-flex items-center gap-2 rounded-full bg-[var(--fc-accent)] px-6 py-3 text-sm font-medium text-white no-underline transition hover:bg-[var(--fc-accent-hover)]">
            {ts('pg.back_to_home', 'Back to home')} <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>
      </FreshcartBox>
    </div>
  );
}
