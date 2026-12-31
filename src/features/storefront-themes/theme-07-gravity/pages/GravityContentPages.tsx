import { useParams, Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import type { Section } from '@/api/services/storefrontTypes';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicHomePage, apiGetPublicStorePage, apiPublicPageMayExist } from '@/api/services/storePages';
import { useLocalize } from '@/hooks/useLocalize';
import { EnsureH1 } from '../../core/seo/oneH1';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { descriptionFromSections } from '../../core/seo/pageText';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { useLoad } from '../../core/pageHooks';
import { siteOrigin } from '@/utils/siteOrigin';
import { GravitySectionRenderer } from '../sections';
import { GravityBox, GravitySkeleton, GravityError } from '../ui/gravityUi';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import '../gravity-content.css';

export function GravityHomePage() {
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

  if (loading) return <GravityBox><GravitySkeleton h={320} rows={3} /></GravityBox>;
  if (error || !data) return <GravityBox><GravityError message={ts('pg.we_couldn_t_load_this_page', "We couldn't load this page.")} onRetry={retry} /></GravityBox>;

  // A store that has not built its home yet shows a plain starter: a hero slider, a category strip, then its newest products in a 6-up grid.
  const starter: Section[] = [
    { _id: 'hero', type: 'hero_banner', settings: {}, blocks: [] } as unknown as Section,
    { _id: 'categories', type: 'featured_category_grid', settings: { heading: ts('ld.shopByCategory', 'Shop by category'), columns: 6 }, blocks: [] } as unknown as Section,
    { _id: 'featured', type: 'featured_products', settings: { heading: ts('ld.newProducts', 'New products'), limit: 12, columns: 6 }, blocks: [] } as unknown as Section,
  ];
  const sections = data.sections && data.sections.length > 0 ? data.sections : starter;

  return <><EnsureH1 title={store.name} /><GravitySectionRenderer sections={sections} /></>;
}

export function GravityCustomPage({ slug }: { slug?: string } = {}) {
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
  useGravityPageTitle(page?.title);
  useStorefrontSeo({ exact: !!page?.seo?.metaTitle, title: page?.seo?.metaTitle || page?.title, description: page?.seo?.metaDescription || page?.seo?.metaDesc || descriptionFromSections(page?.sections), image: page?.seo?.ogImage, noindex: page?.seo?.noindex });

  if (loading) return <GravityBox><GravitySkeleton h={240} rows={2} /></GravityBox>;
  if (error) return <GravityBox><GravityError message={ts('pg.we_couldn_t_load_this_page', "We couldn't load this page.")} onRetry={retry} /></GravityBox>;
  if (!page) return <GravityNotFoundPage />;

  // Same as the other themes: the page is made only of the seller's sections (no automatic title above them).
  // gx-cpage: the sections bring their own side padding, so the page area adds none (see gravity-content.css).
  return <div className="gx-cpage"><GravitySectionRenderer sections={page.sections ?? []} /></div>;
}

export function GravityNotFoundPage() {
  useGravityPageTitle('404');
  return (
    <div className="gxl-404">
      <GravityBox narrow>
        <b aria-hidden>404</b>
        <h1>{ts('pg.oops_page_not_found', 'Oops!! Page not found.')}</h1>
        <p>{ts('pg.the_page_you_are_looking_for_may_have_moved', "The page you're looking for doesn't exist or may have been moved. Don't worry, let's get you back to discovering something great.")}</p>
        <Link to="/search" className="gxl-btn" style={{ height: 44, padding: '0 28px', fontSize: 14 }}>{ts('cart.continueShopping', 'Continue shopping')}</Link>
      </GravityBox>
    </div>
  );
}
