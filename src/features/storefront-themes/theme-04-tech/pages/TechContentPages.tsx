import { useParams } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicHomePage } from '@/api/services/storePages';
import { apiGetPublicStorePage, apiPublicPageMayExist } from '@/api/services/storePages';
import { useLocalize } from '@/hooks/useLocalize';
import { EnsureH1 } from '../../core/seo/oneH1';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { descriptionFromSections } from '../../core/seo/pageText';
import { PageTitleH1 } from '../../core/seo/PageTitleH1';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { useLoad } from '../../core/pageHooks';
import { siteOrigin } from '@/utils/siteOrigin';
import { TechNotFoundPage } from './TechNotFoundPage';
import { TechSectionRenderer } from '../sections';
import { TechBox, TechError, TechSkeleton } from '../ui/techUi';

/** Home: whatever sections the seller arranged on their home page, rendered by this theme. */
export function TechHomePage() {
  const { store } = useStorefront();
  const { data, loading, error, retry } = useLoad(() => apiGetPublicHomePage(store.storeId).then(r => r.data), [store.storeId], `home:${store.storeId}`);
  useStorefrontSeo({ exact: !!data?.seo?.metaTitle, title: data?.seo?.metaTitle || store.name, description: data?.seo?.metaDescription || data?.seo?.metaDesc, image: data?.seo?.ogImage });
  const origin = siteOrigin();
  useJsonLd('website', {
    '@context': 'https://schema.org', '@type': 'WebSite', name: store.name, url: origin,
    potentialAction: { '@type': 'SearchAction', target: `${origin}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  });
  if (loading) return <TechBox><TechSkeleton h={280} rows={3} /></TechBox>;
  if (error || !data) return <TechError message={ts('pg.we_couldn_t_load_the_store_right_now', "We couldn't load the store right now.")} onRetry={retry} />;
  return <><EnsureH1 title={store.name} /><TechSectionRenderer sections={data.sections ?? []} /></>;
}

/** Any seller page (About, Contact, Terms...) at `/:pageSlug`. These are made of sections the seller edits, so no text is built in here; an unknown slug falls through to the 404 page. */
export function TechCustomPage({ slug }: { slug?: string } = {}) {
  const params = useParams();
  const pageSlug = slug ?? params.pageSlug ?? '';
  const { store } = useStorefront();
  const localize = useLocalize();
  const { data, loading, error, retry } = useLoad(
    async () => {
      if (!(await apiPublicPageMayExist(store.storeId, pageSlug))) return null;
      return apiGetPublicStorePage(store.storeId, pageSlug).then(r => r.data).catch((e: { status?: number }) => { if (e?.status === 404) return null; throw e; });
    },
    [store.storeId, pageSlug], `page:${store.storeId}:${pageSlug}`,
  );
  const page = data ? localize.page(data) : null;
  useStorefrontSeo({ exact: !!page?.seo?.metaTitle, title: page?.seo?.metaTitle || page?.title, description: page?.seo?.metaDescription || page?.seo?.metaDesc || descriptionFromSections(page?.sections), image: page?.seo?.ogImage, noindex: page?.seo?.noindex });
  if (loading) return <TechBox><TechSkeleton h={240} rows={2} /></TechBox>;
  if (error) return <TechError message={ts('pg.we_couldn_t_load_this_page', "We couldn't load this page.")} onRetry={retry} />;
  if (!page) return <TechNotFoundPage />;
  return (
    <>
      <PageTitleH1 title={page.title} sections={page.sections} />
      <TechSectionRenderer sections={page.sections ?? []} />
    </>
  );
}
