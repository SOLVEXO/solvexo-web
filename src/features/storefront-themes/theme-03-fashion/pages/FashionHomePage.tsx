import { useStorefront } from '@/features/storefront/StorefrontContext';
import { ts } from '@/utils/tStatic';
import { apiGetPublicHomePage } from '@/api/services/storePages';
import { FashionSectionRenderer } from '../sections';
import { EnsureH1 } from '../../core/seo/oneH1';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useJsonLd } from '../../core/hooks/useJsonLd';
import { ErrorBlock, PageSkeleton } from './pageParts';
import { useLoad } from '../../core/pageHooks';
import { siteOrigin } from '@/utils/siteOrigin';

/** Home: whatever sections the seller arranged on their home page, rendered by this theme. */
export function FashionHomePage() {
  const { store } = useStorefront();
  const { data, loading, error, retry } = useLoad(() => apiGetPublicHomePage(store.storeId).then(r => r.data), [store.storeId], `home:${store.storeId}`);
  useStorefrontSeo({ exact: !!data?.seo?.metaTitle, title: data?.seo?.metaTitle || store.name, description: data?.seo?.metaDescription || data?.seo?.metaDesc, image: data?.seo?.ogImage });
  const origin = siteOrigin();
  useJsonLd('website', {
    '@context': 'https://schema.org', '@type': 'WebSite', name: store.name, url: origin,
    potentialAction: { '@type': 'SearchAction', target: `${origin}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  });

  if (loading) return <PageSkeleton hero />;
  if (error || !data) return <ErrorBlock message={ts('pg.we_couldn_t_load_the_store_right_now', 'We couldn\'t load the store right now.')} onRetry={retry} />;
  return <><EnsureH1 title={store.name} /><FashionSectionRenderer sections={data.sections ?? []} /></>;
}
